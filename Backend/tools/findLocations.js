import { setTimeout as delay } from "node:timers/promises";

export const normalize = value => String(value ?? "").normalize("NFKC").toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

const cache = new Map();
let nextRequest = 0;

// Express admits one session at a time and findLocations awaits each lookup.
async function lookup(name, city, country) {
    const params = new URLSearchParams({
        name, city, country, type: "amenity", lang: "en",
        format: "json", limit: "5", bias: "countrycode:none"
    });
    const key = params.toString();
    const cached = cache.get(key);
    if (cached?.expires > Date.now()) return cached.results;
    if (!process.env.GEOAPIFY_API_KEY) throw Error("Geoapify key missing.");
    if (nextRequest - Date.now() > 250) throw Error("Geoapify rate limit reached.");
    await delay(Math.max(0, nextRequest - Date.now()));
    nextRequest = Date.now() + 250;
    params.set("apiKey", process.env.GEOAPIFY_API_KEY);
    const response = await fetch("https://api.geoapify.com/v1/geocode/search?" + params, {
        signal: AbortSignal.timeout(10000)
    });
    if (response.status === 429) {
        const retry = response.headers.get("retry-after");
        const until = /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry);
        nextRequest = Math.max(Date.now() + 60000, until || 0);
    }
    if (!response.ok) throw Error("Geoapify returned HTTP " + response.status);
    const { results } = await response.json();
    if (!Array.isArray(results)) throw Error("Unexpected Geoapify response.");
    if (cache.size >= 300) cache.delete(cache.keys().next().value);
    cache.set(key, { results, expires: Date.now() + 3600000 });
    return results;
}

function matches(row, name, city, country) {
    return row?.place_id && ["amenity", "building"].includes(row.result_type)
        && [row.name, row.address_line1, ...Object.values(row.name_international || {})]
            .some(alias => normalize(alias) === normalize(name))
        && normalize(row.city) === normalize(city)
        && [row.country, row.country_code].some(value => normalize(value) === normalize(country))
        && Number.isFinite(row.lat) && Math.abs(row.lat) <= 90
        && Number.isFinite(row.lon) && Math.abs(row.lon) <= 180;
}

export async function findLocations({ city, country, places }) {
    const locations = [];
    for (const name of places) {
        const place = {
            id: "P" + (locations.length + 1), name, city, country, category: "Attraction",
            providerPlaceId: null, matchedName: "", address: "", latitude: null, longitude: null,
            geocodingSource: "geoapify", geocodingStatus: "unmatched"
        };
        try {
            const rows = await lookup(name, city, country);
            const first = rows.find(row =>
                matches(row, name, city, country)
            );

            if (first) {
                place.providerPlaceId = first.place_id;
                place.matchedName = first.name || first.address_line1;
                place.address = first.formatted || "";
                place.latitude = first.lat;
                place.longitude = first.lon;
                place.category = first.category || "Attraction";
                place.geocodingStatus = "matched";
            }

        } catch (error) {
            place.geocodingStatus = "provider_error";
            place.failureReason = "Geoapify unavailable or timed out.";
        }
        locations.push(place);
    }
    return locations;
}
