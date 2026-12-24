import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    DEFAULT_SETTINGS,
    normalizeSettings,
    backgroundColor,
    isDirected,
    buildProjectData,
    readProjectData,
    CHART_TYPE,
    SAVE_VERSION,
    SHARE_MAX_ELEMENTS
} from './graph-view.js';
import { pickStoredAnnotation, toStoredAnnotation } from './annotation.js';

const graph = {
    elements: {
        nodes: [{ data: { id: 'a' } }, { data: { id: 'b' } }],
        edges: [{ data: { id: 'ab', source: 'a', target: 'b' } }]
    }
};

const annotate = {
    annotateTitle: 'Title',
    annotateSource: 'Census',
    annotateSourceUrl: 'https://example.com/',
    legendPosition: 'top-right'
};

const annotation = {
    title: 'Title',
    source: 'Census',
    sourceUrl: 'https://example.com/',
    legendPosition: 'top-right'
};

// What a saved project looks like after a trip through the server.
const viaJson = (value) => JSON.parse(JSON.stringify(value));

test('DEFAULT_SETTINGS is frozen and already normalized', () => {
    assert.ok(Object.isFrozen(DEFAULT_SETTINGS));
    assert.deepEqual(normalizeSettings(DEFAULT_SETTINGS), { ...DEFAULT_SETTINGS });
});

test('normalizeSettings: non-objects give the defaults', () => {
    for (const raw of [undefined, null, 'x', 5]) {
        assert.deepEqual(normalizeSettings(raw), { ...DEFAULT_SETTINGS });
    }
});

test('normalizeSettings: keeps valid values and drops unknown keys', () => {
    const out = normalizeSettings({ layout: 'circle', arrows: true, nodeColor: 'group', title: 'T', source: 'S' });
    assert.deepEqual(out, { ...DEFAULT_SETTINGS, layout: 'circle', arrows: true, nodeColor: 'group' });
});

test('normalizeSettings: numbers are positive finite numbers', () => {
    const out = normalizeSettings({ nodeSizeMin: '12', nodeSizeMax: 99.5, labelTopN: '7' });
    assert.equal(out.nodeSizeMin, 12);
    assert.equal(out.nodeSizeMax, 99.5);
    assert.equal(out.labelTopN, 7);

    for (const bad of [0, -1, '', 'abc', null, undefined, Infinity, NaN]) {
        assert.equal(normalizeSettings({ labelTopN: bad }).labelTopN, DEFAULT_SETTINGS.labelTopN, String(bad));
    }
});

test('normalizeSettings: values of the wrong type fall back', () => {
    const out = normalizeSettings({ arrows: 'true', layout: 3, nodeLabel: null });
    assert.equal(out.arrows, false);
    assert.equal(out.layout, 'cose');
    assert.equal(out.nodeLabel, '');
});

test('backgroundColor: dark, light, otherwise white', () => {
    assert.equal(backgroundColor({ background: 'dark' }), '#1b1f24');
    assert.equal(backgroundColor({ background: 'light' }), '#f4f4f9');
    assert.equal(backgroundColor({ background: 'white' }), '#ffffff');
    assert.equal(backgroundColor({}), '#ffffff');
});

test('isDirected: only "directed"', () => {
    assert.equal(isDirected({ directed: 'directed' }), true);
    assert.equal(isDirected({ directed: 'undirected' }), false);
    assert.equal(isDirected({}), false);
});

test('buildProjectData: version 2 shape, annotation at both levels', () => {
    const settings = { layout: 'grid' };
    assert.deepEqual(buildProjectData(graph, settings, annotate), {
        version: SAVE_VERSION,
        chartType: CHART_TYPE,
        chartData: { graph, settings: { layout: 'grid', ...annotate }, ...annotate }
    });
    assert.equal(SAVE_VERSION, 2);
    assert.equal(CHART_TYPE, 'cytoscape');
    assert.deepEqual(settings, { layout: 'grid' }, 'input is not changed');
});

test('readProjectData: version 2 project', () => {
    const settings = { layout: 'grid', ...annotate };
    const parsed = readProjectData({
        version: 2,
        chartType: 'cytoscape',
        chartData: { graph, settings, ...annotate }
    });
    assert.deepEqual(parsed.graph, graph);
    assert.deepEqual(parsed.settings, settings);
    assert.equal(parsed.legacySettings, null);
    assert.deepEqual(pickStoredAnnotation(parsed.records, parsed.legacySettings), annotation);
});

