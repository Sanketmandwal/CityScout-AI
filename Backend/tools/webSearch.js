
import "dotenv/config";
import { tavily } from "@tavily/core";

const client = tavily({
    apiKey: process.env.TAVILY_API_KEY
});

export async function webSearch(query) {

    const response = await client.search(query, {
        searchDepth: "basic",
        maxResults: 5, timeout: 15
    });

    return response.results.filter(result => {
        try { return ["https:", "http:"].includes(new URL(result.url).protocol) && !/[<>\s]/.test(result.url); }
        catch { return false; }
    }).map(result => ({
        title: result.title,
        url: result.url,
        content: result.content
    }));
}
