import * as vscode from 'vscode';
import { HtmlEditorPanel } from './panel/HtmlEditorPanel';
import { hostMessage } from './i18n';

export function activate(context: vscode.ExtensionContext): void {
    const disposable = vscode.commands.registerCommand('wysiwyg.open', () => {
        const editor = vscode.window.activeTextEditor;

        if (!editor) {
            vscode.window.showErrorMessage(hostMessage('noFile'));
            return;
        }

        if (editor.document.languageId !== 'html') {
            vscode.window.showErrorMessage(hostMessage('notHtml'));
            return;
        }

        HtmlEditorPanel.createOrShow(context, editor.document);
    });

    context.subscriptions.push(
        disposable,
        vscode.workspace.onDidChangeTextDocument((event) => {
            HtmlEditorPanel.onDocumentChange(event);
        }),
        vscode.window.onDidChangeActiveTextEditor((editor) => {
            if (!HtmlEditorPanel.current || !editor || editor.document.languageId !== 'html') {
                return;
            }
            HtmlEditorPanel.onActiveEditorChange(editor.document);
        })
    );
}

export function deactivate(): void {
    HtmlEditorPanel.disposeCurrent();
}
