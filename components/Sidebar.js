"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";

const NAV = [
  { href: "/pulpit", label: "Pulpit", icon: "◧" },
  { href: "/kontakty", label: "Kontakty", icon: "○" },
  { href: "/firmy", label: "Firmy", icon: "▢" },
  { href: "/transakcje", label: "Transakcje", icon: "◈" },
  { href: "/zadania", label: "Zadania", icon: "✓" },
];

export default function Sidebar({ user }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const name = user?.user_metadata?.full_name || user?.email || "Użytkownik";

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logo">A</div>
        <span>Apliko CRM</span>
      </div>
      <nav className="sidebar-nav">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={"nav-item" + (pathname === item.href ? " active" : "")}
          >
            <span className="nav-icon">{item.icon}</span> {item.label}
          </Link>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="user-chip">
          <div className="avatar">{initials(name)}</div>
          <div className="user-meta">
            <span className="user-name">{name}</span>
            <span className="user-email">{user?.email}</span>
          </div>
        </div>
        <button className="btn btn-ghost btn-block" onClick={logout}>
          Wyloguj się
        </button>
      </div>
    </aside>
  );
}
