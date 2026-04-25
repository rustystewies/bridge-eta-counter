import { useEffect, useState } from "react";

type BridgeEtaResponse = {
  directions: Array<{
    id: "southbound" | "northbound";
    label: string;
    minutes: number;
    durationText: string;
  }>;
  lastUpdated: string;
};

const REFRESH_INTERVAL_MS = 60_000;

function formatErrorMessage(value: unknown) {
  if (typeof value === "string") {
    return value;
  }

  if (
    value &&
    typeof value === "object" &&
    "message" in value &&
    typeof value.message === "string"
  ) {
    return value.message;
  }

  if (value) {
    return JSON.stringify(value);
  }

  return null;
}

async function readJsonResponse<T>(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    throw new Error("Bridge ETA API returned a non-JSON response.");
  }

  return (await response.json()) as T;
}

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
        const errorBody = await readJsonResponse<{ error?: unknown }>(
          response,
        ).catch(() => null);
        const errorMessage = formatErrorMessage(errorBody?.error);

        throw new Error(errorMessage ?? "Unable to fetch bridge ETA.");
      }

      const nextData = await readJsonResponse<BridgeEtaResponse>(response);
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
        <h1>I-5 Bridge Travel Times</h1>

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
              {data?.directions.map((direction) => (
                <div className="direction-row" key={direction.id}>
                  <div>
                    <p className="direction-label">{direction.label}</p>
                    <p className="duration-text">{direction.durationText}</p>
                  </div>

                  <div className="eta-metric">
                    <p className="eta-value">{direction.minutes}</p>
                    <p className="eta-unit">min</p>
                  </div>
                </div>
              ))}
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
