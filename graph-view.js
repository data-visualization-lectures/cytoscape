// Drawing of the network from a settings object: node / edge styles, the
// legend, the tooltip and the viewer interactions. The editor (script.js) and
// the share page (share.js) both use it, so the two show the same picture.
//
// `cy` is a Cytoscape instance. `settings` is the object the editor saves
// (see DEFAULT_SETTINGS). Nothing here reads the editor's inputs.

import {
    inferScaleType,
    numericExtent,
    scaleLinear,
    CATEGORICAL_PALETTES,
    SEQUENTIAL_PALETTES,
    pickCategoryColor,
    sequentialColor
} from './network-utils.js';

export const DEFAULT_SETTINGS = Object.freeze({
    layout: 'cose',
    easing: 'ease',
    directed: 'undirected',
    arrows: false,
    curve: 'bezier',
    background: 'white',
    nodeColor: '',
    nodeColorScale: 'auto',
    nodePalette: 'category10',
    nodeSize: '',
    nodeSizeMin: 20,
    nodeSizeMax: 80,
    nodeLabel: '',
    labelMode: 'top',
    labelTopN: 20,
    edgeColor: '',
    edgeColorScale: 'auto',
    edgePalette: 'blues',
    edgeSize: '',
    edgeLabel: ''
});

// Stored settings with every key present and the numbers as numbers.
export function normalizeSettings(raw) {
    const input = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    Object.keys(DEFAULT_SETTINGS).forEach((key) => {
        const fallback = DEFAULT_SETTINGS[key];
        const value = input[key];
        if (typeof fallback === 'number') {
            const num = Number(value);
            out[key] = Number.isFinite(num) && num > 0 ? num : fallback;
        } else if (typeof fallback === 'boolean') {
            out[key] = typeof value === 'boolean' ? value : fallback;
        } else {
            out[key] = typeof value === 'string' ? value : fallback;
        }
    });
    return out;
}

export const BASE_STYLESHEET = [
    {
        selector: 'node',
        style: {
            'background-color': '#666',
            // Empty here: applyGraphStyle() sets the label on the nodes that
            // show one. A per-node '' removes the per-node value and falls
            // back to this rule.
            'label': '',
            'color': '#fff',
            'font-size': '12px',
            'text-valign': 'center',
            'text-halign': 'center',
            'width': 30,
            'height': 30,
            'text-outline-width': 2,
            'text-outline-color': '#666'
        }
    },
    {
        selector: 'edge',
        style: {
            'width': 2,
            'line-color': '#ccc',
            'target-arrow-color': '#ccc',
            'target-arrow-shape': 'none',
            'curve-style': 'bezier'
        }
    },
    {
        selector: '.faded',
        style: { 'opacity': 0.12 }
    }
];

export function backgroundColor(settings) {
    if (settings.background === 'dark') return '#1b1f24';
    if (settings.background === 'light') return '#f4f4f9';
    return '#ffffff';
}

export function isDirected(settings) {
    return settings.directed === 'directed';
}

function arrowsEnabled(settings) {
    return Boolean(settings.arrows) && settings.curve !== 'haystack';
}

function getInterpolator(palette) {
    const d3ref = globalThis.d3;
    if (!d3ref) return null;
    const key = SEQUENTIAL_PALETTES[palette];
    if (key && typeof d3ref[key] === 'function') return d3ref[key];
    return typeof d3ref.interpolateBlues === 'function' ? d3ref.interpolateBlues : null;
}

function collectValues(collection, attr) {
    const values = [];
    collection.forEach((ele) => {
        const v = ele.data(attr);
        if (v !== undefined && v !== null && String(v) !== '') values.push(v);
    });
    return values;
}

function resolvedScale(choice, collection, attr) {
    if (!attr) return 'categorical';
    if (choice === 'categorical' || choice === 'sequential') return choice;
    return inferScaleType(collectValues(collection, attr));
}

function colorFor(value, scale, paletteName, extent, categoryMap) {
    if (scale === 'sequential') {
        return sequentialColor(getInterpolator(paletteName), Number(value), extent.min, extent.max);
    }
    const palette = CATEGORICAL_PALETTES[paletteName] || CATEGORICAL_PALETTES.category10;
    return pickCategoryColor(value, categoryMap, palette);
}

function nodeLabelText(node, settings) {
    const attr = settings.nodeLabel;
    if (attr && node.data(attr) !== undefined) return String(node.data(attr));
    return String(node.data('label') || node.id());
}

