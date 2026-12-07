import { BASE_URL } from "./config.js";

export async function sendChatMessage(message, conversationId, documentId = null, webSearch = false) {
    const response = await fetch(`${BASE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "ngrok-skip-browser-warning": "true" },
        body: JSON.stringify({
            message,
            conversation_id: conversationId,
            document_id: documentId,
            web_search: webSearch,
        }),
    });

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        const detail = body?.detail;
        throw new Error(typeof detail === "string" ? detail : "Paidagogos couldn’t answer right now. Please try again.");
    }
    const data = await response.json();
    if (webSearch && !Array.isArray(data.sources)) {
        throw new Error("Quick Search did not run. Restart the Paidagogos backend to load the Tavily update.");
    }
    return data;
}
