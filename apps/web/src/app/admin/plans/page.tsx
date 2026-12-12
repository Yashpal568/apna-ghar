"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback, useEffect, useState } from "react";
import AdminShell from "../components/AdminShell";
import { AdminPlanRecord, fetchAdminApi } from "../lib/adminApi";

export default function AdminPlansPage() {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const [plans, setPlans] = useState<AdminPlanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [monetizationPolicy, setMonetizationPolicy] = useState<{
    commissionFee: number;
    zeroBrokerageGuarantee: boolean;
    instantAccessForAll: boolean;
  } | null>(null);

  // Edit plan modal state
  const [editingPlan, setEditingPlan] = useState<AdminPlanRecord | null>(null);
  const [editName, setEditName] = useState("");
  const [editTagline, setEditTagline] = useState("");
  const [editLaunchAvailability, setEditLaunchAvailability] = useState("");
  const [editStatus, setEditStatus] = useState<"active" | "launch_included" | "disabled">("active");
  const [editMaxListings, setEditMaxListings] = useState(10);
  const [editZeroBrokerage, setEditZeroBrokerage] = useState(true);
  const [editInstantMessaging, setEditInstantMessaging] = useState(true);
  const [editVisitScheduling, setEditVisitScheduling] = useState(true);
  const [editVerifiedBadge, setEditVerifiedBadge] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchPlans = useCallback(async () => {
    if (!isSignedIn) return;
    setLoading(true);
    setError("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Authentication token required.");

      const data = await fetchAdminApi<{
        plans: AdminPlanRecord[];
        monetizationPolicy: { commissionFee: number; zeroBrokerageGuarantee: boolean; instantAccessForAll: boolean };
      }>("/plans", token);

      setPlans(data.plans || []);
      setMonetizationPolicy(data.monetizationPolicy || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load monetization plans.");
    } finally {
      setLoading(false);
    }
  }, [getToken, isSignedIn]);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      void fetchPlans();
    } else if (isLoaded && !isSignedIn) {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, fetchPlans]);

  const openEditModal = (plan: AdminPlanRecord) => {
    setEditingPlan(plan);
    setEditName(plan.name);
    setEditTagline(plan.tagline);
    setEditLaunchAvailability(plan.launchAvailability);
    setEditStatus(
      plan.status === "disabled"
        ? "disabled"
        : plan.status === "launch_included"
        ? "launch_included"
        : "active"
    );
    setEditMaxListings(plan.features?.maxActiveListings ?? 5);
    setEditZeroBrokerage(Boolean(plan.features?.zeroBrokerage));
    setEditInstantMessaging(Boolean(plan.features?.instantMessaging));
    setEditVisitScheduling(Boolean(plan.features?.visitScheduling));
    setEditVerifiedBadge(Boolean(plan.features?.verifiedBadge));
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    setSavingEdit(true);
    setError("");
    setNotice("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Authentication token required.");
      await fetchAdminApi("/plans", token, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: editingPlan.id,
          updates: {
            name: editName.trim(),
            tagline: editTagline.trim(),
            launchAvailability: editLaunchAvailability.trim(),
            status: editStatus,
            features: {
              zeroBrokerage: editZeroBrokerage,
              instantMessaging: editInstantMessaging,
              visitScheduling: editVisitScheduling,
              verifiedBadge: editVerifiedBadge,
              maxActiveListings: Math.max(1, Math.min(10000, Number(editMaxListings) || 1)),
            },
          },
        }),
      });
      setNotice(`Saved "${editName.trim()}" entitlements to MongoDB Atlas.`);
      setEditingPlan(null);
      await fetchPlans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save plan updates.");
    } finally {
      setSavingEdit(false);
    }
  };

  const togglePlanStatus = async (planId: string, currentStatus: string) => {
    setError("");
    setNotice("");
    try {
      const token = await getToken();
      const nextStatus = currentStatus === "active" ? "launch_included" : "active";

      await fetchAdminApi("/plans", token, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          updates: { status: nextStatus },
        }),
      });

      setNotice(`Plan status updated to "${nextStatus}".`);
      await fetchPlans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update plan status.");
    }
  };

  return (
    <AdminShell
      activeSection="plans"
      title="Monetization & Entitlements Architecture"
      description="Live MongoDB-persisted SaaS tiers, active listing quotas, and feature flags enforced server-side."
      actions={
        <div className="shadcn-admin-action-row">
          <button
            type="button"
            className="shadcn-admin-btn is-outline"
            onClick={() => void fetchPlans()}
            disabled={loading}
          >
            ↻ Refresh Plans
          </button>
        </div>
      }
    >
      {notice && (
        <div className="shadcn-admin-banner is-success" role="status">
          <span>✓ {notice}</span>
          <button type="button" onClick={() => setNotice("")} className="shadcn-admin-banner-close">×</button>
        </div>
      )}
      {error && (
        <div className="shadcn-admin-banner is-error" role="alert">
          <span>✕ {error}</span>
          <button type="button" onClick={() => setError("")} className="shadcn-admin-banner-close">×</button>
        </div>
      )}

      {/* LIVE POLICY CARD */}
      <div className="shadcn-admin-notice-card is-emerald">
        <div className="shadcn-admin-notice-icon">◇</div>
        <div>
          <h4>
            {monetizationPolicy?.zeroBrokerageGuarantee !== false
              ? "Zero Brokerage Guarantee Enforced"
              : "Custom Monetization Policy Active"}
          </h4>
          <p>
            Current platform commission from backend policy:{" "}
            <strong>₹{monetizationPolicy?.commissionFee ?? 0} ({monetizationPolicy?.commissionFee ?? 0}%)</strong>.{" "}
            {monetizationPolicy?.instantAccessForAll !== false
              ? "All search, direct buyer-owner messaging, visit scheduling, and property CRUD remain open without paywalls."
              : "Tier-gated access rules are enforced server-side."}
          </p>
        </div>
      </div>

      {/* PLANS GRID */}
      <div className="shadcn-admin-plans-grid">
        {loading ? (
          <div className="shadcn-admin-card" style={{ padding: 30, textAlign: "center", gridColumn: "1 / -1" }}>
            <span className="shadcn-admin-empty-sub">Loading live monetization tiers from MongoDB Atlas…</span>
          </div>
        ) : (
          plans.map((plan) => (
            <div key={plan.id} className="shadcn-admin-plan-card">
              <div className="shadcn-admin-plan-head">
                <span className="shadcn-admin-plan-badge">{plan.launchAvailability}</span>
                <h3 className="shadcn-admin-plan-name">{plan.name}</h3>
                <p className="shadcn-admin-plan-tagline">{plan.tagline}</p>
                <div className="shadcn-admin-plan-price">
                  <strong>₹{plan.priceAmount}</strong>
                  <span>/ {plan.billingCycle}</span>
                </div>
              </div>

              <div className="shadcn-admin-plan-body">
                <span className="shadcn-admin-plan-section-title">Included Entitlements:</span>
                <ul className="shadcn-admin-plan-features">
                  {plan.entitlements.map((ent, idx) => (
                    <li key={idx}>
                      <span className="shadcn-admin-check-icon">✓</span>
                      <span>{ent}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="shadcn-admin-plan-foot">
                <div className="shadcn-admin-plan-status-row">
                  <span>Current Tier Status:</span>
                  <span className={`shadcn-admin-status-pill is-${plan.status}`}>
                    {plan.status === "active"
                      ? "Active Everywhere"
                      : plan.status === "disabled"
                      ? "Disabled"
                      : "Free Launch Included"}
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
                  <button
                    type="button"
                    className="shadcn-admin-btn is-primary is-sm"
                    onClick={() => openEditModal(plan)}
                  >
                    Edit Quota & Flags
                  </button>
                  <button
                    type="button"
                    className="shadcn-admin-btn is-outline is-sm"
                    onClick={() => void togglePlanStatus(plan.id, plan.status)}
                  >
                    Toggle Status
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* LIVE ENTITLEMENT MATRIX */}
      <div className="shadcn-admin-card" style={{ marginTop: 24 }}>
        <div className="shadcn-admin-card-head">
          <div>
            <h3 className="shadcn-admin-card-title">Live Entitlement Matrix</h3>
            <p className="shadcn-admin-card-sub">Real-time capability flags read directly from MongoDB plan records</p>
          </div>
        </div>

        <div className="shadcn-admin-table-wrap">
          <table className="shadcn-admin-table">
            <thead>
              <tr>
                <th>Tier</th>
                <th>Status</th>
                <th>Zero Brokerage</th>
                <th>Instant Chat</th>
                <th>Visit Scheduling</th>
                <th>Verified Badge</th>
                <th>Listing Capacity</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td>
                    <span className={`shadcn-admin-status-pill is-${p.status}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>
                    <span className={p.features?.zeroBrokerage ? "shadcn-admin-check-icon" : "shadcn-admin-badge is-rose"}>
                      {p.features?.zeroBrokerage ? "✓ Enforced" : "✕ Off"}
                    </span>
                  </td>
                  <td>
                    <span className={p.features?.instantMessaging ? "shadcn-admin-check-icon" : "shadcn-admin-badge is-rose"}>
                      {p.features?.instantMessaging ? "✓ Enabled" : "✕ Off"}
                    </span>
                  </td>
                  <td>
                    <span className={p.features?.visitScheduling ? "shadcn-admin-check-icon" : "shadcn-admin-badge is-rose"}>
                      {p.features?.visitScheduling ? "✓ Enabled" : "✕ Off"}
                    </span>
                  </td>
                  <td>
                    <span className={p.features?.verifiedBadge ? "shadcn-admin-check-icon" : "shadcn-admin-badge is-rose"}>
                      {p.features?.verifiedBadge ? "✓ Enabled" : "✕ Off"}
                    </span>
                  </td>
                  <td>
                    <strong className="shadcn-admin-price-pill">
                      Up to {p.features?.maxActiveListings ?? 0} active
                    </strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT PLAN & ENTITLEMENTS MODAL */}
      {editingPlan && (
        <div className="shadcn-admin-modal-backdrop">
          <div className="shadcn-admin-modal-dialog">
            <div className="shadcn-admin-modal-head">
              <h3>Edit Plan: {editingPlan.name}</h3>
              <button type="button" onClick={() => setEditingPlan(null)} className="shadcn-admin-modal-close">×</button>
            </div>
            <form onSubmit={handleSavePlan} className="shadcn-admin-modal-body">
              <div className="shadcn-admin-field">
                <label htmlFor="plan-name">Plan Name</label>
                <input
                  id="plan-name"
                  className="shadcn-admin-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              <div className="shadcn-admin-field">
                <label htmlFor="plan-tagline">Tagline</label>
                <input
                  id="plan-tagline"
                  className="shadcn-admin-input"
                  value={editTagline}
                  onChange={(e) => setEditTagline(e.target.value)}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className="shadcn-admin-field">
                  <label htmlFor="plan-status">Plan Status</label>
                  <select
                    id="plan-status"
                    className="shadcn-admin-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as "active" | "launch_included" | "disabled")}
                  >
                    <option value="active">Active</option>
                    <option value="launch_included">Launch Included (Free)</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>

                <div className="shadcn-admin-field">
                  <label htmlFor="plan-max-listings">Max Active Listings Quota</label>
                  <input
                    id="plan-max-listings"
                    type="number"
                    min={1}
                    max={10000}
                    className="shadcn-admin-input"
                    value={editMaxListings}
                    onChange={(e) => setEditMaxListings(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="shadcn-admin-field">
                <label htmlFor="plan-badge">Availability Badge</label>
                <input
                  id="plan-badge"
                  className="shadcn-admin-input"
                  value={editLaunchAvailability}
                  onChange={(e) => setEditLaunchAvailability(e.target.value)}
                />
              </div>

              <div className="shadcn-admin-field">
                <label>Server-Enforced Feature Flags</label>
                <div className="shadcn-admin-plan-check-grid">
                  <label className="shadcn-admin-plan-check">
                    <input type="checkbox" checked={editZeroBrokerage} onChange={(e) => setEditZeroBrokerage(e.target.checked)} />
                    <span>Zero Brokerage</span>
                  </label>
                  <label className="shadcn-admin-plan-check">
                    <input type="checkbox" checked={editInstantMessaging} onChange={(e) => setEditInstantMessaging(e.target.checked)} />
                    <span>Instant Chat</span>
                  </label>
                  <label className="shadcn-admin-plan-check">
                    <input type="checkbox" checked={editVisitScheduling} onChange={(e) => setEditVisitScheduling(e.target.checked)} />
                    <span>Visit Scheduling</span>
                  </label>
                  <label className="shadcn-admin-plan-check">
                    <input type="checkbox" checked={editVerifiedBadge} onChange={(e) => setEditVerifiedBadge(e.target.checked)} />
                    <span>Verified Badge</span>
                  </label>
                </div>
              </div>

              <div className="shadcn-admin-modal-actions">
                <button type="button" className="shadcn-admin-btn is-ghost" onClick={() => setEditingPlan(null)} disabled={savingEdit}>
                  Cancel
                </button>
                <button type="submit" className="shadcn-admin-btn is-primary" disabled={savingEdit}>
                  {savingEdit ? "Saving to DB…" : "Save Plan Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
