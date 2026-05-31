export const STAGES = [
  { id: "new", name: "Nowe", color: "gray" },
  { id: "qualified", name: "Zakwalifikowane", color: "blue" },
  { id: "proposal", name: "Oferta", color: "orange" },
  { id: "negotiation", name: "Negocjacje", color: "purple" },
  { id: "won", name: "Wygrane", color: "green" },
  { id: "lost", name: "Przegrane", color: "red" },
];

export function initials(name) {
  if (!name) return "?";
  const parts = String(name).trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

export function formatMoney(value) {
  const n = Number(value) || 0;
  return n.toLocaleString("pl-PL", {
    style: "currency",
    currency: "PLN",
    maximumFractionDigits: 0,
  });
}

export function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  return d.toLocaleDateString("pl-PL", { day: "numeric", month: "short", year: "numeric" });
}

export function isOverdue(iso) {
  if (!iso) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(iso) < today;
}
