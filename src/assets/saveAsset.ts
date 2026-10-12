import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { hostMessage } from '../i18n';

function extensionFromMime(mimeType: string): string {
    if (mimeType.includes('jpeg') || mimeType.includes('jpg')) {
        return '.jpg';
    }
    if (mimeType.includes('gif')) {
        return '.gif';
    }
    if (mimeType.includes('webp')) {
        return '.webp';
    }
    return '.png';
}

export async function saveAsset(
    webview: vscode.Webview,
    document: vscode.TextDocument,
    filename: string,
    dataUrl: string
): Promise<void> {
    try {
        const matches = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!matches) {
            throw new Error('Invalid data URL');
        }

        const mimeType = matches[1];
        const buffer = Buffer.from(matches[2], 'base64');
        const extension = extensionFromMime(mimeType);
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
        const uniqueFilename = `img_${timestamp}${extension}`;

        const documentDir = path.dirname(document.uri.fsPath);
        const assetsDir = path.join(documentDir, 'assets');

        if (!fs.existsSync(assetsDir)) {
            fs.mkdirSync(assetsDir, { recursive: true });
        }

        const assetPath = path.join(assetsDir, uniqueFilename);
        fs.writeFileSync(assetPath, new Uint8Array(buffer));

        webview.postMessage({
            type: 'assetSaved',
            url: `assets/${uniqueFilename}`,
            originalFilename: filename
        });
    } catch (error) {
        console.error('Error saving asset:', error);
        vscode.window.showErrorMessage(hostMessage('saveImageFailed', String(error)));
    }
}
