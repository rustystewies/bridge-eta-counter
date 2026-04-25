const GOOGLE_ROUTES_URL = "https://routes.googleapis.com/directions/v2:computeRoutes";

const VANCOUVER = {
  location: {
    latLng: {
      latitude: 45.6384,
      longitude: -122.6719,
    },
  },
};

const PORTLAND = {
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

type BridgeDirection = {
  id: "southbound" | "northbound";
  label: string;
  origin: typeof VANCOUVER;
  destination: typeof PORTLAND;
};

const DIRECTIONS: BridgeDirection[] = [
  {
    id: "southbound",
    label: "Vancouver \u2192 Portland",
    origin: VANCOUVER,
    destination: PORTLAND,
  },
  {
    id: "northbound",
    label: "Portland \u2192 Vancouver",
    origin: PORTLAND,
    destination: VANCOUVER,
  },
];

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

async function fetchRouteEta(direction: BridgeDirection, apiKey: string) {
  const routesResponse = await fetch(GOOGLE_ROUTES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "routes.duration,routes.staticDuration",
    },
    body: JSON.stringify({
      origin: direction.origin,
      destination: direction.destination,
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_AWARE",
    }),
  });

  const data = (await routesResponse.json()) as RouteApiResponse;

  if (!routesResponse.ok) {
    throw new Error(data.error?.message ?? "Google Routes API request failed.");
  }

  const route = data.routes?.[0];
  const minutes = parseDurationToMinutes(route?.duration);

  if (!route || minutes === null) {
    throw new Error("No valid route data returned from Google Routes API.");
  }

  return {
    id: direction.id,
    label: direction.label,
    minutes,
    durationText: `${minutes} min`,
  };
}

export async function getBridgeEta(apiKey: string) {
  const directions = await Promise.all(
    DIRECTIONS.map((direction) => fetchRouteEta(direction, apiKey)),
  );

  return {
    directions,
    lastUpdated: new Date().toISOString(),
  };
}
