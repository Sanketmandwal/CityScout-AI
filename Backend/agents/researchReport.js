import { normalize } from "../tools/findLocations.js";

export class ResearchError extends Error {}

const text = { type: "string" };
const fields = { name: text, rank: { type: "integer" }, description: text, popularityReason: text,
    sourceIds: { type: "array", items: text } };
export const reportSchema = {
    type: "object", properties: {
        attractions: { type: "array", items: { type: "object", properties: fields, required: Object.keys(fields) } },
        rankingCriteria: text, limitations: text
    }, required: ["attractions", "rankingCriteria", "limitations"]
};

export function mentions(source, name) {
    const excerpt = normalize(source.title + " " + source.content);
    return (" " + excerpt + " ").includes(" " + normalize(name) + " ");
}

function prose(value) {
    if (typeof value !== "string" || /https?:|www\.|\]\s*\(|<|\]\s*:/i.test(value)) return "";
    return value.trim();
}

export function buildReport(raw, locations, sources) {
    let report;
    try { report = JSON.parse(raw); }
    catch { throw new ResearchError("Gemini returned an unreadable research report."); }
    if (!Array.isArray(report?.attractions)) throw new ResearchError("Gemini omitted the structured attraction list.");
    const attractions = locations.map((place, index) => {
        const item = report.attractions.find(row => normalize(row?.name) === normalize(place.name));
        const supporting = sources.filter(source => mentions(source, place.name));
        const cited = supporting.filter(source => item?.sourceIds?.includes(source.id));
        return { ...place, rank: index + 1,
            description: cited.length && prose(item.description) || "Named in the retrieved research.",
            popularityReason: cited.length && prose(item.popularityReason) || "The retrieved sources mention this attraction. A more specific ranking explanation was unavailable.",
            sourceUrls: (cited.length ? cited : supporting).map(source => source.url) };
    });
    const sections = [prose(report.rankingCriteria) || "Ranking follows the selection from the retrieved tourism sources.",
        prose(report.limitations), "Exact municipal boundary membership was not independently verified."];
    for (const place of attractions) {
        const links = place.sourceUrls.map((url, i) => `[Source ${i + 1}](<${url}>)`).join(" / ");
        sections.push(`### ${place.rank}. ${place.name}`, place.description, place.popularityReason, links);
    }
    return { answer: sections.filter(Boolean).join("\n\n"), attractions,
        extractionStatus: attractions.length ? "complete" : "no_attractions" };
}
