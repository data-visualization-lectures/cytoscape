// Public share page: share.html?id=<uuid>[&embed=1][&lang=ja|en].
// Reads one row of cytoscape_shares and draws it read-only with the same
// modules as the editor (graph-view.js, annotation.js).

import {
    BASE_STYLESHEET,
    normalizeSettings,
    applyGraphStyle,
    renderLegend,
    attachViewerInteractions,
    readProjectData,
    restoreGraph
} from './graph-view.js';
import { pickStoredAnnotation, buildSourceView, renderTitle, renderSource } from './annotation.js';

const SUPABASE_URL = 'https://vebhoeiltxspsurqoxvl.supabase.co';
// Publishable key: meant to be public (row level security guards the data).
const SUPABASE_ANON_KEY = 'sb_publishable_sAjwbAhC0jnIRjNa34QuTA_CcksMYQG';
const SHARE_TABLE = 'cytoscape_shares';
const TIMEOUT_MS = 30000;
const SHARE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LANG = document.documentElement.lang === 'ja' ? 'ja' : 'en';

const TEXT = {
    ja: {
        missingId: 'シェアURLが正しくありません。URLをもう一度確認してください。',
        notFound: 'シェアデータが見つかりません',
        invalidData: 'チャートデータが不正です',
        loadFailed: '読み込みに失敗しました。ページを再読み込みしてください。',
        timeout: '読み込みがタイムアウトしました。ページを再読み込みしてください。',
        defaultTitle: 'ネットワーク図',
        legend: { nodeColor: 'ノード色', nodeSize: 'ノードサイズ', edgeColor: 'エッジ色', more: (n) => `他${n}件` }
    },
    en: {
        missingId: 'This share link is not valid. Please check the link and try again.',
        notFound: 'Shared chart not found',
        invalidData: 'Invalid chart data',
        loadFailed: 'Failed to load the chart. Please reload the page.',
        timeout: 'Loading timed out. Please reload the page.',
        defaultTitle: 'Network',
        legend: { nodeColor: 'Node color', nodeSize: 'Node size', edgeColor: 'Edge color', more: (n) => `+${n} more` }
    }
}[LANG];

// An error whose message is meant to be shown to the reader as is.
class UserFacingError extends Error {}

const byId = (id) => document.getElementById(id);

// The shared embed stylesheet forces `#dvz-content { display: … !important }`,
// so only an inline !important declaration keeps it hidden.
function hideContent() {
    byId('dvz-content').style.setProperty('display', 'none', 'important');
}

function showError(ui, message) {
    if (ui) ui.showError(message);
    const loading = byId('dvz-loading');
    const error = byId('dvz-error');
    loading.style.display = 'none';
    error.textContent = message;
    error.style.display = '';
    // The shared stylesheet declares `#dvz-error { display: none }`.
    if (getComputedStyle(error).display === 'none') error.style.display = 'block';
    hideContent();
}

function showContent(ui) {
    byId('dvz-content').style.removeProperty('display');
    ui.showContent();
}

function applyPageTitle(title) {
    document.title = title;
    renderTitle(byId('chart-title'), title);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title);
}