function labelVisibleIds(cy, settings, pinnedNode) {
    const mode = settings.labelMode;
    if (mode === 'none') return new Set();
    if (mode === 'all') return new Set(cy.nodes().map((n) => n.id()));
    if (mode === 'selected') {
        const ids = new Set();
        if (pinnedNode) pinnedNode.closedNeighborhood('node').forEach((n) => ids.add(n.id()));
        cy.$('node:selected').forEach((n) => ids.add(n.id()));
        return ids;
    }
    const n = Math.max(1, Number(settings.labelTopN) || 20);
    const sizeAttr = settings.nodeSize || 'degree';
    return new Set(
        cy.nodes()
            .toArray()
            .sort((a, b) => (Number(b.data(sizeAttr)) || 0) - (Number(a.data(sizeAttr)) || 0))
            .slice(0, n)
            .map((node) => node.id())
    );
}

function styleNodes(cy, settings, pinnedNode) {
    const colorAttr = settings.nodeColor;
    const sizeAttr = settings.nodeSize;
    const sizeMin = Number(settings.nodeSizeMin) || 20;
    const sizeMax = Number(settings.nodeSizeMax) || 80;
    const visibleLabels = labelVisibleIds(cy, settings, pinnedNode);
    const dark = settings.background === 'dark';
    const categoryMap = new Map();
    const colorScale = resolvedScale(settings.nodeColorScale, cy.nodes(), colorAttr);
    const colorExtent = numericExtent(collectValues(cy.nodes(), colorAttr));
    const sizeExtent = numericExtent(collectValues(cy.nodes(), sizeAttr));

    cy.nodes().forEach((node) => {
        const data = node.data();
        const style = {
            'background-color': '#666',
            'width': 30,
            'height': 30,
            'label': visibleLabels.has(node.id()) ? nodeLabelText(node, settings) : '',
            'font-size': '12px',
            'color': dark ? '#f3f4f6' : '#fff',
            'text-outline-color': '#666',
            'text-outline-width': 2
        };

        if (colorAttr && data[colorAttr] !== undefined && data[colorAttr] !== '') {
            const color = colorFor(data[colorAttr], colorScale, settings.nodePalette, colorExtent, categoryMap);
            style['background-color'] = color;
            style['text-outline-color'] = color;
        }

        if (sizeAttr && data[sizeAttr] !== undefined) {
            const val = Number(data[sizeAttr]);
            if (!Number.isNaN(val)) {
                const size = scaleLinear(val, sizeExtent.min, sizeExtent.max, sizeMin, sizeMax);
                style.width = size;
                style.height = size;
            }
        }

        node.style(style);
    });

    return {
        nodeColor: colorAttr
            ? { attr: colorAttr, scale: colorScale, palette: settings.nodePalette, extent: colorExtent, map: categoryMap }
            : null,
        nodeSize: sizeAttr ? { attr: sizeAttr, min: sizeMin, max: sizeMax, extent: sizeExtent } : null
    };
}

function styleEdges(cy, settings) {
    const colorAttr = settings.edgeColor;
    const sizeAttr = settings.edgeSize;
    const labelAttr = settings.edgeLabel;
    const showArrows = arrowsEnabled(settings);
    const categoryMap = new Map();
    const colorScale = resolvedScale(settings.edgeColorScale, cy.edges(), colorAttr);
    const colorExtent = numericExtent(collectValues(cy.edges(), colorAttr));
    const sizeExtent = numericExtent(collectValues(cy.edges(), sizeAttr));

    cy.edges().forEach((edge) => {
        const data = edge.data();
        const style = {
            width: 2,
            'line-color': '#ccc',
            'target-arrow-color': '#ccc',
            'target-arrow-shape': showArrows ? 'triangle' : 'none',
            'curve-style': settings.curve,
            label: '',
            'font-size': '10px',
            'text-rotation': 'autorotate',
            color: '#444'
        };

        if (colorAttr && data[colorAttr] !== undefined && data[colorAttr] !== '') {
            const color = colorFor(data[colorAttr], colorScale, settings.edgePalette, colorExtent, categoryMap);
            style['line-color'] = color;
            style['target-arrow-color'] = color;
        }

        if (sizeAttr && data[sizeAttr] !== undefined) {
            const val = Number(data[sizeAttr]);
            if (!Number.isNaN(val)) {
                style.width = scaleLinear(val, sizeExtent.min, sizeExtent.max, 1, 10);
            }
        }

        if (labelAttr && data[labelAttr] !== undefined) {
            style.label = String(data[labelAttr]);
        }

        edge.style(style);
    });

    return {
        edgeColor: colorAttr
            ? { attr: colorAttr, scale: colorScale, palette: settings.edgePalette, extent: colorExtent, map: categoryMap }
            : null
    };
}

