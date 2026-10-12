export function extractBodyContent(html) {
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    return bodyMatch ? bodyMatch[1] : html;
}

function upsertAttribute(attrs, name, value) {
    const quoted = new RegExp(`\\b${name}\\s*=\\s*(['"]).*?\\1`, 'i');
    if (quoted.test(attrs)) {
        return attrs.replace(quoted, `${name}="${value}"`);
    }
    const unquoted = new RegExp(`\\b${name}\\s*=\\s*[^\\s>]+`, 'i');
    if (unquoted.test(attrs)) {
        return attrs.replace(unquoted, `${name}="${value}"`);
    }
    return `${attrs} ${name}="${value}"`;
}

export function applyDocumentDirection(html, dir) {
    let result = html;
    if (/<html\b[^>]*>/i.test(result)) {
        result = result.replace(/<html\b([^>]*)>/i, (_match, attrs) => `<html${upsertAttribute(attrs, 'dir', dir)}>`);
    }
    if (/<body\b[^>]*\bdir\s*=/i.test(result)) {
        result = result.replace(/<body\b([^>]*)>/i, (_match, attrs) => `<body${upsertAttribute(attrs, 'dir', dir)}>`);
    }
    return result;
}

export function replaceBodyContent(originalHtml, newBodyContent) {
    if (/<body[^>]*>[\s\S]*?<\/body>/i.test(originalHtml)) {
        return originalHtml.replace(/<body[^>]*>[\s\S]*?<\/body>/i, (match) => {
            const bodyTag = match.match(/<body[^>]*>/i);
            return `${bodyTag ? bodyTag[0] : '<body>'}${newBodyContent}</body>`;
        });
    }
    return newBodyContent;
}

export function sanitizeEditorHtml(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    temp.querySelectorAll('.wysiwyg-chrome, .wysiwyg-image-handles, .wysiwyg-table-picker').forEach((el) => el.remove());
    temp.querySelectorAll('.wysiwyg-selected-image').forEach((el) => el.classList.remove('wysiwyg-selected-image'));
    temp.querySelectorAll('.wysiwyg-cell-selected').forEach((el) => el.classList.remove('wysiwyg-cell-selected'));
    temp.querySelectorAll('.wysiwyg-selecting').forEach((el) => el.classList.remove('wysiwyg-selecting'));
    temp.querySelectorAll('[class=""]').forEach((el) => el.removeAttribute('class'));
    return temp.innerHTML;
}

export function reconstructFullHtml(originalHtml, newBodyContent, documentDir) {
    const result = replaceBodyContent(originalHtml, sanitizeEditorHtml(newBodyContent));
    return documentDir ? applyDocumentDirection(result, documentDir) : result;
}
