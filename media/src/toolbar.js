import { t } from './i18n.js';
import { icons } from './icons.js';
import { ctx } from './context.js';
import { getClosest } from './caret.js';
import { applyDirection, applyDocumentDir, applyTextAlign, checkDirection, checkTextAlign } from './direction.js';
import { execCreateLinkCommand } from './linkDialog.js';
import { cutSelection, copySelection, pasteFromClipboard } from './clipboard.js';
import { pickImageFile, getSelectedImage, handleImageCommand, renderImageContextToolbar, selectImage, clearImageSelection } from './image.js';
import { clearCellSelection, closeTablePicker, getCurrentTable, handleTableCommand, renderTableContextToolbar, showTablePicker } from './table.js';
import { applyFontSize, applyFormatBlock, applyHighlightColor, applyTextColor, clearFormatting, insertHorizontalRule, toggleBlockquote, toggleCodeBlock, toggleHighlightMode, toggleInlineCode } from './format.js';
import { handleEditorChange } from './sync.js';

export function setupToolbar() {
    const toolbar = document.getElementById('toolbar');
    if (!toolbar) {
        return;
    }
    toolbar.innerHTML = '';

    appendDocumentDirection(toolbar);
    appendSeparator(toolbar);
    appendFormatSelect(toolbar);
    appendFontSizeSelect(toolbar);
    appendSeparator(toolbar);

    createButtons([
        { icon: icons.highlight, command: 'toggleHighlight', title: t('toolbar.highlight') },
        { type: 'separator' },
        { icon: icons.cut, command: 'cut', title: t('toolbar.cut') },
        { icon: icons.copy, command: 'copy', title: t('toolbar.copy') },
        { icon: icons.paste, command: 'paste', title: t('toolbar.paste') },
        { type: 'separator' },
        { icon: icons.bold, command: 'bold', title: t('toolbar.bold') },
        { icon: icons.italic, command: 'italic', title: t('toolbar.italic') },
        { icon: icons.underline, command: 'underline', title: t('toolbar.underline') },
        { icon: icons.strike, command: 'strikeThrough', title: t('toolbar.strike') },
        { type: 'separator' },
        { icon: icons.textColor, command: 'textColor', title: t('toolbar.textColor'), extra: colorInput('text-color', applyTextColor) },
        { icon: icons.highlightColor, command: 'highlightColor', title: t('toolbar.highlightColor'), extra: colorInput('highlight-color', applyHighlightColor) },
        { icon: icons.sup, command: 'superscript', title: t('toolbar.sup') },
        { icon: icons.sub, command: 'subscript', title: t('toolbar.sub') },
        { icon: icons.removeFormat, command: 'removeFormat', title: t('toolbar.removeFormat') },
        { type: 'separator' },
        { icon: icons.alignJustify, command: 'justifyFull', title: t('toolbar.alignJustify') },
        { icon: icons.alignRight, command: 'justifyRight', title: t('toolbar.alignRight') },
        { icon: icons.alignCenter, command: 'justifyCenter', title: t('toolbar.alignCenter') },
        { icon: icons.alignLeft, command: 'justifyLeft', title: t('toolbar.alignLeft') },
        { type: 'separator' },
        { icon: icons.dirRtl, command: 'dirRTL', title: t('toolbar.dirRtl') },
        { icon: icons.dirLtr, command: 'dirLTR', title: t('toolbar.dirLtr') },
        { type: 'separator' },
        { icon: icons.listUl, command: 'insertUnorderedList', title: t('toolbar.ul') },
        { icon: icons.listOl, command: 'insertOrderedList', title: t('toolbar.ol') },
        { type: 'separator' },
        { icon: icons.quote, command: 'blockquote', title: t('toolbar.quote') },
        { icon: icons.hr, command: 'insertHorizontalRule', title: t('toolbar.hr') },
        { icon: icons.code, command: 'inlineCode', title: t('toolbar.code') },
        { icon: icons.pre, command: 'codeBlock', title: t('toolbar.pre') },
        { type: 'separator' },
        { icon: icons.link, command: 'createLink', title: t('toolbar.link') },
        { icon: icons.image, command: 'insertImage', title: t('toolbar.image') },
        { icon: icons.table, command: 'insertTable', title: t('toolbar.table') },
        { type: 'separator' },
        { icon: icons.undo, command: 'undo', title: t('toolbar.undo') },
        { icon: icons.redo, command: 'redo', title: t('toolbar.redo') }
    ], toolbar);

    updateToolbarState();
}

