import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { localeToUiDirection, localeToUiLanguage } from '../document/direction';

function getNonce(): string {
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let text = '';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}

export function convertBodySelectors(css: string): string {
    return css
        .replace(/\bbody\s*\{/g, '#editor {')
        .replace(/\bbody\s+/g, '#editor ')
        .replace(/\bbody\s*>/g, '#editor >');
}

function loadDocumentStyles(document: vscode.TextDocument): string {
    const htmlContent = document.getText();
    const documentDir = path.dirname(document.uri.fsPath);
    let externalStyles = '';

    const linkMatches = htmlContent.matchAll(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi);
    for (const linkMatch of linkMatches) {
        const hrefMatch = linkMatch[0].match(/href=["']([^"']+)["']/i);
        if (!hrefMatch) {
            continue;
        }

        const href = hrefMatch[1];
        if (href.startsWith('http://') || href.startsWith('https://')) {
            externalStyles += `<link rel="stylesheet" href="${href}">\n`;
            continue;
        }

        try {
            const cssPath = path.join(documentDir, href);
            if (fs.existsSync(cssPath)) {
                const cssContent = fs.readFileSync(cssPath, 'utf-8');
                externalStyles += `<style>${convertBodySelectors(cssContent)}</style>\n`;
            }
        } catch (error) {
            console.error(`Failed to load CSS ${href}:`, error);
        }
    }

    const styleMatch = htmlContent.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
    let inlineStyles = '';
    if (styleMatch) {
        const cssContent = styleMatch.map((style) => {
            const match = style.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
            return match ? match[1] : '';
        }).join('\n');
        inlineStyles = `<style>${convertBodySelectors(cssContent)}</style>`;
    }

    return externalStyles + inlineStyles;
}

export function getWebviewContent(
    webview: vscode.Webview,
    context: vscode.ExtensionContext,
    document: vscode.TextDocument
): string {
    const mediaPath = vscode.Uri.file(path.join(context.extensionPath, 'media'));
    const mediaUri = webview.asWebviewUri(mediaPath);
    const nonce = getNonce();
    const locale = vscode.env.language;
    const uiLang = localeToUiLanguage(locale);
    const uiDir = localeToUiDirection(locale);
    const allStyles = loadDocumentStyles(document);
    const cspSource = webview.cspSource;

    return `<!DOCTYPE html>
<html lang="${uiLang}" dir="${uiDir}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="
        default-src 'none';
        img-src ${cspSource} data: blob: https:;
        script-src ${cspSource} 'nonce-${nonce}';
        style-src ${cspSource} 'unsafe-inline' https:;
        font-src ${cspSource} https: data:;
    ">
    <title>HTML Visual Editor</title>
    <link rel="stylesheet" href="${mediaUri}/styles.css">
    ${allStyles}
</head>
<body>
    <div id="toolbar" class="toolbar"></div>
    <div id="context-toolbar" class="context-toolbar hidden"></div>
    <div class="editor-container">
        <div id="editor" class="editor"></div>
        <div id="editor-chrome" class="editor-chrome"></div>
    </div>
    <script nonce="${nonce}" src="${mediaUri}/dist/webview.js"></script>
</body>
</html>`;
}
