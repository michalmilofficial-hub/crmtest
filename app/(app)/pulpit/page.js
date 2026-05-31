"use client";

import { useCrm } from "@/components/CrmProvider";
import Topbar from "@/components/Topbar";
import { STAGES, formatMoney, formatDate, isOverdue } from "@/lib/format";

export default function PulpitPage() {
  const crm = useCrm();
  if (crm.loading) return <Loading title="Pulpit" />;

  const { deals, contacts, companies, tasks } = crm;
  const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const openValue = openDeals.reduce((s, d) => s + Number(d.value || 0), 0);
  const wonValue = deals.filter((d) => d.stage === "won").reduce((s, d) => s + Number(d.value || 0), 0);
  const pendingTasks = tasks.filter((t) => !t.done);
  const overdueTasks = pendingTasks.filter((t) => isOverdue(t.due));

  const funnel = STAGES.filter((s) => s.id !== "lost").map((s) => {
    const list = deals.filter((d) => d.stage === s.id);
    return { ...s, count: list.length, value: list.reduce((sum, d) => sum + Number(d.value || 0), 0) };
  });
  const maxFunnel = Math.max(1, ...funnel.map((f) => f.value));
  const upcoming = [...pendingTasks].sort((a, b) => new Date(a.due || 0) - new Date(b.due || 0)).slice(0, 5);

  return (
    <>
      <Topbar title="Pulpit" />
      <div className="view-container">
        <div className="stats-grid">
          <StatCard label="Otwarte transakcje" value={openDeals.length} meta={`${formatMoney(openValue)} w toku`} />
          <StatCard label="Wygrana sprzedaż" value={formatMoney(wonValue)} meta="Zamknięte transakcje" up />
          <StatCard label="Kontakty" value={contacts.length} meta={`${companies.length} firm`} />
          <StatCard
            label="Zadania do zrobienia"
            value={pendingTasks.length}
            meta={overdueTasks.length ? `${overdueTasks.length} po terminie` : "Wszystko na czas"}
            up={overdueTasks.length === 0}
          />
        </div>

        <div className="two-col">
          <div className="card">
            <div className="card-header"><h3>Lejek sprzedaży</h3></div>
            <div style={{ padding: "18px 22px" }}>
              {funnel.map((f) => (
                <div key={f.id} style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}>
                    <span><span className={`badge badge-${f.color}`}>{f.name}</span> · {f.count}</span>
                    <span style={{ fontWeight: 600 }}>{formatMoney(f.value)}</span>
                  </div>
                  <div style={{ background: "var(--border-light)", borderRadius: 6, height: 8, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(f.value / maxFunnel) * 100}%`, background: "var(--accent)", borderRadius: 6 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3>Nadchodzące zadania</h3></div>
            <div className="task-list">
              {upcoming.length ? (
                upcoming.map((t) => {
                  const contact = crm.findContact(t.contact_id);
                  const od = isOverdue(t.due);
                  return (
                    <div className="task-item" key={t.id}>
                      <div className="task-body">
                        <div className="task-title">{t.title}</div>
                        <div className={"task-meta" + (od ? " overdue" : "")}>
                          {formatDate(t.due)}{contact ? " · " + contact.name : ""}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty-state"><div className="empty-icon">✓</div><p>Brak zaplanowanych zadań</p></div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function StatCard({ label, value, meta, up }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className={"stat-meta" + (up ? " up" : "")}>{meta}</div>
    </div>
  );
}

export function Loading({ title }) {
  return (
    <>
      <Topbar title={title} />
      <div className="view-container">
        <p style={{ color: "var(--text-secondary)" }}>Ładowanie…</p>
      </div>
    </>
  );
}
