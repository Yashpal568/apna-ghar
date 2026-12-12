"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";

type VisitStatus = "requested" | "confirmed" | "declined" | "cancelled";

type VisitRequestRecord = {
  _id: string;
  userId: string;
  propertyId: string;
  preferredDate: string;
  preferredTime: string;
  message?: string;
  status: VisitStatus;
  createdAt?: string;
  updatedAt?: string;
};

type PropertySummary = {
  _id: string;
  slug?: string;
  title: string;
  listingType?: "sale" | "rent";
  priceAmount?: number;
  imageUrls?: string[];
  location?: { locality?: string; city?: string; state?: string };
};

const POLL_INTERVAL_MS = 25_000;

const money = (amount?: number) =>
  typeof amount === "number"
    ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount)
    : "";

function formatVisitDate(dateStr: string) {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function formatVisitTime(timeStr: string) {
  const [hh, mm] = timeStr.split(":").map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return timeStr;
  const suffix = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 || 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
}

function VisitsWorkspaceWithClerk() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [tab, setTab] = useState<"mine" | "received">("mine");
  const [statusFilter, setStatusFilter] = useState<"all" | VisitStatus>("all");
  const [query, setQuery] = useState("");
  const [myVisits, setMyVisits] = useState<VisitRequestRecord[]>([]);
  const [receivedVisits, setReceivedVisits] = useState<VisitRequestRecord[]>([]);
  const [propertiesMap, setPropertiesMap] = useState<Record<string, PropertySummary>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const loadVisits = useCallback(
    async (silent = false, signal?: AbortSignal) => {
      if (!isLoaded) return;
      if (!isSignedIn) {
        setLoading(false);
        return;
      }
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const token = await getToken();
        if (!token) throw new Error("Your session expired. Sign in again to manage visits.");

        const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
        const [mineRes, receivedRes] = await Promise.all([
          fetch("/api/v1/visit-requests", { headers, cache: "no-store", signal }),
          fetch("/api/v1/visit-requests/received", { headers, cache: "no-store", signal }),
        ]);

        if (!mineRes.ok && mineRes.status === 401) {
          throw new Error("Your session expired. Please sign in again.");
        }

        const [mineData, receivedData] = await Promise.all([
          mineRes.ok ? mineRes.json().catch(() => []) : [],
          receivedRes.ok ? receivedRes.json().catch(() => []) : [],
        ]);

        if (signal?.aborted) return;

        const mineList: VisitRequestRecord[] = Array.isArray(mineData) ? mineData : [];
        const receivedList: VisitRequestRecord[] = Array.isArray(receivedData) ? receivedData : [];

        setMyVisits(mineList);
        setReceivedVisits(receivedList);
        setLastSyncedAt(new Date());

        // Enrich unique property IDs via live public property endpoint
        const uniqueIds = Array.from(
          new Set([...mineList, ...receivedList].map((item) => item.propertyId).filter(Boolean))
        );

        const missingIds = uniqueIds.filter((id) => !propertiesMap[id]);
        if (missingIds.length > 0) {
          const results = await Promise.all(
            missingIds.map(async (id) => {
              try {
                const res = await fetch(`/api/v1/properties/${encodeURIComponent(id)}`, {
                  headers: { Accept: "application/json" },
                  cache: "no-store",
                  signal,
                });
                if (!res.ok) return null;
                const prop = (await res.json()) as PropertySummary;
                return prop && prop._id ? ([id, prop] as const) : null;
              } catch {
                return null;
              }
            })
          );
          if (!signal?.aborted) {
            setPropertiesMap((prev) => {
              const next = { ...prev };
              for (const entry of results) {
                if (entry) next[entry[0]] = entry[1];
              }
              return next;
            });
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load visit requests.");
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [getToken, isLoaded, isSignedIn, propertiesMap]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadVisits(false, controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn]);

  // Real-time background polling when page is visible
  useEffect(() => {
    if (!isSignedIn) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadVisits(true);
      }
    }, POLL_INTERVAL_MS);
    const onFocus = () => void loadVisits(true);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [isSignedIn, loadVisits]);

  async function updateVisitStatus(visitId: string, nextStatus: "confirmed" | "declined" | "cancelled") {
    setBusyId(visitId);
    setError("");
    setNotice("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Your session expired. Sign in again.");

      const response = await fetch(`/api/v1/visit-requests/${encodeURIComponent(visitId)}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const body = await response.json().catch(() => null);
      if (!response.ok) {
        const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
        throw new Error(message || "Could not update this visit request.");
      }

      const labelMap: Record<typeof nextStatus, string> = {
        confirmed: "Walkthrough slot confirmed.",
        declined: "Visit request declined.",
        cancelled: "Visit request cancelled.",
      };
      setNotice(labelMap[nextStatus]);
      await loadVisits(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update visit status.");
    } finally {
      setBusyId("");
    }
  }

  const activeList = tab === "mine" ? myVisits : receivedVisits;

  const filteredVisits = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return activeList.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!needle) return true;
      const prop = propertiesMap[item.propertyId];
      const hay = [
        prop?.title,
        prop?.location?.locality,
        prop?.location?.city,
        item.preferredDate,
        item.message,
        item.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [activeList, propertiesMap, query, statusFilter]);

  const pendingIncomingCount = receivedVisits.filter((v) => v.status === "requested").length;
  const confirmedCount = [...myVisits, ...receivedVisits].filter((v) => v.status === "confirmed").length;

  if (isLoaded && !isSignedIn) {
    return (
      <section className="visits-card visits-empty">
        <div className="visits-empty-icon" aria-hidden="true">📅</div>
        <h2>Sign in to manage property visits</h2>
        <p>Track walkthrough slots you&apos;ve requested as a buyer and confirm incoming requests on your listings.</p>
        <div className="visits-empty-actions">
          <a className="button button-primary" href="/sign-in?redirect_url=%2Fvisits">Continue to sign in</a>
          <a className="button button-outline" href="/search">Explore properties</a>
        </div>
      </section>
    );
  }

  return (
    <section className="visits-workspace">
      <div className="visits-kpi-grid">
        <div className="visits-kpi">
          <span>Scheduled by you</span>
          <strong>{loading ? "—" : myVisits.length}</strong>
        </div>
        <div className="visits-kpi">
          <span>Incoming owner requests</span>
          <strong>{loading ? "—" : receivedVisits.length}</strong>
        </div>
        <div className="visits-kpi">
          <span>Pending owner action</span>
          <strong className={pendingIncomingCount > 0 ? "is-highlight" : ""}>
            {loading ? "—" : pendingIncomingCount}
          </strong>
        </div>
        <div className="visits-kpi">
          <span>Confirmed walkthroughs</span>
          <strong className="is-success">{loading ? "—" : confirmedCount}</strong>
        </div>
      </div>

      <div className="visits-toolbar">
        <div className="visits-tabs" role="tablist" aria-label="Visit request views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "mine"}
            className={`visits-tab ${tab === "mine" ? "is-active" : ""}`}
            onClick={() => setTab("mine")}
          >
            My Scheduled Visits
            <span className="visits-tab-count">{myVisits.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "received"}
            className={`visits-tab ${tab === "received" ? "is-active" : ""}`}
            onClick={() => setTab("received")}
          >
            Incoming Requests (Owner)
            <span className="visits-tab-count">{receivedVisits.length}</span>
          </button>
        </div>

        <div className="visits-controls">
          <input
            type="search"
            className="visits-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by property, city, date or note…"
            aria-label="Filter visits"
          />
          <button
            type="button"
            className="button button-outline"
            disabled={loading || refreshing}
            onClick={() => void loadVisits(true)}
          >
            {refreshing ? "Syncing…" : "↻ Refresh"}
          </button>
        </div>
      </div>

      <div className="visits-filter-row" role="group" aria-label="Filter by status">
        {(["all", "requested", "confirmed", "declined", "cancelled"] as const).map((status) => (
          <button
            key={status}
            type="button"
            className={`visits-pill ${statusFilter === status ? "is-selected" : ""}`}
            aria-pressed={statusFilter === status}
            onClick={() => setStatusFilter(status)}
          >
            {status === "all" ? "All statuses" : status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
        {lastSyncedAt && (
          <span className="visits-sync-meta">
            Live sync · {lastSyncedAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
          </span>
        )}
      </div>

      {notice && (
        <div className="visits-banner is-success" role="status">
          <span>✓ {notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss notice">×</button>
        </div>
      )}
      {error && (
        <div className="visits-banner is-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss error">×</button>
        </div>
      )}

      {loading ? (
        <div className="visits-card visits-empty" role="status">
          <h3>Loading your walkthrough schedule…</h3>
          <p>Fetching live visit requests from your account.</p>
        </div>
      ) : filteredVisits.length === 0 ? (
        <div className="visits-card visits-empty">
          <div className="visits-empty-icon" aria-hidden="true">🗓️</div>
          <h3>
            {activeList.length === 0
              ? tab === "mine"
                ? "No scheduled property visits yet"
                : "No incoming visit requests yet"
              : "No visits match your current filters"}
          </h3>
          <p>
            {activeList.length === 0
              ? tab === "mine"
                ? "Open any property listing and pick a preferred date and time to schedule a direct walkthrough with the owner."
                : "When buyers request a walkthrough on your published listings, they will appear here in real time."
              : "Try clearing the search box or choosing another status filter."}
          </p>
          <div className="visits-empty-actions">
            {activeList.length > 0 ? (
              <button
                type="button"
                className="button button-outline"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("all");
                }}
              >
                Reset filters
              </button>
            ) : tab === "mine" ? (
              <a className="button button-primary" href="/search">Explore properties</a>
            ) : (
              <a className="button button-primary" href="/my-listings">View my listings</a>
            )}
          </div>
        </div>
      ) : (
        <div className="visits-list">
          {filteredVisits.map((visit) => {
            const prop = propertiesMap[visit.propertyId];
            const isBusy = busyId === visit._id;
            const propHref = `/property/${encodeURIComponent(prop?.slug || visit.propertyId)}`;
            const locationText = [prop?.location?.locality, prop?.location?.city, prop?.location?.state]
              .filter(Boolean)
              .join(", ");

            return (
              <article className="visits-item-card" key={visit._id}>
                <div className="visits-item-media">
                  {prop?.imageUrls?.[0] ? (
                    <img src={prop.imageUrls[0]} alt={prop.title} loading="lazy" />
                  ) : (
                    <span aria-hidden="true">⌂</span>
                  )}
                </div>

                <div className="visits-item-body">
                  <div className="visits-item-top">
                    <span className={`visits-status-badge is-${visit.status}`}>
                      {visit.status}
                    </span>
                    <span className="visits-datetime">
                      {formatVisitDate(visit.preferredDate)} · {formatVisitTime(visit.preferredTime)}
                    </span>
                  </div>

                  <h3>
                    <a href={propHref}>{prop?.title || `Property #${visit.propertyId.slice(-6)}`}</a>
                  </h3>
                  {locationText && <p className="visits-location">{locationText}</p>}
                  {typeof prop?.priceAmount === "number" && (
                    <p className="visits-price">
                      {money(prop.priceAmount)}
                      {prop.listingType === "rent" ? " / month" : ""}
                    </p>
                  )}
                  {visit.message && <p className="visits-note">“{visit.message}”</p>}

                  <div className="visits-item-actions">
                    {tab === "received" && visit.status === "requested" && (
                      <>
                        <button
                          type="button"
                          className="button button-primary"
                          disabled={isBusy}
                          onClick={() => void updateVisitStatus(visit._id, "confirmed")}
                        >
                          {isBusy ? "Updating…" : "✓ Confirm slot"}
                        </button>
                        <button
                          type="button"
                          className="button button-outline"
                          disabled={isBusy}
                          onClick={() => void updateVisitStatus(visit._id, "declined")}
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {visit.status !== "cancelled" && visit.status !== "declined" && (
                      <button
                        type="button"
                        className="button button-outline visits-cancel-btn"
                        disabled={isBusy}
                        onClick={() => void updateVisitStatus(visit._id, "cancelled")}
                      >
                        {isBusy ? "Updating…" : "Cancel visit"}
                      </button>
                    )}
                    <a className="button button-outline" href={propHref}>View property</a>
                    <a className="button button-outline" href="/messages">Open messages</a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function VisitsPage() {
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <div className="visits-page-wrapper">
      <SiteHeader active="account" />
      <main className="page-shell interior-page visits-page-main">
        <div className="breadcrumb">
          <a href="/">Home</a>
          <span>/</span>
          <span>Visits &amp; walkthroughs</span>
        </div>

        <section className="listing-intro">
          <p className="eyebrow">DIRECT WALKTHROUGH SCHEDULING</p>
          <h1>Property visits,<br /><em>in real time.</em></h1>
          <p>Coordinate in-person walkthroughs directly with owners and buyers with zero middlemen.</p>
        </section>

        {clerkConfigured ? (
          <VisitsWorkspaceWithClerk />
        ) : (
          <section className="visits-card visits-empty">
            <div className="visits-empty-icon" aria-hidden="true">📅</div>
            <h2>Authentication required</h2>
            <p>Configure Clerk authentication to sync and manage property walkthrough requests.</p>
            <a className="button button-primary" href="/search">Explore properties</a>
          </section>
        )}

        <SiteFooter />
      </main>

      <style jsx global>{`
        .visits-workspace { display: flex; flex-direction: column; gap: 20px; margin-bottom: 40px; }
        .visits-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
        .visits-kpi { padding: 18px 20px; border-radius: 16px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .visits-kpi span { display: block; font-size: 12px; font-weight: 600; color: var(--color-muted); }
        .visits-kpi strong { display: block; margin-top: 8px; font-size: 26px; font-weight: 800; color: var(--color-text); }
        .visits-kpi strong.is-highlight { color: var(--color-primary); }
        .visits-kpi strong.is-success { color: var(--color-green); }

        .visits-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
        .visits-tabs { display: inline-flex; flex-wrap: wrap; gap: 8px; padding: 6px; border-radius: 14px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .visits-tab { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 16px; border: 0; border-radius: 10px; background: transparent; color: var(--color-text-secondary); font-size: 14px; font-weight: 600; cursor: pointer; transition: background var(--motion-fast), color var(--motion-fast); }
        .visits-tab.is-active { background: var(--color-primary); color: var(--color-on-primary); }
        .visits-tab-count { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; padding: 0 7px; border-radius: 999px; font-size: 12px; font-weight: 700; background: color-mix(in srgb, currentColor 14%, transparent); }

        .visits-controls { display: flex; align-items: center; gap: 10px; flex: 1; justify-content: flex-end; min-width: 260px; }
        .visits-search { flex: 1; max-width: 340px; min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--color-border); background: var(--color-input); color: var(--color-text); font-size: 14px; }

        .visits-filter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
        .visits-pill { min-height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--color-border); background: var(--color-surface); color: var(--color-text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; }
        .visits-pill.is-selected { border-color: var(--color-primary); background: var(--color-surface-subtle); color: var(--color-primary); }
        .visits-sync-meta { margin-left: auto; font-size: 12px; color: var(--color-muted); }

        .visits-banner { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; border-radius: 12px; font-size: 14px; font-weight: 600; }
        .visits-banner.is-success { background: color-mix(in srgb, var(--color-green) 14%, var(--color-surface)); border: 1px solid color-mix(in srgb, var(--color-green) 40%, var(--color-border)); color: var(--color-text); }
        .visits-banner.is-error { background: color-mix(in srgb, #ef4444 14%, var(--color-surface)); border: 1px solid color-mix(in srgb, #ef4444 40%, var(--color-border)); color: var(--color-text); }
        .visits-banner button { background: transparent; border: 0; color: inherit; font-size: 18px; cursor: pointer; padding: 2px 6px; }

        .visits-card { border-radius: 18px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .visits-empty { padding: 48px 24px; text-align: center; }
        .visits-empty-icon { font-size: 36px; margin-bottom: 12px; }
        .visits-empty h2, .visits-empty h3 { margin: 0 0 8px; color: var(--color-text); }
        .visits-empty p { margin: 0 auto 20px; max-width: 520px; color: var(--color-text-secondary); font-size: 14px; line-height: 1.6; }
        .visits-empty-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }

        .visits-list { display: grid; grid-template-columns: 1fr; gap: 16px; }
        .visits-item-card { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 20px; padding: 18px; border-radius: 18px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .visits-item-media { height: 156px; border-radius: 12px; overflow: hidden; display: grid; place-items: center; background: var(--color-surface-subtle); color: var(--color-muted); font-size: 36px; }
        .visits-item-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .visits-item-body { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
        .visits-item-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
        .visits-status-badge { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; }
        .visits-status-badge.is-requested { background: color-mix(in srgb, var(--color-primary) 14%, var(--color-surface)); color: var(--color-primary); }
        .visits-status-badge.is-confirmed { background: color-mix(in srgb, var(--color-green) 16%, var(--color-surface)); color: var(--color-green); }
        .visits-status-badge.is-declined, .visits-status-badge.is-cancelled { background: var(--color-surface-subtle); color: var(--color-muted); }
        .visits-datetime { font-size: 13px; font-weight: 700; color: var(--color-text); }
        .visits-item-body h3 { margin: 0; font-size: 18px; }
        .visits-item-body h3 a { color: var(--color-text); text-decoration: none; }
        .visits-item-body h3 a:hover { color: var(--color-primary); text-decoration: underline; }
        .visits-location { margin: 0; font-size: 13px; color: var(--color-muted); }
        .visits-price { margin: 0; font-size: 16px; font-weight: 800; color: var(--color-text); }
        .visits-note { margin: 2px 0 0; padding: 10px 12px; border-radius: 10px; background: var(--color-surface-subtle); color: var(--color-text-secondary); font-size: 13px; line-height: 1.5; }
        .visits-item-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }

        @media (max-width: 900px) {
          .visits-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 680px) {
          .visits-item-card { grid-template-columns: 1fr; }
          .visits-item-media { height: 180px; }
          .visits-controls { width: 100%; justify-content: stretch; }
          .visits-search { max-width: none; }
          .visits-sync-meta { margin-left: 0; width: 100%; }
        }
      `}</style>
    </div>
  );
}
