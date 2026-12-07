import { createConversation, fetchConversations, fetchConversationMessages } from "../../Api/conversations.js";
import { conversationSelection, currentConversationId, setCurrentConversation } from "../../State/currentConversation.js?v=2";
import { clearCurrentDocument } from "../../State/currentDocument.js?v=2";
import { showChatMessages } from "./messageView.js?v=2";

const logoButton = document.getElementById("logo-btn");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const conversationList = document.getElementById("previous_chat");
const newChatButton = document.getElementById("newChatButton");

function setSidebarOpen(open) {
    sidebar.classList.toggle("is-open", open);
    sidebarOverlay.classList.toggle("is-open", open);
    logoButton.setAttribute("aria-expanded", String(open));
    if (conversationList) conversationList.inert = !open;
    sidebar.querySelectorAll(".nav-text").forEach((label) => {
        label.classList.toggle("text-hidden", !open);
    });
}

logoButton.addEventListener("click", () => {
    setSidebarOpen(!sidebar.classList.contains("is-open"));
});

sidebarOverlay.addEventListener("click", () => setSidebarOpen(false));

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && sidebar.classList.contains("is-open")) {
        setSidebarOpen(false);
        logoButton.focus();
    }
});

export function clearChatWindow() {
    showChatMessages([]);
}

function updateCurrentConversation() {
    conversationList?.querySelectorAll("button[data-conversation-id]").forEach((button) => {
        button.setAttribute("aria-current", String(button.dataset.conversationId === currentConversationId));
    });
}

newChatButton?.addEventListener("click", () => {
    setCurrentConversation(null);
    clearCurrentDocument();
    clearChatWindow();
    updateCurrentConversation();
    setSidebarOpen(false);
    document.getElementById("searchBox").focus();
});

export async function startNewChat() {
    const conversation = await createConversation();
    setCurrentConversation(conversation.id);
    clearCurrentDocument();
    clearChatWindow();
    await refreshSidebar();
}

export async function openConversation(id) {
    if (currentConversationId !== id) clearCurrentDocument();
    setCurrentConversation(id);
    updateCurrentConversation();
    const selection = conversationSelection;
    const messages = await fetchConversationMessages(id);
    if (selection === conversationSelection) showChatMessages(messages);
}

export function renderSidebarList(conversations) {
    if (!conversationList) return;

    const items = document.createDocumentFragment();
    for (const conversation of conversations) {
        const item = document.createElement("button");
        item.type = "button";
        item.textContent = conversation.title;
        item.title = conversation.title;
        item.dataset.conversationId = conversation.id;
        item.addEventListener("click", () => {
            setSidebarOpen(false);
            logoButton.focus();
            openConversation(conversation.id).catch((error) => {
                console.error("Could not open conversation:", error);
            });
        });
        items.append(item);
    }
    conversationList.replaceChildren(items);
    updateCurrentConversation();
}

export async function refreshSidebar() {
    renderSidebarList(await fetchConversations());
}
