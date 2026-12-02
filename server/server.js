
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import process from "node:process";

dotenv.config({ path: "server/.env" });

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 5000;
const MODEL = "gemini-2.5-flash";

const allowedActions = [
  "answer",
  "navigate",
  "navigate_explain",
  "focus_planet",
  "scroll"
];

const allowedDestinations = ["home", "explore-space", "earth"];

const allowedPlanets = [
  "Mercury", "Venus", "Earth", "Mars", "Jupiter",
  "Saturn", "Uranus", "Neptune", "Sun"
];

// Gemini is optional. Server can run without an API key.
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) return null;

  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta"
  });
}

// HEALTH CHECK
app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "AstroX AI Agent is running!",
    gemini: process.env.GEMINI_API_KEY ? "configured" : "not configured"
  });
});

// Direct navigation without Gemini
function handleLocalCommand(question) {
  const q = question.toLowerCase().trim();

  const wantsExplain = /\b(explain|describe|tell me about|samjhao|batao)\b/.test(q);

  // Scroll commands
  if (/\b(scroll down|go down|neeche scroll|neeche jao)\b/.test(q)) {
    return {
      action: "scroll",
      destination: "",
      topic: "",
      scrollDirection: "down",
      answer: "Scrolling down.",
      speak: true
    };
  }

  if (/\b(scroll up|go up|upar scroll|upar jao)\b/.test(q)) {
    return {
      action: "scroll",
      destination: "",
      topic: "",
      scrollDirection: "up",
      answer: "Scrolling up.",
      speak: true
    };
  }

  // Planet focus commands
  const planet = allowedPlanets.find(p =>
    new RegExp(`\\b(show|focus|zoom|display|dikhao|dikhaye)\\s+(me\\s+)?${p}\\b`, "i").test(q)
  );

  if (planet) {
    return {
      action: "focus_planet",
      destination: "explore-space",
      topic: planet,
      scrollDirection: "",
      answer: `Showing ${planet}.`,
      speak: true
    };
  }

  // Page navigation
  let destination = "";

  if (/\b(explore space|explorer space|solar system|galaxy|space exploration)\b/.test(q)) {
    destination = "explore-space";
  } else if (/\b(earth page|open earth|show earth page|earth information)\b/.test(q)) {
    destination = "earth";
  } else if (/\b(home page|homepage|go home|open home|back to home)\b/.test(q)) {
    destination = "home";
  }

  if (destination) {
    return {
      action: wantsExplain ? "navigate_explain" : "navigate",
      destination,
      topic: "",
      scrollDirection: "",
      answer: wantsExplain
        ? "Opening the page. Let me explain it."
        : "Opening the page.",
      speak: true
    };
  }

  return null;
}

// Parse Gemini JSON safely
function parseAgentResponse(text) {
  if (!text || typeof text !== "string") {
    throw new Error("Empty response received from Gemini.");
  }

  let cleaned = text.trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("Gemini did not return valid JSON.");
  }

  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
}

// Normalize Gemini response
function normalizeAgent(agent) {
  if (!agent || typeof agent !== "object") {
    throw new Error("Invalid AI response.");
  }

  if (!allowedActions.includes(agent.action)) {
    agent.action = "answer";
  }

  if (!allowedDestinations.includes(agent.destination)) {
    agent.destination = "";
  }

  const matchedPlanet = allowedPlanets.find(
    p => typeof agent.topic === "string" &&
    p.toLowerCase() === agent.topic.trim().toLowerCase()
  );

  agent.topic = matchedPlanet || "";

  if (!["up", "down"].includes(agent.scrollDirection)) {
    agent.scrollDirection = "";
  }

  if (agent.action === "navigate_explain" && !agent.destination) {
    agent.destination = "explore-space";
  }

  if (agent.action === "focus_planet") {
    agent.destination = "explore-space";

    if (!agent.topic) {
      agent.action = "answer";
      agent.answer = "Which planet would you like to explore?";
    }
  }

  if (agent.action === "scroll" && !agent.scrollDirection) {
    agent.action = "answer";
    agent.answer = "Would you like to scroll up or down?";
  }

  return {
    action: agent.action,
    destination: agent.destination,
    topic: agent.topic,
    scrollDirection: agent.scrollDirection,
    answer: typeof agent.answer === "string" ? agent.answer : "",
    speak: agent.speak !== false
  };
}