function appendDocumentDirection(toolbar) {
    const group = document.createElement('div');
    group.className = 'toolbar-group';
    [
        { icon: icons.dirLtr, command: 'docLTR', title: t('toolbar.docLtr') },
        { icon: icons.dirRtl, command: 'docRTL', title: t('toolbar.docRtl') }
    ].forEach((item) => {
        const button = document.createElement('button');
        button.className = 'toolbar-btn';
        button.innerHTML = item.icon;
        button.title = item.title;
        button.dataset.command = item.command;
        button.onclick = () => handleToolbarCommand(item.command);
        group.appendChild(button);
    });
    toolbar.appendChild(group);
}

function appendFormatSelect(toolbar) {
    const formatSelect = document.createElement('select');
    formatSelect.className = 'toolbar-select';
    formatSelect.id = 'formatSelect';
    formatSelect.title = t('format.paragraph');
    formatSelect.innerHTML = `
        <option value="p">${t('format.paragraph')}</option>
        <option value="h1">${t('format.h1')}</option>
        <option value="h2">${t('format.h2')}</option>
        <option value="h3">${t('format.h3')}</option>
        <option value="h4">${t('format.h4')}</option>
        <option value="h5">${t('format.h5')}</option>
        <option value="h6">${t('format.h6')}</option>
    `;
    formatSelect.onchange = (event) => {
        applyFormatBlock(event.target.value);
        setTimeout(updateToolbarState, 50);
    };
    toolbar.appendChild(formatSelect);
}

function appendFontSizeSelect(toolbar) {
    const select = document.createElement('select');
    select.className = 'toolbar-select toolbar-select-sm';
    select.id = 'fontSizeSelect';
    select.title = t('font.size');
    const sizes = ['', '12px', '14px', '16px', '18px', '24px', '32px', '48px'];
    select.innerHTML = sizes.map((size) => (
        `<option value="${size}">${size || t('font.default')}</option>`
    )).join('');
    select.onchange = (event) => {
        applyFontSize(event.target.value);
        ctx.editor?.focus();
    };
    toolbar.appendChild(select);
}

function appendSeparator(toolbar) {
    const sep = document.createElement('div');
    sep.className = 'toolbar-separator';
    toolbar.appendChild(sep);
}

function createButtons(buttons, toolbar) {
    buttons.forEach((btn) => {
        if (btn.type === 'separator') {
            appendSeparator(toolbar);
            return;
        }
        const button = document.createElement('button');
        button.className = 'toolbar-btn';
        button.innerHTML = btn.icon;
        button.title = btn.title;
        button.dataset.command = btn.command;
        button.onclick = (event) => {
            if (btn.command === 'insertTable') {
                showTablePicker(button);
                return;
            }
            if (event.target.closest('input[type="color"]')) {
                return;
            }
            handleToolbarCommand(btn.command);
        };
        if (btn.extra) {
            button.appendChild(btn.extra);
        }
        toolbar.appendChild(button);
    });
}

function colorInput(id, onChange) {
    const input = document.createElement('input');
    input.type = 'color';
    input.id = id;
    input.className = 'toolbar-color';
    input.addEventListener('input', (event) => onChange(event.target.value));
    return input;
}

export async function handleToolbarCommand(command) {
    switch (command) {
        case 'toggleHighlight':
            toggleHighlightMode();
            break;
        case 'cut':
            await cutSelection();
            break;
        case 'copy':
            await copySelection();
            break;
        case 'paste':
            await pasteFromClipboard();
            break;
        case 'createLink':
            execCreateLinkCommand();
            break;
        case 'insertImage':
            pickImageFile();
            break;
        case 'justifyLeft':
            applyTextAlign('left');
            break;
        case 'justifyCenter':
            applyTextAlign('center');
            break;
        case 'justifyRight':
            applyTextAlign('right');
            break;
        case 'justifyFull':
            applyTextAlign('justify');
            break;
        case 'dirRTL':
            applyDirection('rtl');
            break;
        case 'dirLTR':
            applyDirection('ltr');
            break;
        case 'docRTL':
            applyDocumentDir('rtl');
            break;
        case 'docLTR':
            applyDocumentDir('ltr');
            break;
        case 'blockquote':
            toggleBlockquote();
            break;
        case 'insertHorizontalRule':
            insertHorizontalRule();
            break;
        case 'inlineCode':
            toggleInlineCode();
            break;
        case 'codeBlock':
            toggleCodeBlock();
            break;
        case 'removeFormat':
            clearFormatting();
            break;
        case 'textColor':
            document.getElementById('text-color')?.click();
            break;
        case 'highlightColor':
            document.getElementById('highlight-color')?.click();
            break;
        default:
            if (command.startsWith('table')) {
                handleTableCommand(command);
            } else if (command.startsWith('image')) {
                handleImageCommand(command);
            } else {
                document.execCommand(command, false, null);
                handleEditorChange();
            }
    }
    ctx.editor?.focus();
    setTimeout(updateToolbarState, 50);
}

