"use client";

import { useState } from "react";
import { useCrm } from "@/components/CrmProvider";
import { useToast } from "@/components/Toast";
import Topbar from "@/components/Topbar";
import Modal from "@/components/Modal";
import { Loading } from "../pulpit/page";
import { STAGES, formatMoney, formatDate } from "@/lib/format";

export default function TransakcjePage() {
  const crm = useCrm();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(undefined);
  const [dragOver, setDragOver] = useState(null);

  if (crm.loading) return <Loading title="Transakcje" />;

  let deals = crm.deals;
  const term = search.trim().toLowerCase();
  if (term) {
    deals = deals.filter((d) => {
      const comp = crm.findCompany(d.company_id);
      return d.title.toLowerCase().includes(term) || (comp && comp.name.toLowerCase().includes(term));
    });
  }

  async function onDrop(e, stage) {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData("text/plain");
    const deal = crm.deals.find((d) => d.id === id);
    if (deal && deal.stage !== stage) {
      await crm.update("deals", id, { stage });
      toast("Przeniesiono do: " + STAGES.find((s) => s.id === stage).name, "success");
    }
  }

  return (
    <>
      <Topbar title="Transakcje" actionLabel="+ Nowa transakcja" onAdd={() => setEditing(null)} search={search} onSearch={setSearch} />
      <div className="view-container">
        <div className="pipeline">
          {STAGES.map((s) => {
            const list = deals.filter((d) => d.stage === s.id);
            const sum = list.reduce((t, d) => t + Number(d.value || 0), 0);
            return (
              <div
                key={s.id}
                className={"pipeline-col" + (dragOver === s.id ? " drag-over" : "")}
                onDragOver={(e) => { e.preventDefault(); setDragOver(s.id); }}
                onDragLeave={() => setDragOver((c) => (c === s.id ? null : c))}
                onDrop={(e) => onDrop(e, s.id)}
              >
                <div className="pipeline-col-head">
                  <span><span className={`badge badge-${s.color}`}>{s.name}</span></span>
                  <span className="count">{list.length}</span>
                </div>
                <div className="pipeline-col-sum">{formatMoney(sum)}</div>
                <div className="pipeline-cards">
                  {list.map((d) => {
                    const comp = crm.findCompany(d.company_id);
                    return (
                      <div
                        key={d.id}
                        className="deal-card"
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", d.id)}
                        onClick={() => setEditing(d)}
                      >
                        <div className="deal-title">{d.title}</div>
                        <div className="deal-company">{comp ? comp.name : "—"}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span className="deal-value">{formatMoney(d.value)}</span>
                          <span style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{formatDate(d.close_date)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {editing !== undefined && <DealForm deal={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}

function DealForm({ deal, onClose }) {
  const crm = useCrm();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const closeVal = deal?.close_date ? String(deal.close_date).slice(0, 10) : "";

  async function handleSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const values = {
      title: f.get("title").trim(),
      value: Number(f.get("value")) || 0,
      stage: f.get("stage"),
      company_id: f.get("company_id") || null,
      contact_id: f.get("contact_id") || null,
      close_date: f.get("close_date") || null,
    };
    setSaving(true);
    try {
      if (deal) await crm.update("deals", deal.id, values);
      else await crm.create("deals", values);
      toast(deal ? "Transakcja zaktualizowana" : "Transakcja dodana", "success");
      onClose();
    } catch (err) {
      toast("Błąd zapisu: " + err.message, "error");
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Usunąć transakcję „${deal.title}”?`)) return;
    await crm.remove("deals", deal.id);
    toast("Transakcja usunięta");
    onClose();
  }

  return (
    <Modal title={deal ? "Edytuj transakcję" : "Nowa transakcja"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="field"><label>Nazwa transakcji *</label><input name="title" required defaultValue={deal?.title || ""} /></div>
        <div className="form-row">
          <div className="field"><label>Wartość (PLN)</label><input name="value" type="number" min="0" step="any" defaultValue={deal?.value ?? ""} /></div>
          <div className="field">
            <label>Etap</label>
            <select name="stage" defaultValue={deal?.stage || "new"}>
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label>Firma</label>
            <select name="company_id" defaultValue={deal?.company_id || ""}>
              <option value="">— brak —</option>
              {crm.companies.map((co) => <option key={co.id} value={co.id}>{co.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Kontakt</label>
            <select name="contact_id" defaultValue={deal?.contact_id || ""}>
              <option value="">— brak —</option>
              {crm.contacts.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            </select>
          </div>
        </div>
        <div className="field"><label>Przewidywana data zamknięcia</label><input name="close_date" type="date" defaultValue={closeVal} /></div>
        <div className="modal-actions">
          {deal && <button type="button" className="btn btn-danger" style={{ marginRight: "auto" }} onClick={handleDelete}>Usuń</button>}
          <button type="button" className="btn btn-secondary" onClick={onClose}>Anuluj</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Zapisywanie…" : "Zapisz"}</button>
        </div>
      </form>
    </Modal>
  );
}
