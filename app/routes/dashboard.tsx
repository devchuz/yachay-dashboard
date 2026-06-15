import {
  useLoaderData, Form, useNavigation, useActionData, redirect,
} from "react-router";
import { useState, useMemo, useEffect, type CSSProperties } from "react";
import {
  BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Legend,
} from "recharts";
import { UserButton, useUser } from "@clerk/react-router";
import * as XLSX from "xlsx";
import { turso } from "../lib/turso.server";
import { getAuth } from "@clerk/react-router/server";

const ESTADOS = ["recibida", "derivada", "observada", "evaluada", "admitido", "rechazado"];
const PRIORIDAD: Record<string, number> = {
  recibida: 1, observada: 2, derivada: 3, evaluada: 4, admitido: 5, rechazado: 6,
};
const FACULTADES = [
  "Facultad de Agronomía", "Facultad de Zootecnia", "Facultad de Enfermería",
  "Facultad de Medicina Humana", "Facultad de Ingeniería Civil",
  "Facultad de Ingeniería Química", "Facultad de Educación",
  "Facultad de Derecho y Ciencias Políticas",
  "Facultad de Ciencias de la Administración", "Facultad de Ingeniería de Sistemas",
];
const COLOR: Record<string, string> = {
  recibida: "#60a5fa", derivada: "#22c55e", observada: "#f59e0b",
  evaluada: "#a78bfa", admitido: "#10b981", rechazado: "#ef4444",
};
const VERDE = "#22c55e", VERDE_DARK = "#15803d", BORDER = "#334155", TEXT = "#e5e7eb", MUTED = "#94a3b8", PANEL_2 = "#1f2937";

const DIAS_ALERTA = 5;

function periodoDe(fecha: string): string {
  const d = new Date(fecha.replace(" ", "T"));
  return `${d.getFullYear()}-${d.getMonth() + 1 <= 7 ? "I" : "II"}`;
}
function normFac(v?: string | null): string {
  return String(v || "").replace("Facultad de ", "").trim();
}
function diasDesde(fecha?: string): number {
  if (!fecha) return 0;
  const d = new Date(String(fecha).replace(" ", "T"));
  if (isNaN(d.getTime())) return 0;
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}
function convocatoriaActivaDe(convocatorias: any[]): any | null {
  const hoy = new Date().toISOString().slice(0, 10);
  return convocatorias.find(
    (c) => c.estado === "abierta" && c.fecha_inicio <= hoy && c.fecha_cierre >= hoy
  ) || null;
}

