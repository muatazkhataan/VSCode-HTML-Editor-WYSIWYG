import { cleanPastedHtml } from './paste.js';
import { handleEditorChange } from './sync.js';

export async function cutSelection() {
    try {
        const selection = window.getSelection();
        if (!selection.rangeCount) {
            return;
        }
        await navigator.clipboard.writeText(selection.toString());
        selection.deleteFromDocument();
        handleEditorChange();
    } catch (error) {
        console.error('Cut failed:', error);
    }
}

export async function copySelection() {
    try {
        const selection = window.getSelection();
        await navigator.clipboard.writeText(selection.toString());
    } catch (error) {
        console.error('Copy failed:', error);
    }
}

export async function pasteFromClipboard() {
    try {
        const clipboardItems = await navigator.clipboard.read();
        for (const item of clipboardItems) {
            if (item.types.includes('text/html')) {
                const html = await (await item.getType('text/html')).text();
                document.execCommand('insertHTML', false, cleanPastedHtml(html));
                handleEditorChange();
                return;
            }
            if (item.types.includes('text/plain')) {
                const text = await (await item.getType('text/plain')).text();
                document.execCommand('insertText', false, text);
                handleEditorChange();
                return;
            }
        }
    } catch {
        try {
            const text = await navigator.clipboard.readText();
            document.execCommand('insertText', false, text);
            handleEditorChange();
        } catch (fallbackError) {
            console.error('Fallback paste also failed:', fallbackError);
        }
    }
}