// Applies the settings to every node and edge and to the canvas background.
// Returns the legend model { nodeColor, nodeSize, edgeColor }.
export function applyGraphStyle(cy, settings, options = {}) {
    const container = cy.container();
    if (container) container.style.backgroundColor = backgroundColor(settings);
    let model;
    cy.batch(() => {
        model = { ...styleNodes(cy, settings, options.pinnedNode || null), ...styleEdges(cy, settings) };
    });
    return model;
}

// ── Legend ──────────────────────────────────────────────────

const LEGEND_MAX_CATEGORIES = 12;

function gradientStops(palette, extent) {
    const interpolator = getInterpolator(palette);
    return [
        sequentialColor(interpolator, extent.min, extent.min, extent.max),
        sequentialColor(interpolator, extent.max, extent.min, extent.max)
    ];
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
}

function colorBlock(title, entry, labels) {
    const block = el('div', 'legend-block');
    block.appendChild(el('div', 'legend-title', `${title} · ${entry.attr}`));
    if (entry.scale === 'sequential') {
        const [start, end] = gradientStops(entry.palette, entry.extent);
        const bar = el('div', 'legend-gradient');
        bar.style.background = `linear-gradient(to right, ${start}, ${end})`;
        block.appendChild(bar);
        const extent = el('div', 'legend-extent');
        extent.appendChild(el('span', '', entry.extent.min));
        extent.appendChild(el('span', '', entry.extent.max));
        block.appendChild(extent);
        return block;
    }
    const items = [...entry.map.entries()];
    items.slice(0, LEGEND_MAX_CATEGORIES).forEach(([label, color]) => {
        const item = el('div', 'legend-item');
        const swatch = el('span', 'legend-swatch');
        swatch.style.background = color;
        item.appendChild(swatch);
        item.appendChild(document.createTextNode(String(label)));
        block.appendChild(item);
    });
    const extra = items.length - LEGEND_MAX_CATEGORIES;
    if (extra > 0) block.appendChild(el('div', 'legend-item', labels.more(extra)));
    return block;
}

function sizeBlock(title, entry) {
    const block = el('div', 'legend-block');
    block.appendChild(el('div', 'legend-title', `${title} · ${entry.attr}`));
    const row = el('div', 'legend-size-row');
    const dot = (size) => {
        const d = el('span', 'legend-size-dot');
        d.style.width = `${size}px`;
        d.style.height = `${size}px`;
        return d;
    };
    row.appendChild(dot(Math.max(8, entry.min / 2)));
    row.appendChild(el('span', '', entry.extent.min));
    row.appendChild(dot(Math.min(22, entry.max / 3)));
    row.appendChild(el('span', '', entry.extent.max));
    block.appendChild(row);
    return block;
}

// `labels`: { nodeColor, nodeSize, edgeColor, more(count) }.
// `position`: 'none' | 'top-right' | 'bottom-right'.
export function renderLegend(legendEl, model, { labels, position }) {
    legendEl.textContent = '';
    legendEl.classList.toggle('legend-top', position === 'top-right');
    const blocks = [];
    if (position !== 'none' && model) {
        if (model.nodeColor) blocks.push(colorBlock(labels.nodeColor, model.nodeColor, labels));
        if (model.nodeSize) blocks.push(sizeBlock(labels.nodeSize, model.nodeSize));
        if (model.edgeColor) blocks.push(colorBlock(labels.edgeColor, model.edgeColor, labels));
    }
    legendEl.hidden = blocks.length === 0;
    blocks.forEach((block) => legendEl.appendChild(block));
}

