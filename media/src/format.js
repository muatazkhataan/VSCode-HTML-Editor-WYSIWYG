import { ctx } from './context.js';
import { getBlockElement, getClosest } from './caret.js';
import { handleEditorChange } from './sync.js';

export function toggleHighlightMode() {
    if (!ctx.editor) {
        return;
    }
    ctx.editor.classList.toggle('custom-editor');
}

export function applyFormatBlock(tagName) {
    document.execCommand('formatBlock', false, tagName === 'p' ? 'p' : tagName);
    ctx.editor?.focus();
    handleEditorChange();
}

export function applyFontSize(size) {
    const selection = window.getSelection();
    if (!selection.rangeCount) {
        return;
    }

    if (!size) {
        const block = getBlockElement(ctx.editor);
        if (block) {
            block.style.fontSize = '';
            if (!block.getAttribute('style')) {
                block.removeAttribute('style');
            }
        }
        handleEditorChange();
        return;
    }

    if (selection.isCollapsed) {
        const block = getBlockElement(ctx.editor);
        if (block) {
            block.style.fontSize = size;
            handleEditorChange();
        }
        return;
    }

    document.execCommand('styleWithCSS', false, true);
    document.execCommand('fontSize', false, '7');
    ctx.editor?.querySelectorAll('font[size="7"], span[style*="font-size: xx-large"], span[style*="font-size:xx-large"]').forEach((el) => {
        if (el.tagName.toLowerCase() === 'font') {
            const span = document.createElement('span');
            span.style.fontSize = size;
            span.innerHTML = el.innerHTML;
            el.replaceWith(span);
        } else {
            el.style.fontSize = size;
        }
    });
    handleEditorChange();
}

export function applyTextColor(color) {
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('foreColor', false, color);
    handleEditorChange();
}

export function applyHighlightColor(color) {
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('hiliteColor', false, color);
    handleEditorChange();
}

export function insertHorizontalRule() {
    document.execCommand('insertHorizontalRule');
    handleEditorChange();
}

export function toggleBlockquote() {
    const quote = getClosest(ctx.editor, 'blockquote');
    if (quote) {
        const parent = quote.parentNode;
        while (quote.firstChild) {
            parent.insertBefore(quote.firstChild, quote);
        }
        quote.remove();
    } else {
        document.execCommand('formatBlock', false, 'blockquote');
    }
    handleEditorChange();
}

export function toggleInlineCode() {
    const code = getClosest(ctx.editor, 'code');
    const selection = window.getSelection();
    if (code && !code.closest('pre')) {
        const text = document.createTextNode(code.textContent || '');
        code.replaceWith(text);
        handleEditorChange();
        return;
    }
    if (!selection.rangeCount) {
        return;
    }
    const range = selection.getRangeAt(0);
    const el = document.createElement('code');
    el.textContent = selection.toString() || 'code';
    range.deleteContents();
    range.insertNode(el);
    handleEditorChange();
}

export function toggleCodeBlock() {
    const pre = getClosest(ctx.editor, 'pre');
    if (pre) {
        const text = document.createElement('p');
        text.textContent = pre.textContent || '';
        pre.replaceWith(text);
        handleEditorChange();
        return;
    }

    const selection = window.getSelection();
    if (!selection.rangeCount) {
        return;
    }
    const range = selection.getRangeAt(0);
    const preEl = document.createElement('pre');
    const code = document.createElement('code');
    code.textContent = selection.toString() || '';
    preEl.appendChild(code);
    range.deleteContents();
    range.insertNode(preEl);
    handleEditorChange();
}

export function clearFormatting() {
    document.execCommand('removeFormat');
    const block = getBlockElement(ctx.editor);
    if (block) {
        block.removeAttribute('style');
        block.removeAttribute('dir');
    }
    handleEditorChange();
}
