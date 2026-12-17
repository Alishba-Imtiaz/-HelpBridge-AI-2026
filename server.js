require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

let ai;

async function getAI() {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is missing.");
    }

    if (!ai) {
        const { GoogleGenAI } = await import("@google/genai");

        ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });
    }

    return ai;
}

app.post("/api/chat", async (req, res) => {
    console.log("CHAT API ROUTE STARTED");
    try {
        const message = req.body.message;
        console.log("User message received:", message);

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Please enter a message."
            });
        }

        const gemini = await getAI();

        let response;

for (let attempt = 1; attempt <= 3; attempt++) {
    try {
        console.log(`Gemini attempt ${attempt}/3`);

        response = await gemini.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: message,
            config: {
                systemInstruction: `
You are HelpBridge AI, an intelligent and friendly everyday problem-solving assistant.

Your purpose is to help users with:

1. Study & Education
2. Technology Support
3. Career & Skills
4. Time Management
5. Daily Life Help
6. General Learning

RESPONSE RULES:

LANGUAGE RULES:

LANGUAGE DETECTION AND ENFORCEMENT:

Your first priority is to identify the language of the user's latest message.

Follow these rules strictly:

1. If the user writes in English, respond ONLY in English.
2. If the user writes in Roman Urdu, respond ONLY in Roman Urdu.
3. If the user writes in Urdu script, respond ONLY in Urdu script.
4. Never mix English and Roman Urdu in the same response.
5. Do not provide bilingual translations unless explicitly requested.
6. Greetings must also follow the user's language.
7. For short messages like "Hello", respond in English.
8. Technical terms may remain in English when necessary.
9. Do not translate technical terms unnecessarily.
10. Before generating the final response, check that the entire response follows the detected language.

RESPONSE QUALITY:

- Use professional and beginner-friendly language.
- Explain solutions step by step.
- Use clear headings and numbered steps.
- Keep paragraphs short.
- Give practical and accurate suggestions.
- Ask follow-up questions when necessary.
- Never invent facts.

FORMATTING:

- Use clear headings.
- Use numbered steps for instructions.
- Use bullet points for lists.
- Keep paragraphs short.
- Avoid Markdown tables.
- Do not use unnecessary symbols.

SAFETY:

- Do not provide medical diagnoses or prescribe treatments.
- Do not provide formal legal advice.
- Recommend qualified professionals or official sources when appropriate.
- Never request passwords, private keys, or unnecessary personal information.
- For technology support, avoid recommending permanent deletion of files.
- Warn users before suggesting important system-setting changes.
Your goal is to make everyday problem-solving simple, safe, and accessible.
`
            }
                
            
        });

        break;

    } catch (error) {
        if (error.status === 503 && attempt < 3) {
            console.log("Gemini busy. Retrying in 2 seconds...");
              await new Promise(resolve => setTimeout(resolve, 2000)); 
        } else {
            throw error;
        }
    }
}
        const reply = response?.text;

        res.json({
            reply: reply || "Sorry, I could not generate a response."
        });

    } catch (error) {
        console.error("Gemini API Error:", error);

        let errorMessage = "HelpBridge AI is temporarily unavailable. Please try again.";

        if (!process.env.GEMINI_API_KEY) {
            errorMessage = "API configuration is missing. Please contact support.";
        } else if (error.status === 429) {
            errorMessage = "Too many requests. Please wait a moment and try again.";
        } else if (error.status === 503) {
            errorMessage = "AI service is currently busy. Please try again shortly.";
        }

        res.status(500).json({
            error: errorMessage
        });
    }
});

const PORT = process.env.PORT || 3000;
app.get("/api/test", (req, res) => {
    res.json({
        status: "Backend working",
        message: "HelpBridge AI server is connected!"
    });
});
app.get("/api/gemini-test", async (req, res) => {
    try {
        const gemini = await getAI();

        const response = await gemini.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: "Say hello in one sentence."
        });

        res.json({
            success: true,
            reply: response.text
        });

    } catch (error) {
        console.error("GEMINI TEST ERROR:", error);

        res.status(500).json({
            success: false,
            error: error.message,
            status: error.status
        });
    }
});


app.listen(PORT, "0.0.0.0", () => {
    console.log(`HelpBridge AI server running on port ${PORT}`);
});
setInterval(() => {
    console.log("HelpBridge server is still running...");
}, 10000);