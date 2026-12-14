# CityScout AI

**An AI-powered tourism research agent that discovers popular attractions, explains why they are recommended, and locates them on an interactive map.**

CityScout AI takes a natural-language query such as *“Find the top 5 tourist attractions in Pune”*, researches the web using Tavily, uses Gemini to select attractions based on the retrieved evidence, and retrieves their geographical coordinates using Geoapify.

The key design principle is **popularity first, geography second**. An attraction is not removed from the research report simply because its coordinates are unavailable.

## Screenshots

### Application overview

![CityScout AI application overview](./overall.png)

### Interactive attraction map

![CityScout AI interactive map](./map.png)

### Research report

![CityScout AI research report](./report.png)

## Features

- Natural-language destination, category and attraction-count requests.
- Evidence-based attraction selection and estimated popularity ranking.
- Custom Gemini function-calling agent with two tools.
- Live web research using Tavily and source-backed reports.
- Geoapify location lookup and interactive Leaflet map.
- Attraction cards, agent activity logs, sources tab and Markdown report export.
- Bounded agent execution, cached lookups, input validation and API error handling.
- Unresolved locations remain in the ranked report without fabricated coordinates.

## Architecture

```mermaid
flowchart TD
    U[User query] --> F[React frontend]
    F --> E[Express backend]
    E --> G[Gemini agent]
    G -->|web_search| T[Tavily web search]
    T -->|Website evidence| G
    G -->|More evidence needed| T
    G -->|find_locations: ranked names| L[Geoapify lookup]
    L -->|Location records| B[Report builder]
    G -->|Selected names and evidence| S[Gemini structured synthesis]
    S -->|Descriptions and source IDs| B
    T -->|Stored sources| B
    B --> E
    E -->|JSON response| F
```

### Why popularity first?

An earlier design started with a limited set of geographical candidates and then researched those candidates. This could exclude genuinely popular attractions before the research even began.

The current design separates the responsibilities:

| Component | Responsibility |
| --- | --- |
| Gemini | Understand the query, select tools, rank attractions and write explanations |
| Tavily | Retrieve web evidence and original source URLs |
| Geoapify | Locate selected attractions and supply coordinates |
| Node.js backend | Execute tools, validate results, preserve ranking and merge data |
| React + Leaflet | Present the report, map and research activity |

## How the AI agent works

The application implements its own tool-calling loop rather than relying on an agent framework such as LangChain.

### Example: Find the top 3 attractions in Jaipur

1. The frontend submits the user's query to the Express backend.
2. Gemini receives the query, system instructions and tool declarations. Initially, only `web_search` is allowed.
3. Gemini requests a search query. Node.js executes Tavily and stores the website titles, URLs and excerpts with source IDs such as `S1` and `S2`.
4. The backend appends Gemini's original function call and the tool response to the conversation history. Gemini can then request further research or select attractions.
5. Gemini calls `find_locations` with the city, country and ordered attraction names. The backend checks that the names appear in retrieved evidence and removes normalised duplicates.
6. Geoapify looks up each selected attraction. The backend validates provider records and preserves unmatched attractions with null coordinates.
7. A final Gemini request produces structured JSON containing descriptions, popularity reasons and source IDs. It receives the research evidence, not the provider coordinates.
8. The report builder merges Gemini's explanations with the original location records and stored source URLs. The backend returns the result to the frontend.

### Function calling: the central concept

Gemini does not execute JavaScript functions itself. A tool declaration describes the name, purpose and parameters of a function. Gemini returns a request to call that function, and our backend executes it.

```mermaid
sequenceDiagram
    participant B as Node.js backend
    participant G as Gemini
    participant T as Tavily
    participant P as Geoapify
    B->>G: Query + instructions + allowed tools
    G-->>B: web_search(query)
    B->>T: Search web
    T-->>B: Sources
    B->>G: Conversation history + tool results
    G-->>B: find_locations(city, country, places)
    B->>P: Look up selected names
    P-->>B: Coordinates and addresses
    B->>G: Selected names + evidence + report schema
    G-->>B: Structured JSON report
    Note over B: Merge report, sources and coordinates
```

Additional web searches may occur before location lookup.

### The two tools

**1. `web_search`** — researches popularity using Tavily.

```json
{
  "name": "web_search",
  "args": { "query": "Popular tourist attractions in Jaipur" }
}
```

Returns website titles, URLs and excerpts; the agent adds source IDs.

**2. `find_locations`** — retrieves locations for the selected names.

```json
{
  "name": "find_locations",
  "args": {
    "city": "Jaipur",
    "country": "India",
    "places": ["Hawa Mahal", "City Palace", "Jantar Mantar"]
  }
}
```

