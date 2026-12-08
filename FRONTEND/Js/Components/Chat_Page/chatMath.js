import katex from "../../Vendor/katex/katex-0.19.1.mjs";

const delimiters = [
    { open: "$$", close: "$$", display: true },
    { open: "\\[", close: "\\]", display: true },
    { open: "\\(", close: "\\)", display: false },
    { open: "$", close: "$", display: false },
];

function findClosing(source, delimiter, start, end) {
    for (let position = start; position < end; position += 1) {
        if (!delimiter.display && source[position] === "\n") return -1;
        if (source.startsWith(delimiter.close, position) && position + delimiter.close.length <= end) {
            if (delimiter.open === "$" && (
                /\s/.test(source[position - 1]) || /[\d$]/.test(source[position + 1] || "")
            )) return -1;
            return position;
        }
        if (source[position] === "\\") position += 1;
    }
    return -1;
}

function inlineMath(state, silent) {
    const delimiter = delimiters.find(({ open }) => state.src.startsWith(open, state.pos));
    if (!delimiter) return false;

    const start = state.pos + delimiter.open.length;
    if (delimiter.open === "$" && /\s/.test(state.src[start] || "")) return false;
    const end = findClosing(state.src, delimiter, start, state.posMax);
    if (end === -1 || !state.src.slice(start, end).trim()) return false;

    if (!silent) {
        const token = state.push("chat_math", "", 0);
        token.content = state.src.slice(start, end).trim();
        token.meta = delimiter;
    }
    state.pos = end + delimiter.close.length;
    return true;
}

function blockMath(state, startLine, endLine, silent) {
    const lineText = (line) => state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
    const opening = lineText(startLine);
    const delimiter = delimiters.find(({ open, display }) => display && opening.startsWith(open));
    if (!delimiter || state.sCount[startLine] - state.blkIndent >= 4) return false;

    const lines = [];
    for (let line = startLine; line < endLine; line += 1) {
        if (!state.isEmpty(line) && state.sCount[line] < state.blkIndent) return false;
        const source = line === startLine ? opening.slice(delimiter.open.length) : lineText(line);
        const end = findClosing(source, delimiter, 0, source.length);
        if (end === -1) {
            lines.push(source);
            continue;
        }
        if (source.slice(end + delimiter.close.length).trim()) return false;
        lines.push(source.slice(0, end));
        const content = lines.join("\n").trim();
        if (!content) return false;
        if (!silent) {
            const token = state.push("chat_math", "", 0);
            token.block = true;
            token.content = content;
            token.meta = delimiter;
            state.line = line + 1;
        }
        return true;
    }
    return false;
}

export function addChatMath(markdown) {
    markdown.inline.ruler.before("escape", "chat_math", inlineMath);
    markdown.block.ruler.before("fence", "chat_math", blockMath, {
        alt: ["paragraph", "blockquote", "list"],
    });

    function renderMath(content, display, fallback) {
        try {
            return katex.renderToString(content, {
                displayMode: display,
                trust: false,
                maxExpand: 500,
                maxSize: 20,
            });
        } catch (error) {
            if (!(error instanceof katex.ParseError)) throw error;
            return markdown.utils.escapeHtml(fallback);
        }
    }

    markdown.renderer.rules.chat_math = (tokens, index) => {
        const { content, meta, block } = tokens[index];
        const rendered = renderMath(content, meta.display, meta.open + content + meta.close);
        return block ? rendered + "\n" : rendered;
    };

    const renderFence = markdown.renderer.rules.fence;
    markdown.renderer.rules.fence = (tokens, index, options, env, renderer) => {
        const token = tokens[index];
        return token.info.trim() === "math"
            ? renderMath(token.content, true, token.content) + "\n"
            : renderFence(tokens, index, options, env, renderer);
    };
}
