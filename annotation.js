// Chart annotation (title, source name, source URL, legend position) for the
// editor, the share page, the saved project and the PNG export.
//
// The first half is pure functions (no window / document), so node:test can
// import them. The DOM helpers at the end take the elements they work on.
// The behaviour follows the other dataviz.jp tools (bar-chart-filter's
// js/modules/bcf/annotation.js).

export const LEGEND_POSITIONS = ['none', 'top-right', 'bottom-right'];
export const DEFAULT_LEGEND_POSITION = 'bottom-right';

const SOURCE_LABEL_PATTERN = /^(?:出典[:：]|Source:)\s*/i;

// The first string with visible characters; otherwise the first string
// (possibly blank); otherwise ''.
export function pickAnnotationValue(...values) {
    for (const value of values) {
        if (typeof value === 'string' && value.trim()) return value;
    }
    for (const value of values) {
        if (typeof value === 'string') return value;
    }
    return '';
}

export function normalizeLegendPosition(value) {
    return LEGEND_POSITIONS.includes(value) ? value : DEFAULT_LEGEND_POSITION;
}

// { title, source, sourceUrl, legendPosition } read from stored records,
// earlier records first. `legacy` is the settings of a version 1 project,
// which kept the title and the source under `title` / `source`.
export function pickStoredAnnotation(records, legacy) {
    const list = records.filter((record) => record && typeof record === 'object');
    const valuesOf = (key) => list.map((record) => record[key]);
    const old = legacy && typeof legacy === 'object' ? legacy : {};
    const legend = valuesOf('legendPosition').find((value) => LEGEND_POSITIONS.includes(value));
    return {
        title: pickAnnotationValue(...valuesOf('annotateTitle'), old.title),
        source: pickAnnotationValue(...valuesOf('annotateSource'), old.source),
        sourceUrl: pickAnnotationValue(...valuesOf('annotateSourceUrl')),
        legendPosition: normalizeLegendPosition(legend)
    };
}

// { annotateTitle, annotateSource, annotateSourceUrl, legendPosition } for saving.
export function toStoredAnnotation(state = {}) {
    const title = String(state.title ?? '').trim();
    const source = String(state.source ?? '').trim();
    const rawUrl = String(state.sourceUrl ?? '').trim();
    return {
        annotateTitle: title,
        annotateSource: source,
        annotateSourceUrl: normalizeSourceUrl(rawUrl) || rawUrl,
        legendPosition: normalizeLegendPosition(state.legendPosition)
    };
}

// domain name | localhost | [IPv6], then an optional port.
const BARE_HOST_PATTERN = /^(?:[^\s.:@\\[\]]+(?:\.[^\s.:@\\[\]]+)+|localhost|\[[0-9a-f:]+\])(?::\d+)?$/i;

// A value is linked only when it is an absolute http(s) URL with a host. A
// value that starts with a host name and has no scheme gets https://.
// Returns the normalized URL, or '' when it must not be linked.
export function normalizeSourceUrl(rawUrl) {
    const value = String(rawUrl ?? '').trim();
    if (!value) return '';
    // eslint-disable-next-line no-control-regex
    if (/[\s\\\u0000-\u001f\u007f]/.test(value)) return '';

    let withScheme = value;
    if (!/^https?:\/\//i.test(value)) {
        const bare = value.replace(/^\/\//, '');
        const host = bare.split(/[/?#]/, 1)[0] || '';
        if (!BARE_HOST_PATTERN.test(host)) return '';
        withScheme = `https://${bare}`;
    }

    try {
        const parsed = new URL(withScheme);
        if (!['http:', 'https:'].includes(parsed.protocol)) return '';
        if (!parsed.hostname) return '';
        return parsed.href;
    } catch (_) {
        return '';
    }
}

export function sourcePrefix(locale) {
    return locale === 'en' ? 'Source: ' : '出典: ';
}

// The source name without a typed "出典:" / "Source:" label (the display adds it).
export function stripSourceLabel(source) {
    return String(source ?? '').trim().replace(SOURCE_LABEL_PATTERN, '');
}

// { prefix, text, href, linked } for #chart-source, or null when there is
// neither a source name nor a usable URL. With a URL and no name, the URL is
// the link text.
export function buildSourceView(source, sourceUrl, locale) {
    const href = normalizeSourceUrl(sourceUrl);
    const text = stripSourceLabel(source) || href;
    if (!text) return null;
    return { prefix: sourcePrefix(locale), text, href, linked: Boolean(href) };
}

// The same words as a single string (the PNG export draws it).
export function sourceViewText(view) {
    return view ? `${view.prefix}${view.text}` : '';
}

// ── DOM ─────────────────────────────────────────────────────

export function renderTitle(el, title) {
    const text = String(title ?? '').trim();
    el.textContent = text;
    el.hidden = !text;
}

// The prefix stays outside the link; only the source name is the link.
export function renderSource(el, view) {
    el.textContent = '';
    el.hidden = !view;
    if (!view) return;
    el.appendChild(document.createTextNode(view.prefix));
    if (view.linked) {
        const link = document.createElement('a');
        link.href = view.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = view.text;
        el.appendChild(link);
    } else {
        el.appendChild(document.createTextNode(view.text));
    }
}
