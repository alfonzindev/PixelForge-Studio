import React, { useState } from 'react';
import { Briefcase, Clock, MessageSquarePlus, Search } from 'lucide-react';
import { useAdmin } from '../../app/AdminContext';
import { hasPermission } from '../../services/permissions';
import { formatDate, formatDateTime } from '../../utils/format';

export function CustomersPage() {
  const { admin, users, addUserNote } = useAdmin();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(users[0]?.id ?? '');
  const [noteText, setNoteText] = useState('');

  const canEditNotes = hasPermission(admin?.role, 'customers:edit_notes');

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.company ?? '').toLowerCase().includes(q)
    );
  });

  const activeCustomer = users.find((u) => u.id === selectedId) ?? filtered[0] ?? null;

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCustomer || !noteText.trim()) return;
    addUserNote(activeCustomer.id, noteText);
    setNoteText('');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">RELACIÓN CON CLIENTES (CRM)</div>
          <h1>Gestión de clientes</h1>
          <p>Ficha completa de cada cliente con datos de cuenta, plan, actividad e historial administrativo.</p>
        </div>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '0.9fr 1.3fr' }}>
        <section className="panel">
          <div className="toolbar">
            <div className="search-input" style={{ width: '100%' }}>
              <Search size={15} />
              <input
                placeholder="Buscar cliente…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filtered.map((c) => {
              const selected = activeCustomer?.id === c.id;
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: `1px solid ${selected ? 'var(--accent-indigo)' : 'var(--border-subtle)'}`,
                    background: selected ? 'var(--accent-indigo-soft)' : 'var(--bg-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 13, color: 'var(--text-primary)' }}>
                      {c.name}
                    </b>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {c.company || c.email}
                    </span>
                  </div>
                  <span className={`pill ${c.plan === 'enterprise' ? 'indigo' : c.plan === 'pro' ? 'sky' : ''}`}>
                    {c.plan.toUpperCase()}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel">
          {!activeCustomer ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              Selecciona un cliente para ver su ficha detallada.
            </p>
          ) : (
            <div>
              <div className="panel-heading">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="kpi-icon">
                    <Briefcase size={18} />
                  </span>
                  <div>
                    <h2>{activeCustomer.name}</h2>
                    <p>
                      {activeCustomer.company || 'Cuenta individual'} · {activeCustomer.email}
                    </p>
                  </div>
                </div>
                <span
                  className={`pill ${
                    activeCustomer.status === 'active'
                      ? 'emerald'
                      : activeCustomer.status === 'suspended'
                        ? 'danger'
                        : 'amber'
                  }`}
                >
                  {activeCustomer.status === 'active'
                    ? 'Activa'
                    : activeCustomer.status === 'suspended'
                      ? 'Suspendida'
                      : 'Desactivada'}
                </span>
              </div>

              <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="kpi-card">
                  <span className="kpi-head">Plan actual</span>
                  <strong className="kpi-value" style={{ fontSize: 18 }}>
                    {activeCustomer.plan.toUpperCase()}
                  </strong>
                  <span className="kpi-sub">{activeCustomer.country}</span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-head">Fecha de registro</span>
                  <strong className="kpi-value" style={{ fontSize: 18 }}>
                    {formatDate(activeCustomer.createdAt)}
                  </strong>
                  <span className="kpi-sub">Última visita: {formatDate(activeCustomer.lastActiveAt)}</span>
                </div>
                <div className="kpi-card">
                  <span className="kpi-head">Actividad</span>
                  <strong className="kpi-value" style={{ fontSize: 18 }}>
                    {activeCustomer.localSessionsCount}
                  </strong>
                  <span className="kpi-sub">Sesiones de uso</span>
                </div>
              </div>

              <h3 style={{ fontSize: 14, marginBottom: 10 }}>Notas administrativas</h3>
              <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <input
                  className="input"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Agregar nota interna sobre este cliente…"
                  disabled={!canEditNotes}
                />
                <button type="submit" className="btn btn-primary" disabled={!canEditNotes || !noteText.trim()}>
                  <MessageSquarePlus size={15} /> Guardar
                </button>
              </form>

              {activeCustomer.notes.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 18 }}>
                  Sin notas registradas aún.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 18 }}>
                  {activeCustomer.notes.map((n, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 8,
                        background: 'var(--bg-subtle)',
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {n}
                    </div>
                  ))}
                </div>
              )}

              <h3 style={{ fontSize: 14, marginBottom: 10 }}>Historial administrativo</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activeCustomer.adminHistory.map((h) => (
                  <div
                    key={h.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={14} color="var(--accent-indigo)" />
                      <b>{h.action}</b>
                      <span style={{ color: 'var(--text-muted)' }}>({h.actor})</span>
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>{formatDateTime(h.date)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
