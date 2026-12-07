export let currentConversationId = null;
export let conversationSelection = 0;

export function setCurrentConversation(id) {
    currentConversationId = id;
    conversationSelection += 1;
}

