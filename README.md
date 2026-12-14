# CityScout AI

CityScout researches a city's attractions, explains their ranking with retrieved sources, and maps the selected Geoapify place records. The Explore map tab links numbered pins to attraction cards. Research report, Agent activity and Sources retain the Markdown report, copy and download actions, search timeline and source list.

## Run locally

Use Node.js 22.12+ LTS and npm. In one terminal at the project root, run:

```powershell
cd Backend
npm ci
npm start
```

In a second terminal at the project root, run:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite, normally http://localhost:5173. Enter a query such as “Research the five most popular museums in Lisbon and explain how you ranked them.” The backend health endpoint is http://localhost:5000/api/health.

### Environment

Set the following values in `Backend/.env` before starting the API. Existing project credentials can be reused.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Required Google Gemini key. |
| `GEMINI_MODEL` | Required available Gemini model supporting function calling and structured JSON output. |
| `TAVILY_API_KEY` | Required Tavily search key. |
| `DEBUG_RESEARCH` | Set to `true` to log the completed tool activity. |
| `PORT` | API port, default 5000. |
| `FRONTEND_URL` | Allowed frontend origin, default http://localhost:5173. |
| `GEOAPIFY_API_KEY` | Required backend key for Geoapify forward geocoding. |

The only frontend setting is the optional `VITE_API_URL` in `frontend/.env`, which defaults to http://localhost:5000. Keep provider credentials in the backend.

## Architecture and request flow

1. Express validates the query. Gemini calls `web_search` with a Tavily query. Up to three distinct searches collect titles, excerpts and URLs. Each URL gets a session ID such as S1.
2. Gemini reads the evidence and calls `find_locations` with a city, country and popularity-ordered list. The backend deduplicates names and checks that each occurs in a retrieved title or excerpt.
3. Geoapify receives one named amenity lookup per uncached attraction. The backend checks name, city, country and coordinates. Ambiguous or unresolved attractions retain their rank and appear on cards with a location status.
4. A structured Gemini call explains the original ranking using source IDs. The backend joins these explanations to provider records, resolves citations and builds the report from the same ordered records as the map.

The health endpoint reports `researchSchemaVersion: 4`. Restart the backend after updating the code or environment.

## Provider policies and limits

Geoapify forward geocoding uses structured name, city and country fields, amenity type and up to five results. The in-memory cache holds up to 300 successful responses for an hour. Lookups are sequential with 250 milliseconds between starts, a ten-second timeout and a cooldown on HTTP 429. Check your subscription for available credits. [Geocoding API](https://apidocs.geoapify.com/docs/geocoding/forward-geocoding/) / [Pricing](https://www.geoapify.com/pricing/) / [Terms](https://www.geoapify.com/terms-and-conditions/)

The browser requests visible raster tiles directly from the standard OpenStreetMap HTTPS tile service using normal browser caching and referrer behavior. The map and the location-data footer credit © OpenStreetMap contributors. Public services are best-effort. [OpenStreetMap attribution and ODbL](https://www.openstreetmap.org/copyright) · [Tile usage policy](https://operations.osmfoundation.org/policies/tiles/)

The normal path uses three Gemini requests. The agent allows five tool-decision turns and one structured synthesis. Each Gemini step has a 45-second timeout and one retry on HTTP 503. Tavily has a 15-second timeout. Express admits one session at a time and three requests per IP per 15 minutes.

## Accuracy and limitations

Selections are limited to 50 attractions in one destination. Popularity reflects retrieved evidence. A matching locality is not a municipal boundary check. A translated name or an incomplete provider address can leave a supported attraction without a pin.

## Verification

Run `npm test` in `Backend` for the mocked provider workflow, response contract, location validation, caching, timeouts and request budgets. Run `npm run lint` and `npm run build` in `frontend`.

The dashboard cover photograph, [Shaniwar Wada Pune](https://commons.wikimedia.org/wiki/File:Shaniwar_Wada_Pune.jpg), is by Gaur Himanshu, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The layout crops the original photograph to fit the available space.
