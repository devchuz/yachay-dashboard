import { SignIn } from "@clerk/react-router";
import { useEffect, useState, type CSSProperties } from "react";

export default function SignInPage() {
  const esMovil = useEsMovil();

  return (
    <main style={S.page}>
      <div
        style={{
          ...S.grid,
          gridTemplateColumns: esMovil ? "1fr" : "0.95fr 1.05fr",
          maxWidth: esMovil ? 520 : 1080,
        }}
      >
        {/* Panel izquierdo institucional */}
        <aside
          style={{
            ...S.info,
            minHeight: esMovil ? 340 : 640,
            padding: esMovil ? "30px 24px" : "50px 42px",
          }}
        >
          <div style={S.logoBig}>
            <span style={S.logoText}>UNCP</span>
          </div>

          <p style={S.infoLabel}>
            Dirección de Proyección Social y Extensión Cultural
          </p>

          <h1 style={{ ...S.infoTitle, fontSize: esMovil ? 30 : 36 }}>
            Plataforma Yachay
          </h1>

          <p style={{ ...S.infoDesc, fontSize: esMovil ? 16 : 17 }}>
            Plataforma institucional para registrar, revisar y dar seguimiento a
            las solicitudes de proyección social y extensión cultural de la UNCP.
          </p>

          {!esMovil && (
            <>
              <div style={S.infoCard}>
                <h2 style={S.cardTitle}>Gestión institucional</h2>

                <div style={S.item}>
                  <span style={S.check}>✓</span>
                  <span>Revisar solicitudes recibidas.</span>
                </div>

                <div style={S.item}>
                  <span style={S.check}>✓</span>
                  <span>Derivar casos a las facultades correspondientes.</span>
                </div>

                <div style={S.item}>
                  <span style={S.check}>✓</span>
                  <span>Dar seguimiento al estado de atención.</span>
                </div>
              </div>

              <div style={S.noticeBox}>
                <strong>Acceso interno</strong>
                <span>
                  Plataforma exclusiva para personal autorizado de la Universidad
                  Nacional del Centro del Perú.
                </span>
              </div>
            </>
          )}

          <div style={S.contactBox}>
            <div style={S.contactRow}>
              <span style={S.contactIcon}>📍</span>
              <span>Av. Mariscal Castilla N° 3909, El Tambo – Huancayo</span>
            </div>

            <div style={S.contactRow}>
              <span style={S.contactIcon}>🌐</span>
              <a
                href="https://uncp.edu.pe"
                target="_blank"
                rel="noreferrer"
                style={S.contactLink}
              >
                uncp.edu.pe
              </a>
            </div>
          </div>
        </aside>

        {/* Panel derecho login */}
        <section
          style={{
            ...S.formPanel,
            padding: esMovil ? "30px 22px" : "46px 46px",
          }}
        >
          <div style={S.loginHeader}>
            <div style={S.logoSmall}>UNCP</div>

            <h2 style={{ ...S.title, fontSize: esMovil ? 26 : 30 }}>
              Acceso institucional
            </h2>

            <p style={S.sub}>
              Ingresa con tu cuenta autorizada para gestionar solicitudes.
            </p>
          </div>

          <div style={S.clerkBox}>
            <SignIn
              routing="path"
              path="/sign-in"
              signUpUrl="/sign-up"
              fallbackRedirectUrl="/dashboard"
              appearance={{
                variables: {
                  colorPrimary: "#15803d",
                  colorBackground: "#111827",
                  colorInputBackground: "#1f2937",
                  colorInputText: "#f8fafc",
                  borderRadius: "12px",
                  fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
                },
                elements: {
                  rootBox: {
                    width: "100%",
                  },
                  card: {
                    width: "100%",
                    maxWidth: "100%",
                    backgroundColor: "rgba(17,24,39,0.96)",
                    border: "1px solid #334155",
                    boxShadow: "0 16px 36px rgba(0,0,0,0.24)",
                    borderRadius: "18px",
                    padding: esMovil ? "22px" : "26px",
                  },
                  headerTitle: {
                    color: "#f8fafc",
                    fontSize: "21px",
                    fontWeight: "850",
                  },
                  headerSubtitle: {
                    color: "#94a3b8",
                    fontSize: "15px",
                  },
                  socialButtonsBlockButton: {
                    height: "50px",
                    backgroundColor: "#1f2937",
                    border: "1px solid #334155",
                    color: "#f8fafc",
                    fontSize: "15px",
                    fontWeight: "700",
                  },
                  socialButtonsBlockButtonText: {
                    color: "#f8fafc",
                    fontSize: "15px",
                    fontWeight: "700",
                  },
                  dividerLine: {
                    backgroundColor: "#334155",
                  },
                  dividerText: {
                    color: "#94a3b8",
                  },
                  formFieldLabel: {
                    color: "#e5e7eb",
                    fontSize: "15px",
                    fontWeight: "700",
                  },
                  formFieldInput: {
                    height: "50px",
                    backgroundColor: "#1f2937",
                    border: "1px solid #334155",
                    color: "#f8fafc",
                    fontSize: "16px",
                    borderRadius: "10px",
                  },
                  formFieldInputShowPasswordButton: {
                    color: "#94a3b8",
                  },
                  formButtonPrimary: {
                    height: "50px",
                    backgroundColor: "#15803d",
                    color: "#ffffff",
                    fontSize: "16px",
                    fontWeight: "800",
                    borderRadius: "10px",
                    boxShadow: "0 10px 24px rgba(21,128,61,0.25)",
                  },
                  footer: {
                    backgroundColor: "rgba(17,24,39,0.96)",
                    borderTop: "1px solid #334155",
                  },
                  footerActionText: {
                    color: "#94a3b8",
                    fontSize: "14px",
                  },
                  footerActionLink: {
                    color: "#86efac",
                    fontSize: "14px",
                    fontWeight: "800",
                  },
                  identityPreviewText: {
                    color: "#e5e7eb",
                  },
                  identityPreviewEditButton: {
                    color: "#86efac",
                  },
                },
              }}
            />
          </div>

          <div style={S.helpBox}>
            <strong>¿Necesitas ayuda?</strong>
            <span>
              Verifica que estés usando el correo autorizado por la institución.
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}

function useEsMovil(): boolean {
  const [esMovil, setEsMovil] = useState(false);

  useEffect(() => {
    const check = () => setEsMovil(window.innerWidth < 820);
    check();

    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return esMovil;
}

const S: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background:
      "radial-gradient(circle at top left, rgba(34,197,94,0.12), transparent 30%), #0f172a",
    padding: 24,
    fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
    color: "#e5e7eb",
  },

  grid: {
    width: "100%",
    display: "grid",
    borderRadius: 22,
    overflow: "hidden",
    border: "1px solid #334155",
    background: "#111827",
    boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
  },

  info: {
    backgroundImage:
      "linear-gradient(160deg, rgba(5,46,22,0.97) 0%, rgba(20,83,45,0.93) 48%, rgba(21,128,61,0.86) 100%), url('/images/uncp-campus.jpg')",
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    display: "flex",
    flexDirection: "column",
    gap: 18,
  },

  logoBig: {
    width: 72,
    height: 72,
    borderRadius: 18,
    background: "linear-gradient(135deg, #15803d, #22c55e)",
    display: "grid",
    placeItems: "center",
    boxShadow: "0 12px 30px rgba(34,197,94,0.25)",
    border: "1px solid rgba(255,255,255,0.18)",
  },

  logoText: {
    color: "#ffffff",
    fontWeight: 900,
    fontSize: 20,
    letterSpacing: 1,
  },

  infoLabel: {
    margin: "8px 0 0",
    color: "#bbf7d0",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1.1,
    fontWeight: 800,
    lineHeight: 1.5,
  },

  infoTitle: {
    margin: 0,
    color: "#f8fafc",
    fontWeight: 900,
    lineHeight: 1.05,
    textShadow: "0 2px 18px rgba(0,0,0,0.35)",
  },

  infoDesc: {
    margin: 0,
    color: "#dcfce7",
    lineHeight: 1.65,
    maxWidth: 430,
    textShadow: "0 2px 14px rgba(0,0,0,0.35)",
  },

  infoCard: {
    marginTop: 8,
    background: "rgba(17,24,39,0.52)",
    border: "1px solid rgba(187,247,208,0.22)",
    borderRadius: 18,
    padding: 20,
    display: "flex",
    flexDirection: "column",
    gap: 12,
    backdropFilter: "blur(6px)",
  },

  cardTitle: {
    margin: "0 0 4px",
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: 850,
  },

  item: {
    display: "flex",
    alignItems: "flex-start",
    gap: 10,
    color: "#e5e7eb",
    fontSize: 15,
    lineHeight: 1.45,
  },

  check: {
    width: 22,
    height: 22,
    borderRadius: 999,
    background: "rgba(34,197,94,0.18)",
    color: "#86efac",
    display: "grid",
    placeItems: "center",
    fontSize: 13,
    fontWeight: 900,
    flexShrink: 0,
  },

  noticeBox: {
    background: "rgba(96,165,250,0.12)",
    border: "1px solid rgba(96,165,250,0.55)",
    color: "#bfdbfe",
    borderRadius: 14,
    padding: "14px 16px",
    display: "flex",
    flexDirection: "column",
    gap: 5,
    fontSize: 14,
    lineHeight: 1.45,
    backdropFilter: "blur(6px)",
  },

  contactBox: {
    marginTop: "auto",
    display: "flex",
    flexDirection: "column",
    gap: 10,
    paddingTop: 18,
    borderTop: "1px solid rgba(187,247,208,0.2)",
  },

  contactRow: {
    display: "flex",
    gap: 10,
    alignItems: "flex-start",
    color: "#cbd5e1",
    fontSize: 14,
    lineHeight: 1.5,
    textShadow: "0 2px 10px rgba(0,0,0,0.45)",
  },

  contactIcon: {
    flexShrink: 0,
  },

  contactLink: {
    color: "#86efac",
    fontWeight: 800,
    textDecoration: "underline",
  },

  formPanel: {
    background:
      "radial-gradient(circle at top, rgba(34,197,94,0.08), transparent 35%), #0f172a",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    gap: 14,
  },

  loginHeader: {
    width: "100%",
    maxWidth: 430,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    gap: 10,
  },

  logoSmall: {
    width: 56,
    height: 56,
    borderRadius: 14,
    background: "linear-gradient(135deg, #15803d, #22c55e)",
    color: "#ffffff",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
    fontSize: 15,
    boxShadow: "0 12px 30px rgba(34,197,94,0.25)",
  },

  title: {
    margin: "8px 0 0",
    color: "#f8fafc",
    fontWeight: 900,
    textAlign: "center",
    lineHeight: 1.15,
  },

  sub: {
    margin: 0,
    color: "#94a3b8",
    textAlign: "center",
    fontSize: 16,
    lineHeight: 1.45,
    maxWidth: 410,
  },

  clerkBox: {
    width: "100%",
    maxWidth: 420,
    marginTop: 4,
  },

  helpBox: {
    width: "100%",
    maxWidth: 420,
    background: "rgba(96,165,250,0.10)",
    border: "1px solid rgba(96,165,250,0.45)",
    color: "#bfdbfe",
    borderRadius: 14,
    padding: "12px 15px",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    fontSize: 13,
    lineHeight: 1.45,
    boxSizing: "border-box",
  },
};