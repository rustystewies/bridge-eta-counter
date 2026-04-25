# bridge-eta-counter

Simple Vite + React + TypeScript app for Vercel that shows current traffic-aware drive times across the I-5 bridge in both directions.

## Stack

- Frontend: React single-page app built with Vite
- Backend: Vercel serverless function at `/api/bridge-eta`
- Routing data: Google Routes API `computeRoutes`

## Prerequisites

- Node.js 18+
- A Google Cloud project with the Google Routes API enabled
- A server-side API key with access to the Google Routes API
- Vercel CLI installed globally or available through `npx vercel`

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the example environment file and add your key:

   ```bash
   cp .env.local.example .env.local
   ```

3. Set `GOOGLE_MAPS_API_KEY` in `.env.local`.

4. Start the local development server:

   ```bash
   npm run dev
   ```

   The Vite dev server includes a local `/api/bridge-eta` middleware so the browser can call the same JSON API shape used in production.

## Deploying to Vercel

1. Import the project into Vercel.
2. Set the `GOOGLE_MAPS_API_KEY` environment variable in the Vercel project settings.
3. Deploy.

## Notes

- The Google Routes API must be enabled in your Google Cloud project or the serverless function will fail.
- The frontend calls `/api/bridge-eta` only. The Google API key stays on the server.
- The API uses fixed points near Esther Short Park in downtown Vancouver, WA and Delta Park on the south side of the I-5 bridge in Portland, OR.

## API response shape

```json
{
  "directions": [
    {
      "id": "southbound",
      "label": "Vancouver \u2192 Portland",
      "minutes": 9,
      "durationText": "9 min"
    },
    {
      "id": "northbound",
      "label": "Portland \u2192 Vancouver",
      "minutes": 11,
      "durationText": "11 min"
    }
  ],
  "lastUpdated": "2026-04-23T00:00:00.000Z"
}
```

## Error handling

- If the API key is missing, the function returns a `500`.
- If Google returns an error, the function forwards a useful error message when possible.
- If the route data is missing or invalid, the function returns a `502`.
