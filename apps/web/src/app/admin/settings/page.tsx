"use client";

import { useAuth } from "@clerk/nextjs";
import { useCallback, useEffect, useState } from "react";
import AdminShell from "../components/AdminShell";
import { AdminSystemSettings, AdminSystemStatus, fetchAdminApi } from "../lib/adminApi";

export default function AdminSettingsPage() {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const [settings, setSettings] = useState<AdminSystemSettings | null>(null);
  const [systemStatus, setSystemStatus] = useState<AdminSystemStatus | null>(null);
  const [changeReason, setChangeReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchSettings = useCallback(async () => {
    if (!isSignedIn) return;
    setLoading(true);
    setError("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Authentication token required.");

      const data = await fetchAdminApi<{
        success: boolean;
        settings: AdminSystemSettings;
        systemStatus: AdminSystemStatus;
      }>("/settings", token);

      setSettings(data.settings);
      setSystemStatus(data.systemStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load system settings.");
    } finally {
      setLoading(false);
    }
  }, [getToken, isSignedIn]);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      void fetchSettings();
    } else if (isLoaded && !isSignedIn) {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, fetchSettings]);

  const handleToggle = (key: keyof AdminSystemSettings) => {
    if (!settings) return;
    setSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const token = await getToken();
      const { updatedAt: _updatedAt, allowedAdminsCount: _allowedAdminsCount, ...rest } = settings;
      const payload = {
        ...rest,
        maxPhotosPerListing: Math.max(1, Math.min(50, Number(rest.maxPhotosPerListing) || 12)),
        maxInquiryPerDay: Math.max(1, Math.min(500, Number(rest.maxInquiryPerDay) || 50)),
        ...(changeReason.trim() ? { reason: changeReason.trim() } : {}),
      };
      await fetchAdminApi("/settings", token, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      setChangeReason("");
      setNotice("Marketplace system settings persisted to MongoDB Atlas and active immediately.");
      await fetchSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to persist settings changes.");
    } finally {
      setSaving(false);
    }
  };

  const allOperational =
    systemStatus?.database === "connected" && systemStatus?.apiBackend === "healthy";

  return (
    <AdminShell
      activeSection="settings"
      title="Marketplace & System Settings"
      description="Configure real-time platform controls, upload & inquiry quotas, maintenance mode, and live infrastructure health."
      actions={
        <div className="shadcn-admin-action-row">
          <button
            type="button"
            className="shadcn-admin-btn is-outline"
            onClick={() => void fetchSettings()}
            disabled={loading || saving}
          >
            ↻ Refresh Health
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

      {/* 1. LIVE INFRASTRUCTURE & BACKEND HEALTH STATUS */}
      <div className="shadcn-admin-card" style={{ marginBottom: 20 }}>
        <div className="shadcn-admin-card-head">
          <div>
            <h3 className="shadcn-admin-card-title">Live Infrastructure Health</h3>
            <p className="shadcn-admin-card-sub">
              {systemStatus?.timestamp
                ? `Last verified: ${new Date(systemStatus.timestamp).toLocaleString()}`
                : "Dynamic runtime connectivity to production services"}
            </p>
          </div>
          <span className={`shadcn-admin-badge ${!systemStatus ? "is-amber" : allOperational ? "is-emerald" : "is-rose"}`}>
            {!systemStatus
              ? "● Checking Services…"
              : allOperational
              ? "● All Services Operational"
              : "● Attention Required"}
          </span>
        </div>

        <div className="shadcn-admin-health-grid">
          <div className="shadcn-admin-health-card">
            <div className="shadcn-admin-health-card-head">
              <span className={`shadcn-admin-pulse-dot ${systemStatus?.database === "connected" ? "is-green" : "is-amber"}`} />
              <strong>MongoDB Atlas</strong>
            </div>
            <div className="shadcn-admin-health-card-val">
              {systemStatus?.database === "connected" ? "Healthy (Connected)" : systemStatus?.database || "Checking…"}
            </div>
            <small>Primary MongoDB connection</small>
          </div>

          <div className="shadcn-admin-health-card">
            <div className="shadcn-admin-health-card-head">
              <span className={`shadcn-admin-pulse-dot ${systemStatus?.apiBackend === "healthy" ? "is-blue" : "is-amber"}`} />
              <strong>Backend API</strong>
            </div>
            <div className="shadcn-admin-health-card-val">
              {systemStatus?.apiBackend === "healthy" ? "HTTP 200 Ready" : systemStatus?.apiBackend || "Checking…"}
            </div>
            <small>{systemStatus?.environment ? `Environment: ${systemStatus.environment}` : "Upstream API health"}</small>
          </div>

          <div className="shadcn-admin-health-card">
            <div className="shadcn-admin-health-card-head">
              <span className="shadcn-admin-pulse-dot is-purple" />
              <strong>Clerk Authentication</strong>
            </div>
            <div className="shadcn-admin-health-card-val">
              {systemStatus?.clerkAuth === "configured" ? "Configured" : systemStatus?.clerkAuth === "missing" ? "Missing Secret" : "Checking…"}
            </div>
            <small>Server-side JWT verification</small>
          </div>

          <div className="shadcn-admin-health-card">
            <div className="shadcn-admin-health-card-head">
              <span className="shadcn-admin-pulse-dot is-amber" />
              <strong>Cloudinary Storage</strong>
            </div>
            <div className="shadcn-admin-health-card-val">
              {systemStatus?.mediaStorage === "configured" ? "Configured" : systemStatus?.mediaStorage === "missing" ? "Missing Credentials" : "Checking…"}
            </div>
            <small>Signed media upload integration</small>
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC ENVIRONMENT & QUOTA CONTROLS */}
      {settings && (
        <form onSubmit={handleSave} className="shadcn-admin-card">
          <div className="shadcn-admin-card-head">
            <div>
              <h3 className="shadcn-admin-card-title">Marketplace Operational Controls</h3>
              <p className="shadcn-admin-card-sub">
                Persisted in MongoDB Atlas · {settings.allowedAdminsCount} authorized admin(s) configured
              </p>
            </div>
            <button
              type="submit"
              className="shadcn-admin-btn is-primary"
              disabled={saving}
            >
              {saving ? "Saving…" : "Save All Settings"}
            </button>
          </div>

          <div className="shadcn-admin-settings-list">
            <div className="shadcn-admin-setting-item">
              <div className="shadcn-admin-setting-info">
                <strong>Immediate Property Publishing</strong>
                <p>When enabled, verified owner listings are published immediately upon submission without requiring manual pre-approval.</p>
              </div>
              <button
                type="button"
                className={`shadcn-admin-toggle-btn ${settings.immediatePublishing ? "is-active" : ""}`}
                onClick={() => handleToggle("immediatePublishing")}
              >
                <span className="shadcn-admin-toggle-knob" />
                <span className="shadcn-admin-toggle-label">
                  {settings.immediatePublishing ? "Enabled" : "Disabled"}
                </span>
              </button>
            </div>

            <div className="shadcn-admin-setting-item">
              <div className="shadcn-admin-setting-info">
                <strong>Strict Zero-Brokerage Enforcement</strong>
                <p>Prohibits broker listings, enforces 0% commission badge, and flags listings requesting agent fees.</p>
              </div>
              <button
                type="button"
                className={`shadcn-admin-toggle-btn ${settings.strictZeroBrokerage ? "is-active" : ""}`}
                onClick={() => handleToggle("strictZeroBrokerage")}
              >
                <span className="shadcn-admin-toggle-knob" />
                <span className="shadcn-admin-toggle-label">
                  {settings.strictZeroBrokerage ? "Enforced" : "Disabled"}
                </span>
              </button>
            </div>

            <div className="shadcn-admin-setting-item">
              <div className="shadcn-admin-setting-info">
                <strong>Private Attachments Access Control</strong>
                <p>Enforces authenticated signed delivery for private conversation attachments (agreements, floorplans).</p>
              </div>
              <button
                type="button"
                className={`shadcn-admin-toggle-btn ${settings.privateAttachmentsEnforced ? "is-active" : ""}`}
                onClick={() => handleToggle("privateAttachmentsEnforced")}
              >
                <span className="shadcn-admin-toggle-knob" />
                <span className="shadcn-admin-toggle-label">
                  {settings.privateAttachmentsEnforced ? "Enforced" : "Disabled"}
                </span>
              </button>
            </div>

            <div className="shadcn-admin-setting-item">
              <div className="shadcn-admin-setting-info">
                <strong>Distributed Rate Limiting &amp; Anti-Scrape</strong>
                <p>Enforces API route rate limits across inquiry creation, message sending, and property report submissions.</p>
              </div>
              <button
                type="button"
                className={`shadcn-admin-toggle-btn ${settings.rateLimitEnabled ? "is-active" : ""}`}
                onClick={() => handleToggle("rateLimitEnabled")}
              >
                <span className="shadcn-admin-toggle-knob" />
                <span className="shadcn-admin-toggle-label">
                  {settings.rateLimitEnabled ? "Active" : "Disabled"}
                </span>
              </button>
            </div>

            <div className="shadcn-admin-setting-item">
              <div className="shadcn-admin-setting-info">
                <strong>Automated Audit Trail Logging</strong>
                <p>Permanently records all administrative interventions, user status updates, and property deletions in MongoDB Atlas.</p>
              </div>
              <button
                type="button"
                className={`shadcn-admin-toggle-btn ${settings.autoAuditLogging ? "is-active" : ""}`}
                onClick={() => handleToggle("autoAuditLogging")}
              >
                <span className="shadcn-admin-toggle-knob" />
                <span className="shadcn-admin-toggle-label">
                  {settings.autoAuditLogging ? "Active" : "Disabled"}
                </span>
              </button>
            </div>

            <div className="shadcn-admin-setting-item">
              <div className="shadcn-admin-setting-info">
                <strong>Platform Maintenance Mode</strong>
                <p>Temporarily flags marketplace maintenance state for planned migrations or emergency interventions.</p>
              </div>
              <button
                type="button"
                className={`shadcn-admin-toggle-btn ${settings.maintenanceMode ? "is-active" : ""}`}
                onClick={() => handleToggle("maintenanceMode")}
              >
                <span className="shadcn-admin-toggle-knob" />
                <span className="shadcn-admin-toggle-label">
                  {settings.maintenanceMode ? "Active" : "Off"}
                </span>
              </button>
            </div>

            <div className="shadcn-admin-setting-item">
              <div className="shadcn-admin-setting-info">
                <strong>Max Photos Per Listing (1–50)</strong>
                <p>Server-enforced maximum number of photos an owner can upload per property listing.</p>
              </div>
              <input
                type="number"
                min={1}
                max={50}
                aria-label="Max photos per listing"
                className="shadcn-admin-num-input"
                value={settings.maxPhotosPerListing}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    maxPhotosPerListing: Math.max(1, Math.min(50, Number(e.target.value) || 1)),
                  })
                }
              />
            </div>

            <div className="shadcn-admin-setting-item">
              <div className="shadcn-admin-setting-info">
                <strong>Max Buyer Inquiries Per Day (1–500)</strong>
                <p>Daily anti-spam cap on new owner conversations initiated per authenticated user.</p>
              </div>
              <input
                type="number"
                min={1}
                max={500}
                aria-label="Max buyer inquiries per day"
                className="shadcn-admin-num-input"
                value={settings.maxInquiryPerDay}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    maxInquiryPerDay: Math.max(1, Math.min(500, Number(e.target.value) || 1)),
                  })
                }
              />
            </div>

            <div className="shadcn-admin-setting-item" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
              <div className="shadcn-admin-setting-info">
                <strong>Audit Trail Reason (Optional)</strong>
                <p>Document why you are updating platform settings; stored in the immutable MongoDB admin audit log.</p>
              </div>
              <input
                type="text"
                maxLength={500}
                className="shadcn-admin-input"
                placeholder="e.g. Increased photo limit for verified villa owners…"
                value={changeReason}
                onChange={(e) => setChangeReason(e.target.value)}
              />
            </div>
          </div>
        </form>
      )}
    </AdminShell>
  );
}