function useEsMovil(): boolean {
  const [esMovil, setEsMovil] = useState(false);
  useEffect(() => {
    const check = () => setEsMovil(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return esMovil;
}

export async function loader(args: any) {
  const { userId } = await getAuth(args);
  if (!userId) {
    return redirect("/sign-in?redirect_url=" + encodeURIComponent(args.request.url));
  }

  const rs = await turso.execute(
    `SELECT codigo, nombre_solicitante, dni, telefono, comunidad, distrito, tipo_proyecto, descripcion,
            facultades_sugeridas, valencia, facultad_asignada, encargado, estado, creado_en
     FROM solicitudes ORDER BY creado_en DESC`
  );

  const solicitudes = rs.rows.map((r: any) => {
    let sugerida = "—", sugeridaCompleta = "";
    try {
      const arr = JSON.parse(r.facultades_sugeridas || "[]");
      sugeridaCompleta = arr[0]?.facultad || "";
      sugerida = normFac(sugeridaCompleta) || "—";
    } catch {}
    return {
      codigo: r.codigo, nombre: r.nombre_solicitante, dni: r.dni, telefono: r.telefono,
      comunidad: r.comunidad, distrito: r.distrito || "", tipo: r.tipo_proyecto,
      descripcion: r.descripcion, sugeridas: r.facultades_sugeridas,
      sugerida, valencia: r.valencia, facultad: r.facultad_asignada,
      encargado: r.encargado || "",
      estado: r.estado, creado_en: r.creado_en, periodo: periodoDe(r.creado_en),
    };
  });

  let ultimoCambio: Record<string, string> = {};
  try {
    const histRs = await turso.execute(
      `SELECT codigo, MAX(fecha) as ultima FROM historial_estados GROUP BY codigo`
    );
    histRs.rows.forEach((r: any) => { ultimoCambio[r.codigo] = r.ultima; });
  } catch (e) {}

  let convocatorias: any[] = [];
  try {
    const convRs = await turso.execute(
      "SELECT periodo, fecha_inicio, fecha_cierre, estado FROM convocatorias ORDER BY fecha_inicio DESC"
    );
    convocatorias = convRs.rows.map((r: any) => ({
      periodo: r.periodo, fecha_inicio: r.fecha_inicio,
      fecha_cierre: r.fecha_cierre, estado: r.estado,
    }));
  } catch (e) {
    convocatorias = [];
  }

  return { solicitudes, convocatorias, ultimoCambio, userId };
}

export async function action(args: any) {
  const { userId } = await getAuth(args);
  if (!userId) {
    return redirect("/sign-in?redirect_url=" + encodeURIComponent(args.request.url));
  }

  const fd = await args.request.formData();
  const tipoAccion = String(fd.get("_accion") || "solicitud");

  if (tipoAccion === "convocatoria") {
    const periodo = String(fd.get("periodo") || "").trim();
    const fecha_inicio = String(fd.get("fecha_inicio") || "");
    const fecha_cierre = String(fd.get("fecha_cierre") || "");
    const estadoConv = String(fd.get("estado_conv") || "abierta");
    if (periodo && fecha_inicio && fecha_cierre) {
      await turso.execute({
        sql: `INSERT INTO convocatorias (periodo, fecha_inicio, fecha_cierre, estado)
              VALUES (?, ?, ?, ?)
              ON CONFLICT(periodo) DO UPDATE SET
                fecha_inicio = excluded.fecha_inicio,
                fecha_cierre = excluded.fecha_cierre,
                estado = excluded.estado`,
        args: [periodo, fecha_inicio, fecha_cierre, estadoConv],
      });
      return { ok: true, aviso: `✅ Convocatoria ${periodo} guardada` };
    }
    return { ok: false, aviso: "⚠️ Faltan datos de la convocatoria" };
  }

  const codigo = String(fd.get("codigo"));
  const estado = String(fd.get("estado"));
  const valencia = String(fd.get("valencia") || "");
  const facultad = String(fd.get("facultad") || "");
  const encargado = String(fd.get("encargado") || "").trim();
  const telefono = String(fd.get("telefono") || "");
  const formularioUrl = String(fd.get("formulario_url") || "");
  const comentario = String(fd.get("comentario") || "").trim() || "Actualizado por Proyección Social";

  await turso.execute({
    sql: "UPDATE solicitudes SET estado = ?, valencia = ?, facultad_asignada = ?, encargado = ? WHERE codigo = ?",
    args: [estado, valencia, facultad, encargado, codigo],
  });
  await turso.execute({
    sql: "INSERT INTO historial_estados (codigo, estado_nuevo, comentario) VALUES (?, ?, ?)",
    args: [codigo, estado, comentario],
  });

  const tiposNotif: Record<string, string> = {
    observada: "formulario", derivada: "derivada", admitido: "admitido", rechazado: "rechazado",
  };
  let aviso = null;
  if (tiposNotif[estado] && telefono) {
    try {
      const resp = await fetch(`${process.env.BACKEND_URL}/notificar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telefono, codigo, tipo: tiposNotif[estado], formulario_url: formularioUrl }),
      });
      aviso = resp.ok ? "✅ Notificación enviada por WhatsApp al solicitante" : "⚠️ No se pudo enviar la notificación";
    } catch (e) {
      aviso = "⚠️ No se pudo conectar con el backend";
    }
  }
  return { ok: true, aviso };
}

export default function Dashboard() {
  const { solicitudes, convocatorias, ultimoCambio } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const nav = useNavigation();
  const { user } = useUser();
  const esMovil = useEsMovil();

  const [vista, setVista] = useState<"gestion" | "analitica" | "convocatorias">("gestion");
  const [seleccionada, setSeleccionada] = useState<any>(null);
  const [estadoModal, setEstadoModal] = useState<string>("");
  const [estadoFiltro, setEstadoFiltro] = useState("todos");
  const [periodoSel, setPeriodoSel] = useState("todos");
  const [convEdit, setConvEdit] = useState<any>(null);

  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    if (actionData?.aviso) {
      setAviso(actionData.aviso);
      setConvEdit(null);
      const t = setTimeout(() => setAviso(null), 4000);
      return () => clearTimeout(t);
    }
  }, [actionData]);

  const periodos = useMemo(() => {
    const set = new Set(solicitudes.map((s: any) => s.periodo));
    return Array.from(set).sort().reverse();
  }, [solicitudes]);

  const filtradas = useMemo(() => {
    let r = periodoSel === "todos" ? solicitudes : solicitudes.filter((s: any) => s.periodo === periodoSel);
    if (estadoFiltro !== "todos") r = r.filter((s: any) => s.estado === estadoFiltro);
    return [...r].sort((a: any, b: any) => (PRIORIDAD[a.estado] || 9) - (PRIORIDAD[b.estado] || 9));
  }, [solicitudes, periodoSel, estadoFiltro]);

  const conTiempos = useMemo(() => filtradas.map((s: any) => {
    const diasEstado = diasDesde(ultimoCambio[s.codigo] || s.creado_en);
    const diasTotal = diasDesde(s.creado_en);
    const activa = !["admitido", "rechazado"].includes(s.estado);
    const estancada = activa && diasEstado >= DIAS_ALERTA;
    return { ...s, diasEstado, diasTotal, estancada };
  }), [filtradas, ultimoCambio]);

  const estancadas = conTiempos.filter((s: any) => s.estancada).length;
  const convActiva = convocatoriaActivaDe(convocatorias);
  const diasCierre = convActiva ? diasDesde(convActiva.fecha_cierre) * -1 : null;

  const porPeriodo = periodoSel === "todos" ? solicitudes : solicitudes.filter((s: any) => s.periodo === periodoSel);

  const porEstado = ESTADOS.map((e) => ({ estado: e, cantidad: porPeriodo.filter((s: any) => s.estado === e).length }));
  const porComunidad = useMemo(() => {
    const m: Record<string, number> = {};
    porPeriodo.forEach((s: any) => { const k = s.comunidad || "Sin comunidad"; m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).map(([comunidad, cantidad]) => ({ comunidad, cantidad })).sort((a, b) => b.cantidad - a.cantidad).slice(0, 6);
  }, [porPeriodo]);
  const porFacultad = useMemo(() => {
    const m: Record<string, number> = {};
    porPeriodo.forEach((s: any) => { m[s.sugerida] = (m[s.sugerida] || 0) + 1; });
    return Object.entries(m).map(([facultad, cantidad]) => ({ facultad, cantidad })).sort((a, b) => b.cantidad - a.cantidad);
  }, [porPeriodo]);

  const metricas = useMemo(() => {
    const finalizadas = porPeriodo.filter((s: any) => ["admitido", "rechazado"].includes(s.estado));
    const admitidas = porPeriodo.filter((s: any) => s.estado === "admitido").length;
    const total = porPeriodo.length;

    const tasaAdmision = finalizadas.length > 0
      ? Math.round((admitidas / finalizadas.length) * 100) : 0;

    let prom = 0;
    if (finalizadas.length > 0) {
      const suma = finalizadas.reduce((acc: number, s: any) => {
        const ini = new Date(String(s.creado_en).replace(" ", "T")).getTime();
        const fin = new Date(String(ultimoCambio[s.codigo] || s.creado_en).replace(" ", "T")).getTime();
        const dias = Math.max(0, Math.floor((fin - ini) / 86400000));
        return acc + dias;
      }, 0);
      prom = Math.round(suma / finalizadas.length);
    }

    return { tasaAdmision, prom, finalizadas: finalizadas.length, admitidas, total };
  }, [porPeriodo, ultimoCambio]);

  const pendientes = porPeriodo.filter((s: any) => ["recibida", "derivada", "observada"].includes(s.estado)).length;

  function exportarExcel() {
    const datos = conTiempos.map((s: any) => ({
      Código: s.codigo, Solicitante: s.nombre, DNI: s.dni, Teléfono: s.telefono, Comunidad: s.comunidad,
      Distrito: s.distrito, Tipo: s.tipo, Necesidad: s.descripcion,
      "Facultad sugerida IA": s.sugerida, "Facultad asignada": s.facultad || "",
      Valencia: s.valencia || "", Estado: s.estado,
      "Días en estado": s.diasEstado, "Días total": s.diasTotal,
      Periodo: s.periodo, Fecha: s.creado_en,
    }));
    const ws = XLSX.utils.json_to_sheet(datos);
    const wb = XLSX.utils.book_new();
    const np = periodoSel === "todos" ? "Todos" : periodoSel;
    XLSX.utils.book_append_sheet(wb, ws, `Solicitudes ${np}`);
    XLSX.writeFile(wb, `proyeccion_social_${np}.xlsx`);
  }

  function parseSug(json: string): string {
    try {
      const arr = JSON.parse(json || "[]");
      return arr.slice(0, 2).map((f: any) => `${normFac(f.facultad)} (${Math.round(f.score * 100)}%)`).join(", ");
    } catch { return "—"; }
  }
  function badgeEstado(e: string): CSSProperties {
    return { ...S.estadoBadge, color: COLOR[e] || TEXT, borderColor: `${COLOR[e] || TEXT}55`, background: `${COLOR[e] || TEXT}18` };
  }
  function abrirModal(s: any) {
    setSeleccionada(s);
    setEstadoModal(s.estado);
  }

  const colsCharts = esMovil ? "1fr" : "repeat(3, 1fr)";
  const colsKpis = esMovil ? "repeat(2, 1fr)" : "repeat(7, 1fr)";

  return (
    <div style={S.pageOuter}>
      <div style={{ ...S.page, padding: esMovil ? 12 : 24 }}>
        <header style={{ ...S.header, flexWrap: esMovil ? "wrap" : "nowrap" }}>
          <div style={S.escudo}>UNCP</div>
          <div style={{ flex: 1, minWidth: esMovil ? "60%" : "auto" }}>
            <h1 style={{ ...S.h1, fontSize: esMovil ? 18 : 24 }}>Panel de Proyección Social</h1>
            <p style={S.sub}>Unidad de Proyección Social · gestión de solicitudes</p>
          </div>
          <div style={{ ...S.headerActions, width: esMovil ? "100%" : "auto" }}>
            <select value={periodoSel} onChange={(e) => setPeriodoSel(e.target.value)}
              style={{ ...S.selBig, width: esMovil ? "100%" : "auto" }}>
              <option value="todos">Todos los periodos</option>
              {periodos.map((p: string) => <option key={p} value={p}>Periodo {p}</option>)}
            </select>
            <select value={estadoFiltro} onChange={(e) => setEstadoFiltro(e.target.value)}
              style={{ ...S.selBig, width: esMovil ? "100%" : "auto" }}>
              <option value="todos">Todos los estados</option>
              {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
            <div style={S.userBox}>
              {!esMovil && <span style={S.userEmail}>{user?.primaryEmailAddress?.emailAddress || "Usuario"}</span>}
              <UserButton />
            </div>
          </div>
        </header>

        {aviso && <div style={S.avisoBar}>{aviso}</div>}

        {convActiva && diasCierre !== null && (
          <div style={{
            ...S.avisoBar,
            background: diasCierre <= 7 ? "rgba(245,158,11,0.15)" : "rgba(96,165,250,0.12)",
            border: `1px solid ${diasCierre <= 7 ? "#f59e0b" : "#60a5fa"}`,
            color: diasCierre <= 7 ? "#fcd34d" : "#93c5fd",
          }}>
            📅 Convocatoria {convActiva.periodo}: {diasCierre > 0
              ? `cierra en ${diasCierre} día${diasCierre === 1 ? "" : "s"} (${convActiva.fecha_cierre})`
              : `cerró el ${convActiva.fecha_cierre}`}
          </div>
        )}

        {/* Línea de pestañas + botón Excel (solo en Analítica) a la derecha */}
        <div style={{ ...S.tabsRow, flexWrap: esMovil ? "wrap" : "nowrap" }}>
          <div style={{ ...S.tabs, overflowX: "auto", flex: 1, borderBottom: "none" }}>
            {[["gestion", "📋 Gestión"], ["analitica", "📊 Analítica"], ["convocatorias", "📅 Convocatorias"]].map(([id, label]) => (
              <button key={id} onClick={() => setVista(id as any)}
                style={{ ...S.tab, ...(vista === id ? S.tabActive : {}), whiteSpace: "nowrap" }}>{label}</button>
            ))}
          </div>
          {vista === "analitica" && (
            <button onClick={exportarExcel} style={{ ...S.btnExcel, width: esMovil ? "100%" : "auto", marginBottom: esMovil ? 8 : 0 }}>
              ⬇ Exportar Excel {periodoSel !== "todos" ? `(${periodoSel})` : ""}
            </button>
          )}
        </div>

        {vista !== "analitica" && (
          <div style={{ ...S.kpis, gridTemplateColumns: colsKpis }}>
            <div style={{ ...S.kpi, borderTopColor: VERDE }}><div style={S.kpiNum}>{porPeriodo.length}</div><div style={S.kpiLbl}>Total</div></div>
            <div style={{ ...S.kpi, borderTopColor: "#60a5fa" }}><div style={S.kpiNum}>{pendientes}</div><div style={S.kpiLbl}>Pendientes</div></div>
            <div style={{ ...S.kpi, borderTopColor: estancadas > 0 ? "#ef4444" : "#475569" }}>
              <div style={{ ...S.kpiNum, color: estancadas > 0 ? "#fca5a5" : "#f8fafc" }}>{estancadas}</div>
              <div style={S.kpiLbl}>Estancadas (+{DIAS_ALERTA}d)</div>
            </div>
            {ESTADOS.slice(2).map((e) => (
              <div key={e} style={{ ...S.kpi, borderTopColor: COLOR[e] }}>
                <div style={S.kpiNum}>{porEstado.find((x) => x.estado === e)?.cantidad || 0}</div>
                <div style={S.kpiLbl}>{e}</div>
              </div>
            ))}
          </div>
        )}

        {vista === "gestion" && (
          esMovil ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {conTiempos.map((s: any) => (
                <div key={s.codigo} style={{ ...S.card, ...(s.estancada ? { borderColor: "#ef444455" } : {}) }}>
                  <div style={S.cardHead}>
                    <span style={S.tdCodInline}>{s.codigo}</span>
                    <span style={badgeEstado(s.estado)}>{s.estado}</span>
                  </div>
                  <div style={S.cardNombre}>{s.nombre} <span style={S.dni}>· DNI {s.dni || "—"}</span></div>
                  <div style={S.cardRow}><span style={S.dni}>Comunidad:</span> {s.comunidad || "—"}</div>
                  <div style={S.cardRow}><span style={S.dni}>Necesidad:</span> {s.descripcion}</div>
                  <div style={S.cardRow}><span style={S.dni}>IA sugiere:</span> <span style={{ color: "#86efac", fontWeight: 600 }}>{parseSug(s.sugeridas)}</span></div>
                  {s.encargado && <div style={S.cardRow}><span style={S.dni}>Encargado:</span> <span style={{ color: "#fcd34d", fontWeight: 600 }}>👤 {s.encargado}</span></div>}
                  <div style={S.cardRow}><span style={S.dni}>Tiempo:</span> <span style={{ color: s.estancada ? "#fca5a5" : "#cbd5e1", fontWeight: 600 }}>{s.estancada ? "⚠ " : "⏱ "}{s.diasEstado}d en estado · {s.diasTotal}d total</span></div>
                  <button onClick={() => abrirModal(s)} style={{ ...S.btnGestionar, width: "100%", marginTop: 10, padding: "12px" }}>⚙ Gestionar</button>
                </div>
              ))}
              {conTiempos.length === 0 && <div style={S.empty}>No hay solicitudes con estos filtros.</div>}
            </div>
          ) : (
            <div style={S.tablaWrap}>
              <table style={S.table}>
                <thead><tr>
                  {["Código", "Solicitante", "Comunidad", "Necesidad", "Sugerencia IA", "Estado", ""].map((h) => <th key={h} style={S.th}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {conTiempos.map((s: any) => (
                    <tr key={s.codigo} style={s.estancada ? S.trEstancada : (s.estado === "recibida" && !s.valencia ? S.trPend : undefined)}>
                      <td style={S.tdCod}>{s.codigo}</td>
                      <td style={S.td}><strong style={S.name}>{s.nombre}</strong><br /><span style={S.dni}>DNI: {s.dni || "—"}</span></td>
                      <td style={S.td}>{s.comunidad}<br /><span style={S.dni}>{s.distrito || "—"}</span></td>
                      <td style={S.tdDesc}>{s.descripcion}</td>
                      <td style={S.tdSug}>{parseSug(s.sugeridas)}<br /><span style={S.dni}>Asignada: {normFac(s.facultad) || "pendiente"}</span>{s.encargado && <><br /><span style={{ ...S.dni, color: "#fcd34d" }}>👤 {s.encargado}</span></>}</td>
                      <td style={S.td}>
                        <span style={badgeEstado(s.estado)}>{s.estado}</span><br />
                        <span style={S.periodoBadge}>{s.periodo}</span>
                        <div style={{ marginTop: 6, fontSize: 11, fontWeight: 700, color: s.estancada ? "#fca5a5" : MUTED }}>
                          {s.estancada ? "⚠ " : "⏱ "}{s.diasEstado}d en estado · {s.diasTotal}d total
                        </div>
                      </td>
                      <td style={S.td}><button onClick={() => abrirModal(s)} style={S.btnGestionar}>⚙ Gestionar</button></td>
                    </tr>
                  ))}
                  {conTiempos.length === 0 && <tr><td colSpan={7} style={S.empty}>No hay solicitudes con estos filtros.</td></tr>}
                </tbody>
              </table>
            </div>
          )
        )}

        {vista === "analitica" && (
          <>
            <div style={{ ...S.kpis, gridTemplateColumns: esMovil ? "repeat(2, 1fr)" : "repeat(4, 1fr)", marginBottom: 20 }}>
              <div style={{ ...S.kpi, borderTopColor: "#a78bfa" }}>
                <div style={S.kpiNum}>
                  {metricas.finalizadas === 0
                    ? "—"
                    : metricas.prom < 1
                      ? <>&lt;1<span style={{ fontSize: 14, color: MUTED }}> día</span></>
                      : <>{metricas.prom}<span style={{ fontSize: 14, color: MUTED }}> día{metricas.prom === 1 ? "" : "s"}</span></>}
                </div>
                <div style={S.kpiLbl}>Tiempo promedio de atención</div>
              </div>
              <div style={{ ...S.kpi, borderTopColor: "#10b981" }}>
                <div style={S.kpiNum}>{metricas.tasaAdmision}<span style={{ fontSize: 14, color: MUTED }}>%</span></div>
                <div style={S.kpiLbl}>Tasa de admisión</div>
              </div>
              <div style={{ ...S.kpi, borderTopColor: "#10b981" }}>
                <div style={S.kpiNum}>{metricas.admitidas}</div>
                <div style={S.kpiLbl}>Admitidas</div>
              </div>
              <div style={{ ...S.kpi, borderTopColor: "#60a5fa" }}>
                <div style={S.kpiNum}>{metricas.finalizadas}</div>
                <div style={S.kpiLbl}>Resueltas (de {metricas.total})</div>
              </div>
            </div>

            <div style={{ ...S.charts, gridTemplateColumns: colsCharts }}>
              <div style={S.chartCard}>
                <h3 style={S.chartTitle}>Solicitudes por estado</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={porEstado.filter((e) => e.cantidad > 0)} dataKey="cantidad" nameKey="estado"
                      cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {porEstado.filter((e) => e.cantidad > 0).map((e) => <Cell key={e.estado} fill={COLOR[e.estado]} stroke="#0f172a" strokeWidth={2} />)}
                    </Pie>
                    <Tooltip contentStyle={S.tooltip} />
                    <Legend wrapperStyle={{ fontSize: 11, color: MUTED }} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={S.chartCard}>
                <h3 style={S.chartTitle}>Demanda por facultad (IA)</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={porFacultad} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: MUTED, fontSize: 12 }} axisLine={{ stroke: BORDER }} tickLine={{ stroke: BORDER }} />
                    <YAxis type="category" dataKey="facultad" width={120} tick={{ fill: TEXT, fontSize: 11 }} axisLine={{ stroke: BORDER }} tickLine={{ stroke: BORDER }} />
                    <Tooltip contentStyle={S.tooltip} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                    <Bar dataKey="cantidad" fill={VERDE_DARK} radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={S.chartCard}>
                <h3 style={S.chartTitle}>Comunidades solicitantes</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={porComunidad} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: MUTED, fontSize: 12 }} axisLine={{ stroke: BORDER }} tickLine={{ stroke: BORDER }} />
                    <YAxis type="category" dataKey="comunidad" width={125} tick={{ fill: TEXT, fontSize: 11 }} axisLine={{ stroke: BORDER }} tickLine={{ stroke: BORDER }} />
                    <Tooltip contentStyle={S.tooltip} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                    <Bar dataKey="cantidad" fill="#3b82f6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {vista === "convocatorias" && (
          <div style={S.convoWrap}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
              <h3 style={{ ...S.chartTitle, margin: 0 }}>Convocatorias por periodo</h3>
              <button onClick={() => setConvEdit({ periodo: "", fecha_inicio: "", fecha_cierre: "", estado: "abierta", nuevo: true })}
                style={S.btnGestionar}>+ Nueva convocatoria</button>
            </div>
            <p style={{ color: MUTED, fontSize: 14, marginBottom: 20 }}>
              El asistente de WhatsApp valida que las solicitudes lleguen dentro del plazo. Fuera de plazo se registran como voluntariado.
            </p>
            <div style={{ overflowX: "auto" }}>
              <table style={S.table}>
                <thead><tr>{["Periodo", "Inicio", "Cierre", "Estado", ""].map((h) => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
                <tbody>
                  {convocatorias.map((c: any) => (
                    <tr key={c.periodo}>
                      <td style={S.tdCod}>{c.periodo}</td>
                      <td style={S.td}>{c.fecha_inicio}</td>
                      <td style={S.td}>{c.fecha_cierre}</td>
                      <td style={S.td}><span style={badgeEstado(c.estado === "abierta" ? "admitido" : "rechazado")}>{c.estado}</span></td>
                      <td style={S.td}><button onClick={() => setConvEdit({ ...c, nuevo: false })} style={S.btnGestionar}>✎ Editar</button></td>
                    </tr>
                  ))}
                  {convocatorias.length === 0 && <tr><td colSpan={5} style={S.empty}>No hay convocatorias. Crea la primera.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ===== MODAL GESTIÓN SOLICITUD ===== */}
      {seleccionada && (
        <div style={S.overlay} onClick={() => setSeleccionada(null)}>
          <div style={{ ...S.modal, maxWidth: esMovil ? "100%" : 520 }} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalHead}>
              <div>
                <div style={S.modalCod}>{seleccionada.codigo}</div>
                <div style={S.modalNombre}>{seleccionada.nombre}</div>
              </div>
              <button onClick={() => setSeleccionada(null)} style={S.cerrar}>✕</button>
            </div>

            <div style={{ ...S.modalInfo, gridTemplateColumns: esMovil ? "1fr" : "1fr 1fr" }}>
              <div><span style={S.infoLbl}>Comunidad</span><span style={S.infoVal}>{seleccionada.comunidad || "—"}</span></div>
              <div><span style={S.infoLbl}>DNI</span><span style={S.infoVal}>{seleccionada.dni || "—"}</span></div>
              <div><span style={S.infoLbl}>WhatsApp</span>
                <span style={S.infoVal}>
                  {seleccionada.telefono
                    ? <a href={`https://wa.me/${seleccionada.telefono}`} target="_blank" rel="noreferrer" style={{ color: "#86efac" }}>+{seleccionada.telefono}</a>
                    : "—"}
                </span>
              </div>
              <div><span style={S.infoLbl}>Periodo</span><span style={S.infoVal}>{seleccionada.periodo}</span></div>
              <div style={{ gridColumn: "1 / -1" }}><span style={S.infoLbl}>Necesidad</span><span style={S.infoVal}>{seleccionada.descripcion}</span></div>
              <div style={{ gridColumn: "1 / -1" }}><span style={S.infoLbl}>Sugerencia de la IA</span><span style={{ ...S.infoVal, color: "#86efac" }}>{parseSug(seleccionada.sugeridas)}</span></div>
              {seleccionada.encargado && (
                <div style={{ gridColumn: "1 / -1" }}><span style={S.infoLbl}>Encargado actual</span><span style={{ ...S.infoVal, color: "#fcd34d", fontWeight: 700 }}>👤 {seleccionada.encargado}</span></div>
              )}
            </div>

            {estadoModal !== "observada" && (
              <div style={S.tipObservada}>
                💡 Cada cambio de estado notifica al solicitante por WhatsApp. <strong style={{ color: COLOR.observada }}>Observada</strong> permite adjuntar un formulario.
              </div>
            )}

            <Form method="post" onSubmit={() => setTimeout(() => setSeleccionada(null), 100)}>
              <input type="hidden" name="_accion" value="solicitud" />
              <input type="hidden" name="codigo" value={seleccionada.codigo} />
              <input type="hidden" name="telefono" value={seleccionada.telefono || ""} />
              <div style={S.campo}>
                <label style={S.label}>Valencia</label>
                <select name="valencia" defaultValue={seleccionada.valencia || ""} style={S.selModal}>
                  <option value="">— Seleccionar —</option>
                  <option value="monovalente">Monovalente (1 facultad)</option>
                  <option value="polivalente">Polivalente (varias facultades)</option>
                </select>
              </div>
              <div style={S.campo}>
                <label style={S.label}>Facultad asignada</label>
                <select name="facultad" defaultValue={seleccionada.facultad || ""} style={S.selModal}>
                  <option value="">— Seleccionar —</option>
                  {FACULTADES.map((f) => <option key={f} value={f}>{normFac(f)}</option>)}
                </select>
              </div>
              <div style={S.campo}>
                <label style={S.label}>Encargado / Responsable</label>
                <input
                  name="encargado"
                  type="text"
                  placeholder="Ej: Dr. Juan Ríos, Coordinador de Extensión..."
                  defaultValue={seleccionada.encargado || ""}
                  style={S.selModal}
                />
                <span style={{ fontSize: 11, color: MUTED, display: "block", marginTop: 5 }}>
                  Persona responsable de atender esta solicitud (docente, coordinador, etc.)
                </span>
              </div>
              <div style={S.campo}>
                <label style={S.label}>Estado</label>
                <select name="estado" defaultValue={seleccionada.estado}
                  onChange={(e) => setEstadoModal(e.target.value)}
                  style={{ ...S.selModal, fontWeight: 700, color: COLOR[estadoModal] || COLOR[seleccionada.estado] }}>
                  {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>

              {estadoModal === "observada" && (
                <div style={{ marginBottom: 16, background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 10, padding: 14 }}>
                  <label style={{ ...S.label, color: "#fcd34d" }}>📋 Link del formulario a enviar</label>
                  <input name="formulario_url" type="url" placeholder="https://forms.gle/..."
                    defaultValue="https://forms.gle/" style={S.selModal} />
                  <span style={{ fontSize: 11, color: MUTED, display: "block", marginTop: 6, lineHeight: 1.4 }}>
                    Este formulario se enviará por WhatsApp junto al link de seguimiento. Pega el que corresponda a este caso.
                  </span>
                </div>
              )}

              <div style={S.campo}>
                <label style={S.label}>Comentario (opcional)</label>
                <textarea name="comentario" placeholder="Ej: Derivada a Agronomía para evaluación técnica" style={S.textareaModal} />
              </div>
              <div style={{ ...S.modalAcciones, flexDirection: esMovil ? "column-reverse" : "row" }}>
                <button type="button" onClick={() => setSeleccionada(null)} style={{ ...S.btnCancelar, width: esMovil ? "100%" : "auto" }}>Cancelar</button>
                <button type="submit" style={{ ...S.btnGuardarModal, width: esMovil ? "100%" : "auto" }} disabled={nav.state !== "idle"}>
                  {nav.state !== "idle" ? "Guardando..." : "💾 Guardar cambios"}
                </button>
              </div>
            </Form>
          </div>
        </div>
      )}

      {/* ===== MODAL CONVOCATORIA ===== */}
      {convEdit && (
        <div style={S.overlay} onClick={() => setConvEdit(null)}>
          <div style={{ ...S.modal, maxWidth: esMovil ? "100%" : 460 }} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalHead}>
              <div>
                <div style={S.modalCod}>CONVOCATORIA</div>
                <div style={S.modalNombre}>{convEdit.nuevo ? "Nueva convocatoria" : `Editar ${convEdit.periodo}`}</div>
              </div>
              <button onClick={() => setConvEdit(null)} style={S.cerrar}>✕</button>
            </div>

            <Form method="post" onSubmit={() => setTimeout(() => setConvEdit(null), 100)}>
              <input type="hidden" name="_accion" value="convocatoria" />
              <div style={S.campo}>
                <label style={S.label}>Periodo</label>
                <input name="periodo" defaultValue={convEdit.periodo} placeholder="Ej: 2026-II"
                  readOnly={!convEdit.nuevo}
                  style={{ ...S.selModal, opacity: convEdit.nuevo ? 1 : 0.6 }} />
                {!convEdit.nuevo && <span style={{ fontSize: 11, color: MUTED, display: "block", marginTop: 6 }}>El periodo no se puede cambiar al editar.</span>}
              </div>
              <div style={{ display: "flex", gap: 12, flexDirection: esMovil ? "column" : "row" }}>
                <div style={{ ...S.campo, flex: 1 }}>
                  <label style={S.label}>Fecha de inicio</label>
                  <input name="fecha_inicio" type="date" defaultValue={convEdit.fecha_inicio} style={S.selModal} />
                </div>
                <div style={{ ...S.campo, flex: 1 }}>
                  <label style={S.label}>Fecha de cierre</label>
                  <input name="fecha_cierre" type="date" defaultValue={convEdit.fecha_cierre} style={S.selModal} />
                </div>
              </div>
              <div style={S.campo}>
                <label style={S.label}>Estado</label>
                <select name="estado_conv" defaultValue={convEdit.estado} style={S.selModal}>
                  <option value="abierta">abierta</option>
                  <option value="cerrada">cerrada</option>
                </select>
              </div>
              <div style={{ ...S.modalAcciones, flexDirection: esMovil ? "column-reverse" : "row" }}>
                <button type="button" onClick={() => setConvEdit(null)} style={{ ...S.btnCancelar, width: esMovil ? "100%" : "auto" }}>Cancelar</button>
                <button type="submit" style={{ ...S.btnGuardarModal, width: esMovil ? "100%" : "auto" }} disabled={nav.state !== "idle"}>
                  {nav.state !== "idle" ? "Guardando..." : "💾 Guardar"}
                </button>
              </div>
            </Form>
          </div>
        </div>
      )}
      {/* ===== FOOTER ===== */}
      <footer style={S.footer}>
        <div style={S.footerInner}>
          <span style={S.footerText}>
            Desarrollado por{" "}
            <a
              href="https://github.com/devchuz"
              target="_blank"
              rel="noreferrer"
              style={S.footerLink}
            >
              devchuz
            </a>
            {" · "}
            Equipo Yachay · UNCP · Transformagob 2026
          </span>
          <span style={S.footerSep}>·</span>
          <a href="mailto:jhonrinconroman@gmail.com" style={S.footerLink}>
            jhonrinconroman@gmail.com
          </a>
        </div>
      </footer>
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  pageOuter: { minHeight: "100vh", background: "radial-gradient(circle at top left, rgba(34,197,94,0.12), transparent 30%), #0f172a", color: TEXT },
  page: { maxWidth: 1600, margin: "0 auto", fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", color: TEXT },
  header: { display: "flex", alignItems: "center", gap: 14, marginBottom: 18 },
  escudo: { width: 52, height: 52, borderRadius: 12, background: "linear-gradient(135deg, #15803d, #22c55e)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 14, boxShadow: "0 12px 30px rgba(34,197,94,0.25)", flexShrink: 0 },
  h1: { fontWeight: 850, margin: 0, color: "#f8fafc" },
  sub: { color: MUTED, margin: 0, fontSize: 13 },
  headerActions: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" },
  userBox: { display: "flex", alignItems: "center", gap: 10, background: "rgba(17,24,39,0.92)", border: `1px solid ${BORDER}`, borderRadius: 999, padding: "7px 10px" },
  userEmail: { color: "#cbd5e1", fontSize: 12, fontWeight: 700, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  avisoBar: { background: "rgba(34,197,94,0.15)", border: `1px solid ${VERDE}`, color: "#86efac", borderRadius: 10, padding: "12px 16px", marginBottom: 16, fontSize: 14, fontWeight: 600 },
  selBig: { border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 13px", fontSize: 14, background: "#111827", color: TEXT, cursor: "pointer", fontWeight: 600, outline: "none" },
  tabsRow: { display: "flex", alignItems: "center", gap: 12, marginBottom: 20, borderBottom: `1px solid ${BORDER}`, paddingBottom: 2 },
  tabs: { display: "flex", gap: 8 },
  tab: { background: "transparent", color: MUTED, border: "none", padding: "10px 18px", fontSize: 14, fontWeight: 700, cursor: "pointer", borderRadius: "8px 8px 0 0", borderBottom: "2px solid transparent" },
  tabActive: { color: "#86efac", borderBottom: `2px solid ${VERDE}`, background: "rgba(34,197,94,0.08)" },
  kpis: { display: "grid", gap: 12, marginBottom: 22 },
  kpi: { background: "rgba(17,24,39,0.92)", borderRadius: 14, padding: "16px", border: `1px solid ${BORDER}`, borderTop: "4px solid", boxShadow: "0 12px 30px rgba(0,0,0,.22)" },
  kpiNum: { fontSize: 26, fontWeight: 850, color: "#f8fafc", lineHeight: 1, marginBottom: 8 },
  kpiLbl: { fontSize: 11, color: MUTED, textTransform: "uppercase", letterSpacing: ".08em", fontWeight: 700 },
  charts: { display: "grid", gap: 16, marginBottom: 24 },
  chartCard: { background: "rgba(17,24,39,0.92)", borderRadius: 16, padding: 16, border: `1px solid ${BORDER}`, boxShadow: "0 16px 36px rgba(0,0,0,.24)" },
  chartTitle: { fontSize: 13, fontWeight: 850, color: "#dcfce7", margin: "0 0 12px", textTransform: "uppercase", letterSpacing: ".08em" },
  tooltip: { background: "#020617", border: `1px solid ${BORDER}`, borderRadius: 10, color: TEXT, fontSize: 12 },
  btnExcel: { background: VERDE_DARK, color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", boxShadow: "0 10px 24px rgba(21,128,61,0.25)", whiteSpace: "nowrap" },
  tablaWrap: { background: "rgba(17,24,39,0.96)", borderRadius: 16, overflow: "hidden", border: `1px solid ${BORDER}`, boxShadow: "0 18px 44px rgba(0,0,0,.30)", overflowX: "auto" },
  convoWrap: { background: "rgba(17,24,39,0.96)", borderRadius: 16, padding: 24, border: `1px solid ${BORDER}`, boxShadow: "0 18px 44px rgba(0,0,0,.30)" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 980 },
  th: { textAlign: "left", fontSize: 11, textTransform: "uppercase", letterSpacing: ".08em", color: "#dcfce7", background: "#052e16", padding: "12px", whiteSpace: "nowrap", borderBottom: `1px solid ${BORDER}` },
  td: { padding: "12px", fontSize: 13, borderBottom: "1px solid rgba(51,65,85,.75)", verticalAlign: "top", color: TEXT },
  tdCod: { padding: "12px", fontSize: 12, fontFamily: "ui-monospace, monospace", fontWeight: 800, color: "#86efac", borderBottom: "1px solid rgba(51,65,85,.75)", verticalAlign: "top", whiteSpace: "nowrap" },
  tdCodInline: { fontSize: 12, fontFamily: "ui-monospace, monospace", fontWeight: 800, color: "#86efac" },
  tdDesc: { padding: "12px", fontSize: 12, color: "#cbd5e1", borderBottom: "1px solid rgba(51,65,85,.75)", verticalAlign: "top", maxWidth: 240, lineHeight: 1.45 },
  tdSug: { padding: "12px", fontSize: 12, color: "#86efac", fontWeight: 700, borderBottom: "1px solid rgba(51,65,85,.75)", verticalAlign: "top", lineHeight: 1.45 },
  name: { color: "#f8fafc", fontWeight: 700 },
  dni: { fontSize: 11, color: MUTED, fontWeight: 500 },
  periodoBadge: { display: "inline-block", marginTop: 8, background: "rgba(34,197,94,0.13)", color: "#86efac", padding: "3px 8px", borderRadius: 999, fontSize: 12, fontWeight: 800, border: "1px solid rgba(34,197,94,0.25)" },
  estadoBadge: { display: "inline-block", padding: "4px 9px", borderRadius: 999, fontSize: 11, fontWeight: 800, border: "1px solid", textTransform: "uppercase", letterSpacing: ".04em" },
  trPend: { background: "rgba(34,197,94,0.045)" },
  trEstancada: { background: "rgba(239,68,68,0.07)" },
  card: { background: "rgba(17,24,39,0.96)", borderRadius: 14, padding: 16, border: `1px solid ${BORDER}`, boxShadow: "0 8px 20px rgba(0,0,0,.2)" },
  cardHead: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  cardNombre: { fontSize: 15, fontWeight: 700, color: "#f8fafc", marginBottom: 8 },
  cardRow: { fontSize: 13, color: "#cbd5e1", marginBottom: 6, lineHeight: 1.45 },
  btnGestionar: { background: VERDE_DARK, color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" },
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 },
  modal: { background: "#111827", borderRadius: 18, border: `1px solid ${BORDER}`, width: "100%", maxHeight: "92vh", overflowY: "auto", padding: 24, boxShadow: "0 30px 80px rgba(0,0,0,.6)" },
  modalHead: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18, paddingBottom: 16, borderBottom: `1px solid ${BORDER}` },
  modalCod: { fontFamily: "ui-monospace, monospace", fontWeight: 800, color: "#86efac", fontSize: 14 },
  modalNombre: { fontSize: 20, fontWeight: 800, color: "#f8fafc", marginTop: 4 },
  cerrar: { background: "transparent", border: "none", color: MUTED, fontSize: 22, cursor: "pointer", lineHeight: 1, padding: 4 },
  modalInfo: { display: "grid", gap: 14, marginBottom: 16, padding: 16, background: "rgba(255,255,255,0.03)", borderRadius: 12 },
  tipObservada: { background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)", color: "#fcd34d", borderRadius: 10, padding: "10px 14px", fontSize: 12.5, marginBottom: 18, lineHeight: 1.4 },
  infoLbl: { display: "block", fontSize: 11, color: MUTED, textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 700, marginBottom: 3 },
  infoVal: { display: "block", fontSize: 14, color: TEXT, lineHeight: 1.4 },
  campo: { marginBottom: 16 },
  label: { display: "block", fontSize: 13, fontWeight: 700, color: "#dcfce7", marginBottom: 6 },
  selModal: { width: "100%", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "12px", fontSize: 15, background: PANEL_2, color: TEXT, cursor: "pointer", outline: "none", boxSizing: "border-box" },
  textareaModal: { width: "100%", minHeight: 70, resize: "vertical", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "12px", fontSize: 15, background: PANEL_2, color: TEXT, outline: "none", fontFamily: "inherit", boxSizing: "border-box" },
  modalAcciones: { display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 22, paddingTop: 18, borderTop: `1px solid ${BORDER}` },
  btnCancelar: { background: "transparent", color: MUTED, border: `1px solid ${BORDER}`, borderRadius: 10, padding: "12px 20px", fontSize: 14, fontWeight: 700, cursor: "pointer" },
  btnGuardarModal: { background: VERDE_DARK, color: "#fff", border: "none", borderRadius: 10, padding: "12px 24px", fontSize: 14, fontWeight: 800, cursor: "pointer", boxShadow: "0 10px 24px rgba(21,128,61,0.25)" },
  sel: { border: `1px solid ${BORDER}`, borderRadius: 8, padding: "8px 10px", fontSize: 12, background: PANEL_2, color: TEXT, outline: "none" },
  empty: { padding: 24, textAlign: "center", color: MUTED, fontSize: 14 },
  footer: { borderTop: `1px solid ${BORDER}`, marginTop: 40, padding: "20px 24px", background: "rgba(15,23,42,0.8)" },
  footerInner: { maxWidth: 1600, margin: "0 auto", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" as const, justifyContent: "center" },
  footerText: { color: MUTED, fontSize: 13 },
  footerLink: { color: VERDE, fontWeight: 700, textDecoration: "none" },
  footerSep: { color: BORDER, fontSize: 13 },
};