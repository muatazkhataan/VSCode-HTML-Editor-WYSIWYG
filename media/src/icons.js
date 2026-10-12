function svg(body) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

const path = (d) => `<path d="${d}"></path>`;
const polyline = (points) => `<polyline points="${points}"></polyline>`;
const line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"></line>`;
const rect = (x, y, w, h, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${extra}></rect>`;
const circle = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}"></circle>`;

export const icons = {
    highlight: svg(path('M4 20h4l10-10-4-4L4 16v4z') + path('M13 6l5 5')),
    cut: svg(circle(6, 18, 2) + circle(18, 18, 2) + path('M8 16l8-12') + path('M16 16L8 4')),
    copy: svg(rect(9, 9, 10, 10, 'rx="1"') + rect(5, 5, 10, 10, 'rx="1"')),
    paste: svg(rect(7, 7, 12, 14, 'rx="1"') + path('M9 7V5h6v2') + line(10, 13, 16, 13) + line(10, 16, 16, 16)),
    bold: svg(path('M7 5h7a4 4 0 0 1 0 8H7z') + path('M7 13h8a4 4 0 0 1 0 8H7z')),
    italic: svg(line(10, 5, 16, 5) + line(8, 19, 14, 19) + line(14, 5, 10, 19)),
    underline: svg(path('M7 5v7a5 5 0 0 0 10 0V5') + line(6, 20, 18, 20)),
    strike: svg(line(5, 12, 19, 12) + path('M8 8c1-2 8-3 8 1 0 3-8 2-8 5 0 3 6 4 8 1')),
    alignLeft: svg(line(4, 6, 20, 6) + line(4, 10, 14, 10) + line(4, 14, 20, 14) + line(4, 18, 14, 18)),
    alignCenter: svg(line(4, 6, 20, 6) + line(7, 10, 17, 10) + line(4, 14, 20, 14) + line(7, 18, 17, 18)),
    alignRight: svg(line(4, 6, 20, 6) + line(10, 10, 20, 10) + line(4, 14, 20, 14) + line(10, 18, 20, 18)),
    alignJustify: svg(line(4, 6, 20, 6) + line(4, 10, 20, 10) + line(4, 14, 20, 14) + line(4, 18, 20, 18)),
    dirRtl: svg(path('M7 5h8a3 3 0 0 1 0 6H11') + line(11, 5, 11, 19) + path('M7 15l-3 3 3 3')),
    dirLtr: svg(path('M7 5h8a3 3 0 0 1 0 6H11') + line(11, 5, 11, 19) + path('M17 15l3 3-3 3')),
    listUl: svg(circle(6, 7, 1) + circle(6, 12, 1) + circle(6, 17, 1) + line(10, 7, 20, 7) + line(10, 12, 20, 12) + line(10, 17, 20, 17)),
    listOl: svg(path('M5 7h2') + path('M5 12h2') + path('M5 17h2') + line(10, 7, 20, 7) + line(10, 12, 20, 12) + line(10, 17, 20, 17)),
    link: svg(path('M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1') + path('M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1')),
    image: svg(rect(4, 5, 16, 14, 'rx="2"') + circle(9, 10, 1.5) + path('M4 16l5-5 4 4 3-3 4 4')),
    undo: svg(path('M9 14l-4-4 4-4') + path('M5 10h9a5 5 0 1 1 0 10H8')),
    redo: svg(path('M15 14l4-4-4-4') + path('M19 10H10a5 5 0 1 0 0 10h6')),
    quote: svg(path('M7 11h4v6H7z') + path('M13 11h4v6h-4z') + path('M7 11c0-3 2-5 4-6') + path('M13 11c0-3 2-5 4-6')),
    hr: svg(line(4, 12, 20, 12)),
    code: svg(polyline('8 8 4 12 8 16') + polyline('16 8 20 12 16 16') + line(13, 6, 11, 18)),
    pre: svg(rect(4, 5, 16, 14, 'rx="1"') + polyline('9 9 7 12 9 15') + polyline('15 9 17 12 15 15')),
    sub: svg(path('M5 7l5 10') + path('M15 7l-5 10') + path('M16 18h4l-2 3')),
    sup: svg(path('M5 8l5 10') + path('M15 8l-5 10') + path('M16 5h4l-2-3')),
    removeFormat: svg(path('M6 5h9l-6 14') + line(5, 12, 14, 12) + line(16, 16, 21, 21) + line(21, 16, 16, 21)),
    textColor: svg(path('M6 17l5-12 5 12') + line(8, 13, 14, 13) + rect(5, 20, 12, 2)),
    highlightColor: svg(rect(5, 4, 14, 12, 'rx="1"') + path('M8 16v4h8v-4')),
    table: svg(rect(4, 5, 16, 14) + line(4, 10, 20, 10) + line(4, 15, 20, 15) + line(10, 5, 10, 19) + line(16, 5, 16, 19)),
    rowAbove: svg(rect(4, 8, 16, 12) + line(8, 5, 16, 5) + path('M12 3v4')),
    rowBelow: svg(rect(4, 4, 16, 12) + line(8, 19, 16, 19) + path('M12 17v4')),
    colBefore: svg(rect(8, 4, 12, 16) + line(4, 8, 4, 16) + path('M2 12h4')),
    colAfter: svg(rect(4, 4, 12, 16) + line(20, 8, 20, 16) + path('M18 12h4')),
    deleteRow: svg(rect(4, 8, 16, 8) + line(8, 12, 16, 12)),
    deleteCol: svg(rect(8, 4, 8, 16) + line(12, 8, 12, 16)),
    deleteTable: svg(rect(4, 5, 16, 14) + line(7, 8, 17, 16) + line(17, 8, 7, 16)),
    headerRow: svg(rect(4, 5, 16, 14) + rect(4, 5, 16, 5)),
    selectRow: svg(rect(4, 5, 16, 14) + rect(4, 10, 16, 5)),
    selectCol: svg(rect(4, 5, 16, 14) + rect(10, 5, 5, 14)),
    merge: svg(rect(4, 7, 7, 10) + rect(13, 7, 7, 10) + path('M11 12h2')),
    split: svg(rect(4, 7, 16, 10) + line(12, 7, 12, 17)),
    imageProps: svg(rect(4, 5, 16, 14, 'rx="2"') + path('M8 16h8') + circle(9, 10, 1)),
    imageStart: svg(rect(4, 6, 8, 6) + line(4, 16, 20, 16) + line(4, 19, 14, 19)),
    imageCenter: svg(rect(8, 6, 8, 6) + line(4, 16, 20, 16) + line(6, 19, 18, 19)),
    imageEnd: svg(rect(12, 6, 8, 6) + line(4, 16, 20, 16) + line(10, 19, 20, 19)),
    imageInline: svg(line(4, 8, 20, 8) + rect(9, 10, 6, 5) + line(4, 18, 20, 18))
};