export function updateToolbarState() {
    const buttons = document.querySelectorAll('.toolbar-btn');
    const formatSelect = document.getElementById('formatSelect');

    buttons.forEach((button) => {
        const command = button.dataset.command;
        if (!command) {
            return;
        }
        let isActive = false;
        try {
            switch (command) {
                case 'bold':
                case 'italic':
                case 'underline':
                case 'strikeThrough':
                case 'insertUnorderedList':
                case 'insertOrderedList':
                case 'superscript':
                case 'subscript':
                    isActive = document.queryCommandState(command);
                    break;
                case 'justifyLeft':
                    isActive = checkTextAlign('left');
                    break;
                case 'justifyCenter':
                    isActive = checkTextAlign('center');
                    break;
                case 'justifyRight':
                    isActive = checkTextAlign('right');
                    break;
                case 'justifyFull':
                    isActive = checkTextAlign('justify');
                    break;
                case 'dirRTL':
                    isActive = checkDirection('rtl');
                    break;
                case 'dirLTR':
                    isActive = checkDirection('ltr');
                    break;
                case 'docRTL':
                    isActive = ctx.documentDir === 'rtl';
                    break;
                case 'docLTR':
                    isActive = ctx.documentDir === 'ltr';
                    break;
                case 'createLink':
                    isActive = !!getClosest(ctx.editor, 'a');
                    break;
                case 'toggleHighlight':
                    isActive = !!ctx.editor?.classList.contains('custom-editor');
                    break;
                default:
                    break;
            }
        } catch {
            // queryCommandState can throw for unsupported commands.
        }
        button.classList.toggle('active', isActive);
    });

    if (formatSelect) {
        const block = getClosest(ctx.editor, 'p,h1,h2,h3,h4,h5,h6');
        formatSelect.value = block ? block.tagName.toLowerCase() : 'p';
    }

    updateContextToolbar();
}

export function updateContextToolbar() {
    const bar = document.getElementById('context-toolbar');
    if (!bar) {
        return;
    }

    const selectedImage = getSelectedImage();
    const table = getCurrentTable();

    if (selectedImage) {
        bar.classList.remove('hidden');
        renderImageContextToolbar(bar);
        bar.querySelectorAll('.toolbar-btn').forEach((button) => {
            button.onclick = () => handleToolbarCommand(button.dataset.command);
        });
        return;
    }

    if (table) {
        bar.classList.remove('hidden');
        renderTableContextToolbar(bar);
        bar.querySelectorAll('.toolbar-btn').forEach((button) => {
            button.onclick = () => handleToolbarCommand(button.dataset.command);
        });
        return;
    }

    bar.classList.add('hidden');
    bar.innerHTML = '';
}

export function handleEditorPointer(event) {
    if (!ctx.editor) {
        return;
    }
    if (event.target.closest?.('img') && ctx.editor.contains(event.target.closest('img'))) {
        selectImage(event.target.closest('img'));
        clearCellSelection();
        updateContextToolbar();
        return;
    }
    const tableCell = event.target.closest?.('td, th');
    if (tableCell && ctx.editor.contains(tableCell)) {
        clearImageSelection();
        closeTablePicker();
        updateContextToolbar();
        return;
    }
    if (!event.target.closest('.wysiwyg-image-handles')) {
        clearImageSelection();
        if (!event.target.closest('#context-toolbar')) {
            clearCellSelection();
        }
        closeTablePicker();
        updateContextToolbar();
    }
}
