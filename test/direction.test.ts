import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import {
    detectDocumentDirection,
    extractTagAttribute,
    languageToDirection,
    localeToUiDirection,
    localeToUiLanguage
} from '../src/document/direction';

test('reads dir from the html tag first', () => {
    const html = '<html lang="en" dir="rtl"><body dir="ltr">Hello</body></html>';
    assert.equal(detectDocumentDirection(html), 'rtl');
});

test('falls back to body dir when html has none', () => {
    const html = '<html lang="en"><body dir="rtl">مرحبا</body></html>';
    assert.equal(detectDocumentDirection(html), 'rtl');
});

test('uses rtl languages when dir is missing', () => {
    assert.equal(detectDocumentDirection('<html lang="ar"><body></body></html>'), 'rtl');
    assert.equal(detectDocumentDirection('<html lang="he-IL"><body></body></html>'), 'rtl');
    assert.equal(detectDocumentDirection('<html lang="fa"><body></body></html>'), 'rtl');
});

test('defaults to ltr for other languages', () => {
    assert.equal(detectDocumentDirection('<html lang="en"><body></body></html>'), 'ltr');
    assert.equal(detectDocumentDirection('<html lang="fr"><body></body></html>'), 'ltr');
});

test('honors defaultDirection when dir is missing', () => {
    const html = '<html><body>Hi</body></html>';
    assert.equal(detectDocumentDirection(html, 'rtl'), 'rtl');
    assert.equal(detectDocumentDirection(html, 'ltr'), 'ltr');
    assert.equal(detectDocumentDirection(html, 'auto'), 'ltr');
});

test('extracts quoted and unquoted attributes', () => {
    assert.equal(extractTagAttribute('<html dir=rtl lang=ar>', 'html', 'dir'), 'rtl');
    assert.equal(extractTagAttribute('<html lang="en-US">', 'html', 'lang'), 'en-US');
});

test('maps locales to UI language and direction', () => {
    assert.equal(localeToUiLanguage('ar-SA'), 'ar');
    assert.equal(localeToUiLanguage('en-US'), 'en');
    assert.equal(localeToUiDirection('ar'), 'rtl');
    assert.equal(localeToUiDirection('en'), 'ltr');
    assert.equal(languageToDirection('ur-PK'), 'rtl');
});

test('sample documents expose the expected direction', () => {
    const samples = path.join(process.cwd(), 'samples');
    const rtl = fs.readFileSync(path.join(samples, 'rtl-ar.html'), 'utf8');
    const ltr = fs.readFileSync(path.join(samples, 'ltr-en.html'), 'utf8');
    const noDir = fs.readFileSync(path.join(samples, 'no-dir.html'), 'utf8');
    assert.equal(detectDocumentDirection(rtl), 'rtl');
    assert.equal(detectDocumentDirection(ltr), 'ltr');
    assert.equal(detectDocumentDirection(noDir), 'ltr');
});
