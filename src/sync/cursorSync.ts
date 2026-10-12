import * as vscode from 'vscode';

export function syncCursorToDocument(document: vscode.TextDocument, offset: number): void {
    try {
        const fullText = document.getText();
        const bodyMatch = fullText.match(/<body[^>]*>/i);

        if (!bodyMatch || bodyMatch.index === undefined) {
            return;
        }

        const bodyStartIndex = bodyMatch.index + bodyMatch[0].length;
        const actualOffset = bodyStartIndex + offset;

        if (actualOffset < 0 || actualOffset > fullText.length) {
            return;
        }

        const position = document.positionAt(actualOffset);
        const editor = vscode.window.activeTextEditor;
        if (editor && editor.document === document) {
            editor.selection = new vscode.Selection(position, position);
            editor.revealRange(
                new vscode.Range(position, position),
                vscode.TextEditorRevealType.InCenterIfOutsideViewport
            );
        }
    } catch (error) {
        console.error('Error syncing cursor:', error);
    }
}
