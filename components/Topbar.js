"use client";

export default function Topbar({ title, actionLabel, onAdd, search, onSearch }) {
  return (
    <header className="topbar">
      <h1>{title}</h1>
      <div className="topbar-actions">
        {onSearch && (
          <input
            type="search"
            className="search-input"
            placeholder="Szukaj…"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        )}
        {onAdd && (
          <button className="btn btn-primary" onClick={onAdd}>
            {actionLabel}
          </button>
        )}
      </div>
    </header>
  );
}
