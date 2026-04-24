import type { VercelRequest, VercelResponse } from "@vercel/node";

const GOOGLE_ROUTES_URL = "https://routes.googleapis.com/directions/v2:computeRoutes";

const ORIGIN = {
  location: {
    latLng: {
      latitude: 45.6384,
      longitude: -122.6719,
    },
  },
};

const DESTINATION = {
  location: {
    latLng: {
      latitude: 45.6064,
      longitude: -122.6846,
    },
  },
};

type RouteApiResponse = {
  routes?: Array<{
    duration?: string;
    staticDuration?: string;
  }>;
  error?: {
    message?: string;
  };
};

function parseDurationToMinutes(duration?: string) {
  if (!duration) {
    return null;
  }

  const seconds = Number.parseInt(duration.replace("s", ""), 10);

  if (Number.isNaN(seconds)) {
    return null;
  }

  return Math.max(1, Math.round(seconds / 60));
}

export default async function handler(
  request: VercelRequest,
  response: VercelResponse,
): Promise<void> {
  if (request.method !== "GET") {
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    response.status(500).json({ error: "GOOGLE_MAPS_API_KEY is not configured." });
    return;
  }

  try {
    const routesResponse = await fetch(GOOGLE_ROUTES_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.duration,routes.staticDuration",
      },
      body: JSON.stringify({
        origin: ORIGIN,
        destination: DESTINATION,
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_AWARE",
      }),
    });

    const data = (await routesResponse.json()) as RouteApiResponse;

    if (!routesResponse.ok) {
      response.status(routesResponse.status).json({
        error: data.error?.message ?? "Google Routes API request failed.",
      });
      return;
    }

    const route = data.routes?.[0];
    const minutes = parseDurationToMinutes(route?.duration);

    if (!route || minutes === null) {
      response.status(502).json({
        error: "No valid route data returned from Google Routes API.",
      });
      return;
    }

    response.status(200).json({
      minutes,
      durationText: `${minutes} min`,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Bridge ETA API error:", error);

    response.status(500).json({ error: "Unable to fetch bridge ETA right now." });
  }
}
