import LoginForm from "@/components/forms/login-form";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="auth-brand">
          <p className="eyebrow">AIPA</p>
          <h1>AI Pilot Assistance</h1>
          <p>
            Plataforma de apoio operacional e informacional para aviacao. Decision support para
            consulta contextual, organizacao e rastreabilidade de eventos.
          </p>
        </div>

        <div className="auth-card">
          <h2>Acesso ao Sistema</h2>
          <p className="muted">Ambiente local de demonstracao.</p>
          <LoginForm />
          <div className="login-hint">
            <p>
              <strong>Admin:</strong> admin@aipa.local / AipaDemo@2026
            </p>
            <p>
              <strong>Ops Analyst:</strong> ops@aipa.local / AipaDemo@2026
            </p>
            <p>
              <strong>Setup local rapido:</strong> npm.cmd run setup:local
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
