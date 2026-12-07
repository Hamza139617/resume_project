import { uploadDocument } from "../../Api/document.js";
import {
    currentDocument,
    documentAttachmentEvents,
    setCurrentDocument,
    clearCurrentDocument,
} from "../../State/currentDocument.js?v=3";

const toolsButton = document.getElementById("toolsButton");
const toolsMenu = document.getElementById("toolsMenu");
const uploadDocButton = document.getElementById("uploadDocButton");
const documentUploadInput = document.getElementById("documentUploadInput");
const documentChip = document.getElementById("attachedDocumentChip");
const chipLabel = document.getElementById("attachedDocumentLabel");
const removeButton = document.getElementById("removeDocumentButton");
const quickSearchButton = document.getElementById("quickSearchButton");

function setToolsOpen(open) {
    toolsButton.setAttribute("aria-expanded", String(open));
    toolsMenu.inert = !open;
}

toolsButton.addEventListener("click", () => {
    setToolsOpen(toolsMenu.inert);
});

document.addEventListener("click", (event) => {
    if (!toolsMenu.contains(event.target) && !toolsButton.contains(event.target)) {
        setToolsOpen(false);
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !toolsMenu.inert) {
        setToolsOpen(false);
        toolsButton.focus();
    }
});

uploadDocButton.addEventListener("click", () => {
    setToolsOpen(false);
    toolsButton.focus();
    documentUploadInput.click();
});

quickSearchButton.addEventListener("click", () => setToolsOpen(false));

removeButton.addEventListener("click", () => {
    clearCurrentDocument();
    toolsButton.focus();
});

documentAttachmentEvents.addEventListener("change", () => {
    documentChip.hidden = !currentDocument;
    if (!currentDocument) return;

    const { id, name, error } = currentDocument;
    documentChip.dataset.error = String(Boolean(error));
    chipLabel.textContent = error || (id ? name : "Uploading " + name + "…");
});

documentUploadInput.addEventListener("change", async () => {
    const file = documentUploadInput.files[0];
    if (!file) return;
    documentUploadInput.value = "";

    const pending = { name: file.name };
    setCurrentDocument(pending);

    try {
        const { document_id } = await uploadDocument(file);
        if (currentDocument === pending) {
            setCurrentDocument({ name: file.name, id: document_id });
        }
    } catch (error) {
        if (currentDocument === pending) {
            setCurrentDocument({ name: file.name, error: error.message });
        }
    }
});