Returns provider records with addresses, coordinates and geocoding status. One tool call can trigger multiple provider API requests.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| Interactive maps | Leaflet |
| Backend | Node.js, Express, JavaScript (ES modules) |
| LLM | Google Gemini (`@google/genai`) |
| Web research | Tavily (`@tavily/core`) |
| Geocoding | Geoapify forward geocoding API |

## Project structure

```text
CityScout AI/
├── Backend/
│   ├── agents/
│   │   ├── researchAgent.js
│   │   └── researchReport.js
│   ├── tools/
│   │   ├── webSearch.js
│   │   └── findLocations.js
│   ├── server.js
│   ├── package.json
│   └── .env                 # Local only; never commit
├── frontend/                # React application
├── overall.png
├── map.png
├── report.png
└── README.md
```

## Backend code guide (quick revision)

### 1. `server.js` — Entry point

Receives research requests, validates input, applies request limits, calls `researchAgent()` and returns JSON. The agent contains the research logic; Express handles HTTP communication.

### 2. `tools/webSearch.js` — Internet research

| Function | What it does |
| --- | --- |
| `webSearch(query)` | Calls Tavily with basic search and up to five results; filters invalid URLs and returns title, URL and content |

`await client.search(...)` performs the actual API request. `.filter()` removes unwanted records and `.map()` extracts the fields we need.

### 3. `tools/findLocations.js` — Geocoding

| Function | What it does |
| --- | --- |
| `normalize(value)` | Standardises case, Unicode and punctuation for comparison |
| `lookup(name, city, country)` | Builds URL parameters, checks the cache, calls Geoapify and stores results |
| `matches(row, name, city, country)` | Validates provider ID, type, name, city, country and coordinate ranges |
| `findLocations({ city, country, places })` | Loops through names, selects validated location records and returns an array |

Lookup results are cached for one hour, with a 300-entry limit. Requests have a timeout, minimum spacing and rate-limit backoff. A provider failure is handled per attraction rather than discarding the entire research session.

A missing match leaves latitude and longitude as `null`. Exact-name matching can miss aliases such as Temple versus Mandir. Accepting the first validated candidate, as in the proposed simplified lookup, also risks choosing incorrectly when multiple distinct locations share a name.

### 4. `agents/researchAgent.js` — Agent orchestration

This is the central file. It declares the two tools, configures Gemini and controls the decision → action → observation loop.

| Function | What it does |
| --- | --- |
| `generate(request)` | Sends a request to the configured Gemini model |
| `askGemini(request, call)` | Calls Gemini and retries HTTP 503 once after a short delay |
| `validText(value, limit)` | Checks model-generated text arguments |
| `researchAgent(query, dependencies)` | Runs the bounded research loop and final synthesis |

**Important variables:**

| Variable | Purpose |
| --- | --- |
| `contents` | Conversation history: user query, model calls and tool responses |
| `sources` | Map keyed by website URL; stores IDs and evidence |
| `searches` | Map keyed by search query; caches Tavily results within the session |
| `logs` | Records tool activity for the frontend |
| `allowed` | Names of tools permitted in the current iteration |
| `selected` | Map keyed by normalised attraction name, removing duplicates while preserving insertion order |
| `evidence` | Array of collected source objects |
| `names` | Ordered array of selected attraction names |
| `locations` | Geoapify-backed location records |
| `final` | Final structured Gemini response |

The loop permits at most five tool-selection iterations and three unique web searches. The final synthesis is a separate Gemini request. Cached searches may still consume an iteration. The backend enforces a maximum of 50 attraction names; the user's requested count is primarily controlled by the model instructions.

```text
Initialize conversation history, sources, searches and logs
FOR up to five iterations:
    Decide allowed tools
    Ask Gemini for a function call
    IF web_search:
        Search Tavily (or reuse cached results)
        Store sources and append tool result to history
        Continue loop
    ELSE IF find_locations:
        Validate and deduplicate selected names
        Retrieve their locations
        Ask Gemini for structured research explanations
        Merge report, locations and sources
        Return final result
THROW error if execution limit is reached
```

The injectable `call`, `search` and `locate` functions allow automated tests to substitute mock responses instead of consuming API credits.

### 5. `agents/researchReport.js` — Final report builder

| Export/function | What it does |
| --- | --- |
| `ResearchError` | Custom research-related error type |
| `reportSchema` | Describes the expected structured Gemini output |
| `mentions(source, name)` | Checks whether normalised source text contains the attraction name as a complete phrase |
| `prose(value)` | Rejects non-string values and certain link/HTML patterns; not a complete sanitiser |
| `buildReport(raw, locations, sources)` | Parses JSON, joins data by attraction name, validates source IDs and creates the Markdown report |

`buildReport()` iterates over the original location records instead of Gemini's final attraction list. This preserves the original selection and ranking, even if Gemini reorders or omits entries.

