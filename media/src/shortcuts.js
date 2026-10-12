import { cutSelection, copySelection, pasteFromClipboard } from './clipboard.js';
import { toggleBlockquote } from './format.js';
import { handleEditorChange } from './sync.js';
import { updateToolbarState } from './toolbar.js';

export async function handleKeyboardShortcuts(event) {
    const modifier = event.ctrlKey || event.metaKey;
    if (!modifier) {
        return;
    }

    let handled = false;
    switch (event.keyCode) {
        case 66: // B
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            if (event.shiftKey) {
                toggleBlockquote();
            } else {
                document.execCommand('bold');
                handleEditorChange();
            }
            setTimeout(updateToolbarState, 50);
            handled = true;
            break;
        case 73: // I
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            document.execCommand('italic');
            handleEditorChange();
            setTimeout(updateToolbarState, 50);
            handled = true;
            break;
        case 85: // U
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            document.execCommand('underline');
            handleEditorChange();
            setTimeout(updateToolbarState, 50);
            handled = true;
            break;
        case 88: // X
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            await cutSelection();
            handled = true;
            break;
        case 67: // C
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            await copySelection();
            handled = true;
            break;
        case 86: // V
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            await pasteFromClipboard();
            handled = true;
            break;
        case 90: // Z
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            document.execCommand('undo');
            handleEditorChange();
            handled = true;
            break;
        case 89: // Y
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            document.execCommand('redo');
            handleEditorChange();
            handled = true;
            break;
        default:
            break;
    }

    if (handled) {
        return false;
    }
}
