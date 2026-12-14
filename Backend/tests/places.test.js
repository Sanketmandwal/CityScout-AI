import test from "node:test";
import assert from "node:assert/strict";
import { findLocations } from "../tools/findLocations.js";

process.env.GEOAPIFY_API_KEY = "fixture";
const destination = { city: "Jaipur", country: "India" };
const row = { name: "Fort", place_id: "fort", city: "Jaipur", country: "India",
    lat: 12, lon: 34, result_type: "amenity" };

test("named lookup requires city, country, name and real coordinates; handles duplicates and ambiguity", async t => {
    const fixtures = {
        Fort: [row, { ...row }],
        Palace: [{ ...row, name: "Palace", city: "Other" }],
        Tower: [{ ...row, name: "Tower", country: "Other" }],
        Gate: [row], Museum: [{ ...row, name: "Museum", lat: null }],
        Square: [1, 2].map(n => ({ ...row, name: "Square", place_id: String(n), lon: n })),
        Kila: [{ ...row, name_international: { hi: "Kila" } }]
    };
    let calls = 0;
    t.mock.method(globalThis, "fetch", async url => {
        calls++;
        return Response.json({ results: fixtures[new URL(url).searchParams.get("name")] });
    });
    const places = Object.keys(fixtures);
    const results = await findLocations({ ...destination, places });
    assert.deepEqual(results.map(p => p.geocodingStatus),
        ["matched", "unmatched", "unmatched", "unmatched", "unmatched", "ambiguous", "matched"]);
    await findLocations({ ...destination, places });
    assert.equal(calls, places.length);
});

test("timeout preserves the record; rate limiting spaces lookups and respects cooldown", async t => {
    const starts = [];
    t.mock.method(globalThis, "fetch", async () => {
        starts.push(Date.now());
        if (starts.length === 1) throw new DOMException("timed out", "TimeoutError");
        return new Response(null, { status: 429 });
    });
    const results = await findLocations({ ...destination, places: ["First", "Second", "Third"] });
    assert.ok(results.every(p => p.geocodingStatus === "provider_error" && p.latitude === null));
    assert.equal(starts.length, 2);
    assert.ok(starts[1] - starts[0] >= 240);
});
