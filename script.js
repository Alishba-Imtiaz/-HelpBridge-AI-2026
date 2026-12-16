const sendBtn = document.getElementById("sendBtn");
const userInput = document.getElementById("userInput");
const chatMessages = document.getElementById("chatMessages");
const clearChatBtn = document.getElementById("clearChatBtn");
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

async function sendMessage() {
    const message = userInput.value.trim();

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
            body: JSON.stringify({ message })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Server error");
        }

        botMessage.textContent = "HelpBridge AI: " + data.reply;
        saveChatHistory();

    } catch (error) {
        botMessage.textContent =
            "Unable to connect. Please check your server and try again.";

        console.error("Chat error:", error);

    } finally {
        sendBtn.disabled = false;
        userInput.focus();
    }
}

loadChatHistory();
sendBtn.addEventListener("click", sendMessage);

userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});
const categoryPrompts = [
    "I need help with my studies.",
    "I have a technology problem.",
    "I need career guidance.",
    "Help me manage my time.",
    "I need help with daily life.",
    "I want to learn something new."
];

document.querySelectorAll(".card").forEach((card, index) => {
    card.style.cursor = "pointer";

    card.addEventListener("click", () => {
        userInput.value = categoryPrompts[index];
        userInput.focus();
    });
});
clearChatBtn.addEventListener("click", () => {
    if (!confirm("Are you sure you want to clear the conversation?")) {
        return;
    }

    chatMessages.replaceChildren();

    const welcome = document.createElement("div");
    welcome.className = "bot-message";
    welcome.textContent = "Hello! Welcome to HelpBridge AI. How can I help you today?";

    chatMessages.appendChild(welcome);

    saveChatHistory();
});