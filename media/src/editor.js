import { ctx } from './context.js';
import { setLocale } from './i18n.js';
import { setDocumentDir } from './direction.js';
import { disableAllLinks } from './editorLinks.js';
import { execCreateLinkCommand } from './linkDialog.js';
import { handlePaste } from './paste.js';
import { handleKeyboardShortcuts } from './shortcuts.js';
import { handleEditorChange, handleAssetSaved, handleExternalChange, handleInit, syncCursorPosition } from './sync.js';
import { handleEditorPointer, setupToolbar, updateToolbarState } from './toolbar.js';
import { clearImageSelection, updateHandlePosition } from './image.js';
import { bindTableSelection, clearCellSelection } from './table.js';

export function initializeEditor() {
    ctx.editor = document.getElementById('editor');
    if (!ctx.editor) {
        return;
    }

    ctx.editor.contentEditable = 'true';
    ctx.editor.dir = ctx.documentDir;

    ctx.editor.addEventListener('input', handleEditorChange);
    ctx.editor.addEventListener('paste', handlePaste);
    ctx.editor.addEventListener('click', preventLinkNavigation, true);
    ctx.editor.addEventListener('dblclick', openLinkOnDoubleClick, true);
    ctx.editor.addEventListener('keyup', () => {
        updateToolbarState();
        syncCursorPosition();
    });
    ctx.editor.addEventListener('mouseup', () => {
        updateToolbarState();
        syncCursorPosition();
    });
    ctx.editor.addEventListener('focus', updateToolbarState);
    ctx.editor.addEventListener('scroll', updateHandlePosition);
    ctx.editor.addEventListener('click', handleEditorPointer);
    document.querySelector('.editor-container')?.addEventListener('scroll', updateHandlePosition);

    document.addEventListener('click', (event) => {
        if (ctx.editor && ctx.editor.contains(event.target)) {
            let target = event.target;
            while (target && target !== document.body) {
                if (target.tagName === 'A' && ctx.editor.contains(target)) {
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();
                    return false;
                }
                target = target.parentElement;
            }
        }
        if (!event.target.closest('#editor') && !event.target.closest('.wysiwyg-image-handles') && !event.target.closest('#context-toolbar')) {
            clearImageSelection();
            clearCellSelection();
            updateToolbarState();
        }
    }, true);

    ctx.editor.addEventListener('keydown', handleKeyboardShortcuts);
    document.addEventListener('keydown', handleKeyboardShortcuts, true);
    window.addEventListener('keydown', handleKeyboardShortcuts, true);
    ctx.editor.addEventListener('wysiwyg-table-selection', updateToolbarState);

    bindTableSelection();
    window.addEventListener('message', onExtensionMessage);
    ctx.vscode.postMessage({ type: 'requestInit' });
}

function preventLinkNavigation(event) {
    let target = event.target;
    while (target && target !== ctx.editor) {
        if (target.tagName === 'A') {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            return false;
        }
        target = target.parentElement;
    }
}

function openLinkOnDoubleClick(event) {
    let target = event.target;
    while (target && target !== ctx.editor) {
        if (target.tagName === 'A') {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            try {
                const range = document.createRange();
                if (target.firstChild) {
                    range.setStart(target.firstChild, 0);
                } else {
                    range.selectNode(target);
                }
                range.collapse(true);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
            } catch {
                // Ignore selection errors on empty links.
            }
            execCreateLinkCommand();
            return false;
        }
        target = target.parentElement;
    }
}

function onExtensionMessage(event) {
    const message = event.data || {};
    if (message.locale) {
        setLocale(message.locale);
    }
    if (message.direction) {
        setDocumentDir(message.direction);
    }

    switch (message.type) {
        case 'init':
            clearCellSelection();
            setupToolbar();
            handleInit(message.html);
            updateToolbarState();
            break;
        case 'externalChange':
            clearCellSelection();
            handleExternalChange(message.html);
            updateToolbarState();
            break;
        case 'assetSaved':
            handleAssetSaved(message.url, message.originalFilename);
            break;
        default:
            break;
    }
}

export { disableAllLinks };
