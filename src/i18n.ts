import * as vscode from 'vscode';

type HostMessageKey = 'noFile' | 'notHtml' | 'saveImageFailed';

const messages: Record<'ar' | 'en', Record<HostMessageKey, string>> = {
    ar: {
        noFile: 'لا يوجد ملف مفتوح',
        notHtml: 'يرجى فتح ملف HTML أولاً',
        saveImageFailed: 'فشل حفظ الصورة: {0}'
    },
    en: {
        noFile: 'No file is open',
        notHtml: 'Please open an HTML file first',
        saveImageFailed: 'Failed to save image: {0}'
    }
};

export function hostLocale(): 'ar' | 'en' {
    return vscode.env.language.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

export function hostMessage(key: HostMessageKey, extra?: string): string {
    const template = messages[hostLocale()][key];
    return extra ? template.replace('{0}', extra) : template;
}
