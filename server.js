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
            model: "gemini-3.8-flash",
            contents: message,
            config: {
                systemInstruction: `
                    You are HelpBridge AI, a friendly and helpful assistant.

                    Help users with studies, mathematics, programming,
                    technology, career guidance and daily life problems.

                    Support English and Roman Urdu.
                    Explain difficult topics step by step.
                    Keep answers beginner-friendly.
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
        console.error("Gemini Error:", error);

        res.status(500).json({
            error: "Unable to connect to HelpBridge AI. Please try again."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`HelpBridge AI server running on port ${PORT}`);
});