"use client";

import { useState } from "react";
import { useCrm } from "@/components/CrmProvider";
import { useToast } from "@/components/Toast";
import Topbar from "@/components/Topbar";
import Modal from "@/components/Modal";
import { Loading } from "../pulpit/page";
import { initials, formatMoney, formatDate } from "@/lib/format";

export default function KontaktyPage() {
  const crm = useCrm();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(undefined); // undefined=zamknięty, null=nowy, obj=edycja
  const [detail, setDetail] = useState(null);

  if (crm.loading) return <Loading title="Kontakty" />;

  let list = crm.contacts;
  const term = search.trim().toLowerCase();
  if (term) {
    list = list.filter((c) => {
      const comp = crm.findCompany(c.company_id);
      return (
        c.name.toLowerCase().includes(term) ||
        (c.email || "").toLowerCase().includes(term) ||
        (c.position || "").toLowerCase().includes(term) ||
        (comp && comp.name.toLowerCase().includes(term))
      );
    });
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    if (!confirm("Czy na pewno usunąć kontakt?")) return;
    await crm.remove("contacts", id);
    toast("Kontakt usunięty");
  }

  return (
    <>
      <Topbar title="Kontakty" actionLabel="+ Nowy kontakt" onAdd={() => setEditing(null)} search={search} onSearch={setSearch} />
      <div className="view-container">
        <div className="card">
          {list.length ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Imię i nazwisko</th><th>Firma</th><th>Stanowisko</th><th>E-mail</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const comp = crm.findCompany(c.company_id);
                  const badge = c.status === "klient" ? "green" : c.status === "lead" ? "blue" : "gray";
                  return (
                    <tr key={c.id} onClick={() => setDetail(c.id)}>
                      <td>
                        <div className="cell-name">
                          <div className="avatar">{initials(c.name)}</div>
                          <span className="cell-strong">{c.name}</span>
                        </div>
                      </td>
                      <td>{comp ? comp.name : "—"}</td>
                      <td>{c.position || "—"}</td>
                      <td>{c.email || "—"}</td>
                      <td><span className={`badge badge-${badge}`}>{c.status || "—"}</span></td>
                      <td>
                        <div className="row-actions">
                          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); setEditing(c); }} title="Edytuj">✎</button>
                          <button className="icon-btn danger" onClick={(e) => handleDelete(c.id, e)} title="Usuń">🗑</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="empty-state"><div className="empty-icon">○</div><h3>Brak kontaktów</h3><p>Dodaj pierwszy kontakt, aby rozpocząć.</p></div>
          )}
        </div>
      </div>

      {editing !== undefined && (
        <ContactForm contact={editing} onClose={() => setEditing(undefined)} />
      )}
      {detail && (
        <ContactDetail
          id={detail}
          onClose={() => setDetail(null)}
          onEdit={() => { const c = crm.findContact(detail); setDetail(null); setEditing(c); }}
        />
      )}
    </>
  );
}

function ContactForm({ contact, onClose }) {
  const crm = useCrm();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const values = {
      name: f.get("name").trim(),
      email: f.get("email").trim(),
      phone: f.get("phone").trim(),
      position: f.get("position").trim(),
      status: f.get("status"),
      company_id: f.get("company_id") || null,
    };
    setSaving(true);
    try {
      if (contact) await crm.update("contacts", contact.id, values);
      else await crm.create("contacts", values);
      toast(contact ? "Kontakt zaktualizowany" : "Kontakt dodany", "success");
      onClose();
    } catch (err) {
      toast("Błąd zapisu: " + err.message, "error");
      setSaving(false);
    }
  }

  return (
    <Modal title={contact ? "Edytuj kontakt" : "Nowy kontakt"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="field"><label>Imię i nazwisko *</label><input name="name" required defaultValue={contact?.name || ""} /></div>
        <div className="form-row">
          <div className="field"><label>E-mail</label><input name="email" type="email" defaultValue={contact?.email || ""} /></div>
          <div className="field"><label>Telefon</label><input name="phone" defaultValue={contact?.phone || ""} /></div>
        </div>
        <div className="form-row">
          <div className="field"><label>Stanowisko</label><input name="position" defaultValue={contact?.position || ""} /></div>
          <div className="field">
            <label>Status</label>
            <select name="status" defaultValue={contact?.status || "lead"}>
              <option value="lead">Lead</option>
              <option value="klient">Klient</option>
              <option value="nieaktywny">Nieaktywny</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label>Firma</label>
          <select name="company_id" defaultValue={contact?.company_id || ""}>
            <option value="">— brak —</option>
            {crm.companies.map((co) => <option key={co.id} value={co.id}>{co.name}</option>)}
          </select>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Anuluj</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Zapisywanie…" : "Zapisz"}</button>
        </div>
      </form>
    </Modal>
  );
}

function ContactDetail({ id, onClose, onEdit }) {
  const crm = useCrm();
  const c = crm.findContact(id);
  if (!c) return null;
  const comp = crm.findCompany(c.company_id);
  const deals = crm.deals.filter((d) => d.contact_id === id);
  const tasks = crm.tasks.filter((t) => t.contact_id === id);

  return (
    <Modal title={c.name} onClose={onClose}>
      <div className="detail-section">
        <h4>Dane kontaktowe</h4>
        <DetailRow label="E-mail" value={c.email} />
        <DetailRow label="Telefon" value={c.phone} />
        <DetailRow label="Stanowisko" value={c.position} />
        <DetailRow label="Firma" value={comp?.name} />
        <DetailRow label="Status" value={c.status} />
      </div>
      <div className="detail-section">
        <h4>Transakcje ({deals.length})</h4>
        {deals.length ? deals.map((d) => (
          <div className="detail-row" key={d.id}><span>{d.title}</span><span>{formatMoney(d.value)}</span></div>
        )) : <p style={{ color: "var(--text-tertiary)", fontSize: 14 }}>Brak transakcji</p>}
      </div>
      <div className="detail-section">
        <h4>Zadania ({tasks.length})</h4>
        {tasks.length ? tasks.map((t) => (
          <div className="detail-row" key={t.id}><span>{t.title}</span><span>{t.done ? "✓ wykonane" : formatDate(t.due)}</span></div>
        )) : <p style={{ color: "var(--text-tertiary)", fontSize: 14 }}>Brak zadań</p>}
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Zamknij</button>
        <button type="button" className="btn btn-primary" onClick={onEdit}>Edytuj</button>
      </div>
    </Modal>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="detail-row"><span className="label">{label}</span><span>{value || "—"}</span></div>
  );
}
