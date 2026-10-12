import { ctx } from './context.js';
import { reconstructFullHtml } from './html.js';
import { disableAllLinks } from './editorLinks.js';

export function handleEditorChange() {
    if (ctx.isUpdatingFromExternal || !ctx.editor) {
        return;
    }

    clearTimeout(ctx.debounceTimer);
    ctx.debounceTimer = setTimeout(() => {
        const fullHtml = reconstructFullHtml(ctx.currentHtml, ctx.editor.innerHTML, ctx.documentDir);
        if (fullHtml !== ctx.currentHtml) {
            ctx.currentHtml = fullHtml;
            ctx.vscode.postMessage({
                type: 'updateHtml',
                html: fullHtml
            });
        }
        setTimeout(disableAllLinks, 50);
    }, 300);
}

export function handleInit(html) {
    ctx.currentHtml = html;
    if (!ctx.editor) {
        return;
    }

    ctx.isUpdatingFromExternal = true;
    ctx.editor.innerHTML = extractImportedBody(html);
    ctx.editor.dir = ctx.documentDir;
    setTimeout(disableAllLinks, 50);
    setTimeout(() => {
        ctx.isUpdatingFromExternal = false;
    }, 100);
}

export function handleExternalChange(html) {
    if (!ctx.editor) {
        return;
    }

    const bodyContent = extractImportedBody(html);
    if (ctx.editor.innerHTML === bodyContent) {
        return;
    }

    ctx.isUpdatingFromExternal = true;
    ctx.currentHtml = html;
    ctx.editor.innerHTML = bodyContent;
    ctx.editor.dir = ctx.documentDir;
    setTimeout(disableAllLinks, 50);
    setTimeout(() => {
        ctx.isUpdatingFromExternal = false;
    }, 100);
}

function extractImportedBody(html) {
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    return bodyMatch ? bodyMatch[1] : html;
}

export function syncCursorPosition() {
    const selection = window.getSelection();
    if (!selection.rangeCount || !ctx.editor) {
        return;
    }

    try {
        const range = selection.getRangeAt(0);
        const preSelectionRange = range.cloneRange();
        preSelectionRange.selectNodeContents(ctx.editor);
        preSelectionRange.setEnd(range.startContainer, range.startOffset);
        ctx.vscode.postMessage({
            type: 'cursorPosition',
            offset: preSelectionRange.toString().length
        });
    } catch {
        // Selection may be outside the editor while dialogs are open.
    }
}

export function handleAssetSaved(url, filename) {
    if (!ctx.editor) {
        return;
    }

    const img = document.createElement('img');
    img.src = url;
    img.alt = filename || '';

    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(img);
    } else {
        ctx.editor.appendChild(img);
    }

    handleEditorChange();
}
