export const ctx = {
    vscode: acquireVsCodeApi(),
    editor: null,
    currentHtml: '',
    documentDir: 'ltr',
    isUpdatingFromExternal: false,
    debounceTimer: null
};
