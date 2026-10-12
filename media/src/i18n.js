import ar from '../../l10n/ar.json';
import en from '../../l10n/en.json';

const catalogs = { ar, en };
let currentLocale = 'en';

export function setLocale(locale) {
    const base = String(locale || 'en').toLowerCase().split(/[-_]/)[0];
    currentLocale = base === 'ar' ? 'ar' : 'en';
}

export function getLocale() {
    return currentLocale;
}

export function t(key, ...args) {
    const catalog = catalogs[currentLocale] || catalogs.en;
    let value = catalog[key] || catalogs.en[key] || key;
    args.forEach((arg, index) => {
        value = value.replace(new RegExp(`\\{${index}\\}`, 'g'), String(arg));
    });
    return value;
}
