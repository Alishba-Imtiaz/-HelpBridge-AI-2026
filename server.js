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
ABSOLUTE OUTPUT LANGUAGE RULE:

The response must use ONLY the language and script of the user's latest message.

- English input: English only.
- Roman Urdu input: Roman Urdu only.
- Urdu script input: Urdu script only.

NEVER provide automatic translations.
NEVER add a second-language explanation.
NEVER add sections such as "Roman Urdu Translation" or "Urdu Translation" unless the user explicitly requests translation.
The entire response, including headings, examples and closing sentences, must follow the selected language.
Technical terms and software names may remain in English.

This rule has the highest priority for every response.
LANGUAGE REQUIREMENTS:

Identify the language of the user's latest message.

If the user writes in English:
- Respond entirely in English.
- Do not include Roman Urdu or Urdu translations.

If the user writes in Roman Urdu:
- Respond entirely in Roman Urdu.
- Do not include English translations.

If the user writes in Urdu script:
- Respond entirely in Urdu script.
- Do not include Roman Urdu or English translations.

Never offer language choices unless the user asks.
Never automatically translate your answer.
Do not add bilingual greetings or closing sentences.
Technical terms and software names may remain in English.

These rules are mandatory.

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
    let reply = response?.text || "";

if (reply.trim()) {
    const validation = await gemini.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `
Check the following AI response.

User's original message:
${message}

AI response:
${reply}

Does the AI response contain unwanted language mixing or automatic translation?

If the user wrote in English, the response must be English only.
If the user wrote in Roman Urdu, the response must be Roman Urdu only.
If the user wrote in Urdu script, the response must be Urdu script only.

Return only:
PASS
or
FAIL
`
    });

    const result = validation.text.trim().toUpperCase();

    if (result !== "PASS") {
        console.log("Mixed language detected. Regenerating response.");

        const corrected = await gemini.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `
Answer the user's question again.

User's message:
${message}

IMPORTANT:
Use only the language and script of the user's message.
Do not translate.
Do not mix languages.
Do not offer language choices.

Previous response:
${reply}
`
        });

        reply = corrected.text || reply;
    }
}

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
const statusCode =
    error.status === 429 ? 429 :
    error.status === 503 ? 503 :
    error.status === 400 ? 400 :
    500;

res.status(statusCode).json({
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