import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { getBridgeEta } from "./api/bridgeEta";

function localBridgeEtaApi(apiKey?: string): Plugin {
  return {
    name: "local-bridge-eta-api",
    configureServer(server) {
      server.middlewares.use("/api/bridge-eta", async (request, response) => {
        response.setHeader("Content-Type", "application/json");

        if (request.method !== "GET") {
          response.statusCode = 405;
          response.end(JSON.stringify({ error: "Method not allowed." }));
          return;
        }

        if (!apiKey) {
          response.statusCode = 500;
          response.end(
            JSON.stringify({
              error: "GOOGLE_MAPS_API_KEY is not configured.",
            }),
          );
          return;
        }

        try {
          response.end(JSON.stringify(await getBridgeEta(apiKey)));
        } catch (error) {
          console.error("Bridge ETA API error:", error);
          response.statusCode = 500;
          response.end(
            JSON.stringify({
              error: "Unable to fetch bridge ETA right now.",
            }),
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), localBridgeEtaApi(env.GOOGLE_MAPS_API_KEY)],
  };
});
