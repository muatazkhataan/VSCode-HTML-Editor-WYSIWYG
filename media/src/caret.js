export class CaretPosition {
    static savedRange = null;

    static save() {
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
            this.savedRange = selection.getRangeAt(0).cloneRange();
        }
    }

    static restore() {
        if (!this.savedRange) {
            return;
        }
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(this.savedRange);
    }
}

export function getBlockElement(editor, tags = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'li', 'blockquote', 'pre']) {
    const selection = window.getSelection();
    if (!selection.rangeCount) {
        return null;
    }

    let element = selection.getRangeAt(0).commonAncestorContainer;
    while (element && element !== editor) {
        if (element.nodeType === Node.ELEMENT_NODE && tags.includes(element.nodeName.toLowerCase())) {
            return element;
        }
        element = element.parentNode;
    }
    return null;
}

export function getClosest(editor, selector) {
    const selection = window.getSelection();
    if (!selection.rangeCount) {
        return null;
    }
    let node = selection.getRangeAt(0).commonAncestorContainer;
    if (node.nodeType === Node.TEXT_NODE) {
        node = node.parentElement;
    }
    return node && editor.contains(node) ? node.closest(selector) : null;
}
