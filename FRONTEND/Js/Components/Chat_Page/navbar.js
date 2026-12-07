import { createConversation, fetchConversations, fetchConversationMessages } from "../../Api/conversations.js";
import { conversationSelection, currentConversationId, setCurrentConversation } from "../../State/currentConversation.js?v=3";
import { clearCurrentDocument } from "../../State/currentDocument.js?v=3";
import { showChatMessages } from "./messageView.js?v=3";

const logoButton = document.getElementById("logo-btn");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const conversationList = document.getElementById("previous_chat");
const newChatButton = document.getElementById("newChatButton");
const chatPage = document.getElementById("chatMessages");
let sidebarNeedsRetry = false;

export function conversationHref(id) {
    const url = new URL("../../../Pages/chat.html?v=3", import.meta.url);
    url.searchParams.set("conversation", id);
    return url.href;
}

function setSidebarOpen(open) {
    sidebar.classList.toggle("is-open", open);
    sidebarOverlay.classList.toggle("is-open", open);
    logoButton.setAttribute("aria-expanded", String(open));
    if (conversationList) conversationList.inert = !open;
    if (open && sidebarNeedsRetry) refreshSidebar().catch(showSidebarError);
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
    conversationList?.querySelectorAll("[data-conversation-id]").forEach((item) => {
        item.setAttribute("aria-current", String(item.dataset.conversationId === currentConversationId));
    });
}

if (chatPage) newChatButton.addEventListener("click", () => {
    setCurrentConversation(null);
    const url = new URL(location.href);
    url.searchParams.delete("conversation");
    history.replaceState(null, "", url);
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
    const previousId = currentConversationId;
    if (currentConversationId !== id) clearCurrentDocument();
    setCurrentConversation(id);
    updateCurrentConversation();
    const selection = conversationSelection;
    try {
        const messages = await fetchConversationMessages(id);
        if (selection !== conversationSelection) return;
        history.replaceState(null, "", conversationHref(id));
        showChatMessages(messages);
    } catch (error) {
        if (selection === conversationSelection) {
            setCurrentConversation(previousId);
            updateCurrentConversation();
        }
        throw error;
    }
}

export function renderSidebarList(conversations) {
    if (!conversationList) return;

    const items = document.createDocumentFragment();
    for (const conversation of conversations) {
        const item = document.createElement("a");
        item.className = "chat-rail-conversation";
        item.href = conversationHref(conversation.id);
        item.textContent = conversation.title || "Untitled conversation";
        item.dataset.conversationId = conversation.id;
        if (chatPage) item.addEventListener("click", (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            openConversation(conversation.id).then(() => {
                setSidebarOpen(false);
                logoButton.focus();
            }).catch(showSidebarError);
        });
        items.append(item);
    }
    conversationList.replaceChildren(items);
    if (!conversations.length) setSidebarStatus("Your conversations will appear here.");
    updateCurrentConversation();
}

function setSidebarStatus(message) {
    if (!conversationList) return;
    const status = document.createElement("p");
    status.textContent = message;
    conversationList.replaceChildren(status);
}

export function showSidebarError(error) {
    console.error("Could not load conversations:", error);
    sidebarNeedsRetry = true;
    setSidebarStatus("Couldn’t load conversations. Close and reopen the sidebar to retry.");
}

export async function refreshSidebar() {
    renderSidebarList(await fetchConversations());
    sidebarNeedsRetry = false;
}
