import { t } from './i18n.js';

export function showFormDialog({ title, fields, showRemove = false, onSave, onRemove }) {
    closeOpenDialogs();

    const dialog = document.createElement('div');
    dialog.className = 'editor-dialog';
    dialog.innerHTML = `
        <div class="dialog-content">
            <h5>${escapeHtml(title)}</h5>
            <div class="form-content">
                ${fields.map(renderField).join('')}
            </div>
            <div class="dialog-footer">
                ${showRemove ? `<button class="btn btn-danger" data-action="remove">${escapeHtml(t('link.remove'))}</button>` : ''}
                <button class="btn btn-secondary" data-action="cancel">${escapeHtml(t('link.cancel'))}</button>
                <button class="btn btn-primary" data-action="save">${escapeHtml(t('link.save'))}</button>
            </div>
        </div>
    `;

    document.body.appendChild(dialog);
    const firstInput = dialog.querySelector('input, select');
    if (firstInput) {
        setTimeout(() => {
            firstInput.focus();
            if (firstInput.select) {
                firstInput.select();
            }
        }, 50);
    }

    const readValues = () => {
        const values = {};
        fields.forEach((field) => {
            const input = dialog.querySelector(`#${field.id}`);
            values[field.id] = input ? input.value : '';
        });
        return values;
    };

    const close = () => {
        if (dialog.parentNode) {
            dialog.parentNode.removeChild(dialog);
        }
        document.removeEventListener('keydown', onKey);
    };

    const onKey = (event) => {
        if (event.key === 'Escape') {
            close();
        }
        if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
            event.preventDefault();
            onSave(readValues());
            close();
        }
    };

    dialog.addEventListener('click', (event) => {
        const action = event.target.closest('[data-action]')?.dataset.action;
        if (action === 'cancel') {
            close();
        } else if (action === 'save') {
            onSave(readValues());
            close();
        } else if (action === 'remove' && onRemove) {
            onRemove();
            close();
        }
    });

    document.addEventListener('keydown', onKey);
}

function renderField(field) {
    if (field.type === 'select') {
        const options = field.options.map((option) => (
            `<option value="${escapeHtml(option.value)}" ${option.value === field.value ? 'selected' : ''}>${escapeHtml(option.label)}</option>`
        )).join('');
        return `
            <div class="mb-3">
                <label class="form-label" for="${field.id}">${escapeHtml(field.label)}</label>
                <select class="form-select" id="${field.id}">${options}</select>
            </div>
        `;
    }

    return `
        <div class="mb-3">
            <label class="form-label" for="${field.id}">${escapeHtml(field.label)}</label>
            <input type="${field.type || 'text'}" class="form-control" id="${field.id}" value="${escapeHtml(field.value || '')}">
        </div>
    `;
}

export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function closeOpenDialogs() {
    document.querySelectorAll('.editor-dialog').forEach((dialog) => dialog.remove());
}