// Restores the saved graph, with the saved node positions (no layout run).
function drawGraph(graph, settings, legendPosition) {
    const chartArea = byId('chart-area');
    const cy = window.cytoscape({ container: byId('cy'), style: BASE_STYLESHEET });

    restoreGraph(cy, graph);

    let interactions = null;
    const draw = () => {
        const model = applyGraphStyle(cy, settings, { pinnedNode: interactions?.pinnedNode() || null });
        renderLegend(byId('legend'), model, { labels: TEXT.legend, position: legendPosition });
    };

    chartArea.classList.toggle('bg-dark', settings.background === 'dark');
    draw();

    // The viewer may try another layout. Reset puts the author's node positions back.
    const layoutSelect = byId('layout-select');
    const hasLayout = (name) => [...layoutSelect.options].some((option) => option.value === name);
    const authorLayout = hasLayout(settings.layout) ? settings.layout : '';
    const authorPositions = new Map(cy.nodes().map((node) => [node.id(), { ...node.position() }]));
    let runningLayout = null;
    layoutSelect.value = authorLayout;
    layoutSelect.addEventListener('change', () => {
        if (runningLayout) runningLayout.stop();
        runningLayout = cy.layout({
            name: layoutSelect.value,
            animate: true,
            animationDuration: 600,
            animationEasing: settings.easing,
            fit: true,
            padding: 40
        });
        runningLayout.run();
        interactions.markChanged();
    });

    interactions = attachViewerInteractions(cy, {
        onReset: () => {
            if (runningLayout) runningLayout.stop();
            runningLayout = null;
            cy.nodes().forEach((node) => {
                const position = authorPositions.get(node.id());
                if (position) node.position(position);
            });
            layoutSelect.value = authorLayout;
        },
        tooltipEl: byId('tooltip'),
        resetButton: byId('viz-reset-btn'),
        onPinChange: (pinned) => {
            if (settings.labelMode !== 'selected') return;
            applyGraphStyle(cy, settings, { pinnedNode: pinned });
        }
    });
    interactions.fit();

    // Nodes stay where the author put them (Reset could not put them back).
    cy.autoungrabify(true);
    const resize = () => interactions.resized();
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(chartArea);
}

async function main() {
    window.CytoscapeShareBoot?.markStarted();

    const params = new URLSearchParams(location.search);
    const shell = window.DVZShareShell;
    if (!shell) {
        showError(null, TEXT.loadFailed);
        return;
    }
    shell.initEmbedMode(params.get('embed') === '1');
    const ui = shell.createUi({ lang: LANG, contentDisplay: 'flex' });

    const shareId = String(params.get('id') || '').trim();
    if (!shareId) {
        showError(ui, TEXT.missingId);
        return;
    }
    // Share ids are UUIDs. Anything else cannot exist, so do not ask the database.
    if (!SHARE_ID_PATTERN.test(shareId)) {
        showError(ui, TEXT.notFound);
        return;
    }
    if (!window.supabase || !window.cytoscape) {
        showError(ui, TEXT.loadFailed);
        return;
    }

    ui.showLoading();
    hideContent();

    let timedOut = false;
    const timeoutId = setTimeout(() => {
        timedOut = true;
        showError(ui, TEXT.timeout);
    }, TIMEOUT_MS);

    try {
        const fetchShareData = shell.createShareDataFetcher({
            supabaseUrl: SUPABASE_URL,
            supabaseAnonKey: SUPABASE_ANON_KEY,
            shareTable: SHARE_TABLE,
            restTimeoutMs: 8000,
            clientTimeoutMs: 10000,
            logPrefix: '[cytoscape share]'
        });
        const share = await fetchShareData(shareId);
        if (timedOut) return;
        if (!share) throw new UserFacingError(TEXT.notFound);

        const project = readProjectData(shell.normalizeSharedConfig(share.chart_config));
        if (!project || !project.graph.elements) throw new UserFacingError(TEXT.invalidData);

        const settings = normalizeSettings(project.settings);
        const annotation = pickStoredAnnotation(project.records, project.legacySettings);
        const title = String(share.title || '').trim() || annotation.title.trim() || TEXT.defaultTitle;

        applyPageTitle(title);
        renderSource(byId('chart-source'), buildSourceView(annotation.source, annotation.sourceUrl, LANG));

        // Cytoscape needs a visible container with a size.
        showContent(ui);
        await shell.nextFrame();
        if (timedOut) return;

        drawGraph(project.graph, settings, annotation.legendPosition);
    } catch (err) {
        // Only messages written for the reader are shown; the rest stays in the console.
        if (!(err instanceof UserFacingError)) console.error('Share load failed:', err);
        showError(ui, err instanceof UserFacingError ? err.message : TEXT.loadFailed);
    } finally {
        clearTimeout(timeoutId);
    }
}

main();
