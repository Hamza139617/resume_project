export const documentAttachmentEvents = new EventTarget();
export let currentDocument = null;

export function setCurrentDocument(attachment) {
    currentDocument = attachment;
    documentAttachmentEvents.dispatchEvent(new Event("change"));
}

export function clearCurrentDocument() {
    setCurrentDocument(null);
}
