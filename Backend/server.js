
import "dotenv/config";
import express from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { researchAgent } from "./agents/researchAgent.js";

import { ResearchError } from "./agents/researchReport.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "10kb" }));

// Limit repeated research requests
const researchLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    message: {
        success: false,
        error: "Research limit reached. Try again later."
    }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "CityScout AI backend is running",
        researchSchemaVersion: 4
    });
});

// Allow one active research session at a time
let researchInProgress = false;

// Research endpoint
app.post("/api/research", researchLimiter, async (req, res) => {

    const { query } = req.body ?? {};

    if (
        typeof query !== "string" ||
        !query.trim() ||
        query.length > 500
    ) {
        return res.status(400).json({
            success: false,
            error: "Enter a valid research query."
        });
    }

    if (researchInProgress) {
        return res.status(429).json({
            success: false,
            error: "Another research session is running."
        });
    }

    researchInProgress = true;

    try {
        const startTime = Date.now();

        const result = await researchAgent(query.trim());

        if (process.env.DEBUG_RESEARCH === "true") console.info("[research]", result.logs);
        return res.json({
            success: true,
            extractionStatus: result.extractionStatus,
            query,
            intent: result.intent,
            attractions: result.attractions,
            answer: result.answer,
            logs: result.logs,
            sources: result.sources,
            steps: result.steps,
            duration: (Date.now() - startTime) / 1000
        });

    } catch (error) {

        console.error("Research failed", error.name, error.status ?? "");
        if (error instanceof ResearchError) {
            return res.status(502).json({ success: false, error: error.message });
        }

        if (error.status === 503) {
            return res.status(503).json({ success: false, error: "Gemini is temporarily unavailable. Try again later." });
        }

        if (error.status === 429) {
            return res.status(429).json({
                success: false,
                error: "AI service quota exhausted. Please try again later."
            });
        }

        return res.status(500).json({
            success: false,
            error: "Research failed. Please try again."
        });

    } finally {
        researchInProgress = false;
    }
});

app.listen(PORT, () => {
    console.log(`CityScout AI running on port ${PORT}`);
});
