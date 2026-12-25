// Editor (index.html): data loading, the setting sidebar, project save /
// restore, share publishing and image export. The drawing itself is in
// graph-view.js, which the share page (share.js) uses too.

import {
    parseTable,
    guessMapping,
    buildGraphFromEdgeRows,
    SEQUENTIAL_PALETTES
} from './network-utils.js';
import {
    BASE_STYLESHEET,
    DEFAULT_SETTINGS,
    SHARE_MAX_ELEMENTS,
    applyGraphStyle,
    attachViewerInteractions,
    backgroundColor,
    buildProjectData,
    countElements,
    drawLegendOnCanvas,
    isDirected as settingsDirected,
    normalizeSettings,
    readProjectData,
    renderLegend,
    restoreGraph
} from './graph-view.js';
import {
    DEFAULT_LEGEND_POSITION,
    buildSourceView,
    normalizeLegendPosition,
    pickStoredAnnotation,
    renderSource,
    renderTitle,
    sourceViewText,
    toStoredAnnotation
} from './annotation.js';

const PUBLISH_FUNCTION = 'publish-cytoscape-share';

i18next.init({
    lng: navigator.language.startsWith('ja') ? 'ja' : 'en',
    fallbackLng: 'en',
    resources: {
        ja: {
            translation: {
                pageTitle: 'Cytoscape Network Visualization',
                parseError: 'グラフデータの解析に失敗しました',
                uploadError: 'サポートされていないファイル形式です。.gexf、.graphml、.csv、.tsv のファイルを選んでください。',
                csvParseError: 'CSVの解析に失敗しました。始点と終点の列を指定してください。',
                csvEmptyError: 'データ行がありません。1行目に列名、2行目以降にデータを入れてください。',
                datasetLoadError: 'データセットの読み込みに失敗しました。インターネット接続を確認してください。',
                projectDataError: 'このプロジェクトは読み込めない形式です。',
                loadSuccess: 'プロジェクトを読み込みました！',
                btnLoadProject: 'プロジェクトの読込',
                btnSaveProject: 'プロジェクトの保存',
                btnShare: 'シェア',
                shareTooLarge: 'このグラフは大きすぎるためシェアできません（ノードとエッジの合計が{{max}}まで。現在は{{count}}）。',
                shareLibUnavailable: 'シェアの準備ができませんでした。ページを再読み込みして、もう一度お試しください。',
                processingShare: 'シェアを作成中です',
                tabData: 'データ',
                tabMapping: 'マッピング',
                tabStyle: 'スタイル',
                tabAnnotate: '注釈',
                tabExport: '書き出し',
                settingsTabSelect: '設定のタブを選ぶ',
                settingsTabList: 'チャートの設定',
                dataUpload: 'アップロード',
                dropPrimary: 'GEXF / GraphML / CSV / TSV をここにドロップ',
                dropSecondary: 'またはクリックして選択',
                dataPaste: '表を貼り付け',
                dataPasteHelp: 'Excel などからコピーしたエッジリスト（始点・終点・重み）を貼り付けて、グラフを作れます。',
                csvPastePlaceholder: 'source,target,weight',
                pasteApplyBtn: '列を指定して読み込む',
                pasteSampleBtn: 'サンプルの表（共起ネットワーク）で試す',
                dataLoaded: '読込済みデータ',
                badgeSample: 'サンプル',
                badgeUpload: 'アップロード',
                badgePaste: '貼り付け',
                badgeProject: 'プロジェクト',
                pastedDataName: '貼り付けたデータ',
                attributesLine: 'ノードの属性: {{list}}',
                dataFormat: 'データ形式',
                dataFormatHelp: 'GEXF（.gexf）、GraphML（.graphml）、エッジリストの CSV / TSV に対応しています。CSV は読み込むときに始点・終点・重みの列を指定します。',
                nodeGroupLabel: 'ノード',
                edgeGroupLabel: 'エッジ',
                colorLabel: '色',
                scaleLabel: '色の尺度',
                sizeLabel: 'サイズ',
                labelLabel: 'ラベル',
                edgeSizeLabel: '太さ',
                layoutGroupLabel: 'レイアウト',
                layoutLabel: '配置',
                easingLabel: 'イージング',
                graphGroupLabel: 'グラフ',
                directedLabel: '向き',
                directedOption: '有向',
                undirectedOption: '無向',
                arrowLabel: '矢印を表示',
                curveLabel: '線の形',
                straightOption: '直線',
                bgLabel: '背景',
                bgWhite: '白',
                bgLight: '淡色',
                bgDark: '暗色',
                scaleAuto: '自動',
                scaleCategorical: 'カテゴリ',
                scaleSequential: '連続',
                paletteLabel: '色のパレット',
                paletteOkabe: '色覚安全',
                sizeMinLabel: 'サイズ最小',
                sizeMaxLabel: 'サイズ最大',
                labelModeLabel: 'ラベルの表示',
                labelAll: 'すべて',
                labelTop: '上位N件',
                labelSelected: '選択時',
                labelNone: 'なし',
                labelTopN: '件数 N',
                annotateTitle: 'タイトル',
                annotateTitlePlaceholder: 'チャートタイトル',
                annotateSource: '出典',
                annotateSourcePlaceholder: 'データソース名',
                annotateSourceUrl: '出典URL',
                legendPosition: '凡例の位置',
                legendNone: 'なし',
                legendTopRight: '右上',
                legendBottomRight: '右下',
                exportImage: '画像',
                exportHelp: 'PNG はタイトル・凡例・出典を含みます。SVG はグラフ本体です。',
                resetBtn: 'リセット',
                summaryEmpty: 'グラフ未読込',
                summaryFilled: '{{nodes}}ノード / {{edges}}エッジ / {{direction}}',
                noneOption: '(なし)',
                defaultOption: '(既定)',
                csvModalTitle: 'CSVの列対応',
                csvModalHelp: '始点と終点の列を指定してください。',
                mapSource: '始点',
                mapTarget: '終点',
                mapWeight: '重み',
                mapAggregate: '重複エッジを集約（重みを合計）',
                mapDirected: '有向グラフ',
                csvApply: 'グラフを作成',
                cancel: 'キャンセル',
                largeGraphWarning: 'ノードまたはエッジが多いため、描画が遅くなることがあります。',
                aggregatedNote: '重複エッジを{{count}}件集約しました。',
                processingExport: '書き出し中です',
                processingFile: 'ファイルを読み込み中です',
                processingGeneric: '処理中です',
                processingProjectList: 'プロジェクト一覧を読み込み中です',
                processingProjectLoad: 'プロジェクトを読み込み中です',
                processingProjectSave: 'プロジェクトを保存中です',
                processingSample: 'サンプルデータを読み込み中です',
                processingSavePrep: '保存準備中です',
                legendNodeColor: 'ノード色',
                legendNodeSize: 'ノードサイズ',
                legendEdgeColor: 'エッジ色',
                legendMore: '他{{count}}件'
            }
        },
        en: {
            translation: {
                pageTitle: 'Cytoscape Network Visualization',
                parseError: 'Failed to parse graph data',
                uploadError: 'Unsupported file format. Please choose a .gexf, .graphml, .csv or .tsv file.',
                csvParseError: 'Failed to parse CSV. Please choose source and target columns.',
                csvEmptyError: 'There are no data rows. Put column names on the first line and data below it.',
                datasetLoadError: 'Failed to load dataset. Please check your internet connection.',
                projectDataError: 'This project is in a format that cannot be loaded.',
                loadSuccess: 'Project loaded!',
                btnLoadProject: 'Load Project',
                btnSaveProject: 'Save Project',
                btnShare: 'Share',
                shareTooLarge: 'This graph is too large to share (up to {{max}} nodes and edges in total; it has {{count}}).',
                shareLibUnavailable: 'Sharing could not be prepared. Please reload the page and try again.',
                processingShare: 'Creating share…',
                tabData: 'Data',
                tabMapping: 'Mapping',
                tabStyle: 'Style',
                tabAnnotate: 'Annotate',
                tabExport: 'Export',
                settingsTabSelect: 'Select a tab',
                settingsTabList: 'Chart settings',
                dataUpload: 'Upload',
                dropPrimary: 'Drop GEXF / GraphML / CSV / TSV here',
                dropSecondary: 'or click to select',
                dataPaste: 'Paste a table',
                dataPasteHelp: 'Paste an edge list (source, target, weight) copied from Excel or another spreadsheet to build a graph.',
                csvPastePlaceholder: 'source,target,weight',
                pasteApplyBtn: 'Choose columns and load',
                pasteSampleBtn: 'Try the sample table (co-occurrence)',
                dataLoaded: 'Loaded data',
                badgeSample: 'Sample',
                badgeUpload: 'Upload',
                badgePaste: 'Pasted',
                badgeProject: 'Project',
                pastedDataName: 'Pasted data',
                attributesLine: 'Node attributes: {{list}}',
                dataFormat: 'Data format',
                dataFormatHelp: 'Supports GEXF (.gexf), GraphML (.graphml) and edge-list CSV / TSV. For CSV you choose the source, target and weight columns when loading.',
                nodeGroupLabel: 'Node',
                edgeGroupLabel: 'Edge',
                colorLabel: 'Color',
                scaleLabel: 'Color scale',
                sizeLabel: 'Size',
                labelLabel: 'Label',
                edgeSizeLabel: 'Width',
                layoutGroupLabel: 'Layout',
                layoutLabel: 'Layout',
                easingLabel: 'Easing',
                graphGroupLabel: 'Graph',
                directedLabel: 'Direction',
                directedOption: 'Directed',
                undirectedOption: 'Undirected',
                arrowLabel: 'Show arrows',
                curveLabel: 'Edge shape',
                straightOption: 'Straight',
                bgLabel: 'Background',
                bgWhite: 'White',
                bgLight: 'Light',
                bgDark: 'Dark',
                scaleAuto: 'Auto',
                scaleCategorical: 'Categorical',
                scaleSequential: 'Sequential',
                paletteLabel: 'Color palette',
                paletteOkabe: 'Colorblind-safe',
                sizeMinLabel: 'Min size',
                sizeMaxLabel: 'Max size',
                labelModeLabel: 'Show labels',
                labelAll: 'All',
                labelTop: 'Top N',
                labelSelected: 'Selected',
                labelNone: 'None',
                labelTopN: 'N',
                annotateTitle: 'Title',
                annotateTitlePlaceholder: 'Chart title',
                annotateSource: 'Source',
                annotateSourcePlaceholder: 'Data source name',
                annotateSourceUrl: 'Source URL',
                legendPosition: 'Legend position',
                legendNone: 'None',
                legendTopRight: 'Top right',
                legendBottomRight: 'Bottom right',
                exportImage: 'Image',
                exportHelp: 'PNG includes the title, legend and source. SVG is the graph only.',
                resetBtn: 'Reset',
                summaryEmpty: 'No graph loaded',
                summaryFilled: '{{nodes}} nodes / {{edges}} edges / {{direction}}',
                noneOption: '(None)',
                defaultOption: '(Default)',
                csvModalTitle: 'Map CSV columns',
                csvModalHelp: 'Choose the source and target columns.',
                mapSource: 'Source',
                mapTarget: 'Target',
                mapWeight: 'Weight',
                mapAggregate: 'Aggregate duplicate edges (sum weight)',
                mapDirected: 'Directed graph',
                csvApply: 'Create graph',
                cancel: 'Cancel',
                largeGraphWarning: 'This graph is large and may render slowly.',
                aggregatedNote: 'Aggregated {{count}} duplicate edges.',
                processingExport: 'Exporting…',
                processingFile: 'Loading file…',
                processingGeneric: 'Working…',
                processingProjectList: 'Loading project list…',
                processingProjectLoad: 'Loading project…',
                processingProjectSave: 'Saving project…',
                processingSample: 'Loading sample…',
                processingSavePrep: 'Preparing save…',
                legendNodeColor: 'Node color',
                legendNodeSize: 'Node size',
                legendEdgeColor: 'Edge color',
                legendMore: '+{{count}} more'
            }
        }
    }
}, function () {
    applyI18n();
});

