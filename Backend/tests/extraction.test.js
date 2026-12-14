import test from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import { normalizeResult } from "../../frontend/src/researchResult.js";

process.env.GEMINI_API_KEY = process.env.TAVILY_API_KEY = process.env.GEOAPIFY_API_KEY = "fixture";
process.env.GEMINI_MODEL = "fixture";
const { researchAgent } = await import("../agents/researchAgent.js");
const url = "https://example.org/guide";

test("web evidence selects the names before any geocoding; unresolved places keep their rank", async t => {
    const events = [];
    t.mock.method(axios, "request", async () => {
        events.push("tavily");
        return { data: { images: [], results: [{ title: "City guide", url, content: "Museum, Fort and Park are popular." }] } };
    });
    t.mock.method(globalThis, "fetch", async (input, init) => {
        const endpoint = new URL(input.url ?? input);
        if (endpoint.hostname === "api.geoapify.com") {
            const name = endpoint.searchParams.get("name");
            events.push(name);
            assert.equal(endpoint.pathname, "/v1/geocode/search");
            return Response.json({ results: name === "Fort" ? [{ place_id: "fort", result_type: "amenity",
                name, city: "Test City", country: "India", lat: 12, lon: 34 }] : [] });
        }
        events.push("gemini");
        const payload = JSON.parse(init?.body ?? await input.text());
        let part;
        if (events.length === 1) {
            assert.deepEqual(payload.toolConfig.functionCallingConfig.allowedFunctionNames, ["web_search"]);
            part = { functionCall: { name: "web_search", args: { query: "popular attractions" } } };
        } else if (payload.tools) {
            assert.equal(payload.contents.at(-1).parts[0].functionResponse.response.results[0].id, "S1");
            part = { functionCall: { name: "find_locations", args: { city: "Test City", country: "India",
                places: ["Museum", "Fort", "Invented landmark"] } } };
        } else {
            const attractions = ["Fort", "Museum", "Park"].map(name => ({ name, rank: 99, description: name,
                popularityReason: "Recommended by the guide.", sourceIds: ["S1", "S99"], latitude: 90 }));
            part = { text: JSON.stringify({ rankingCriteria: "Guide recommendations.", limitations: "", attractions }) };
        }
        return Response.json({ candidates: [{ content: { role: "model", parts: [part] }, finishReason: "STOP" }] });
    });
    const result = await researchAgent("Select two popular attractions");
    assert.ok(normalizeResult(result));
    assert.deepEqual(events, ["gemini", "tavily", "gemini", "Museum", "Fort", "gemini"]);
    assert.deepEqual(result.attractions.map(p => [p.rank, p.name, p.latitude]), [[1, "Museum", null], [2, "Fort", 12]]);
    assert.deepEqual(result.attractions[0].sourceUrls, [url]);
    assert.match(result.answer, /### 1\. Museum/);
});

test("repeated searches are cached and terminate within five turns", async () => {
    let turns = 0, searches = 0;
    const call = async () => {
        turns++;
        const functionCall = { name: "web_search", args: { query: "same" } };
        return { functionCalls: [functionCall], candidates: [{ content: { role: "model", parts: [{ functionCall }] } }] };
    };
    await assert.rejects(researchAgent("test", { call, search: async () => { searches++; return []; } }), /step limit/);
    assert.deepEqual([turns, searches], [5, 1]);
});

for (const [status, attempts] of [[503, 2], [429, 1]]) {
    test("Gemini HTTP " + status + " attempt limit", async () => {
        let count = 0;
        const call = async () => { count++; throw Object.assign(Error("provider"), { status }); };
        await assert.rejects(researchAgent("test", { call }), /provider/);
        assert.equal(count, attempts);
    });
}
