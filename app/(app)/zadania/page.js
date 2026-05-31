"use client";

import { useState } from "react";
import { useCrm } from "@/components/CrmProvider";
import { useToast } from "@/components/Toast";
import Topbar from "@/components/Topbar";
import Modal from "@/components/Modal";
import { Loading } from "../pulpit/page";
import { formatDate, isOverdue } from "@/lib/format";

const FILTERS = [
  ["all", "Wszystkie"],
  ["open", "Do zrobienia"],
  ["overdue", "Po terminie"],
  ["done", "Wykonane"],
];

export default function ZadaniaPage() {
  const crm = useCrm();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(undefined);

  if (crm.loading) return <Loading title="Zadania" />;

  let list = [...crm.tasks];
  if (filter === "open") list = list.filter((t) => !t.done);
  else if (filter === "done") list = list.filter((t) => t.done);
  else if (filter === "overdue") list = list.filter((t) => !t.done && isOverdue(t.due));
  const term = search.trim().toLowerCase();
  if (term) list = list.filter((t) => t.title.toLowerCase().includes(term));
  list.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return new Date(a.due || 0) - new Date(b.due || 0);
  });

  async function toggle(t) {
    await crm.update("tasks", t.id, { done: !t.done });
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    await crm.remove("tasks", id);
    toast("Zadanie usunięte");
  }

  return (
    <>
      <Topbar title="Zadania" actionLabel="+ Nowe zadanie" onAdd={() => setEditing(null)} search={search} onSearch={setSearch} />
      <div className="view-container">
        <div className="section-bar">
          <div className="filter-tabs">
            {FILTERS.map(([k, l]) => (
              <button key={k} className={"filter-tab" + (filter === k ? " active" : "")} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="card">
          {list.length ? (
            <div className="task-list">
              {list.map((t) => {
                const contact = crm.findContact(t.contact_id);
                const od = !t.done && isOverdue(t.due);
                return (
                  <div className={"task-item" + (t.done ? " completed" : "")} key={t.id}>
                    <div className={"task-check" + (t.done ? " done" : "")} onClick={() => toggle(t)}>{t.done ? "✓" : ""}</div>
                    <div className="task-body" style={{ cursor: "pointer" }} onClick={() => setEditing(t)}>
                      <div className="task-title">{t.title}</div>
                      <div className={"task-meta" + (od ? " overdue" : "")}>
                        {formatDate(t.due)}{contact ? " · " + contact.name : ""}
                      </div>
                    </div>
                    <button className="icon-btn danger" onClick={(e) => handleDelete(t.id, e)} title="Usuń">🗑</button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state"><div className="empty-icon">✓</div><h3>Brak zadań</h3><p>Dodaj zadanie, aby zaplanować pracę.</p></div>
          )}
        </div>
      </div>

      {editing !== undefined && <TaskForm task={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}

function TaskForm({ task, onClose }) {
  const crm = useCrm();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const dueVal = task?.due ? String(task.due).slice(0, 10) : "";

  async function handleSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const values = {
      title: f.get("title").trim(),
      due: f.get("due") || null,
      contact_id: f.get("contact_id") || null,
    };
    setSaving(true);
    try {
      if (task) await crm.update("tasks", task.id, values);
      else await crm.create("tasks", { ...values, done: false });
      toast(task ? "Zadanie zaktualizowane" : "Zadanie dodane", "success");
      onClose();
    } catch (err) {
      toast("Błąd zapisu: " + err.message, "error");
      setSaving(false);
    }
  }

  return (
    <Modal title={task ? "Edytuj zadanie" : "Nowe zadanie"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="field"><label>Treść zadania *</label><input name="title" required defaultValue={task?.title || ""} /></div>
        <div className="form-row">
          <div className="field"><label>Termin</label><input name="due" type="date" defaultValue={dueVal} /></div>
          <div className="field">
            <label>Powiązany kontakt</label>
            <select name="contact_id" defaultValue={task?.contact_id || ""}>
              <option value="">— brak —</option>
              {crm.contacts.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            </select>
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Anuluj</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Zapisywanie…" : "Zapisz"}</button>
        </div>
      </form>
    </Modal>
  );
}
