import { TextDirection } from './direction';

export function extractBodyContent(html: string): string {
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    return bodyMatch ? bodyMatch[1] : html;
}

export function replaceBodyContent(originalHtml: string, newBodyContent: string): string {
    if (/<body[^>]*>[\s\S]*?<\/body>/i.test(originalHtml)) {
        return originalHtml.replace(
            /<body[^>]*>[\s\S]*?<\/body>/i,
            (match) => {
                const bodyTag = match.match(/<body[^>]*>/i);
                return `${bodyTag ? bodyTag[0] : '<body>'}${newBodyContent}</body>`;
            }
        );
    }

    return newBodyContent;
}

function upsertAttribute(attrs: string, name: string, value: string): string {
    const pattern = new RegExp(`\\b${name}\\s*=\\s*(['"]).*?\\1`, 'i');
    if (pattern.test(attrs)) {
        return attrs.replace(pattern, `${name}="${value}"`);
    }

    const unquoted = new RegExp(`\\b${name}\\s*=\\s*[^\\s>]+`, 'i');
    if (unquoted.test(attrs)) {
        return attrs.replace(unquoted, `${name}="${value}"`);
    }

    return `${attrs} ${name}="${value}"`;
}

export function applyDocumentDirection(html: string, dir: TextDirection): string {
    let result = html;

    if (/<html\b[^>]*>/i.test(result)) {
        result = result.replace(/<html\b([^>]*)>/i, (_match, attrs: string) => {
            return `<html${upsertAttribute(attrs, 'dir', dir)}>`;
        });
    }

    if (/<body\b[^>]*\bdir\s*=/i.test(result)) {
        result = result.replace(/<body\b([^>]*)>/i, (_match, attrs: string) => {
            return `<body${upsertAttribute(attrs, 'dir', dir)}>`;
        });
    }

    return result;
}

export function reconstructFullHtml(
    originalHtml: string,
    newBodyContent: string,
    documentDir?: TextDirection
): string {
    let result = replaceBodyContent(originalHtml, newBodyContent);
    if (documentDir) {
        result = applyDocumentDirection(result, documentDir);
    }
    return result;
}
