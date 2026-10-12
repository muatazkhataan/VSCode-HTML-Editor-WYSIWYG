export type TextDirection = 'ltr' | 'rtl';
export type DefaultDirection = 'auto' | TextDirection;

const RTL_LANGUAGES = new Set([
    'ar', 'he', 'fa', 'ur', 'yi', 'ps', 'sd', 'ug', 'dv', 'ku', 'ckb', 'syr', 'arc'
]);

export function extractTagAttribute(html: string, tagName: string, attribute: string): string | undefined {
    const tagPattern = new RegExp(`<${tagName}\\b([^>]*)>`, 'i');
    const tagMatch = html.match(tagPattern);
    if (!tagMatch) {
        return undefined;
    }

    const attrs = tagMatch[1];
    const quoted = attrs.match(new RegExp(`\\b${attribute}\\s*=\\s*(['"])(.*?)\\1`, 'i'));
    if (quoted) {
        return quoted[2].trim();
    }

    const unquoted = attrs.match(new RegExp(`\\b${attribute}\\s*=\\s*([^\\s>]+)`, 'i'));
    return unquoted ? unquoted[1].trim() : undefined;
}

export function normalizeDirection(value: string | undefined): TextDirection | undefined {
    if (!value) {
        return undefined;
    }
    const normalized = value.trim().toLowerCase();
    return normalized === 'rtl' || normalized === 'ltr' ? normalized : undefined;
}

export function languageToDirection(lang: string | undefined): TextDirection | undefined {
    if (!lang) {
        return undefined;
    }
    const base = lang.trim().toLowerCase().split(/[-_]/)[0];
    if (!base) {
        return undefined;
    }
    return RTL_LANGUAGES.has(base) ? 'rtl' : 'ltr';
}

export function detectDocumentDirection(
    html: string,
    defaultDirection: DefaultDirection = 'auto'
): TextDirection {
    const htmlDir = normalizeDirection(extractTagAttribute(html, 'html', 'dir'));
    if (htmlDir) {
        return htmlDir;
    }

    const bodyDir = normalizeDirection(extractTagAttribute(html, 'body', 'dir'));
    if (bodyDir) {
        return bodyDir;
    }

    if (defaultDirection === 'ltr' || defaultDirection === 'rtl') {
        return defaultDirection;
    }

    const htmlLang = extractTagAttribute(html, 'html', 'lang');
    const bodyLang = extractTagAttribute(html, 'body', 'lang');
    return languageToDirection(htmlLang) || languageToDirection(bodyLang) || 'ltr';
}

export function localeToUiDirection(locale: string | undefined): TextDirection {
    return languageToDirection(locale) || 'ltr';
}

export function localeToUiLanguage(locale: string | undefined): 'ar' | 'en' {
    const base = (locale || '').trim().toLowerCase().split(/[-_]/)[0];
    return base === 'ar' ? 'ar' : 'en';
}
