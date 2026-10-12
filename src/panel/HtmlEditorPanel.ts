import * as vscode from 'vscode';
import * as path from 'path';
import { getWebviewContent } from '../webview/htmlTemplate';
import { replaceDocumentText } from '../sync/documentSync';
import { syncCursorToDocument } from '../sync/cursorSync';
import { saveAsset } from '../assets/saveAsset';
import { DefaultDirection, detectDocumentDirection } from '../document/direction';

interface WebviewMessage {
    type: string;
    html?: string;
    filename?: string;
    dataUrl?: string;
    offset?: number;
}

export class HtmlEditorPanel {
    public static current: HtmlEditorPanel | undefined;

    private readonly panel: vscode.WebviewPanel;
    private readonly context: vscode.ExtensionContext;
    private document: vscode.TextDocument;
    private isUpdatingFromWebview = false;
    private isUpdatingFromDocument = false;

    private constructor(
        panel: vscode.WebviewPanel,
        context: vscode.ExtensionContext,
        document: vscode.TextDocument
    ) {
        this.panel = panel;
        this.context = context;
        this.document = document;

        this.panel.webview.html = getWebviewContent(this.panel.webview, this.context, this.document);
        this.scheduleInit(1000);
        this.bindMessages();

        this.panel.onDidDispose(() => {
            if (HtmlEditorPanel.current === this) {
                HtmlEditorPanel.current = undefined;
            }
        });
    }

    static createOrShow(context: vscode.ExtensionContext, document: vscode.TextDocument): void {
        if (HtmlEditorPanel.current) {
            HtmlEditorPanel.current.revealWithDocument(document);
            return;
        }

        const workspaceFolders = vscode.workspace.workspaceFolders || [];
        const panel = vscode.window.createWebviewPanel(
            'htmlWysiwyg',
            'HTML Visual Editor',
            vscode.ViewColumn.Beside,
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [
                    vscode.Uri.file(path.join(context.extensionPath, 'media')),
                    ...workspaceFolders.map((folder) => folder.uri)
                ]
            }
        );

        HtmlEditorPanel.current = new HtmlEditorPanel(panel, context, document);
    }

    static disposeCurrent(): void {
        HtmlEditorPanel.current?.panel.dispose();
        HtmlEditorPanel.current = undefined;
    }

    static onDocumentChange(event: vscode.TextDocumentChangeEvent): void {
        const current = HtmlEditorPanel.current;
        if (!current || event.document !== current.document || current.isUpdatingFromWebview) {
            return;
        }

        current.isUpdatingFromDocument = true;
        setTimeout(() => {
            if (HtmlEditorPanel.current === current) {
                current.sendExternalChange();
                current.isUpdatingFromDocument = false;
            }
        }, 100);
    }

    static onActiveEditorChange(document: vscode.TextDocument): void {
        HtmlEditorPanel.current?.revealWithDocument(document);
    }

    private revealWithDocument(document: vscode.TextDocument): void {
        this.document = document;
        this.panel.reveal(vscode.ViewColumn.Beside);
        this.panel.webview.html = getWebviewContent(this.panel.webview, this.context, this.document);
        this.scheduleInit(500);
    }

    private scheduleInit(delay: number): void {
        setTimeout(() => {
            if (HtmlEditorPanel.current === this) {
                this.sendInit();
            }
        }, delay);
    }

    private defaultDirection(): DefaultDirection {
        const value = vscode.workspace.getConfiguration('wysiwyg').get<string>('defaultDirection', 'auto');
        return value === 'ltr' || value === 'rtl' ? value : 'auto';
    }

    private sendInit(): void {
        const html = this.document.getText();
        this.panel.webview.postMessage({
            type: 'init',
            html,
            fileUri: this.document.uri.toString(),
            locale: vscode.env.language,
            direction: detectDocumentDirection(html, this.defaultDirection())
        });
    }

    private sendExternalChange(): void {
        const html = this.document.getText();
        this.panel.webview.postMessage({
            type: 'externalChange',
            html,
            direction: detectDocumentDirection(html, this.defaultDirection())
        });
    }

    private resolveTargetDocument(): vscode.TextDocument | undefined {
        const activeEditor = vscode.window.activeTextEditor;
        if (activeEditor && activeEditor.document.languageId === 'html') {
            this.document = activeEditor.document;
            return this.document;
        }
        return this.document;
    }

    private bindMessages(): void {
        this.panel.webview.onDidReceiveMessage(
            async (message: WebviewMessage) => {
                const targetDocument = this.resolveTargetDocument();
                if (!targetDocument) {
                    return;
                }

                switch (message.type) {
                    case 'requestInit':
                        this.sendInit();
                        break;
                    case 'updateHtml':
                        if (this.isUpdatingFromDocument || typeof message.html !== 'string') {
                            return;
                        }
                        this.isUpdatingFromWebview = true;
                        try {
                            await replaceDocumentText(targetDocument, message.html);
                            setTimeout(() => {
                                this.isUpdatingFromWebview = false;
                            }, 200);
                        } catch (error) {
                            console.error('Error updating document:', error);
                            this.isUpdatingFromWebview = false;
                        }
                        break;
                    case 'saveAsset':
                        if (message.filename && message.dataUrl) {
                            await saveAsset(this.panel.webview, targetDocument, message.filename, message.dataUrl);
                        }
                        break;
                    case 'cursorPosition':
                        if (typeof message.offset === 'number') {
                            syncCursorToDocument(targetDocument, message.offset);
                        }
                        break;
                }
            },
            undefined,
            this.context.subscriptions
        );
    }
}
