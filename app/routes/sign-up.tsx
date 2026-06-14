import { SignUp } from "@clerk/react-router";
import type { CSSProperties } from "react";

export default function SignUpPage() {
  return (
    <main style={S.page}>
      <div style={S.grid}>
        {/* Panel izquierdo — info institucional */}
        <aside style={S.info}>
          <div style={S.logoBig}>
            <span style={S.logoText}>UNCP</span>
          </div>
          <p style={S.infoLabel}>Dirección de Proyección Social y Extensión Cultural</p>
          <h2 style={S.infoTitle}>Plataforma Yachay</h2>
          <p style={S.infoDesc}>
            Sistema de gestión de solicitudes de proyección social de la
            Universidad Nacional del Centro del Perú.
          </p>

          <div style={S.divider} />

          <div style={S.objectivesBlock}>
            <p style={S.objectivesLabel}>Objetivos</p>
            <ul style={S.objectivesList}>
              <li style={S.objectivesItem}>
                Fortalecer la Responsabilidad Social y Proyección Social en la comunidad universitaria.
              </li>
              <li style={S.objectivesItem}>
                Contribuir al desarrollo regional de Junín con pensamiento crítico e innovación.
              </li>
              <li style={S.objectivesItem}>
                Fortalecer la identidad cultural entre los estudiantes de la UNCP.
              </li>
            </ul>
          </div>

          <div style={S.divider} />

          <div style={S.statsRow}>
            <div style={S.stat}>
              <span style={S.statNum}>18</span>
              <span style={S.statLabel}>Facultades</span>
            </div>
            <div style={S.statDivider} />
            <div style={S.stat}>
              <span style={S.statNum}>1959</span>
              <span style={S.statLabel}>Fundada</span>
            </div>
            <div style={S.statDivider} />
            <div style={S.stat}>
              <span style={S.statNum}>HYO</span>
              <span style={S.statLabel}>Huancayo</span>
            </div>
          </div>

          <div style={S.divider} />

          <div style={S.contactRow}>
            <span style={S.contactIcon}>📍</span>
            <span style={S.contactText}>Av. Mariscal Castilla N° 3909, El Tambo – Huancayo</span>
          </div>
          <div style={S.contactRow}>
            <span style={S.contactIcon}>🌐</span>
            <a href="https://uncp.edu.pe" target="_blank" rel="noreferrer" style={S.contactLink}>
              uncp.edu.pe
            </a>
          </div>

          <p style={S.footerNote}>
            Solo personal de la UNCP puede registrarse en esta plataforma.
          </p>
        </aside>

        {/* Panel derecho — formulario Clerk */}
        <section style={S.formPanel}>
          <div style={S.logoSmall}>UNCP</div>
          <h1 style={S.title}>Crear acceso</h1>
          <p style={S.sub}>
            Registro de usuarios para la plataforma Yachay.
          </p>
          <SignUp
            routing="path"
            path="/sign-up"
            signInUrl="/sign-in"
            fallbackRedirectUrl="/dashboard"
          />
        </section>
      </div>
    </main>
  );
}

const S: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background:
      "radial-gradient(circle at top left, rgba(34,197,94,0.12), transparent 40%), #0f172a",
    padding: 24,
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
  grid: {
    width: "100%",
    maxWidth: 900,
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 0,
    borderRadius: 20,
    overflow: "hidden",
    boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
  },
  // -- Panel izquierdo --
  info: {
    background: "linear-gradient(160deg, #14532d 0%, #15803d 60%, #166534 100%)",
    padding: "48px 36px",
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  logoBig: {
    width: 64,
    height: 64,
    borderRadius: 16,
    background: "rgba(255,255,255,0.15)",
    display: "grid",
    placeItems: "center",
    backdropFilter: "blur(4px)",
  },
  logoText: {
    color: "#fff",
    fontWeight: 900,
    fontSize: 18,
    letterSpacing: 1,
  },
  infoLabel: {
    margin: 0,
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontWeight: 600,
  },
  infoTitle: {
    margin: 0,
    color: "#fff",
    fontSize: 28,
    fontWeight: 900,
    lineHeight: 1.1,
  },
  infoDesc: {
    margin: 0,
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    lineHeight: 1.6,
  },
  divider: {
    height: 1,
    background: "rgba(255,255,255,0.2)",
    margin: "4px 0",
  },
  objectivesBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  objectivesLabel: {
    margin: 0,
    color: "rgba(255,255,255,0.6)",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 1,
    fontWeight: 700,
  },
  objectivesList: {
    margin: 0,
    paddingLeft: 18,
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  objectivesItem: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 13,
    lineHeight: 1.5,
  },
  statsRow: {
    display: "flex",
    alignItems: "center",
    gap: 0,
  },
  stat: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  statNum: {
    color: "#fff",
    fontSize: 22,
    fontWeight: 900,
  },
  statLabel: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  statDivider: {
    width: 1,
    height: 36,
    background: "rgba(255,255,255,0.2)",
  },
  contactRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: 8,
  },
  contactIcon: {
    fontSize: 14,
    flexShrink: 0,
    marginTop: 1,
  },
  contactText: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 12,
    lineHeight: 1.5,
  },
  contactLink: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    textDecoration: "underline",
  },
  footerNote: {
    margin: "auto 0 0",
    color: "rgba(255,255,255,0.45)",
    fontSize: 11,
    lineHeight: 1.5,
  },
  // -- Panel derecho --
  formPanel: {
    background: "#0f172a",
    padding: "48px 36px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 14,
  },
  logoSmall: {
    width: 48,
    height: 48,
    borderRadius: 12,
    background: "linear-gradient(135deg, #15803d, #22c55e)",
    color: "#fff",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
    fontSize: 14,
  },
  title: {
    margin: 0,
    color: "#f8fafc",
    fontSize: 24,
    fontWeight: 900,
    textAlign: "center" as const,
  },
  sub: {
    margin: 0,
    color: "#94a3b8",
    textAlign: "center" as const,
    fontSize: 14,
  },
};