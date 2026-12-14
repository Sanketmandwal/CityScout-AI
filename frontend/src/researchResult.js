export function hasLocation(place) {
  return Number.isFinite(place.latitude) && Math.abs(place.latitude) <= 90
    && Number.isFinite(place.longitude) && Math.abs(place.longitude) <= 180;
}

const strings = ["id", "name", "category", "description", "address", "city", "country", "popularityReason"];

function validResult(data) {
  if (!data || typeof data.answer !== "string" || !data.answer.trim() || !Array.isArray(data.logs)
    || !Array.isArray(data.sources) || !data.sources.every(s => s && typeof s.title === "string" && /^https?:\/\//i.test(s.url))
    || !data.logs.every(log => log && typeof log.tool === "string" && typeof log.status === "string")) return false;
  if (data.attractions === undefined) return true;
  const sources = new Set(data.sources.map(s => s.url));
  return Array.isArray(data.attractions) && data.attractions.every(p => p && Number.isInteger(p.rank)
    && strings.every(k => typeof p[k] === "string") && Array.isArray(p.sourceUrls)
    && p.sourceUrls.every(url => sources.has(url)));
}

export const extractionMessages = {
  legacy: "This API returned a report without attraction data. Restart the CityScout backend to load the map upgrade.",
  unknown: "This API returned an empty attraction list without an extraction status. Restart the updated backend for diagnostics.",
  extraction_failed: "The report is available, but its attraction records could not be extracted.",
  validation_failed: "The attraction records did not pass field or source validation. The report and retrieved sources are available.",
  partial: "Some attraction records were excluded during validation."
};

export function normalizeResult(data) {
  if (!validResult(data)) return null;
  const attractions = data.attractions ?? [];
  const extractionStatus = data.attractions === undefined ? "legacy"
    : data.extractionStatus ?? (attractions.length ? "complete" : "unknown");
  return { ...data, attractions, extractionStatus };
}
