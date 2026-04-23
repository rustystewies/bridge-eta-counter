import { useEffect, useState } from "react";

type BridgeEtaResponse = {
  minutes: number;
  durationText: string;
  lastUpdated: string;
};

const REFRESH_INTERVAL_MS = 60_000;

function formatUpdatedAt(value: string | null) {
  if (!value) {
    return "Waiting for first update...";
  }

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

export default function App() {
  const [data, setData] = useState<BridgeEtaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchEta(isManualRefresh = false) {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const response = await fetch("/api/bridge-eta", {
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        const errorBody = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;

        throw new Error(errorBody?.error ?? "Unable to fetch bridge ETA.");
      }

      const nextData = (await response.json()) as BridgeEtaResponse;
      setData(nextData);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to fetch bridge ETA.";
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void fetchEta();

    const intervalId = window.setInterval(() => {
      void fetchEta();
    }, REFRESH_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <main className="page-shell">
      <section className="eta-card">
        <p className="eyebrow">Live Traffic Estimate</p>
        <h1>I-5 Bridge: Vancouver → Portland</h1>

        <div className="eta-panel" aria-live="polite">
          {loading ? (
            <p className="status-text">Loading current drive time...</p>
          ) : error ? (
            <>
              <p className="status-text error-text">Couldn&apos;t load ETA</p>
              <p className="error-detail">{error}</p>
            </>
          ) : (
            <>
              <p className="eta-value">{data?.minutes ?? "--"}</p>
              <p className="eta-unit">minutes</p>
              <p className="duration-text">{data?.durationText}</p>
            </>
          )}
        </div>

        <div className="card-footer">
          <div>
            <p className="footer-label">Last updated</p>
            <p className="footer-value">{formatUpdatedAt(data?.lastUpdated ?? null)}</p>
          </div>

          <button
            type="button"
            className="refresh-button"
            onClick={() => void fetchEta(true)}
            disabled={loading || refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </section>
    </main>
  );
}
