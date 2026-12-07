const assistantLogo = new URL("../../../Assets/logo.svg", import.meta.url);

export function createChatMessage(role, content) {
    const human = role === "human";
    const message = document.createElement("article");
    message.className = `chat-message chat-message--${human ? "human" : role}`;

    if (!human) {
        const icon = document.createElement("div");
        icon.className = "chat-message-icon";
        const logo = document.createElement("img");
        logo.src = assistantLogo.href;
        logo.alt = "";
        logo.width = 22;
        logo.height = 22;
        icon.append(logo);
        message.append(icon);
    }

    const body = document.createElement("div");
    body.className = "chat-message-content";

    const name = document.createElement("span");
    name.className = "chat-message-name";
    name.textContent = human ? "You" : "Paidagogos";

    const bubble = document.createElement("div");
    bubble.className = "chat_message chat-message-bubble";
    bubble.append(content);

    body.append(name, bubble);
    message.append(body);
    return message;
}

export function createTypingIndicator() {
    const dots = document.createElement("span");
    dots.className = "typing-dots";
    dots.setAttribute("role", "status");
    dots.setAttribute("aria-label", "Paidagogos is thinking");
    for (let index = 0; index < 3; index += 1) {
        const dot = document.createElement("span");
        dot.setAttribute("aria-hidden", "true");
        dots.append(dot);
    }
    return createChatMessage("ai", dots);
}

export function showChatMessages(messages) {
    const fragment = document.createDocumentFragment();
    for (const message of messages) {
        const role = message.role === "human" ? "human" : "ai";
        fragment.append(createChatMessage(role, message.content));
    }
    document.getElementById("chatMessages").replaceChildren(fragment);
    updateChatView();
}

export function appendChatMessages(...messages) {
    document.getElementById("chatMessages").append(...messages);
    updateChatView();
}

function updateChatView() {
    const messages = document.getElementById("chatMessages");
    messages.hidden = messages.childElementCount === 0;
    document.getElementById("greeting").hidden = !messages.hidden;
    const chatArea = document.getElementById("chatArea");
    chatArea.scrollTop = chatArea.scrollHeight;
}