function applyI18n() {
    document.documentElement.lang = currentLang();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
        el.textContent = i18next.t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        el.setAttribute('placeholder', i18next.t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
        el.setAttribute('aria-label', i18next.t(el.getAttribute('data-i18n-aria-label')));
    });
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) pageTitle.textContent = i18next.t('pageTitle');
}

function currentLang() {
    return String(i18next.language || '').startsWith('ja') ? 'ja' : 'en';
}

// Tabs of the setting sidebar: the shared controller, or a small one of our
// own when the shared script did not load.
function mountSidebar() {
    const root = document.getElementById('dvz-sidebar');
    if (!root) return null;
    if (typeof window.DVZSettingSidebar?.mount === 'function') {
        try {
            return window.DVZSettingSidebar.mount({ root, defaultTabId: 'tab-data' });
        } catch (error) {
            console.warn('[cytoscape] shared setting sidebar mount failed; using the fallback', error);
        }
    }
    const tabs = [...root.querySelectorAll('[data-dvz-setting-tab]')];
    const panels = [...root.querySelectorAll('[data-dvz-setting-panel]')];
    const select = root.querySelector('[data-dvz-setting-tab-select]');
    const tabList = root.querySelector('[data-dvz-setting-tabs]');
    if (tabList) tabList.setAttribute('role', 'tablist');
    const activate = (tabId, focus) => {
        tabs.forEach((tab) => {
            const active = tab.dataset.tab === tabId;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-selected', active ? 'true' : 'false');
            tab.setAttribute('aria-controls', tab.dataset.tab);
            tab.setAttribute('tabindex', active ? '0' : '-1');
            if (active && focus) tab.focus();
        });
        panels.forEach((panel) => {
            const active = panel.id === tabId;
            panel.setAttribute('role', 'tabpanel');
            panel.hidden = !active;
            panel.classList.toggle('hidden', !active);
        });
        if (select) select.value = tabId;
    };
    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => activate(tab.dataset.tab));
        tab.addEventListener('keydown', (event) => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
            let next = null;
            if (step) next = tabs[(index + step + tabs.length) % tabs.length];
            if (event.key === 'Home') next = tabs[0];
            if (event.key === 'End') next = tabs[tabs.length - 1];
            if (!next) return;
            event.preventDefault();
            activate(next.dataset.tab, true);
        });
    });
    if (select) select.addEventListener('change', () => activate(select.value));
    activate('tab-data');
    return { activate };
}