// ASTROX VOICE AGENT
app.post("/api/agent", async (req, res) => {
  try {
    const {
      question,
      language = "en",
      currentPage = "home"
    } = req.body;

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        error: "Please provide a voice request."
      });
    }

    console.log("AstroX request:", question);

    // First try local navigation. Gemini is not needed.
    const localResponse = handleLocalCommand(question);

    if (localResponse) {
      console.log("LOCAL ACTION:", localResponse);
      return res.json(localResponse);
    }

    // Gemini is only needed for explanations and general questions.
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        action: "answer",
        destination: "",
        topic: "",
        scrollDirection: "",
        answer: "AstroX navigation is available, but AI explanations are currently unavailable because the Gemini API key is not configured.",
        speak: true
      });
    }

    const prompt = `
You are AstroX, a voice-first space exploration assistant.

Understand English, Hindi and Hinglish.
Interpret speech recognition mistakes and casual sentences.

Available actions:
answer, navigate, navigate_explain, focus_planet, scroll

Allowed destinations:
home, explore-space, earth

Allowed planets:
Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, Sun

Rules:
- Explore Space means the 3D solar system page.
- Navigate when the user wants to open a page.
- navigate_explain when the user wants to open and understand a page.
- focus_planet when the user wants to focus on a planet.
- scroll for scrolling requests.
- Do not navigate just because a planet is mentioned.
- Never invent pages or planets.
- Respond in the user's language.
- Keep answers concise.
- Return ONLY valid JSON.

Return this structure:
{
  "action": "answer",
  "destination": "",
  "topic": "",
  "scrollDirection": "",
  "answer": "Helpful response",
  "speak": true
}

User request: ${JSON.stringify(question)}
User language: ${JSON.stringify(language)}
Current page: ${JSON.stringify(currentPage)}
`;

    const result = await ai.models.generateContent({
      model: MODEL,
      contents: prompt
    });

    const agent = parseAgentResponse(result.text || "");
    const response = normalizeAgent(agent);

    console.log("GEMINI ACTION:", response);

    return res.json(response);

  } catch (error) {
    console.error("ASTROX AGENT ERROR:", error);

    return res.json({
      action: "answer",
      destination: "",
      topic: "",
      scrollDirection: "",
      answer: "Sorry, I could not process that request right now.",
      speak: true
    });
  }
});

// NORMAL QUESTION ANSWER API
app.post("/api/ask", async (req, res) => {
  try {
    const { question, language = "en" } = req.body;

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        error: "Please provide a question."
      });
    }

    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        error: "Gemini AI is unavailable. API key is not configured."
      });
    }

    const result = await ai.models.generateContent({
      model: MODEL,
      contents: `
You are AstroX, a friendly space-learning assistant.
Answer accurately and simply for a student.
Use examples when useful.
Avoid unnecessarily complicated language.

User language: ${language}
Question: ${question}
`
    });

    return res.json({
      answer: result.text || "I could not generate an answer."
    });

  } catch (error) {
    console.error("GEMINI ASK ERROR:", error);

    return res.status(503).json({
      error: "Gemini response is temporarily unavailable."
    });
  }
});

// START SERVER
app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("AstroX AI Agent running!");
  console.log(`Gemini: ${process.env.GEMINI_API_KEY ? "Configured" : "Not configured - local navigation enabled"}`);
  console.log(`Backend port: ${PORT}`);
  console.log("Agent API: /api/agent");
  console.log("Question API: /api/ask");
  console.log("--------------------------------");
});
