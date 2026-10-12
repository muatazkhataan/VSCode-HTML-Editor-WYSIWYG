import { t } from './i18n.js';
import { CaretPosition } from './caret.js';
import { showFormDialog } from './dialogs.js';
import { handleEditorChange } from './sync.js';
import { disableAllLinks } from './editorLinks.js';

export function execCreateLinkCommand() {
    const selection = window.getSelection();
    if (!selection.rangeCount) {
        return;
    }

    const range = selection.getRangeAt(0);
    let node = range.commonAncestorContainer;
    if (node.nodeType === Node.TEXT_NODE) {
        node = node.parentElement;
    }

    const existingLink = node?.closest?.('a');
    const selectedText = selection.toString().trim();

    showFormDialog({
        title: existingLink ? t('link.edit') : t('link.add'),
        showRemove: !!existingLink,
        fields: [
            { id: 'url', label: t('link.url'), value: existingLink ? existingLink.getAttribute('href') || '' : 'https://' },
            { id: 'text', label: t('link.text'), value: existingLink ? existingLink.textContent : selectedText },
            { id: 'title', label: t('link.title'), value: existingLink ? existingLink.title || '' : '' },
            {
                id: 'target',
                label: t('link.target'),
                type: 'select',
                value: existingLink && existingLink.target === '_blank' ? '_blank' : '_self',
                options: [
                    { value: '_self', label: t('link.sameWindow') },
                    { value: '_blank', label: t('link.newWindow') }
                ]
            }
        ],
        onSave: ({ url, text, title, target }) => {
            if (!url) {
                return;
            }
            CaretPosition.save();
            if (existingLink) {
                existingLink.setAttribute('href', url);
                existingLink.textContent = text;
                existingLink.title = title;
                existingLink.target = target;
            } else if (selectedText) {
                document.execCommand('createLink', false, url);
                const created = selection.anchorNode?.parentElement?.closest('a');
                if (created) {
                    if (text !== selectedText) {
                        created.textContent = text;
                    }
                    created.title = title;
                    created.target = target;
                }
            } else {
                const link = document.createElement('a');
                link.href = url;
                link.textContent = text || t('link.defaultText');
                link.title = title;
                link.target = target;
                range.deleteContents();
                range.insertNode(link);
            }
            CaretPosition.restore();
            handleEditorChange();
            setTimeout(disableAllLinks, 50);
        },
        onRemove: existingLink ? () => {
            const removeRange = document.createRange();
            removeRange.selectNode(existingLink);
            selection.removeAllRanges();
            selection.addRange(removeRange);
            document.execCommand('unlink');
            handleEditorChange();
            setTimeout(disableAllLinks, 50);
        } : undefined
    });
}
