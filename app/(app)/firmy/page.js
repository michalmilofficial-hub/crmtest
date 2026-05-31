"use client";

import { useState } from "react";
import { useCrm } from "@/components/CrmProvider";
import { useToast } from "@/components/Toast";
import Topbar from "@/components/Topbar";
import Modal from "@/components/Modal";
import { Loading } from "../pulpit/page";
import { initials, formatMoney } from "@/lib/format";

const SIZES = ["1-10", "10-50", "50-200", "200-500", "500+"];

export default function FirmyPage() {
  const crm = useCrm();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(undefined);
  const [detail, setDetail] = useState(null);

  if (crm.loading) return <Loading title="Firmy" />;

  let list = crm.companies;
  const term = search.trim().toLowerCase();
  if (term) {
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.industry || "").toLowerCase().includes(term) ||
        (c.city || "").toLowerCase().includes(term)
    );
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    if (!confirm("Czy na pewno usunąć firmę?")) return;
    await crm.remove("companies", id);
    toast("Firma usunięta");
  }

  return (
    <>
      <Topbar title="Firmy" actionLabel="+ Nowa firma" onAdd={() => setEditing(null)} search={search} onSearch={setSearch} />
      <div className="view-container">
        <div className="card">
          {list.length ? (
            <table className="table">
              <thead>
                <tr><th>Nazwa</th><th>Branża</th><th>Miasto</th><th>Kontakty</th><th>Wielkość</th><th></th></tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const contacts = crm.contacts.filter((k) => k.company_id === c.id).length;
                  return (
                    <tr key={c.id} onClick={() => setDetail(c.id)}>
                      <td>
                        <div className="cell-name">
                          <div className="avatar" style={{ background: "linear-gradient(135deg,var(--teal),var(--accent))" }}>{initials(c.name)}</div>
                          <span className="cell-strong">{c.name}</span>
                        </div>
                      </td>
                      <td>{c.industry || "—"}</td>
                      <td>{c.city || "—"}</td>
                      <td>{contacts}</td>
                      <td>{c.size || "—"}</td>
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
            <div className="empty-state"><div className="empty-icon">▢</div><h3>Brak firm</h3><p>Dodaj pierwszą firmę.</p></div>
          )}
        </div>
      </div>

      {editing !== undefined && <CompanyForm company={editing} onClose={() => setEditing(undefined)} />}
      {detail && (
        <CompanyDetail id={detail} onClose={() => setDetail(null)} onEdit={() => { const c = crm.findCompany(detail); setDetail(null); setEditing(c); }} />
      )}
    </>
  );
}

function CompanyForm({ company, onClose }) {
  const crm = useCrm();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const values = {
      name: f.get("name").trim(),
      industry: f.get("industry").trim(),
      city: f.get("city").trim(),
      website: f.get("website").trim(),
      phone: f.get("phone").trim(),
      size: f.get("size"),
    };
    setSaving(true);
    try {
      if (company) await crm.update("companies", company.id, values);
      else await crm.create("companies", values);
      toast(company ? "Firma zaktualizowana" : "Firma dodana", "success");
      onClose();
    } catch (err) {
      toast("Błąd zapisu: " + err.message, "error");
      setSaving(false);
    }
  }

  return (
    <Modal title={company ? "Edytuj firmę" : "Nowa firma"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="field"><label>Nazwa firmy *</label><input name="name" required defaultValue={company?.name || ""} /></div>
        <div className="form-row">
          <div className="field"><label>Branża</label><input name="industry" defaultValue={company?.industry || ""} /></div>
          <div className="field"><label>Miasto</label><input name="city" defaultValue={company?.city || ""} /></div>
        </div>
        <div className="form-row">
          <div className="field"><label>Strona www</label><input name="website" defaultValue={company?.website || ""} /></div>
          <div className="field"><label>Telefon</label><input name="phone" defaultValue={company?.phone || ""} /></div>
        </div>
        <div className="field">
          <label>Wielkość (liczba pracowników)</label>
          <select name="size" defaultValue={company?.size || SIZES[0]}>
            {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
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

function CompanyDetail({ id, onClose, onEdit }) {
  const crm = useCrm();
  const c = crm.findCompany(id);
  if (!c) return null;
  const contacts = crm.contacts.filter((k) => k.company_id === id);
  const deals = crm.deals.filter((d) => d.company_id === id);

  return (
    <Modal title={c.name} onClose={onClose}>
      <div className="detail-section">
        <h4>Informacje</h4>
        <Row label="Branża" value={c.industry} />
        <Row label="Miasto" value={c.city} />
        <Row label="Strona www" value={c.website} />
        <Row label="Telefon" value={c.phone} />
        <Row label="Wielkość" value={c.size} />
      </div>
      <div className="detail-section">
        <h4>Kontakty ({contacts.length})</h4>
        {contacts.length ? contacts.map((k) => (
          <div className="detail-row" key={k.id}><span>{k.name}</span><span>{k.position || ""}</span></div>
        )) : <p style={{ color: "var(--text-tertiary)", fontSize: 14 }}>Brak kontaktów</p>}
      </div>
      <div className="detail-section">
        <h4>Transakcje ({deals.length})</h4>
        {deals.length ? deals.map((d) => (
          <div className="detail-row" key={d.id}><span>{d.title}</span><span>{formatMoney(d.value)}</span></div>
        )) : <p style={{ color: "var(--text-tertiary)", fontSize: 14 }}>Brak transakcji</p>}
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Zamknij</button>
        <button type="button" className="btn btn-primary" onClick={onEdit}>Edytuj</button>
      </div>
    </Modal>
  );
}

function Row({ label, value }) {
  return <div className="detail-row"><span className="label">{label}</span><span>{value || "—"}</span></div>;
}