- `supporting`: retrieved sources mentioning the attraction.
- `cited`: supporting sources whose IDs Gemini explicitly cited.
- `sourceUrls`: URLs from cited sources, or supporting sources if no valid citation exists.

When a valid explanation or citation is missing, the builder uses generic fallback text. Source checks establish that the attraction is mentioned, not that every generated claim is proven.

## Example API response

`POST /api/research`

```json
{
  "query": "Find the top 3 tourist attractions in Jaipur"
}
```

Illustrative abbreviated response (not live research output):

```json
{
  "success": true,
  "extractionStatus": "complete",
  "intent": { "city": "Jaipur", "country": "India" },
  "attractions": [
    {
      "id": "P1",
      "rank": 1,
      "name": "Hawa Mahal",
      "latitude": 26.92,
      "longitude": 75.82,
      "geocodingStatus": "matched",
      "geocodingSource": "geoapify",
      "description": "A historic palace.",
      "popularityReason": "Frequently recommended in tourism guides.",
      "sourceUrls": ["https://example.com/jaipur"]
    }
  ],
  "answer": "Markdown research report...",
  "logs": [],
  "sources": [],
  "steps": 3
}
```

The full response also includes the original query and duration. `complete` currently means at least one attraction was returned, not that every requested attraction was found or mapped. Coordinates and URLs above are illustrative only.

## Getting started

### Prerequisites

- A modern Node.js version supporting built-in `fetch` and `AbortSignal.timeout` (Node.js 20+ recommended).
- npm and API keys for Gemini, Tavily and Geoapify.

### Backend

From the repository root:

```bash
cd Backend
npm install
```

Create `Backend/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_available_gemini_model_id
TAVILY_API_KEY=your_tavily_api_key
GEOAPIFY_API_KEY=your_geoapify_api_key
PORT=5000
FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
node server.js
```

### Frontend

In a separate terminal, from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Ensure the frontend API configuration points to the backend (normally `http://localhost:5000`).

Keep API keys on the backend and exclude `.env` from version control.

## Testing and reported verification

The refactor was reported to pass eight backend tests, frontend lint, production build and a browser check using fixture data. The full live research path was not verified at that point because Gemini returned HTTP 503 twice.

An independent live lookup of five previously selected Pune attractions mapped four successfully. The unresolved attraction had a Temple/Mandir naming difference. This is a location-only result, not a successful end-to-end live agent run.

## Limitations and future improvements

- Rankings are estimates based on retrieved tourism evidence, not verified visitor-count rankings unless reliable statistics are available.
- A source mentioning an attraction does not guarantee every generated claim is supported.
- City-name matching does not independently verify exact municipal boundaries.
- Strict name matching can reject legitimate aliases and transliterations.
- External provider availability, quota and data quality affect results.
- Future improvements could include lightweight alias handling, better partial-result status and more live integration tests.

## Interview revision: explain the project in 60 seconds

CityScout AI is a tourism research agent that I built using Gemini, Tavily, Geoapify and a React frontend. The user enters a destination and the number of attractions they want. Gemini uses function calling to request a web search, and my Node.js backend executes Tavily and returns the evidence to the model. Gemini then selects and ranks attractions based on that evidence and requests their locations. The backend validates and retrieves coordinates from Geoapify. A final structured Gemini response supplies descriptions and citation IDs, which my report builder combines with the original coordinates and source URLs. The frontend displays the results on an interactive map along with a research report. I implemented the agent loop myself to understand how tool calling, state management and evidence-based responses work.

### Quick interview questions

| Question | Answer |
| --- | --- |
| Why is it an AI agent? | The model selects actions based on observations, within backend-enforced tools and limits. |
| Does Gemini execute tools? | No. It requests tool calls; Node.js executes them. |
| How does it remember search results? | The backend sends conversation history and tool responses in subsequent requests. |
| Why use Maps? | To deduplicate sources and attractions and cache searches. JavaScript Map preserves insertion order. |
| Why not ask Gemini for coordinates? | Provider data is more appropriate than model-generated guesses. |
| Why use structured JSON? | Predictable fields make validation and frontend rendering easier. |
| How are citations handled? | The model cites source IDs; the backend resolves those IDs to retrieved URLs. |
| How many API calls? | In an ideal five-attraction session: three Gemini requests, one Tavily request and five uncached Geoapify requests. Additional searches, caches and retries change this. |
| How do you prevent infinite loops? | A fixed iteration budget and a limit on unique web searches. |
| What if geocoding fails? | Keep the attraction and its rank in the report, with null coordinates. |

## API documentation

- [Google Gemini API](https://ai.google.dev/gemini-api/docs)
- [Tavily](https://docs.tavily.com/)
- [Geoapify forward geocoding](https://apidocs.geoapify.com/docs/geocoding/forward-geocoding/)
- [Leaflet](https://leafletjs.com/)