test('readProjectData: share chart_config', () => {
    const settings = { layout: 'grid' };
    const parsed = readProjectData({ chartType: 'cytoscape', graph, settings, ...annotate });
    assert.deepEqual(parsed.graph, graph);
    assert.deepEqual(parsed.settings, settings);
    assert.equal(parsed.legacySettings, null);
    assert.deepEqual(pickStoredAnnotation(parsed.records, parsed.legacySettings), annotation);
});

test('readProjectData: annotation under settings only is found', () => {
    for (const raw of [
        { chartData: { graph, settings: annotate } },
        { graph, settings: annotate }
    ]) {
        const parsed = readProjectData(raw);
        assert.deepEqual(pickStoredAnnotation(parsed.records, parsed.legacySettings), annotation);
    }
});

test('readProjectData: missing settings become {}', () => {
    assert.deepEqual(readProjectData({ chartData: { graph } }).settings, {});
    assert.deepEqual(readProjectData({ graph }).settings, {});
    assert.deepEqual(readProjectData({ chartType: 'cytoscape', data: graph }).settings, {});
});

test('readProjectData: version 1 project, title and source read as annotation', () => {
    const settings = { layout: 'circle', title: 'Old title', source: 'Old source' };
    const parsed = readProjectData({ version: 1, chartType: 'cytoscape', data: graph, settings });
    assert.deepEqual(parsed.graph, graph);
    assert.deepEqual(parsed.settings, settings);
    assert.deepEqual(parsed.records, []);
    assert.deepEqual(pickStoredAnnotation(parsed.records, parsed.legacySettings), {
        title: 'Old title',
        source: 'Old source',
        sourceUrl: '',
        legendPosition: 'bottom-right'
    });
    assert.equal(normalizeSettings(parsed.settings).layout, 'circle');
});

test('readProjectData: bare cy.json()', () => {
    const cyJson = { ...graph, zoom: 1, pan: { x: 0, y: 0 } };
    const parsed = readProjectData(cyJson);
    assert.equal(parsed.graph, cyJson);
    assert.equal(parsed.settings, null);
    assert.deepEqual(parsed.records, []);
    assert.equal(parsed.legacySettings, null);
});

test('readProjectData: not a project gives null', () => {
    const inputs = [
        undefined,
        null,
        '',
        'text',
        0,
        42,
        [],
        [graph],
        {},
        { graph: [] },
        { chartData: { graph: null } },
        // Data of other tools.
        { chartType: 'bar-chart', chartData: { csv: 'a,b\n1,2', settings: {} } },
        { chartType: 'bar-chart', data: [{ a: 1 }], settings: {} },
        { chartType: 'bar-chart', data: { rows: [] }, settings: {} },
        { version: 1, chartType: 'cytoscape', data: [] }
    ];
    for (const input of inputs) {
        assert.equal(readProjectData(input), null, JSON.stringify(input));
    }
});

test('round trip: buildProjectData → readProjectData → pickStoredAnnotation', () => {
    const settings = { ...DEFAULT_SETTINGS, layout: 'concentric', arrows: true, labelTopN: 5 };
    const stored = toStoredAnnotation(annotation);
    const parsed = readProjectData(viaJson(buildProjectData(graph, settings, stored)));

    assert.deepEqual(parsed.graph, graph);
    assert.deepEqual(normalizeSettings(parsed.settings), settings);
    assert.deepEqual(pickStoredAnnotation(parsed.records, parsed.legacySettings), annotation);
});

test('round trip: an empty annotation stays empty', () => {
    const parsed = readProjectData(viaJson(buildProjectData(graph, DEFAULT_SETTINGS, toStoredAnnotation())));
    assert.deepEqual(pickStoredAnnotation(parsed.records, parsed.legacySettings), {
        title: '',
        source: '',
        sourceUrl: '',
        legendPosition: 'bottom-right'
    });
});

test('SHARE_MAX_ELEMENTS is 20000', () => {
    assert.equal(SHARE_MAX_ELEMENTS, 20000);
});
