import { ctx } from './context.js';
import { handleEditorChange } from './sync.js';

export function handleImageUpload(file) {
    const reader = new FileReader();
    reader.onload = (event) => {
        ctx.vscode.postMessage({
            type: 'saveAsset',
            filename: file.name || '',
            dataUrl: event.target.result
        });
    };
    reader.readAsDataURL(file);
}

export function handlePaste(event) {
    const items = event.clipboardData?.items || [];
    for (const item of items) {
        if (item.type.startsWith('image/')) {
            event.preventDefault();
            const file = item.getAsFile();
            if (file) {
                handleImageUpload(file);
            }
            return;
        }
    }

    const htmlData = event.clipboardData?.getData('text/html');
    if (htmlData) {
        event.preventDefault();
        document.execCommand('insertHTML', false, cleanPastedHtml(htmlData));
        handleEditorChange();
    }
}

export function cleanPastedHtml(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;

    const isFromWord = html.includes('urn:schemas-microsoft-com:office') ||
        html.includes('MsoNormal') ||
        html.includes('<!--[if') ||
        /<(\w+):[^>]+>/i.test(html);

    if (isFromWord) {
        temp.querySelectorAll('o\\:p, w\\:sdt, w\\:sdtpr, m\\:omath, v\\:shape, style, meta, link').forEach((el) => el.remove());
        removeComments(temp);
    }

    cleanElement(temp);

    if (temp.children.length === 1 && temp.children[0].tagName.toLowerCase() === 'div') {
        const singleDiv = temp.children[0];
        const hasMinimalAttributes = !singleDiv.hasAttribute('class') &&
            !singleDiv.hasAttribute('id') &&
            (!singleDiv.hasAttribute('style') || singleDiv.getAttribute('style').trim() === '');
        if (hasMinimalAttributes) {
            return singleDiv.innerHTML;
        }
    }

    return temp.innerHTML;
}

function removeComments(element) {
    const iterator = document.createNodeIterator(element, NodeFilter.SHOW_COMMENT, null);
    const comments = [];
    let comment;
    while ((comment = iterator.nextNode())) {
        comments.push(comment);
    }
    comments.forEach((node) => node.remove());
}

function cleanElement(element) {
    const allowedTags = [
        'p', 'div', 'span', 'br', 'hr',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del',
        'ul', 'ol', 'li', 'dl', 'dt', 'dd',
        'a', 'img',
        'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption', 'colgroup', 'col',
        'blockquote', 'pre', 'code',
        'sup', 'sub', 'mark', 'small'
    ];
    const allowedAttributes = [
        'href', 'src', 'alt', 'title', 'style', 'dir', 'align', 'width', 'height',
        'colspan', 'rowspan', 'scope', 'headers', 'type', 'start', 'reversed'
    ];
    const allowedStyles = [
        'color', 'background-color',
        'font-weight', 'font-style', 'font-size', 'text-decoration',
        'text-align', 'direction',
        'margin', 'margin-left', 'margin-right', 'margin-inline-start', 'margin-inline-end', 'margin-inline',
        'padding-left', 'padding-right', 'padding-inline-start', 'padding-inline-end',
        'display', 'float',
        'border', 'border-collapse', 'border-spacing',
        'border-top', 'border-bottom', 'border-left', 'border-right',
        'border-color', 'border-width', 'border-style',
        'width', 'height', 'min-width', 'max-width',
        'vertical-align',
        'list-style-type', 'list-style-position', 'list-style'
    ];

    element.querySelectorAll('*').forEach((el) => {
        const tagName = el.tagName.toLowerCase();
        if (!allowedTags.includes(tagName)) {
            while (el.firstChild) {
                el.parentNode.insertBefore(el.firstChild, el);
            }
            el.remove();
            return;
        }

        Array.from(el.attributes).forEach((attr) => {
            const attrName = attr.name.toLowerCase();
            if (attrName.includes(':') || (!allowedAttributes.includes(attrName) && (attrName !== 'class' || el.className.includes('Mso')))) {
                el.removeAttribute(attr.name);
            }
        });

        if (el.className) {
            const classes = el.className.split(' ').filter((item) => !item.startsWith('Mso') && !item.startsWith('ms-') && item.trim());
            if (classes.length === 0) {
                el.removeAttribute('class');
            } else {
                el.className = classes.join(' ');
            }
        }

        if (el.hasAttribute('style')) {
            const cleanedStyles = [];
            el.getAttribute('style').split(';').forEach((style) => {
                const [property, value] = style.split(':').map((part) => part && part.trim());
                if (property && value && allowedStyles.includes(property.toLowerCase())) {
                    cleanedStyles.push(`${property}: ${value}`);
                }
            });
            if (cleanedStyles.length) {
                el.setAttribute('style', cleanedStyles.join('; '));
            } else {
                el.removeAttribute('style');
            }
        }

        if (tagName === 'span' && !el.hasAttributes() && el.textContent.trim() === '') {
            el.remove();
        }

        const keepTags = ['table', 'ul', 'ol', 'dl', 'thead', 'tbody', 'tfoot', 'tr'];
        if ((tagName === 'p' || tagName === 'div') &&
            el.textContent.trim() === '' &&
            !el.querySelector('img, br, table, ul, ol, dl') &&
            !keepTags.includes(tagName)) {
            el.remove();
        }
    });
}
