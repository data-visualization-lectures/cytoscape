import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    LEGEND_POSITIONS,
    DEFAULT_LEGEND_POSITION,
    pickAnnotationValue,
    normalizeLegendPosition,
    pickStoredAnnotation,
    toStoredAnnotation,
    normalizeSourceUrl,
    sourcePrefix,
    stripSourceLabel,
    buildSourceView,
    sourceViewText
} from './annotation.js';

const EMPTY = { title: '', source: '', sourceUrl: '', legendPosition: DEFAULT_LEGEND_POSITION };

test('pickAnnotationValue: first visible string, then first string, then empty', () => {
    assert.equal(pickAnnotationValue(undefined, '  ', 'a', 'b'), 'a');
    assert.equal(pickAnnotationValue(' a '), ' a ');
    assert.equal(pickAnnotationValue(null, 5, '  ', ''), '  ');
    assert.equal(pickAnnotationValue(null, 5, {}), '');
    assert.equal(pickAnnotationValue(), '');
});

test('normalizeLegendPosition: known positions pass, others become the default', () => {
    for (const position of LEGEND_POSITIONS) {
        assert.equal(normalizeLegendPosition(position), position);
    }
    for (const value of [undefined, null, '', 'top-left', 'NONE', 1]) {
        assert.equal(normalizeLegendPosition(value), 'bottom-right');
    }
});

test('pickStoredAnnotation: earlier records win, non-objects are skipped', () => {
    const picked = pickStoredAnnotation([
        null,
        'x',
        { annotateTitle: ' ', annotateSource: 'first', legendPosition: 'bogus' },
        { annotateTitle: 'T', annotateSource: 'second', annotateSourceUrl: 'u', legendPosition: 'none' },
        { legendPosition: 'top-right' }
    ]);
    assert.deepEqual(picked, { title: 'T', source: 'first', sourceUrl: 'u', legendPosition: 'none' });
});

test('pickStoredAnnotation: legacy title / source are the fallback', () => {
    const legacy = { title: 'old T', source: 'old S' };
    assert.deepEqual(pickStoredAnnotation([], legacy), { ...EMPTY, title: 'old T', source: 'old S' });

    const picked = pickStoredAnnotation([{ annotateTitle: 'new T', annotateSource: '' }], legacy);
    assert.equal(picked.title, 'new T');
    assert.equal(picked.source, 'old S');

    assert.deepEqual(pickStoredAnnotation([], null), EMPTY);
    assert.deepEqual(pickStoredAnnotation([], 'x'), EMPTY);
});

test('toStoredAnnotation: trims, normalizes the URL and the legend position', () => {
    assert.deepEqual(
        toStoredAnnotation({ title: ' T ', source: ' S ', sourceUrl: ' example.com/a ', legendPosition: 'top-right' }),
        {
            annotateTitle: 'T',
            annotateSource: 'S',
            annotateSourceUrl: 'https://example.com/a',
            legendPosition: 'top-right'
        }
    );
});

test('toStoredAnnotation: an unlinkable URL is kept as typed (trimmed)', () => {
    assert.equal(toStoredAnnotation({ sourceUrl: ' not a url ' }).annotateSourceUrl, 'not a url');
});

test('toStoredAnnotation: missing values become empty strings', () => {
    const empty = {
        annotateTitle: '',
        annotateSource: '',
        annotateSourceUrl: '',
        legendPosition: 'bottom-right'
    };
    assert.deepEqual(toStoredAnnotation(), empty);
    assert.deepEqual(toStoredAnnotation({ title: null, source: undefined, sourceUrl: null }), empty);
});

test('normalizeSourceUrl: links http(s) URLs and bare host names', () => {
    const cases = [
        ['http://example.com', 'http://example.com/'],
        ['HTTPS://Example.COM/A?b=1#c', 'https://example.com/A?b=1#c'],
        ['  https://example.com/  ', 'https://example.com/'],
        ['example.com/path', 'https://example.com/path'],
        ['//example.com/a', 'https://example.com/a'],
        ['localhost:3000', 'https://localhost:3000/'],
        ['[::1]:8080/x', 'https://[::1]:8080/x']
    ];
    for (const [input, expected] of cases) {
        assert.equal(normalizeSourceUrl(input), expected, input);
    }
});

test('normalizeSourceUrl: everything else is not linked', () => {
    const rejected = [
        '',
        '   ',
        null,
        undefined,
        'example',
        'javascript:alert(1)',
        'data:text/html,hi',
        'mailto:a@example.com',
        'ftp://example.com',
        'user@example.com',
        '/relative/path',
        'https://exa mple.com',
        'https://example.com\\path',
        'https://example.com/\u0001',
        'http://',
        'https://[broken'
    ];
    for (const input of rejected) {
        assert.equal(normalizeSourceUrl(input), '', String(input));
    }
});

test('sourcePrefix: English only for "en"', () => {
    assert.equal(sourcePrefix('en'), 'Source: ');
    assert.equal(sourcePrefix('ja'), '出典: ');
    assert.equal(sourcePrefix(undefined), '出典: ');
});

test('stripSourceLabel: removes one typed label at the start', () => {
    assert.equal(stripSourceLabel('出典: 総務省'), '総務省');
    assert.equal(stripSourceLabel(' 出典：総務省 '), '総務省');
    assert.equal(stripSourceLabel('source:  Census'), 'Census');
    assert.equal(stripSourceLabel('出典: 出典: x'), '出典: x');
    assert.equal(stripSourceLabel('総務省の出典: x'), '総務省の出典: x');
    assert.equal(stripSourceLabel(null), '');
});

test('buildSourceView: name with a usable URL is linked', () => {
    assert.deepEqual(buildSourceView('出典: Census', 'example.com', 'en'), {
        prefix: 'Source: ',
        text: 'Census',
        href: 'https://example.com/',
        linked: true
    });
});

test('buildSourceView: name without a usable URL is plain text', () => {
    assert.deepEqual(buildSourceView('Census', 'javascript:alert(1)', 'ja'), {
        prefix: '出典: ',
        text: 'Census',
        href: '',
        linked: false
    });
});

test('buildSourceView: a URL without a name is its own link text', () => {
    const view = buildSourceView('  ', 'https://example.com/x', 'ja');
    assert.equal(view.text, 'https://example.com/x');
    assert.equal(view.linked, true);
});

test('buildSourceView: null when there is nothing to show', () => {
    assert.equal(buildSourceView('', '', 'ja'), null);
    assert.equal(buildSourceView('出典:', 'nope', 'ja'), null);
    assert.equal(buildSourceView(undefined, undefined), null);
});

test('sourceViewText: prefix and text, or empty', () => {
    assert.equal(sourceViewText(buildSourceView('Census', '', 'en')), 'Source: Census');
    assert.equal(sourceViewText(null), '');
});