// Draws the legend on a canvas (the PNG export). Returns the y below it.
export function drawLegendOnCanvas(ctx, model, { x, y, maxWidth, labels, dark }) {
    const textColor = dark ? '#eee' : '#333';
    ctx.save();
    ctx.font = '12px sans-serif';
    ctx.fillStyle = textColor;
    let cursorY = y;
    const line = (text) => {
        ctx.fillStyle = textColor;
        ctx.fillText(text, x, cursorY);
        cursorY += 16;
    };

    const paintColor = (title, entry) => {
        line(`${title} · ${entry.attr}`);
        if (entry.scale === 'sequential') {
            const width = Math.min(140, maxWidth);
            const [start, end] = gradientStops(entry.palette, entry.extent);
            const grd = ctx.createLinearGradient(x, 0, x + width, 0);
            grd.addColorStop(0, start);
            grd.addColorStop(1, end);
            ctx.fillStyle = grd;
            ctx.fillRect(x, cursorY - 8, width, 10);
            cursorY += 8;
            ctx.fillStyle = textColor;
            ctx.fillText(String(entry.extent.min), x, cursorY + 8);
            ctx.fillText(String(entry.extent.max), x + Math.min(110, maxWidth - 20), cursorY + 8);
            cursorY += 24;
            return;
        }
        const items = [...entry.map.entries()];
        items.slice(0, LEGEND_MAX_CATEGORIES).forEach(([label, color]) => {
            ctx.fillStyle = color;
            ctx.fillRect(x, cursorY - 10, 10, 10);
            ctx.fillStyle = textColor;
            ctx.fillText(String(label), x + 16, cursorY);
            cursorY += 16;
        });
        const extra = items.length - LEGEND_MAX_CATEGORIES;
        if (extra > 0) line(labels.more(extra));
        cursorY += 8;
    };

    if (model && model.nodeColor) paintColor(labels.nodeColor, model.nodeColor);
    if (model && model.nodeSize) {
        line(`${labels.nodeSize} · ${model.nodeSize.attr}`);
        line(`${model.nodeSize.extent.min} – ${model.nodeSize.extent.max}`);
        cursorY += 4;
    }
    if (model && model.edgeColor) paintColor(labels.edgeColor, model.edgeColor);
    ctx.restore();
    return cursorY;
}

// ── Tooltip ─────────────────────────────────────────────────

const TOOLTIP_SKIP = new Set(['id', 'source', 'target']);

function fillTooltip(tooltipEl, ele) {
    const data = ele.data();
    tooltipEl.textContent = '';
    const title = ele.isNode()
        ? String(data.label || data.id)
        : `${ele.source().id()} → ${ele.target().id()}`;
    tooltipEl.appendChild(el('strong', '', title));
    Object.keys(data)
        .filter((key) => !TOOLTIP_SKIP.has(key) && data[key] !== undefined && data[key] !== '')
        .slice(0, 12)
        .forEach((key) => {
            const row = el('div', 'tip-row');
            row.appendChild(el('span', 'tip-key', key));
            row.appendChild(el('span', '', data[key]));
            tooltipEl.appendChild(row);
        });
}

function placeTooltip(tooltipEl, event) {
    const pad = 14;
    const source = event.originalEvent;
    if (!source) return;
    tooltipEl.style.left = `${Math.max(0, Math.min(source.clientX + pad, window.innerWidth - 300))}px`;
    tooltipEl.style.top = `${Math.max(0, Math.min(source.clientY + pad, window.innerHeight - 80))}px`;
}

// ── Viewer interactions ─────────────────────────────────────

