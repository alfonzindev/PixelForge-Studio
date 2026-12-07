import React, { useState } from 'react';
import { Check, CreditCard, Edit3, Info, X } from 'lucide-react';
import { useAdmin } from '../../app/AdminContext';
import { hasPermission } from '../../services/permissions';
import type { CustomerSubscription, SubscriptionPlanConfig } from '../../types';

export function SubscriptionsPage() {
  const { admin, plans, updatePlan, subscriptions, updateSubscription } = useAdmin();
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlanConfig | null>(null);
  const [benefitsText, setBenefitsText] = useState('');

  const canManage = hasPermission(admin?.role, 'subscriptions:manage');

  function openPlanEditor(plan: SubscriptionPlanConfig) {
    setEditingPlan({ ...plan });
    setBenefitsText(plan.benefits.join('\n'));
  }

  function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPlan) return;
    updatePlan({
      ...editingPlan,
      benefits: benefitsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    });
    setEditingPlan(null);
  }

  function cycleSubscriptionStatus(sub: CustomerSubscription, status: CustomerSubscription['status']) {
    updateSubscription({ ...sub, status });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">MONETIZACIÓN Y LÍMITES</div>
          <h1>Planes y suscripciones</h1>
          <p>
            Estructura preparada para administrar plan gratuito, planes de pago, beneficios,
            vigencias y futura pasarela de pagos.
          </p>
        </div>
      </div>

      <div className="info-callout" style={{ marginBottom: 20 }}>
        <Info size={17} />
        <div>
          <b>Integración de pagos pendiente (sin cobros ficticios):</b> esta vista gestiona las
          definiciones de planes, límites de uso y estado de suscripciones en Firestore. Los cobros
          reales deben integrarse posteriormente mediante webhooks verificados (Stripe, Mercado Pago
          o Paddle) desde Cloud Functions.
        </div>
      </div>

      <div className="grid-3">
        {plans.map((plan) => (
          <section className="panel" key={plan.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`pill ${plan.id === 'enterprise' ? 'indigo' : plan.id === 'pro' ? 'sky' : ''}`}>
                {plan.id.toUpperCase()}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!canManage}
                onClick={() => openPlanEditor(plan)}
              >
                <Edit3 size={13} /> Editar plan
              </button>
            </div>

            <div>
              <h2 style={{ fontSize: 18 }}>{plan.name}</h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{plan.tagline}</p>
            </div>

            <strong style={{ fontSize: 17, color: 'var(--accent-indigo)' }}>{plan.monthlyPriceLabel}</strong>

            <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div>• Límite por lote: <b>{plan.maxBatchSize}</b></div>
              <div>• Favoritos: <b>{plan.customPresetsLimit}</b></div>
              <div>• Soporte prioritario: <b>{plan.prioritySupport ? 'Sí' : 'Estándar'}</b></div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {plan.benefits.map((b, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
                  <Check size={14} color="var(--accent-emerald)" />
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Suscripciones registradas</h2>
            <p>Control de vigencia y estado por cliente.</p>
          </div>
          <span className="pill amber">
            <CreditCard size={12} /> Proveedor de pagos no conectado
          </span>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Plan</th>
                <th>Vigencia</th>
                <th>Estado</th>
                <th>Acción administrativa</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((sub) => (
                <tr key={sub.id}>
                  <td>
                    <b style={{ display: 'block', color: 'var(--text-primary)' }}>{sub.customerName}</b>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sub.customerEmail}</span>
                  </td>
                  <td>
                    <span className="pill indigo">{sub.plan.toUpperCase()}</span>
                  </td>
                  <td>
                    {sub.validFrom} → {sub.validUntil}
                  </td>
                  <td>
                    <span
                      className={`pill ${
                        sub.status === 'active'
                          ? 'emerald'
                          : sub.status === 'trialing'
                            ? 'sky'
                            : sub.status === 'past_due'
                              ? 'amber'
                              : 'danger'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ width: 155, height: 34 }}
                      disabled={!canManage}
                      value={sub.status}
                      onChange={(e) =>
                        cycleSubscriptionStatus(sub, e.target.value as CustomerSubscription['status'])
                      }
                    >
                      <option value="active">Activa</option>
                      <option value="trialing">En prueba</option>
                      <option value="past_due">Pendiente</option>
                      <option value="canceled">Cancelada</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {editingPlan && (
        <div className="modal-backdrop" onClick={() => setEditingPlan(null)}>
          <form className="modal-card" onSubmit={handleSavePlan} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">CONFIGURAR PLAN</div>
                <h2>{editingPlan.name}</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setEditingPlan(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="field">
              <label>Nombre del plan</label>
              <input
                className="input"
                value={editingPlan.name}
                onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label>Etiqueta de precio (informativo)</label>
              <input
                className="input"
                value={editingPlan.monthlyPriceLabel}
                onChange={(e) => setEditingPlan({ ...editingPlan, monthlyPriceLabel: e.target.value })}
              />
            </div>

            <div className="field-row-2">
              <div className="field">
                <label>Límite de lote</label>
                <input
                  className="input"
                  value={editingPlan.maxBatchSize}
                  onChange={(e) => setEditingPlan({ ...editingPlan, maxBatchSize: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Límite de favoritos</label>
                <input
                  className="input"
                  value={editingPlan.customPresetsLimit}
                  onChange={(e) => setEditingPlan({ ...editingPlan, customPresetsLimit: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label>Beneficios (uno por línea)</label>
              <textarea
                className="textarea"
                rows={4}
                value={benefitsText}
                onChange={(e) => setBenefitsText(e.target.value)}
              />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEditingPlan(null)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                Guardar plan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
