const sendBtn = document.getElementById("sendBtn");
const userInput = document.getElementById("userInput");
const chatMessages = document.getElementById("chatMessages");
const clearChatBtn = document.getElementById("clearChatBtn");
let selectedCategory = "";

// Format AI response into clean, readable text
function formatAIResponse(text) {
    return text
        .replace(/\\([*#_`~])/g, "$1")
        .replace(/\r\n/g, "\n")
        .replace(/^#{1,6}\s*/gm, "")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/^\s*[-*]\s+/gm, "• ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

// Save chat history
function saveChatHistory() {
    const messages = Array.from(chatMessages.children).map(message => ({
        className: message.classList.contains("user-message")
            ? "user-message"
            : "bot-message",
        text: message.textContent
    }));

    localStorage.setItem(
        "helpBridgeChatHistory",
        JSON.stringify(messages)
    );
}

// Load previous chat history
function loadChatHistory() {
    const saved = localStorage.getItem("helpBridgeChatHistory");

    if (!saved) return;

    try {
        const messages = JSON.parse(saved);

        if (!Array.isArray(messages)) return;

        chatMessages.replaceChildren();

        messages.forEach(message => {
            if (!["user-message", "bot-message"].includes(message.className)) {
                return;
            }

            const div = document.createElement("div");
            div.className = message.className;
            div.textContent = message.text;

            chatMessages.appendChild(div);
        });

        chatMessages.scrollTop = chatMessages.scrollHeight;

    } catch (error) {
        console.error("Chat history error:", error);
    }
}

// Send message to HelpBridge AI
async function sendMessage() {
    const message = userInput.value.trim();

const messageForAI = selectedCategory
    ? `Selected category: ${selectedCategory}\nUser question: ${message}`
    : message;

    if (!message) {
        userInput.focus();
        return;
    }

    const userMessage = document.createElement("div");
    userMessage.className = "user-message";
    userMessage.textContent = "You: " + message;

    chatMessages.appendChild(userMessage);
    saveChatHistory();

    userInput.value = "";
    sendBtn.disabled = true;

    const botMessage = document.createElement("div");
    botMessage.className = "bot-message";
    botMessage.textContent = "HelpBridge AI is thinking...";

    chatMessages.appendChild(botMessage);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ message: messageForAI })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Server error");
        }

        botMessage.textContent =
            "HelpBridge AI: " + formatAIResponse(data.reply);

        saveChatHistory();

    } catch (error) {
        botMessage.textContent =
            "HelpBridge AI: " + (error.message || "Something went wrong. Please try again.");

        console.error("Chat error:", error);

        saveChatHistory();

    } finally {
        sendBtn.disabled = false;
        userInput.focus();
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

// Load chat when page opens
loadChatHistory();

// Send button
sendBtn.addEventListener("click", sendMessage);

// Enter key support
userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});
// Category prompts
const categoryPrompts = [
    "I need help with my studies.",
    "I have a technology problem.",
    "I need career guidance.",
    "Help me manage my time.",
    "I need help with daily life.",
    "I want to learn something new."
];

// Interactive category cards
const categoryCards = document.querySelectorAll(".card");

categoryCards.forEach((card, index) => {
    card.style.cursor = "pointer";

    card.addEventListener("click", () => {

        selectedCategory =
            card.querySelector("h3").textContent.trim();

        categoryCards.forEach(item => {
            item.classList.remove("selected-category");
        });

        card.classList.add("selected-category");

        userInput.value = categoryPrompts[index];

        userInput.placeholder =
            `Ask a question about ${selectedCategory}...`;

        userInput.focus();
    });
});

// Clear conversation
clearChatBtn.addEventListener("click", () => {
    if (!confirm("Are you sure you want to clear the conversation?")) {
        return;
    }

    chatMessages.replaceChildren();

    const welcome = document.createElement("div");
    welcome.className = "bot-message";
    welcome.textContent =
        "Hello! Welcome to HelpBridge AI. How can I help you today?";

    chatMessages.appendChild(welcome);

    saveChatHistory();
});