import { ctx } from './context.js';
import { getBlockElement } from './caret.js';
import { handleEditorChange } from './sync.js';

const BLOCK_TAGS = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'li', 'blockquote', 'pre', 'span'];

export function setDocumentDir(dir) {
    ctx.documentDir = dir === 'rtl' ? 'rtl' : 'ltr';
    if (ctx.editor) {
        ctx.editor.dir = ctx.documentDir;
    }
}

export function applyDocumentDir(dir) {
    setDocumentDir(dir);
    handleEditorChange();
}

export function checkTextAlign(align) {
    const element = getBlockElement(ctx.editor);
    return !!(element && element.style.textAlign === align);
}

export function checkDirection(dir) {
    const element = getBlockElement(ctx.editor, BLOCK_TAGS);
    if (!element) {
        return false;
    }
    const value = (element.getAttribute('dir') || element.style.direction || '').toLowerCase();
    return value === dir;
}

export function applyTextAlign(align) {
    const element = getBlockElement(ctx.editor);
    if (element) {
        if (element.style.textAlign === align) {
            element.style.textAlign = '';
            if (!element.getAttribute('style')) {
                element.removeAttribute('style');
            }
        } else {
            element.style.textAlign = align;
        }
        handleEditorChange();
        return;
    }

    const commands = {
        left: 'justifyLeft',
        center: 'justifyCenter',
        right: 'justifyRight',
        justify: 'justifyFull'
    };
    document.execCommand(commands[align], false, null);
    handleEditorChange();
}

export function applyDirection(dir) {
    const element = getBlockElement(ctx.editor);
    if (element) {
        const current = (element.getAttribute('dir') || '').toLowerCase();
        if (current === dir) {
            element.removeAttribute('dir');
            element.style.direction = '';
            if (!element.getAttribute('style')) {
                element.removeAttribute('style');
            }
        } else {
            element.setAttribute('dir', dir);
            element.style.direction = '';
            if (!element.getAttribute('style')) {
                element.removeAttribute('style');
            }
        }
        handleEditorChange();
        return;
    }

    const selection = window.getSelection();
    if (selection.rangeCount && selection.toString().length > 0) {
        const range = selection.getRangeAt(0);
        const span = document.createElement('span');
        span.setAttribute('dir', dir);
        span.textContent = selection.toString();
        range.deleteContents();
        range.insertNode(span);
        handleEditorChange();
    }
}
