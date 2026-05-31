"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError("Nieprawidłowy e-mail lub hasło.");
      return;
    }
    router.push("/pulpit");
    router.refresh();
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-logo">A</div>
          <h1>Apliko CRM</h1>
          <p className="auth-subtitle">Twój prosty system do zarządzania relacjami z klientami</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Zaloguj się</h2>
          <div className="field">
            <label>E-mail</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jan@firma.pl"
              required
            />
          </div>
          <div className="field">
            <label>Hasło</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <div className="auth-error">{error}</div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Logowanie…" : "Zaloguj się"}
          </button>
          <p className="auth-switch">
            Nie masz konta? <Link href="/rejestracja">Zarejestruj się</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
