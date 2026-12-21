import { FormEvent, useState } from "react";
import { api, setToken } from "../api";
import type { User } from "../types";

type Props = { onLogin: (user: User) => void };

export function LoginPage({ onLogin }: Props) {
  const [email, setEmail] = useState("ana@example.test");
  const [password, setPassword] = useState("AnaDemo77!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await api<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setToken(result.token);
      onLogin(result.user);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo iniciar sesión.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <h1>Finanzas familiares</h1>
        <p>Entorno QA · Datos ficticios</p>
        <label>Correo</label>
        <input value={email} onChange={e => setEmail(e.target.value)} type="email" />
        <label>Contraseña</label>
        <input value={password} onChange={e => setPassword(e.target.value)} type="password" />
        {error && <div className="error">{error}</div>}
        <button disabled={loading}>{loading ? "Entrando…" : "Entrar"}</button>
      </form>
    </main>
  );
}
