import React, { useState } from 'react';
import {
  Ban,
  Calendar,
  Check,
  Edit3,
  ExternalLink,
  Megaphone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAdmin } from '../../app/AdminContext';
import { hasPermission } from '../../services/permissions';
import type { AdCampaign, AdPlacement } from '../../types';

const PLACEMENT_LABELS: Record<AdPlacement, string> = {
  landing_banner: 'Página oficial — Franja destacada',
  dashboard_card: 'Optimizador — Tarjeta de Dashboard',
  workspace_sidebar: 'Optimizador — Espacio lateral',
};

const EMPTY_FORM = {
  title: '',
  description: '',
  imageUrl: '',
  targetUrl: '',
  placement: 'landing_banner' as AdPlacement,
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '2027-12-31',
  active: true,
};

export function AdvertisementsPage() {
  const { admin, ads, saveAd, toggleAd, deleteAd } = useAdmin();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState(EMPTY_FORM);

  const canManage = hasPermission(admin?.role, 'ads:manage');

  function openNew() {
    setEditingId(undefined);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(ad: AdCampaign) {
    setEditingId(ad.id);
    setForm({
      title: ad.title,
      description: ad.description,
      imageUrl: ad.imageUrl ?? '',
      targetUrl: ad.targetUrl ?? '',
      placement: ad.placement,
      startDate: ad.startDate,
      endDate: ad.endDate,
      active: ad.active,
    });
    setModalOpen(true);
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, imageUrl: String(reader.result) }));
    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    saveAd(
      {
        title: form.title.trim(),
        description: form.description.trim(),
        imageUrl: form.imageUrl || undefined,
        targetUrl: form.targetUrl.trim() || undefined,
        placement: form.placement,
        startDate: form.startDate,
        endDate: form.endDate,
        active: form.active,
      },
      editingId
    );
    setModalOpen(false);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">GESTIÓN DE CAMPAÑAS</div>
          <h1>Publicidad y anuncios</h1>
          <p>
            Administra los anuncios que consumen la página oficial y el optimizador al conectarse
            al backend compartido.
          </p>
        </div>
        <button type="button" className="btn btn-primary" disabled={!canManage} onClick={openNew}>
          <Plus size={15} /> Crear anuncio
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {ads.map((ad) => (
          <section className="panel" key={ad.id}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 260 }}>
                {ad.imageUrl ? (
                  <img
                    src={ad.imageUrl}
                    alt={ad.title}
                    style={{ width: 78, height: 54, objectFit: 'cover', borderRadius: 9 }}
                  />
                ) : (
                  <span className="kpi-icon" style={{ width: 54, height: 54 }}>
                    <Megaphone size={22} />
                  </span>
                )}

                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <b style={{ fontSize: 15, color: 'var(--text-primary)' }}>{ad.title}</b>
                    <span className={`pill ${ad.active ? 'emerald' : 'amber'}`}>
                      {ad.active ? 'Activa' : 'Pausada'}
                    </span>
                    <span className="pill sky">{PLACEMENT_LABELS[ad.placement]}</span>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                    {ad.description}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      gap: 14,
                      flexWrap: 'wrap',
                      marginTop: 7,
                      fontSize: 11,
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={12} /> {ad.startDate} → {ad.endDate}
                    </span>
                    {ad.targetUrl && (
                      <a
                        href={ad.targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--accent-indigo)' }}
                      >
                        <ExternalLink size={12} /> {ad.targetUrl}
                      </a>
                    )}
                    <span>
                      Demo: {ad.impressionsDemo.toLocaleString('es-ES')} imp ·{' '}
                      {ad.clicksDemo.toLocaleString('es-ES')} clics
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={!canManage}
                  onClick={() => openEdit(ad)}
                >
                  <Edit3 size={14} /> Editar
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={!canManage}
                  onClick={() => toggleAd(ad.id)}
                >
                  {ad.active ? <Ban size={14} /> : <Check size={14} />}
                  {ad.active ? 'Pausar' : 'Activar'}
                </button>
                <button
                  type="button"
                  className="icon-button danger"
                  disabled={!canManage}
                  onClick={() => deleteAd(ad.id)}
                  aria-label="Eliminar anuncio"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </section>
        ))}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <form className="modal-card wide" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">CAMPAÑA PUBLICITARIA</div>
                <h2>{editingId ? 'Editar anuncio' : 'Crear nuevo anuncio'}</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="field">
              <label htmlFor="ad-title">Título</label>
              <input
                id="ad-title"
                className="input"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ej. Nuevo perfil AVIF para tiendas online"
              />
            </div>

            <div className="field">
              <label htmlFor="ad-desc">Descripción</label>
              <textarea
                id="ad-desc"
                className="textarea"
                required
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Mensaje breve y claro para los visitantes…"
              />
            </div>

            <div className="field-row-2">
              <div className="field">
                <label htmlFor="ad-place">Ubicación del anuncio</label>
                <select
                  id="ad-place"
                  className="select"
                  value={form.placement}
                  onChange={(e) => setForm((f) => ({ ...f, placement: e.target.value as AdPlacement }))}
                >
                  <option value="landing_banner">Página oficial — Franja destacada</option>
                  <option value="dashboard_card">Optimizador — Tarjeta de Dashboard</option>
                  <option value="workspace_sidebar">Optimizador — Espacio lateral</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ad-url">URL de destino (opcional)</label>
                <input
                  id="ad-url"
                  className="input"
                  type="url"
                  value={form.targetUrl}
                  onChange={(e) => setForm((f) => ({ ...f, targetUrl: e.target.value }))}
                  placeholder="https://pixelforge.com/novedades"
                />
              </div>
            </div>

            <div className="field-row-2">
              <div className="field">
                <label htmlFor="ad-start">Fecha de inicio</label>
                <input
                  id="ad-start"
                  className="input"
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </div>
              <div className="field">
                <label htmlFor="ad-end">Fecha de finalización</label>
                <input
                  id="ad-end"
                  className="input"
                  type="date"
                  required
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="ad-img">Imagen publicitaria (opcional)</label>
              <input id="ad-img" className="input" style={{ paddingTop: 7 }} type="file" accept="image/*" onChange={handleImageUpload} />
            </div>

            {/* Vista previa en vivo */}
            <div style={{ marginTop: 14 }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                VISTA PREVIA DEL ANUNCIO
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: 14,
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-subtle)',
                }}
              >
                <span className="pill sky">DESTACADO</span>
                {form.imageUrl && (
                  <img
                    src={form.imageUrl}
                    alt="Vista previa"
                    style={{ width: 64, height: 44, objectFit: 'cover', borderRadius: 7 }}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <b style={{ display: 'block', fontSize: 13 }}>
                    {form.title || 'Título de la campaña'}
                  </b>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {form.description || 'Descripción visible para los usuarios.'}
                  </span>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Guardar cambios' : 'Publicar campaña'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
