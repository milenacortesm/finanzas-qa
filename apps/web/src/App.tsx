import { useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";
import { LoginPage } from "./pages/LoginPage";
import { PortalPage } from "./pages/PortalPage";
import type { User } from "./types";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api<User>("/auth/me")
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <div className="loading">Cargando…</div>;
  if (!user) return <LoginPage onLogin={setUser} />;
  return <PortalPage user={user} onLogout={() => setUser(null)} />;
}
