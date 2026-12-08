import { fetchConversations } from "../../Api/conversations.js";
import { conversationHref, renderSidebarList, showSidebarError } from "../Chat_Page/navbar.js?v=6";

const list = document.getElementById("historybar");
const filter = document.getElementById("historyFilter");
const count = document.getElementById("historyCount");
const status = document.getElementById("historyStatus");
const retry = document.getElementById("historyRetry");
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
let conversations = [];

function createHistoryItem(conversation) {
    const item = document.createElement("a");
    item.className = "history-item";
    item.href = conversationHref(conversation.id);

    const summary = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = conversation.title || "Untitled conversation";
    summary.append(title);

    const timestamp = conversation.updated_at || conversation.created_at;
    if (timestamp) {
        const date = new Date(timestamp);
        if (!Number.isNaN(date.getTime())) {
            const time = document.createElement("time");
            time.dateTime = timestamp;
            time.textContent = dateFormat.format(date);
            summary.append(time);
        }
    }

    const arrow = document.createElement("span");
    arrow.className = "history-arrow";
    arrow.textContent = "↗";
    arrow.setAttribute("aria-hidden", "true");
    item.append(summary, arrow);
    return item;
}

function renderHistory() {
    const query = filter.value.trim().toLowerCase();
    const matches = conversations.filter(({ title }) => (title || "Untitled conversation").toLowerCase().includes(query));
    list.replaceChildren(...matches.map(createHistoryItem));
    count.textContent = matches.length + (matches.length === 1 ? " conversation" : " conversations");
    status.hidden = matches.length > 0;
    status.textContent = query ? "No conversations match your search." : "Your saved conversations will appear here.";
}

async function loadHistory() {
    retry.hidden = true;
    filter.disabled = true;
    status.hidden = false;
    status.textContent = "Loading your conversations…";

    try {
        conversations = await fetchConversations();
        renderSidebarList(conversations);
        filter.disabled = false;
        renderHistory();
    } catch (error) {
        showSidebarError(error);
        status.textContent = "Couldn’t load your conversations.";
        retry.hidden = false;
    }
}

filter.addEventListener("input", renderHistory);
retry.addEventListener("click", loadHistory);
loadHistory();
