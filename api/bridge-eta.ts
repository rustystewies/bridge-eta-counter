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
  request: Request,
): Promise<Response> {
  if (request.method !== "GET") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return Response.json(
      { error: "GOOGLE_MAPS_API_KEY is not configured." },
      { status: 500 },
    );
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
      return Response.json(
        {
          error:
            data.error?.message ?? "Google Routes API request failed.",
        },
        { status: routesResponse.status },
      );
    }

    const route = data.routes?.[0];
    const minutes = parseDurationToMinutes(route?.duration);

    if (!route || minutes === null) {
      return Response.json(
        { error: "No valid route data returned from Google Routes API." },
        { status: 502 },
      );
    }

    return Response.json(
      {
        minutes,
        durationText: `${minutes} min`,
        lastUpdated: new Date().toISOString(),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Bridge ETA API error:", error);

    return Response.json(
      { error: "Unable to fetch bridge ETA right now." },
      { status: 500 },
    );
  }
}
