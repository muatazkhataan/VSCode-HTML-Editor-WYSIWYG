import { ctx } from './context.js';
import { t } from './i18n.js';
import { icons } from './icons.js';
import { showFormDialog } from './dialogs.js';
import { handleEditorChange } from './sync.js';
import { handleImageUpload } from './paste.js';

let selectedImage = null;
let resizeState = null;

export function pickImageFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (event) => {
        const file = event.target.files?.[0];
        if (file) {
            handleImageUpload(file);
        }
    };
    input.click();
}

export function getSelectedImage() {
    return selectedImage;
}

export function selectImage(img) {
    clearImageSelection();
    selectedImage = img;
    img.classList.add('wysiwyg-selected-image');
    renderHandles();
}

export function clearImageSelection() {
    document.querySelectorAll('.wysiwyg-image-handles').forEach((el) => el.remove());
    document.querySelectorAll('.wysiwyg-selected-image').forEach((el) => el.classList.remove('wysiwyg-selected-image'));
    selectedImage = null;
    resizeState = null;
}

export function renderImageContextToolbar(container) {
    const actions = [
        { command: 'imageInline', icon: icons.imageInline, title: t('image.inline') },
        { command: 'imageStart', icon: icons.imageStart, title: t('image.start') },
        { command: 'imageCenter', icon: icons.imageCenter, title: t('image.center') },
        { command: 'imageEnd', icon: icons.imageEnd, title: t('image.end') },
        { command: 'imageProps', icon: icons.imageProps, title: t('image.properties') }
    ];
    container.innerHTML = '';
    actions.forEach((action) => {
        const button = document.createElement('button');
        button.className = 'toolbar-btn';
        button.innerHTML = action.icon;
        button.title = action.title;
        button.dataset.command = action.command;
        container.appendChild(button);
    });
}

export function handleImageCommand(command) {
    if (!selectedImage) {
        return;
    }
    switch (command) {
        case 'imageInline':
            applyImageAlign(selectedImage, 'inline');
            break;
        case 'imageStart':
            applyImageAlign(selectedImage, 'start');
            break;
        case 'imageCenter':
            applyImageAlign(selectedImage, 'center');
            break;
        case 'imageEnd':
            applyImageAlign(selectedImage, 'end');
            break;
        case 'imageProps':
            openImageProperties(selectedImage);
            break;
        default:
            break;
    }
}

function applyImageAlign(img, align) {
    img.style.float = '';
    img.style.display = '';
    img.style.marginInline = '';
    img.style.marginInlineStart = '';
    img.style.marginInlineEnd = '';

    if (align === 'center') {
        img.style.display = 'block';
        img.style.marginInline = 'auto';
    } else if (align === 'start') {
        img.style.display = 'block';
        img.style.marginInlineEnd = 'auto';
    } else if (align === 'end') {
        img.style.display = 'block';
        img.style.marginInlineStart = 'auto';
    }

    if (!img.getAttribute('style')) {
        img.removeAttribute('style');
    }
    renderHandles();
    handleEditorChange();
}

function openImageProperties(img) {
    showFormDialog({
        title: t('image.properties'),
        fields: [
            { id: 'alt', label: t('image.alt'), value: img.alt || '' },
            { id: 'title', label: t('image.title'), value: img.title || '' },
            { id: 'width', label: t('image.width'), value: img.getAttribute('width') || String(Math.round(img.getBoundingClientRect().width)) },
            { id: 'height', label: t('image.height'), value: img.getAttribute('height') || String(Math.round(img.getBoundingClientRect().height)) }
        ],
        onSave: ({ alt, title, width, height }) => {
            img.alt = alt;
            img.title = title;
            applyImageSize(img, parseInt(width, 10), parseInt(height, 10));
            renderHandles();
            handleEditorChange();
        }
    });
}

function applyImageSize(img, width, height) {
    if (Number.isFinite(width) && width > 0) {
        img.setAttribute('width', String(Math.round(width)));
        img.style.width = `${Math.round(width)}px`;
    }
    if (Number.isFinite(height) && height > 0) {
        img.setAttribute('height', String(Math.round(height)));
        img.style.height = `${Math.round(height)}px`;
    }
}

function renderHandles() {
    const chrome = document.getElementById('editor-chrome');
    if (!chrome || !selectedImage) {
        return;
    }
    chrome.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'wysiwyg-image-handles';
    ['nw', 'ne', 'sw', 'se'].forEach((pos) => {
        const handle = document.createElement('div');
        handle.className = `resize-handle handle-${pos}`;
        handle.dataset.pos = pos;
        handle.addEventListener('mousedown', (event) => startResize(event, pos));
        box.appendChild(handle);
    });
    chrome.appendChild(box);
    updateHandlePosition();
}

export function updateHandlePosition() {
    const box = document.querySelector('.wysiwyg-image-handles');
    const container = document.querySelector('.editor-container');
    if (!box || !selectedImage || !container) {
        return;
    }
    const imageRect = selectedImage.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    box.style.left = `${imageRect.left - containerRect.left + container.scrollLeft}px`;
    box.style.top = `${imageRect.top - containerRect.top + container.scrollTop}px`;
    box.style.width = `${imageRect.width}px`;
    box.style.height = `${imageRect.height}px`;
}

function startResize(event, pos) {
    event.preventDefault();
    event.stopPropagation();
    if (!selectedImage) {
        return;
    }
    const rect = selectedImage.getBoundingClientRect();
    resizeState = {
        pos,
        startX: event.clientX,
        startY: event.clientY,
        startWidth: rect.width,
        startHeight: rect.height,
        ratio: rect.width / (rect.height || 1),
        keepRatio: !event.shiftKey
    };
    window.addEventListener('mousemove', onResize);
    window.addEventListener('mouseup', stopResize);
}

function onResize(event) {
    if (!resizeState || !selectedImage) {
        return;
    }
    const dx = event.clientX - resizeState.startX;
    const dy = event.clientY - resizeState.startY;
    const signX = resizeState.pos.includes('e') ? 1 : -1;
    const signY = resizeState.pos.includes('s') ? 1 : -1;
    let width = Math.max(20, resizeState.startWidth + dx * signX);
    let height = Math.max(20, resizeState.startHeight + dy * signY);
    if (resizeState.keepRatio) {
        height = width / resizeState.ratio;
    }
    applyImageSize(selectedImage, width, height);
    updateHandlePosition();
}

function stopResize() {
    window.removeEventListener('mousemove', onResize);
    window.removeEventListener('mouseup', stopResize);
    resizeState = null;
    handleEditorChange();
}
