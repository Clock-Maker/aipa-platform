import { AuthProvider } from "@/components/auth/auth-context";
import LogoutButton from "@/components/layout/logout-button";
import Sidebar from "@/components/layout/sidebar";
import TopbarModuleNav from "@/components/layout/topbar-module-nav";
import type { SessionUser } from "@/lib/auth";
import { listPermissionsForRole } from "@/lib/authorization";

export default function AppShell({
  session,
  children,
}: {
  session: SessionUser;
  children: React.ReactNode;
}) {
  const permissions = listPermissionsForRole(session.role);

  return (
    <AuthProvider user={session} permissions={permissions}>
      <div className="app-shell">
        <Sidebar />
        <div className="app-main">
          <header className="topbar">
            <div>
              <p className="eyebrow">AIPA OPERATIONS</p>
              <h1>AI Pilot Assistance</h1>
              <p className="muted">
                Ferramenta de apoio operacional e informacional. Nao substitui julgamento tecnico da
                tripulacao.
              </p>
            </div>
            <div className="topbar-user">
              <div>
                <p className="topbar-user-name">{session.name}</p>
                <p className="muted small">{session.email}</p>
                <p className="muted small">Perfil: {session.role}</p>
              </div>
              <LogoutButton />
            </div>
          </header>

          <section className="decision-banner">
            <strong>Decision Support:</strong> recomendacoes e organizacao assistiva, sem controle
            autonomo de aeronave.
          </section>

          <TopbarModuleNav />

          <div className="content-area">{children}</div>
        </div>
      </div>
    </AuthProvider>
  );
}
