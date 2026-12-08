import MarkdownIt from "../../Vendor/markdown-it/markdown-it-15.0.3.mjs";
import { addChatMath } from "./chatMath.js";

const assistantLogo = new URL("../../../Assets/logo.svg", import.meta.url);
const markdown = new MarkdownIt({ html: false, breaks: true });
markdown.use(addChatMath);

markdown.validateLink = (url) => /^https?:\/\//i.test(url);
markdown.renderer.rules.image = (tokens, index, options, env, renderer) => {
    const alt = renderer.renderInlineAsText(tokens[index].children, options, env);
    return markdown.utils.escapeHtml(alt);
};

function renderMarkdown(bubble, content) {
    bubble.classList.add("chat-markdown");
    bubble.innerHTML = markdown.render(content);

    for (const link of bubble.querySelectorAll("a")) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
    }

    for (const table of bubble.querySelectorAll("table")) {
        const wrapper = document.createElement("div");
        wrapper.className = "chat-markdown-table";
        table.before(wrapper);
        wrapper.append(table);
    }
}

export function createChatMessage(role, content, sources = []) {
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
    if (role === "ai" && typeof content === "string") {
        renderMarkdown(bubble, content);
    } else {
        bubble.append(content);
    }

    body.append(name, bubble);
    if (sources?.length) {
        const links = document.createElement("div");
        links.className = "chat-message-sources";
        for (const source of sources) {
            if (!/^https?:\/\//i.test(source.url)) continue;
            const link = document.createElement("a");
            link.href = source.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = source.title;
            links.append(link);
        }
        if (links.childElementCount) {
            links.setAttribute("role", "group");
            links.setAttribute("aria-label", "Web sources");
            body.append(links);
        }
    }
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
        fragment.append(createChatMessage(role, message.content, message.sources));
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
