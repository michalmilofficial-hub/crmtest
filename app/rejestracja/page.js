"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (password.length < 6) {
      setError("Hasło musi mieć co najmniej 6 znaków.");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo:
          (process.env.NEXT_PUBLIC_APP_URL || window.location.origin) + "/pulpit",
      },
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    // Gdy potwierdzanie e-maila jest WŁĄCZONE, sesji jeszcze nie ma
    if (!data.session) {
      setInfo("Konto utworzone. Sprawdź e-mail, aby potwierdzić rejestrację.");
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
          <p className="auth-subtitle">Załóż konto i zacznij zarządzać klientami</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Załóż konto</h2>
          <div className="field">
            <label>Imię i nazwisko</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jan Kowalski" required />
          </div>
          <div className="field">
            <label>E-mail</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jan@firma.pl" required />
          </div>
          <div className="field">
            <label>Hasło</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 6 znaków" required />
          </div>
          <div className="auth-error">{error}</div>
          {info && <div style={{ color: "var(--green)", fontSize: 13, marginBottom: 12 }}>{info}</div>}
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Tworzenie…" : "Utwórz konto"}
          </button>
          <p className="auth-switch">
            Masz już konto? <Link href="/login">Zaloguj się</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