document.addEventListener('DOMContentLoaded', function () {
    applyI18n();

    if (typeof window.DVZEditorShell?.mount === 'function') {
        try {
            window.DVZEditorShell.mount({ appSelector: '.dvz-app', headerSelector: 'dataviz-tool-header' });
        } catch (error) {
            console.warn('[cytoscape] shared editor shell mount failed', error);
        }
    }
    mountSidebar();

    const cy = cytoscape({
        container: document.getElementById('cy'),
        elements: [],
        style: BASE_STYLESHEET,
        layout: { name: 'preset' }
    });

    const els = {
        layout: document.getElementById('layout-select'),
        easing: document.getElementById('easing-select'),
        nodeColor: document.getElementById('node-color-select'),
        nodeColorScale: document.getElementById('node-color-scale'),
        nodePalette: document.getElementById('node-palette-select'),
        nodeSize: document.getElementById('node-size-select'),
        nodeSizeMin: document.getElementById('node-size-min'),
        nodeSizeMax: document.getElementById('node-size-max'),
        nodeLabel: document.getElementById('node-label-select'),
        labelMode: document.getElementById('label-mode-select'),
        labelTopN: document.getElementById('label-top-n'),
        edgeColor: document.getElementById('edge-color-select'),
        edgeColorScale: document.getElementById('edge-color-scale'),
        edgePalette: document.getElementById('edge-palette-select'),
        edgeSize: document.getElementById('edge-size-select'),
        edgeLabel: document.getElementById('edge-label-select'),
        directed: document.getElementById('directed-select'),
        arrows: document.getElementById('arrow-toggle'),
        curve: document.getElementById('curve-select'),
        background: document.getElementById('background-select'),
        title: document.getElementById('annotate-title'),
        source: document.getElementById('annotate-source'),
        sourceUrl: document.getElementById('annotate-source-url'),
        legendPosition: document.getElementById('legend-position'),
        sample: document.getElementById('sample-dataset-select'),
        fileUpload: document.getElementById('file-upload'),
        dropzone: document.getElementById('dvz-dropzone'),
        pasteApply: document.getElementById('paste-apply-btn'),
        summary: document.getElementById('graph-summary'),
        attributes: document.getElementById('graph-attributes'),
        datasetBadge: document.getElementById('dataset-badge'),
        datasetName: document.getElementById('dataset-name'),
        chartArea: document.getElementById('chart-area'),
        chartTitle: document.getElementById('chart-title'),
        chartSource: document.getElementById('chart-source'),
        legend: document.getElementById('legend'),
        tooltip: document.getElementById('tooltip'),
        resetBtn: document.getElementById('viz-reset-btn'),
        csvModal: document.getElementById('csv-modal'),
        csvPaste: document.getElementById('csv-paste'),
        mapSource: document.getElementById('map-source'),
        mapTarget: document.getElementById('map-target'),
        mapWeight: document.getElementById('map-weight'),
        mapAggregate: document.getElementById('map-aggregate'),
        mapDirected: document.getElementById('map-directed'),
        csvPreview: document.getElementById('csv-preview')
    };

    let autoEncodeOnNextLoad = true;
    let currentProjectId = null;
    let currentProjectName = null;
    let legendModel = null;
    // What is loaded: { kind: 'sample' | 'upload' | 'paste' | 'project', name }.
    let dataset = null;
    // The table waiting in the CSV column modal: { rows, info }.
    let pendingCsv = null;
    // True once the user started a load or a project was restored, so a late
    // start-up sample does not overwrite it.
    let userDataLoaded = false;

    // Samples bundled with the tool (the header's sample picker has its own
    // catalog). `name` becomes the initial chart title.
    const sampleDatasets = {
        eurosis: { url: 'data/samples/eurosis.gexf', name: 'EuroSiS' },
        diseasome: { url: 'data/samples/diseasome.gexf', name: 'Diseasome' },
        celegans: { url: 'data/samples/celegans.gexf', name: 'C. Elegans' },
        java: { url: 'data/samples/java.gexf', name: 'Java Dependencies' },
        lesmis: { url: 'data/samples/les-miserables.gexf', name: 'Les Misérables' },
        powergrid: { url: 'data/samples/power-grid.gexf', name: 'Power Grid' },
        got: { url: 'data/samples/game-of-thrones.graphml', name: 'Game of Thrones' },
        marvel: { url: 'data/samples/marvel.graphml', name: 'Marvel Universe' },
        quakers: { url: 'data/samples/quakers.graphml', name: 'Quakers (17th Century)' },
        cooccurrence: { url: 'data/samples/cooccurrence.csv', name: 'Tezuka Co-occurrence' }
    };

    const legendLabels = () => ({
        nodeColor: i18next.t('legendNodeColor'),
        nodeSize: i18next.t('legendNodeSize'),
        edgeColor: i18next.t('legendEdgeColor'),
        more: (count) => i18next.t('legendMore', { count })
    });

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // ── Settings and annotation (read from / written to the sidebar) ──

    function getSettings() {
        return normalizeSettings({
            layout: els.layout.value,
            easing: els.easing.value,
            directed: els.directed.value,
            arrows: els.arrows.checked,
            curve: els.curve.value,
            background: els.background.value,
            nodeColor: els.nodeColor.value,
            nodeColorScale: els.nodeColorScale.value,
            nodePalette: els.nodePalette.value,
            nodeSize: els.nodeSize.value,
            nodeSizeMin: els.nodeSizeMin.value,
            nodeSizeMax: els.nodeSizeMax.value,
            nodeLabel: els.nodeLabel.value,
            labelMode: els.labelMode.value,
            labelTopN: els.labelTopN.value,
            edgeColor: els.edgeColor.value,
            edgeColorScale: els.edgeColorScale.value,
            edgePalette: els.edgePalette.value,
            edgeSize: els.edgeSize.value,
            edgeLabel: els.edgeLabel.value
        });
    }

    function applySettings(settings) {
        if (!settings) return;
        const assign = (el, value) => {
            if (!el || value === undefined || value === null) return;
            el.value = value;
        };
        assign(els.layout, settings.layout);
        assign(els.easing, settings.easing);
        assign(els.directed, settings.directed);
        if (typeof settings.arrows === 'boolean') els.arrows.checked = settings.arrows;
        assign(els.curve, settings.curve);
        assign(els.background, settings.background);
        assign(els.nodeColor, settings.nodeColor);
        assign(els.nodeColorScale, settings.nodeColorScale);
        assign(els.nodePalette, settings.nodePalette);
        assign(els.nodeSize, settings.nodeSize);
        assign(els.nodeSizeMin, settings.nodeSizeMin);
        assign(els.nodeSizeMax, settings.nodeSizeMax);
        assign(els.nodeLabel, settings.nodeLabel);
        assign(els.labelMode, settings.labelMode);
        assign(els.labelTopN, settings.labelTopN);
        assign(els.edgeColor, settings.edgeColor);
        assign(els.edgeColorScale, settings.edgeColorScale);
        assign(els.edgePalette, settings.edgePalette);
        assign(els.edgeSize, settings.edgeSize);
        assign(els.edgeLabel, settings.edgeLabel);
    }

    function getAnnotation() {
        return {
            title: els.title.value,
            source: els.source.value,
            sourceUrl: els.sourceUrl.value,
            legendPosition: normalizeLegendPosition(els.legendPosition.value)
        };
    }

    function setAnnotation(annotation) {
        els.title.value = annotation.title || '';
        els.source.value = annotation.source || '';
        els.sourceUrl.value = annotation.sourceUrl || '';
        els.legendPosition.value = normalizeLegendPosition(annotation.legendPosition);
    }

    function captureState() {
        // The stylesheet is rebuilt from the settings on restore, so it is not saved.
        const { style: _style, ...graph } = cy.json();
        return buildProjectData(graph, getSettings(), toStoredAnnotation(getAnnotation()));
    }

    // ── Attributes and metrics ──

    function populateSelect(select, values, firstLabel) {
        const current = select.value;
        while (select.options.length > 1) select.remove(1);
        select.options[0].text = firstLabel;
        values.forEach((attr) => select.add(new Option(attr, attr)));
        if (values.includes(current)) select.value = current;
        else if (current && current !== '') select.value = '';
    }

    function extractAndPopulateAttributes() {
        const nodeAttributes = new Set();
        cy.nodes().forEach((node) => {
            Object.keys(node.data()).forEach((key) => {
                if (key !== 'id' && key !== 'label' && key !== 'x' && key !== 'y') {
                    nodeAttributes.add(key);
                }
            });
        });
        const edgeAttributes = new Set();
        cy.edges().forEach((edge) => {
            Object.keys(edge.data()).forEach((key) => {
                if (key !== 'id' && key !== 'source' && key !== 'target') {
                    edgeAttributes.add(key);
                }
            });
        });
        populateSelect(els.nodeColor, [...nodeAttributes], i18next.t('noneOption'));
        populateSelect(els.nodeSize, [...nodeAttributes], i18next.t('noneOption'));
        populateSelect(els.nodeLabel, [...nodeAttributes], i18next.t('defaultOption'));
        populateSelect(els.edgeColor, [...edgeAttributes], i18next.t('noneOption'));
        populateSelect(els.edgeSize, [...edgeAttributes], i18next.t('noneOption'));
        populateSelect(els.edgeLabel, [...edgeAttributes], i18next.t('noneOption'));

        const names = [...nodeAttributes];
        const shown = names.slice(0, 5).join(', ');
        const rest = names.length > 5 ? ` +${names.length - 5}` : '';
        els.attributes.textContent = names.length
            ? i18next.t('attributesLine', { list: shown + rest, interpolation: { escapeValue: false } })
            : '';
    }

    function computeDegreeOnly() {
        cy.nodes().forEach((node) => {
            node.data('degree', node.degree());
            node.data('inDegree', node.indegree());
            node.data('outDegree', node.outdegree());
            let weighted = 0;
            node.connectedEdges().forEach((edge) => {
                weighted += Number(edge.data('weight')) || 1;
            });
            node.data('weightedDegree', weighted);
        });
    }

    function computeMetrics() {
        computeDegreeOnly();
        const nodeCount = cy.nodes().length;
        const edgeCount = cy.edges().length;
        if (nodeCount === 0) return;
        if (nodeCount > 3000 || edgeCount > 20000) return;

        try {
            const directed = settingsDirected(getSettings());
            const graph = new graphology({
                type: directed ? 'directed' : 'undirected',
                multi: false,
                allowSelfLoops: false
            });
            cy.nodes().forEach((node) => graph.addNode(node.id()));
            cy.edges().forEach((edge) => {
                const source = edge.source().id();
                const target = edge.target().id();
                if (source === target) return;
                const weight = Number(edge.data('weight')) || 1;
                try {
                    graph.mergeEdge(source, target, { weight });
                } catch (error) {
                    // skip duplicate or invalid edges
                }
            });
            graphologyLibrary.communitiesLouvain.assign(graph, { nodeCommunityAttribute: 'community' });
            graph.forEachNode((node, attrs) => {
                const ele = cy.getElementById(node);
                if (ele && ele.nonempty()) ele.data('community', attrs.community);
            });
        } catch (error) {
            console.warn('Community detection skipped:', error);
        }
    }

    function maybeAutoEncode(fromCsv) {
        if (!autoEncodeOnNextLoad) return;
        autoEncodeOnNextLoad = false;
        const hasAttr = (attr) => cy.nodes().some((n) => n.data(attr) !== undefined);
        const hasEdgeAttr = (attr) => cy.edges().some((e) => e.data(attr) !== undefined);
        if (hasAttr('community')) {
            els.nodeColor.value = 'community';
            els.nodeColorScale.value = 'categorical';
            if (!['category10', 'tableau10', 'set2', 'okabe'].includes(els.nodePalette.value)) {
                els.nodePalette.value = 'category10';
            }
        }
        if (hasAttr('degree')) {
            const weightedDiffers = cy.nodes().some((n) => n.data('weightedDegree') !== n.data('degree'));
            els.nodeSize.value = (fromCsv && weightedDiffers && hasAttr('weightedDegree'))
                ? 'weightedDegree'
                : 'degree';
        }
        if (hasEdgeAttr('weight')) {
            els.edgeSize.value = 'weight';
            if (fromCsv) {
                els.edgeColor.value = 'weight';
                els.edgeColorScale.value = 'sequential';
                if (!SEQUENTIAL_PALETTES[els.edgePalette.value]) els.edgePalette.value = 'blues';
            }
        }
        els.labelMode.value = cy.nodes().length > 80 ? 'top' : 'all';
    }

    // ── Drawing ──

    function updateAnnotations() {
        const annotation = getAnnotation();
        renderTitle(els.chartTitle, annotation.title);
        renderSource(els.chartSource, buildSourceView(annotation.source, annotation.sourceUrl, currentLang()));
        cy.resize();
    }

    function updateLegend() {
        renderLegend(els.legend, legendModel, {
            labels: legendLabels(),
            position: normalizeLegendPosition(els.legendPosition.value)
        });
    }

    function updateSummary() {
        const nodes = cy.nodes().length;
        const edges = cy.edges().length;
        if (nodes === 0) {
            els.summary.textContent = i18next.t('summaryEmpty');
            return;
        }
        els.summary.textContent = i18next.t('summaryFilled', {
            nodes: nodes.toLocaleString(),
            edges: edges.toLocaleString(),
            direction: i18next.t(settingsDirected(getSettings()) ? 'directedOption' : 'undirectedOption')
        });
    }

    function updateDataset() {
        const kind = dataset && dataset.kind;
        const labels = { sample: 'badgeSample', upload: 'badgeUpload', paste: 'badgePaste', project: 'badgeProject' };
        els.datasetBadge.hidden = !labels[kind];
        els.datasetBadge.textContent = labels[kind] ? i18next.t(labels[kind]) : '';
        els.datasetBadge.className = `badge ${kind === 'sample' ? 'badge-sample' : 'badge-upload'}`;
        els.datasetName.textContent = (dataset && dataset.name) || '';
        els.datasetName.title = (dataset && dataset.name) || '';
    }

    function updateAllVisuals() {
        const settings = getSettings();
        els.labelTopN.disabled = settings.labelMode !== 'top';
        els.chartArea.classList.toggle('bg-dark', settings.background === 'dark');
        legendModel = applyGraphStyle(cy, settings, { pinnedNode: interactions.pinnedNode() });
        updateLegend();
        updateAnnotations();
        updateSummary();
    }

    const interactions = attachViewerInteractions(cy, {
        tooltipEl: els.tooltip,
        resetButton: els.resetBtn,
        onPinChange: () => {
            if (els.labelMode.value === 'selected') updateAllVisuals();
        }
    });

    function runLayout() {
        const layout = cy.layout({
            name: els.layout.value,
            animate: true,
            animationDuration: 1000,
            animationEasing: els.easing.value
        });
        // A layout fits the graph itself, so there is no moved view to reset.
        layout.one('layoutstop', () => interactions.fit());
        layout.run();
    }

    // ── Loading data ──

    // `info`: { kind, name, source, sourceUrl }. A newly loaded dataset gives
    // the chart its title (the dataset's name); the source is filled only
    // when the sample's metadata has one.
    function setDataset(info) {
        dataset = { kind: info.kind, name: info.name || '' };
        setAnnotation({
            title: info.name || '',
            source: info.source || '',
            sourceUrl: info.sourceUrl || '',
            legendPosition: els.legendPosition.value || DEFAULT_LEGEND_POSITION
        });
        currentProjectId = null;
        currentProjectName = null;
        // The header keeps its own idea of the open project and would save over
        // it (and republish its share) without asking. New data is a new project.
        const toolHeader = document.querySelector('dataviz-tool-header');
        if (toolHeader && typeof toolHeader.setProjectContext === 'function') {
            toolHeader.setProjectContext({
                sourceType: info.kind === 'sample' ? 'sample' : 'import',
                sourceName: info.name || '',
                canOverwrite: false
            });
        }
        updateDataset();
        updateAnnotations();
    }

    function afterGraphLoad(options = {}) {
        const { runLayoutAfter = true, fromCsv = false, skipMetrics = false } = options;
        interactions.clearPin();
        if (!skipMetrics) computeMetrics();
        extractAndPopulateAttributes();
        maybeAutoEncode(fromCsv);
        updateAllVisuals();
        if (runLayoutAfter) runLayout();
        if (cy.nodes().length > 4000 || cy.edges().length > 20000) {
            showToast(i18next.t('largeGraphWarning'), 'info', 5000);
        }
        requestAnimationFrame(() => interactions.fit());
    }

    function mountElements(nodes, edges) {
        const width = cy.width();
        const height = cy.height();
        const positioned = nodes.map((node) => ({
            ...node,
            position: {
                x: width / 2 + (Math.random() - 0.5) * width * 0.8,
                y: height / 2 + (Math.random() - 0.5) * height * 0.8
            }
        }));
        cy.elements().remove();
        cy.add(positioned.concat(edges));
    }

    // Returns true when the graph was built, false when the column modal was
    // opened instead (the graph is built when the user confirms it).
    function loadCSVData(content, info, options = {}) {
        const { interactive = false } = options;
        const rows = parseTable(content);
        if (rows.length < 2) {
            showToast(i18next.t('csvEmptyError'), 'error', 5000);
            return false;
        }
        const guessed = guessMapping(rows[0]);
        if (interactive || guessed.sourceIdx < 0 || guessed.targetIdx < 0) {
            openCsvModal(rows, info);
            return false;
        }
        return applyCsvMapping(rows, {
            sourceIdx: guessed.sourceIdx,
            targetIdx: guessed.targetIdx,
            weightIdx: guessed.weightIdx,
            aggregate: true,
            directed: false
        }, info);
    }

    function applyCsvMapping(rows, mapping, info) {
        try {
            const graph = buildGraphFromEdgeRows(rows, {
                headers: rows[0],
                ...mapping
            });
            els.directed.value = mapping.directed ? 'directed' : 'undirected';
            els.arrows.checked = Boolean(mapping.directed);
            autoEncodeOnNextLoad = true;
            mountElements(graph.nodes, graph.edges);
            setDataset(info);
            afterGraphLoad({ fromCsv: true });
            if (graph.duplicates > 0 && mapping.aggregate) {
                showToast(i18next.t('aggregatedNote', { count: graph.duplicates }), 'info', 3500);
            }
            return true;
        } catch (error) {
            console.error(error);
            showToast(i18next.t('csvParseError'), 'error', 5000);
            return false;
        }
    }

    function fillMappingSelects(headers, guessed) {
        const fill = (select, selected, includeNone) => {
            select.innerHTML = '';
            if (includeNone) select.add(new Option(i18next.t('noneOption'), ''));
            headers.forEach((name, idx) => select.add(new Option(name, String(idx))));
            if (selected >= 0) select.value = String(selected);
        };
        fill(els.mapSource, guessed.sourceIdx, false);
        fill(els.mapTarget, guessed.targetIdx, false);
        fill(els.mapWeight, guessed.weightIdx, true);
    }

    function renderCsvPreview(rows) {
        const preview = rows.slice(0, 6);
        if (preview.length === 0) {
            els.csvPreview.innerHTML = '';
            return;
        }
        const header = preview[0];
        const body = preview.slice(1);
        els.csvPreview.innerHTML = `<table><thead><tr>${header.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${
            body.map((row) => `<tr>${header.map((_, i) => `<td>${escapeHtml(row[i] || '')}</td>`).join('')}</tr>`).join('')
        }</tbody></table>`;
    }

    function openCsvModal(rows, info) {
        pendingCsv = { rows, info };
        const headers = rows[0] || [];
        fillMappingSelects(headers, guessMapping(headers));
        renderCsvPreview(rows);
        els.csvModal.classList.remove('hidden');
        els.mapSource.focus();
    }

    function closeCsvModal() {
        pendingCsv = null;
        els.csvModal.classList.add('hidden');
    }

    function loadGraphData(content, isGraphML, info) {
        try {
            const graph = isGraphML
                ? graphologyLibrary.graphml.parse(graphology.MultiGraph, content)
                : graphologyLibrary.gexf.parse(graphology.MultiGraph, content);

            const width = cy.width();
            const height = cy.height();
            const elements = [];
            let hasPositions = 0;
            graph.forEachNode((node, attributes) => {
                const x = attributes.x;
                const y = attributes.y;
                if (typeof x === 'number' && typeof y === 'number') hasPositions += 1;
                elements.push({
                    group: 'nodes',
                    data: { id: node, label: attributes.label || node, ...attributes },
                    position: {
                        x: typeof x === 'number' ? x : width / 2 + (Math.random() - 0.5) * width * 0.8,
                        y: typeof y === 'number' ? y : height / 2 + (Math.random() - 0.5) * height * 0.8
                    }
                });
            });
            graph.forEachEdge((edge, attributes, source, target) => {
                const data = { id: edge, source, target, ...attributes };
                if (data.weight === undefined && attributes.Weight !== undefined) data.weight = attributes.Weight;
                elements.push({ group: 'edges', data });
            });

            const directedHint = graph.type === 'directed';
            els.directed.value = directedHint ? 'directed' : 'undirected';
            els.arrows.checked = directedHint;

            cy.elements().remove();
            cy.add(elements);
            autoEncodeOnNextLoad = true;
            setDataset(info);
            const keepPositions = hasPositions > graph.order * 0.8;
            afterGraphLoad({ runLayoutAfter: !keepPositions });
        } catch (error) {
            console.error('Error parsing graph data:', error);
            showToast(i18next.t('parseError'), 'error', 5000);
        }
    }

    // Loads text by its format ('gexf' | 'graphml' | 'csv').
    function loadByFormat(content, format, info, options = {}) {
        if (format === 'graphml') loadGraphData(content, true, info);
        else if (format === 'gexf') loadGraphData(content, false, info);
        else if (format === 'csv') loadCSVData(content, info, options);
    }

    function formatOfName(name) {
        const lower = String(name || '').toLowerCase().split(/[?#]/)[0];
        if (lower.endsWith('.graphml')) return 'graphml';
        if (lower.endsWith('.gexf')) return 'gexf';
        if (lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt')) return 'csv';
        return '';
    }

    function baseName(name) {
        const last = String(name || '').split(/[?#]/)[0].split('/').pop() || '';
        return last.replace(/\.[^.]+$/, '');
    }

    function loadFile(file) {
        if (!file) return;
        const format = formatOfName(file.name);
        if (!format) {
            showToast(i18next.t('uploadError'), 'error', 5000);
            return;
        }
        userDataLoaded = true;
        showProcessingToast(i18next.t('processingFile'));
        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                loadByFormat(e.target.result, format, { kind: 'upload', name: baseName(file.name) }, { interactive: true });
            } catch (error) {
                console.error('Error processing uploaded file:', error);
            }
        };
        reader.readAsText(file);
    }

    // A sample picked in the header. The catalog entry may carry a title and
    // a source in both languages.
    function sampleInfoFromDetail(detail = {}) {
        const en = currentLang() === 'en';
        const pick = (ja, enValue) => (en ? (enValue || ja || '') : (ja || enValue || ''));
        return {
            kind: 'sample',
            name: pick(
                detail.annotationTitle || detail.catalogName || detail.name,
                detail.annotationTitleEn || detail.catalogNameEn || detail.nameEn
            ) || baseName(detail.url),
            source: pick(detail.source, detail.sourceEn),
            sourceUrl: detail.sourceUrl || ''
        };
    }

    async function loadBundledSample(key, { startup = false } = {}) {
        const sample = sampleDatasets[key];
        if (!sample) return;
        try {
            const response = await fetch(sample.url);
            if (!response.ok) throw new Error(response.statusText);
            const content = await response.text();
            // The start-up sample gives way to a project or a load the user started.
            if (startup && userDataLoaded) return;
            loadByFormat(content, formatOfName(sample.url), { kind: 'sample', name: sample.name });
        } catch (error) {
            console.error(`Error loading ${key} dataset:`, error);
            showToast(i18next.t('datasetLoadError'), 'error', 5000);
        }
    }

    // ── Project ──

    function restoreProject(projectData, meta) {
        const parsed = readProjectData(projectData);
        if (!parsed) {
            showToast(i18next.t('projectDataError'), 'error', 5000);
            return false;
        }
        userDataLoaded = true;
        autoEncodeOnNextLoad = false;
        interactions.clearPin();
        restoreGraph(cy, parsed.graph);
        computeDegreeOnly();
        extractAndPopulateAttributes();
        if (parsed.settings) applySettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
        const annotation = pickStoredAnnotation(parsed.records, parsed.legacySettings);
        setAnnotation(annotation);
        dataset = { kind: 'project', name: (meta && (meta.name || meta.projectName)) || annotation.title || '' };
        updateDataset();
        updateAllVisuals();
        // The saved zoom and pan were for another canvas size: show the whole graph.
        requestAnimationFrame(() => interactions.fit());
        return true;
    }

    // ── Export ──

    function triggerDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    function downloadSVG() {
        showProcessingToast(i18next.t('processingExport'));
        const svgContent = cy.svg({ scale: 1, full: true });
        triggerDownload(new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' }), 'network.svg');
    }

    function blobToImage(blob) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                resolve(img);
            };
            img.onerror = reject;
            img.src = url;
        });
    }

    // Title at the top left, the graph, the legend in a column on the right
    // (at the top or the bottom, as chosen in the Annotate tab) and the
    // source at the bottom left: the same order as on the page.
    async function downloadPNG() {
        showProcessingToast(i18next.t('processingExport'));
        const settings = getSettings();
        const annotation = getAnnotation();
        const dark = settings.background === 'dark';
        const bg = backgroundColor(settings);
        const blob = cy.png({ output: 'blob', full: true, scale: 2, bg: bg });
        const img = await blobToImage(blob);
        const title = annotation.title.trim();
        const source = sourceViewText(buildSourceView(annotation.source, annotation.sourceUrl, currentLang()));
        const showLegend = annotation.legendPosition !== 'none'
            && legendModel && (legendModel.nodeColor || legendModel.nodeSize || legendModel.edgeColor);
        const padTop = title ? 84 : 28;
        const padBottom = source ? 60 : 28;
        // The graph is drawn at 2x, so the legend is too.
        const legendScale = 2;
        const legendWidth = showLegend ? 200 * legendScale : 0;
        const legendOptions = { x: (img.width + 40) / legendScale, maxWidth: 184, labels: legendLabels(), dark };
        const legendHeight = showLegend
            ? drawLegendOnCanvas(document.createElement('canvas').getContext('2d'), legendModel, { ...legendOptions, y: 0 })
            : 0;
        // A short graph is given room for the whole legend.
        const bodyHeight = Math.max(img.height, legendHeight * legendScale + 24);
        const canvas = document.createElement('canvas');
        canvas.width = img.width + 48 + legendWidth;
        canvas.height = bodyHeight + padTop + padBottom;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = dark ? '#f3f4f6' : '#111827';
        ctx.font = '600 40px sans-serif';
        if (title) ctx.fillText(title, 24, 56);
        ctx.drawImage(img, 24, padTop);
        if (showLegend) {
            // Coordinates below are in legend units (canvas pixels / legendScale).
            let top = (padTop + 12) / legendScale;
            if (annotation.legendPosition === 'bottom-right') {
                top = Math.max(top, (padTop + bodyHeight) / legendScale - legendHeight);
            }
            ctx.save();
            ctx.scale(legendScale, legendScale);
            drawLegendOnCanvas(ctx, legendModel, { ...legendOptions, y: top });
            ctx.restore();
        }
        if (source) {
            ctx.font = '24px sans-serif';
            ctx.fillStyle = '#9ca3af';
            ctx.fillText(source, 24, canvas.height - 22);
        }
        canvas.toBlob((out) => {
            if (out) triggerDownload(out, 'network.png');
        }, 'image/png');
    }

    // ── Toasts ──

    function showToast(message, type = 'info', duration = 3000) {
        const toolHeader = document.querySelector('dataviz-tool-header');
        if (toolHeader && toolHeader.showMessage) {
            toolHeader.showMessage(message, type, duration);
            return;
        }
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('visible'));
        setTimeout(() => {
            toast.classList.remove('visible');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    function showProcessingToast(message) {
        showToast(message || i18next.t('processingGeneric'), 'info', 5000);
    }

    function installHeaderProcessingToasts(header) {
        if (!header || header.__dvzProcessingToastsInstalled === '1') return;
        if (typeof header.showLoadModal === 'function') {
            const original = header.showLoadModal.bind(header);
            header.showLoadModal = (...args) => {
                showProcessingToast(i18next.t('processingProjectList'));
                return original(...args);
            };
        }
        if (typeof header.loadProject === 'function') {
            const original = header.loadProject.bind(header);
            header.loadProject = (...args) => {
                showProcessingToast(i18next.t('processingProjectLoad'));
                return original(...args);
            };
        }
        if (typeof header.saveProject === 'function') {
            const original = header.saveProject.bind(header);
            header.saveProject = (...args) => {
                showProcessingToast(i18next.t('processingProjectSave'));
                return original(...args);
            };
        }
        header.__dvzProcessingToastsInstalled = '1';
    }

    // ── Share ──

    function buildSavePayload() {
        return {
            name: currentProjectName,
            data: captureState(),
            thumbnailDataUri: cy.png({ output: 'base64uri', full: true, scale: 0.5, maxWidth: 600 }),
            existingProjectId: currentProjectId
        };
    }

    function shareTooLargeMessage() {
        const count = countElements(cy);
        if (count <= SHARE_MAX_ELEMENTS) return '';
        return i18next.t('shareTooLarge', {
            max: SHARE_MAX_ELEMENTS.toLocaleString(),
            count: count.toLocaleString()
        });
    }

    function sharePageUrl(shareId) {
        const url = new URL('share.html', window.location.href);
        url.search = `?id=${encodeURIComponent(shareId)}`;
        url.hash = '';
        return url.href;
    }

    function iframeCode(shareUrl, title) {
        const label = escapeHtml(String(title || '').trim() || 'Cytoscape Network Viz').replace(/'/g, '&#39;');
        const style = 'display:block;width:100%;max-width:100%;height:auto;aspect-ratio:4 / 3;border:0;margin:0 auto';
        return `<iframe src="${escapeHtml(shareUrl)}&amp;embed=1" title="${label}" style="${style}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    }

    // Publishes the saved project through the shared client, which calls the
    // publish-cytoscape-share Edge Function. Nothing is written from here.
    async function publishShare({ projectId, title }) {
        const tooLarge = shareTooLargeMessage();
        if (tooLarge) throw new Error(tooLarge);
        const client = window.DVZSharePublish;
        if (!client || typeof client.publish !== 'function') {
            throw new Error(i18next.t('shareLibUnavailable'));
        }
        showProcessingToast(i18next.t('processingShare'));
        const result = await client.publish({
            functionName: PUBLISH_FUNCTION,
            projectId,
            fallbackTitle: title,
            lang: currentLang()
        });
        const shareId = result && result.shareId;
        if (!shareId) throw new Error('No share ID returned');
        const shareUrl = sharePageUrl(shareId);
        return { shareId, shareUrl, iframeCode: iframeCode(shareUrl, title) };
    }

    // ── Events ──

    els.layout.addEventListener('change', runLayout);
    els.easing.addEventListener('change', runLayout);
    [
        els.nodeColor, els.nodeColorScale, els.nodePalette, els.nodeSize, els.nodeSizeMin, els.nodeSizeMax,
        els.nodeLabel, els.labelMode, els.labelTopN, els.edgeColor, els.edgeColorScale, els.edgePalette,
        els.edgeSize, els.edgeLabel, els.curve, els.arrows, els.background
    ].forEach((el) => el.addEventListener('change', updateAllVisuals));
    els.directed.addEventListener('change', () => {
        els.arrows.checked = els.directed.value === 'directed';
        updateAllVisuals();
    });
    [els.title, els.source, els.sourceUrl].forEach((el) => el.addEventListener('input', updateAnnotations));
    els.legendPosition.addEventListener('change', updateLegend);

    els.dropzone.addEventListener('click', () => els.fileUpload.click());
    els.dropzone.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        els.fileUpload.click();
    });
    ['dragenter', 'dragover'].forEach((type) => els.dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        els.dropzone.classList.add('is-dragover');
    }));
    ['dragleave', 'drop'].forEach((type) => els.dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        els.dropzone.classList.remove('is-dragover');
    }));
    els.dropzone.addEventListener('drop', (event) => {
        loadFile(event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]);
    });
    els.fileUpload.addEventListener('change', (event) => {
        loadFile(event.target.files[0]);
        els.fileUpload.value = '';
    });

    els.csvPaste.addEventListener('input', () => {
        els.pasteApply.disabled = els.csvPaste.value.trim() === '';
    });
    els.pasteApply.addEventListener('click', () => {
        const rows = parseTable(els.csvPaste.value);
        if (rows.length < 2) {
            showToast(i18next.t('csvEmptyError'), 'error', 5000);
            return;
        }
        openCsvModal(rows, { kind: 'paste', name: i18next.t('pastedDataName') });
    });
    document.getElementById('paste-sample-btn').addEventListener('click', () => {
        userDataLoaded = true;
        showProcessingToast(i18next.t('processingSample'));
        loadBundledSample('cooccurrence');
    });
    document.getElementById('csv-cancel').addEventListener('click', closeCsvModal);
    document.getElementById('csv-apply').addEventListener('click', () => {
        if (!pendingCsv) return;
        const { rows, info } = pendingCsv;
        userDataLoaded = true;
        applyCsvMapping(rows, {
            sourceIdx: Number(els.mapSource.value),
            targetIdx: Number(els.mapTarget.value),
            weightIdx: els.mapWeight.value === '' ? -1 : Number(els.mapWeight.value),
            aggregate: els.mapAggregate.checked,
            directed: els.mapDirected.checked
        }, info);
        closeCsvModal();
    });
    els.csvModal.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeCsvModal();
    });

    document.getElementById('export-png-btn').addEventListener('click', downloadPNG);
    document.getElementById('export-svg-btn').addEventListener('click', downloadSVG);

    if (typeof ResizeObserver === 'function') {
        new ResizeObserver(() => interactions.resized()).observe(document.getElementById('cy'));
    }
    window.addEventListener('resize', () => interactions.resized());

    // ── Start-up ──

    const urlParams = new URLSearchParams(window.location.search);
    const dataUrl = urlParams.get('data_url');
    const urlProjectId = urlParams.get('projectId') || urlParams.get('project_id');

    if (dataUrl) {
        userDataLoaded = true;
        showProcessingToast(i18next.t('processingSample'));
        fetch(dataUrl)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.text();
            })
            .then((content) => loadByFormat(content, formatOfName(dataUrl), { kind: 'sample', name: baseName(dataUrl) }))
            .catch((err) => {
                console.error('data_url load failed:', err);
                showToast(i18next.t('datasetLoadError'), 'error', 5000);
            });
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (urlProjectId) {
        userDataLoaded = true;
        setTimeout(async () => {
            try {
                const toolHeader = document.querySelector('dataviz-tool-header');
                if (toolHeader && toolHeader.loadProject) {
                    installHeaderProcessingToasts(toolHeader);
                    const projectData = await toolHeader.loadProject(urlProjectId);
                    // null: the header stopped the load (not signed in, no access).
                    if (projectData && restoreProject(projectData)) currentProjectId = urlProjectId;
                }
            } catch (e) {
                console.log('Auto-load failed (likely auth or invalid ID):', e);
            }
        }, 1000);
    }

    if (!dataUrl && !urlProjectId) {
        loadBundledSample(els.sample.value, { startup: true });
    }

    customElements.whenDefined('dataviz-tool-header').then(() => {
        const toolHeader = document.querySelector('dataviz-tool-header');
        if (!toolHeader) {
            console.error('dataviz-tool-header element not found in DOM.');
            return;
        }
        installHeaderProcessingToasts(toolHeader);
        toolHeader.setProjectConfig({
            appName: 'cytoscape',
            onProjectLoad: (projectData, meta) => {
                if (!restoreProject(projectData, meta)) return;
                currentProjectId = (meta && (meta.projectId || meta.id)) || currentProjectId;
                showToast(i18next.t('loadSuccess'), 'success');
            },
            onProjectSave: (meta) => {
                currentProjectId = (meta && (meta.id || meta.projectId)) || currentProjectId;
                currentProjectName = (meta && meta.name) || currentProjectName;
            },
            onProjectDelete: (projectId) => {
                if (currentProjectId === projectId) {
                    currentProjectId = null;
                    currentProjectName = null;
                }
            }
        });

        if (typeof toolHeader.setShareConfig === 'function') {
            toolHeader.setShareConfig({
                getSavePayload: () => buildSavePayload(),
                getShareTitle: () => els.title.value.trim() || currentProjectName || '',
                publishShare: (args) => publishShare(args)
            });
        }

        toolHeader.setConfig({
            logo: {
                type: 'text',
                text: 'Cytoscape Network Viz',
                textClass: 'font-bold text-lg text-white'
            },
            backgroundColor: '#2c3e50',
            buttons: [
                {
                    label: i18next.t('btnLoadProject'),
                    action: () => toolHeader.showLoadModal(),
                    align: 'right'
                },
                {
                    label: i18next.t('btnSaveProject'),
                    action: () => {
                        showProcessingToast(i18next.t('processingSavePrep'));
                        toolHeader.showSaveModal(buildSavePayload());
                    },
                    align: 'right'
                },
                {
                    label: i18next.t('btnShare'),
                    action: () => {
                        // Checked before the header asks to save, so a graph that
                        // cannot be shared does not go through the save dialog first.
                        const tooLarge = shareTooLargeMessage();
                        if (tooLarge) {
                            showToast(tooLarge, 'error', 6000);
                            return;
                        }
                        toolHeader.shareProject?.();
                    },
                    align: 'right'
                }
            ]
        });

        toolHeader.setSampleConfig({
            toolId: 'cytoscape',
            onSampleSelect: function (detail) {
                userDataLoaded = true;
                showProcessingToast(i18next.t('processingSample'));
                fetch(detail.url)
                    .then((res) => {
                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                        return res.text();
                    })
                    .then((content) => loadByFormat(content, detail.format, sampleInfoFromDetail(detail)))
                    .catch((error) => {
                        console.error('Sample load failed:', error);
                        showToast(i18next.t('datasetLoadError'), 'error', 5000);
                    });
            }
        });
    });

    // For the browser tests (state in, state out, without the project API).
    window.__cytoscapeEditor = { cy, captureState, restoreProject, getSettings, getAnnotation };

    updateDataset();
    updateAllVisuals();
});