// The interactions a viewer has, the same in the editor and on the share
// page: the hover tooltip, a tap on a node to highlight its neighbourhood,
// pan / zoom, and Reset. Reset is shown only when there is something to put
// back (the view was moved or a node is highlighted).
//
// options: { tooltipEl, resetButton, onPinChange(pinnedNode), onReset() }
// Returns { pinnedNode(), fit(), reset(), clearPin(), refreshReset(), resized(), markChanged() }.
export function attachViewerInteractions(cy, { tooltipEl, resetButton, onPinChange, onReset }) {
    let pinned = null;
    let viewMoved = false;
    let ignoreViewport = 0;

    function refreshReset() {
        if (resetButton) resetButton.hidden = !(viewMoved || pinned);
    }

    function setPin(node) {
        pinned = node;
        cy.elements().removeClass('faded');
        if (node) {
            cy.elements().addClass('faded');
            node.closedNeighborhood().removeClass('faded');
        } else {
            cy.elements().unselect();
        }
        if (onPinChange) onPinChange(pinned);
        refreshReset();
    }

    // Fits the whole graph. This is the home view, so it does not count as
    // the viewer moving the view.
    function fit() {
        ignoreViewport += 1;
        cy.fit(undefined, 40);
        requestAnimationFrame(() => {
            ignoreViewport = Math.max(0, ignoreViewport - 1);
            viewMoved = false;
            refreshReset();
        });
    }

    function reset() {
        setPin(null);
        if (onReset) onReset();
        fit();
    }

    // Something other than a pan or zoom changed what the viewer sees (the
    // share page's layout control), so Reset has something to put back.
    function markChanged() {
        viewMoved = true;
        refreshReset();
    }

    cy.on('mouseover', 'node, edge', (event) => {
        if (!tooltipEl) return;
        fillTooltip(tooltipEl, event.target);
        tooltipEl.hidden = false;
        placeTooltip(tooltipEl, event);
    });
    cy.on('mousemove', 'node, edge', (event) => {
        if (tooltipEl) placeTooltip(tooltipEl, event);
    });
    cy.on('mouseout', 'node, edge', () => {
        if (tooltipEl) tooltipEl.hidden = true;
    });
    cy.on('tap', 'node', (event) => setPin(event.target));
    cy.on('tap', (event) => {
        if (event.target === cy && pinned) setPin(null);
    });
    // Only a pan or zoom the viewer made counts (not a layout or a fit()).
    cy.on('scrollzoom pinchzoom dragpan', () => {
        if (ignoreViewport) return;
        viewMoved = true;
        refreshReset();
    });

    // The container changed size: keep the whole graph in view unless the
    // viewer moved it (then Reset is there to bring it back).
    function resized() {
        cy.resize();
        if (!viewMoved && cy.elements().length > 0) fit();
    }

    if (resetButton) resetButton.addEventListener('click', reset);
    refreshReset();

    return {
        pinnedNode: () => pinned,
        fit,
        reset,
        clearPin: () => { pinned = null; cy.elements().removeClass('faded'); refreshReset(); },
        refreshReset,
        resized,
        markChanged
    };
}

// ── Saved project ───────────────────────────────────────────

export const CHART_TYPE = 'cytoscape';
export const SAVE_VERSION = 2;

// The saved shape (version 2):
//   { version: 2, chartType: 'cytoscape', chartData: { graph, settings, annotate… } }
// `annotation` is the object from annotation.js toStoredAnnotation(). It is
// written both at the top of chartData and under settings (the convention of
// the dataviz.jp tools).
export function buildProjectData(graph, settings, annotation) {
    return {
        version: SAVE_VERSION,
        chartType: CHART_TYPE,
        chartData: {
            graph,
            settings: { ...settings, ...annotation },
            ...annotation
        }
    };
}

// Reads a saved project or a share's chart_config into
// { graph, settings, records, legacySettings }, or null when it is not one.
//   version 2 project:  { chartType, chartData: { graph, settings, … } }
//   share chart_config: { chartType, graph, settings, … }
//   version 1 project:  { chartType, data: <graph>, settings: { …, title, source } }
//   oldest projects:    <graph> itself (cy.json())
// `records` are the places to read the annotation from, first one first.
export function readProjectData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    // Another tool's project is not ours, whatever it holds.
    if (typeof raw.chartType === 'string' && raw.chartType !== CHART_TYPE) return null;

    if (isObject(raw.chartData) && isObject(raw.chartData.graph)) {
        const chartData = raw.chartData;
        return { graph: chartData.graph, settings: chartData.settings || {}, records: [chartData, chartData.settings], legacySettings: null };
    }
    if (isObject(raw.graph)) {
        return { graph: raw.graph, settings: raw.settings || {}, records: [raw, raw.settings], legacySettings: null };
    }
    if (raw.chartType === CHART_TYPE && isObject(raw.data)) {
        return { graph: raw.data, settings: raw.settings || {}, records: [], legacySettings: raw.settings || {} };
    }
    if (raw.elements !== undefined) {
        return { graph: raw, settings: null, records: [], legacySettings: null };
    }
    return null;
}

// Puts a saved graph (cy.json()) back. The saved stylesheet is left out (it
// would replace BASE_STYLESHEET, and an old one may lack the .faded rule),
// and so are a highlight or a selection that were on screen when it was saved.
export function restoreGraph(cy, graph) {
    const { style: _savedStyle, ...state } = graph || {};
    // cy.json() merges into elements with the same id, so start empty.
    cy.elements().remove();
    cy.json(state);
    cy.elements().removeClass('faded').unselect();
}

export function countElements(cy) {
    return cy.nodes().length + cy.edges().length;
}

// Above this many nodes + edges the graph is not published as a share: the
// share is one database row that the share page downloads whole.
export const SHARE_MAX_ELEMENTS = 20000;
