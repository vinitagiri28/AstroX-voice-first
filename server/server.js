
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import process from "node:process";

dotenv.config({ path: "server/.env" });

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Check API key
if (!process.env.GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY missing. Check server/.env");
  process.exit(1);
}

// Gemini configuration
// IMPORTANT: apiVersion is TOP LEVEL
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta"
});

const MODEL = "gemini-2.5-flash";

const allowedActions = [
  "answer",
  "navigate",
  "navigate_explain",
  "focus_planet",
  "scroll"
];

const allowedDestinations = [
  "home",
  "explore-space",
  "earth"
];

const allowedPlanets = [
  "Mercury",
  "Venus",
  "Earth",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Sun"
];

// HEALTH CHECK
app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "AstroX AI Agent is running!"
  });
});

// Extract JSON safely from Gemini response
function parseAgentResponse(text) {
  if (!text || typeof text !== "string") {
    throw new Error("Empty response received from Gemini.");
  }

  let cleaned = text.trim();

  // Remove Markdown code fences if present
  cleaned = cleaned
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  // Extract JSON object if extra text is returned
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("Gemini did not return a valid JSON object.");
  }

  cleaned = cleaned.slice(firstBrace, lastBrace + 1);

  return JSON.parse(cleaned);
}

// Validate and normalize response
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
    planet =>
      typeof agent.topic === "string" &&
      planet.toLowerCase() === agent.topic.trim().toLowerCase()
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
    agent.answer = "Would you like me to scroll up or down?";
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

// ASTROX NATURAL LANGUAGE VOICE AGENT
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

    const prompt = `
You are AstroX, an intelligent voice-first space exploration assistant.

You are working inside a website called AstroX.

Understand English, Hindi and Hinglish.
Understand speech recognition mistakes and casual sentences.
Interpret the meaning, not just exact keywords.

WEBSITE PAGES:

1. home:
AstroX homepage.

2. explore-space:
A 3D solar system and galaxy exploration page.
It contains the Sun, Mercury, Venus, Earth, Mars,
Jupiter, Saturn, Uranus and Neptune.

3. earth:
A separate Earth information page.

AVAILABLE ACTIONS:

answer:
For normal questions and explanations.

navigate:
When the user wants to open or visit a page.

navigate_explain:
When the user wants to open a page and receive an explanation.

focus_planet:
When the user wants to see or focus on a planet.

scroll:
When the user requests scrolling up or down.

EXAMPLES:

User: Open Explorer space page and explain it.
Action: navigate_explain
Destination: explore-space

User: Take me to the solar system.
Action: navigate
Destination: explore-space

User: Show me Mars in 3D.
Action: focus_planet
Destination: explore-space
Topic: Mars

User: Open Earth page.
Action: navigate
Destination: earth

User: Why is Mars red?
Action: answer

User: Scroll down.
Action: scroll
Scroll direction: down

IMPORTANT RULES:

- "Explore space", "Explorer space", "Express space"
  and similar variations mean the Explore Space page in AstroX context.
- Do not navigate just because a planet is mentioned.
- Understand the complete sentence before choosing an action.
- Never invent website pages or planet names.
- Use only the allowed actions and destinations.
- Keep responses concise and student-friendly.
- If asked to explain Explore Space, mention its 3D solar system,
  planets, orbits and galaxy exploration.
- Respond in the user's language.
- Hindi requests get Hindi responses.
- English requests get English responses.
- Hinglish requests get natural Hinglish responses.
- Return ONLY a JSON object. No Markdown or extra text.

USER REQUEST:
${JSON.stringify(question)}

USER LANGUAGE:
${JSON.stringify(language)}

CURRENT PAGE:
${JSON.stringify(currentPage)}

Return exactly this JSON structure:

{
  "action": "answer",
  "destination": "",
  "topic": "",
  "scrollDirection": "",
  "answer": "Helpful response in the user's language",
  "speak": true
}
`;

    console.log("AstroX Agent request received:", question);

    const result = await ai.models.generateContent({
      model: MODEL,
      contents: prompt
    });

    const agent = parseAgentResponse(result.text || "");
    const response = normalizeAgent(agent);

    console.log("ASTROX ACTION:", response);

    return res.json(response);

  } catch (error) {
    console.error("ASTROX AGENT ERROR:", error);

    return res.status(500).json({
      error: "AstroX could not process that request.",
      details: error.message
    });
  }
});

// NORMAL QUESTION ANSWER API
app.post("/api/ask", async (req, res) => {
  try {
    const {
      question,
      language = "en"
    } = req.body;

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        error: "Please provide a question."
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

Question:
${question}
`
    });

    return res.json({
      answer: result.text || "I could not generate an answer."
    });

  } catch (error) {
    console.error("GEMINI ASK ERROR:", error);

    return res.status(500).json({
      error: "Gemini response failed.",
      details: error.message
    });
  }
});

// START SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("AstroX AI Agent running!");
  console.log("Gemini API version: v1beta");
  console.log(`Backend: http://localhost:${PORT}`);
  console.log("Agent API: /api/agent");
  console.log("Question API: /api/ask");
  console.log("--------------------------------");
});
