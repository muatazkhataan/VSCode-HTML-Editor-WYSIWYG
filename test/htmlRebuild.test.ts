import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    applyDocumentDirection,
    extractBodyContent,
    reconstructFullHtml,
    replaceBodyContent
} from '../src/document/htmlRebuild';

const sample = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Keep me</title>
    <style>body { color: red; }</style>
</head>
<body class="page">
    <p>Old</p>
</body>
</html>`;

test('replaces body content and keeps head and body attributes', () => {
    const result = replaceBodyContent(sample, '<h1>New</h1>');
    assert.match(result, /<title>Keep me<\/title>/);
    assert.match(result, /<style>body \{ color: red; \}<\/style>/);
    assert.match(result, /<body class="page">/);
    assert.match(result, /<h1>New<\/h1>/);
    assert.doesNotMatch(result, /<p>Old<\/p>/);
});

test('extracts only the body inner HTML', () => {
    assert.equal(extractBodyContent(sample).trim(), '<p>Old</p>');
});

test('writes dir on the html tag', () => {
    const withDir = applyDocumentDirection(sample, 'rtl');
    assert.match(withDir, /<html lang="en" dir="rtl">/);
    const flipped = applyDocumentDirection(withDir, 'ltr');
    assert.match(flipped, /<html lang="en" dir="ltr">/);
});

test('updates body dir when it already exists', () => {
    const html = '<html dir="ltr"><body dir="ltr"><p>Hi</p></body></html>';
    const result = applyDocumentDirection(html, 'rtl');
    assert.match(result, /<html dir="rtl">/);
    assert.match(result, /<body dir="rtl">/);
});

test('reconstructFullHtml updates body and document direction together', () => {
    const result = reconstructFullHtml(sample, '<p>Hello</p>', 'rtl');
    assert.match(result, /<html lang="en" dir="rtl">/);
    assert.match(result, /<body class="page"><p>Hello<\/p><\/body>/);
    assert.match(result, /<title>Keep me<\/title>/);
});

test('returns fragment HTML when there is no body tag', () => {
    assert.equal(reconstructFullHtml('<p>Hi</p>', '<p>There</p>'), '<p>There</p>');
});
