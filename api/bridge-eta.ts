import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getBridgeEta } from "./bridgeEta.js";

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
    response.status(200).json(await getBridgeEta(apiKey));
  } catch (error) {
    console.error("Bridge ETA API error:", error);

    response.status(500).json({ error: "Unable to fetch bridge ETA right now." });
  }
}
