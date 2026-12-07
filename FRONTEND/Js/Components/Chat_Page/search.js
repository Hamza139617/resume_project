import { sendChatMessage } from "../../Api/message.js";
import { createConversation } from "../../Api/conversations.js";
import { conversationSelection, currentConversationId, setCurrentConversation } from "../../State/currentConversation.js";
import { currentDocument, documentAttachmentEvents } from "../../State/currentDocument.js";
import { appendChatMessages, createChatMessage, createTypingIndicator } from "./messageView.js";
import { refreshSidebar } from "./navbar.js";

const input = document.getElementById("searchBox");
const form = document.getElementById("searchForm");
const sendButton = document.getElementById("sendMessageButton");
let isSending = false;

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
documentAttachmentEvents.addEventListener("change", updateSendButton);

input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        if (!sendButton.disabled) form.requestSubmit();
    }
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sendButton.disabled) return;

    const question = input.value.trim();
    const documentId = currentDocument?.id ?? null;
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
            await refreshSidebar();
        }

        if (selection !== conversationSelection) return;
        const data = await sendChatMessage(question, conversationId, documentId);
        if (selection !== conversationSelection) return;

        typingIndicator.remove();
        appendChatMessages(createChatMessage("ai", data.response));
    } catch (error) {
        console.error("Failed to get response:", error);
        if (selection === conversationSelection) {
            typingIndicator.remove();
            const status = createChatMessage("status", "Paidagogos couldn’t answer right now. Please try again.");
            status.setAttribute("role", "alert");
            appendChatMessages(status);
        }
    } finally {
        typingIndicator.remove();
        isSending = false;
        updateSendButton();
    }
});

updateComposer();
refreshSidebar().catch((error) => console.error("Could not load conversations:", error));
