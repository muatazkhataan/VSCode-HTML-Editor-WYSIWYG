import { ctx } from './context.js';

export function disableAllLinks() {
    if (!ctx.editor) {
        return;
    }

    ctx.editor.querySelectorAll('a').forEach((link) => {
        link.onclick = (event) => {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            return false;
        };
        link.style.cursor = 'text';
    });
}
