"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import FeedbackBanner from "@/components/ui/feedback-banner";
import type { ApiErrorPayload } from "@/lib/contracts";
import { apiErrorMessage, readJson } from "@/lib/http-client";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@aipa.local");
  const [password, setPassword] = useState("AipaDemo@2026");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail.includes("@")) {
      setError("Informe um email valido para continuar.");
      return;
    }

    if (password.length < 8) {
      setError("A senha deve ter ao menos 8 caracteres.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });

      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha de autenticacao. Verifique usuario e senha."));
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Nao foi possivel autenticar agora. Tente novamente em instantes.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="stack gap-12">
      <label className="field">
        <span>Email</span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@aipa.local"
          required
        />
      </label>

      <label className="field">
        <span>Senha</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="********"
          required
        />
      </label>

      <FeedbackBanner tone="error" message={error} />

      <button type="submit" className="button primary" disabled={loading}>
        {loading ? "Autenticando..." : "Entrar no AIPA"}
      </button>
    </form>
  );
}
