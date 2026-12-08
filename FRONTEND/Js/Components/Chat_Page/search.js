import { sendChatMessage } from "../../Api/message.js?v=4";
import { createConversation } from "../../Api/conversations.js";
import { conversationSelection, currentConversationId, setCurrentConversation } from "../../State/currentConversation.js?v=3";
import { currentDocument, documentAttachmentEvents } from "../../State/currentDocument.js?v=3";
import { appendChatMessages, createChatMessage, createTypingIndicator } from "./messageView.js?v=6";
import { openConversation, refreshSidebar, showSidebarError } from "./navbar.js?v=6";

const input = document.getElementById("searchBox");
const sendButton = document.getElementById("sendMessageButton");
const quickSearchButton = document.getElementById("quickSearchButton");
const activeSearchButton = document.getElementById("activeSearchButton");
const quickSearchDescription = document.getElementById("quickSearchDescription");
let isSending = false;
let webSearch = false;

function setWebSearch(enabled) {
    webSearch = enabled;
    quickSearchButton.setAttribute("aria-pressed", String(enabled));
    activeSearchButton.hidden = !enabled;
    input.placeholder = enabled ? "What would you like to search for?" : "Ask a study question…";
}

function updateSendButton() {
    sendButton.disabled = !input.value.trim() || isSending || Boolean(currentDocument && !currentDocument.id);
}

function updateComposer() {
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
    updateSendButton();
}

function makeTitleFromMessage(text) {
    const maxLength = 30;
    return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
}

input.addEventListener("input", updateComposer);
documentAttachmentEvents.addEventListener("change", () => {
    setWebSearch(false);
    quickSearchButton.disabled = Boolean(currentDocument);
    quickSearchDescription.textContent = currentDocument
        ? "Remove the attachment to search"
        : "Search the web with Tavily";
    updateSendButton();
});

quickSearchButton.addEventListener("click", () => {
    setWebSearch(!webSearch);
    input.focus();
});

activeSearchButton.addEventListener("click", () => {
    setWebSearch(false);
    input.focus();
});

input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        sendQuestion();
    }
});

sendButton.addEventListener("click", sendQuestion);

async function sendQuestion() {
    if (sendButton.disabled) return;

    const question = input.value.trim();
    const documentId = currentDocument?.id ?? null;
    const searchThisTurn = webSearch;
    if (searchThisTurn) setWebSearch(false);
    let selection = conversationSelection;
    isSending = true;
    input.value = "";
    updateComposer();

    const typingIndicator = createTypingIndicator();
    appendChatMessages(createChatMessage("human", question), typingIndicator);

    try {
        let conversationId = currentConversationId;
        if (!conversationId) {
            const conversation = await createConversation(makeTitleFromMessage(question));
            if (selection !== conversationSelection) return;
            conversationId = conversation.id;
            setCurrentConversation(conversationId);
            selection = conversationSelection;
            refreshSidebar().catch(showSidebarError);
        }

        if (selection !== conversationSelection) return;
        const data = await sendChatMessage(question, conversationId, documentId, searchThisTurn);
        if (selection !== conversationSelection) return;

        typingIndicator.remove();
        appendChatMessages(createChatMessage("ai", data.response, data.sources));
    } catch (error) {
        console.error("Failed to get response:", error);
        if (selection === conversationSelection) {
            typingIndicator.remove();
            const status = createChatMessage("status", searchThisTurn ? error.message : "Paidagogos couldn’t answer right now. Please try again.");
            status.setAttribute("role", "alert");
            appendChatMessages(status);
        }
    } finally {
        typingIndicator.remove();
        isSending = false;
        updateSendButton();
    }
}

updateComposer();
refreshSidebar().catch(showSidebarError);
const linkedConversation = new URLSearchParams(location.search).get("conversation");
if (linkedConversation) openConversation(linkedConversation).catch(() => {
    const status = createChatMessage("status", "This conversation could not be opened.");
    status.setAttribute("role", "alert");
    appendChatMessages(status);
});
