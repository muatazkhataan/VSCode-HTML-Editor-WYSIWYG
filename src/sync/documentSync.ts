import * as vscode from 'vscode';

export async function replaceDocumentText(document: vscode.TextDocument, html: string): Promise<void> {
    const edit = new vscode.WorkspaceEdit();
    const fullRange = new vscode.Range(
        document.positionAt(0),
        document.positionAt(document.getText().length)
    );

    edit.replace(document.uri, fullRange, html);
    await vscode.workspace.applyEdit(edit);
}
