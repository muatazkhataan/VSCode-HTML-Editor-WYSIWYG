import { ctx } from './context.js';
import { getClosest } from './caret.js';
import { t } from './i18n.js';
import { icons } from './icons.js';
import { handleEditorChange } from './sync.js';

const MAX_SIZE = 8;
const SELECTED_CLASS = 'wysiwyg-cell-selected';

let anchorCell = null;
let selectedCells = [];
let dragging = false;
let cellDragArmed = false;
let dragStartX = 0;
let dragStartY = 0;

export function getCurrentTable() {
    const fromSelection = liveSelectedCells()[0]?.closest('table');
    if (fromSelection) {
        return fromSelection;
    }
    return getClosest(ctx.editor, 'table');
}

export function getCurrentCell() {
    if (anchorCell && ctx.editor?.contains(anchorCell)) {
        return anchorCell;
    }
    const live = liveSelectedCells();
    if (live[0]) {
        return live[0];
    }
    return getClosest(ctx.editor, 'td, th');
}

export function canMergeSelectedCells() {
    if (document.querySelectorAll(`#editor .${SELECTED_CLASS}`).length >= 2) {
        return true;
    }
    if (liveSelectedCells().length >= 2) {
        return true;
    }
    return getNativeSelectedCells(getCurrentTable()).length >= 2;
}

export function clearCellSelection() {
    document.querySelectorAll(`.${SELECTED_CLASS}`).forEach((el) => el.classList.remove(SELECTED_CLASS));
    document.querySelectorAll('.wysiwyg-selecting').forEach((el) => el.classList.remove('wysiwyg-selecting'));
    selectedCells = [];
    anchorCell = null;
    dragging = false;
}

export function bindTableSelection() {
    if (!ctx.editor || ctx.editor.dataset.tableSelectBound === 'true') {
        return;
    }
    ctx.editor.dataset.tableSelectBound = 'true';
    ctx.editor.addEventListener('mousedown', onTableMouseDown, true);
    window.addEventListener('mousemove', onTableMouseMove, true);
    window.addEventListener('mouseup', onTableMouseUp, true);
}

function liveSelectedCells() {
    selectedCells = selectedCells.filter((cell) => cell.isConnected);
    if (anchorCell && !anchorCell.isConnected) {
        anchorCell = selectedCells[0] || null;
    }
    return selectedCells;
}

function cellFromEvent(event) {
    return cellFromPoint(event.clientX, event.clientY) || cellFromNode(event.target);
}

function cellFromNode(node) {
    const cell = node?.closest?.('td, th');
    if (!cell || !ctx.editor?.contains(cell)) {
        return null;
    }
    return cell;
}

function cellFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    return cellFromNode(el);
}

function getNativeSelectedCells(table) {
    if (!table) {
        return [];
    }
    const selection = window.getSelection();
    if (!selection?.rangeCount) {
        return [];
    }
    const range = selection.getRangeAt(0);
    if (range.collapsed) {
        return [];
    }
    return Array.from(table.querySelectorAll('td, th')).filter((cell) => {
        try {
            return range.intersectsNode(cell);
        } catch {
            return false;
        }
    });
}

function onTableMouseDown(event) {
    if (event.button !== 0) {
        return;
    }
    const cell = cellFromEvent(event);
    if (!cell) {
        if (!event.target.closest('table')) {
            clearCellSelection();
            notifySelection();
        }
        return;
    }

    const table = cell.closest('table');
    const sameTableAnchor = anchorCell && ctx.editor.contains(anchorCell) && anchorCell.closest('table') === table;

    if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        toggleCellInSelection(table, cell);
        dragging = false;
        notifySelection();
        return;
    }

    if (sameTableAnchor && cell !== anchorCell && (event.shiftKey || liveSelectedCells().length >= 1)) {
        event.preventDefault();
        applyRectSelection(table, anchorCell, cell);
        dragging = true;
        cellDragArmed = true;
        dragStartX = event.clientX;
        dragStartY = event.clientY;
        notifySelection();
        return;
    }

    dragging = true;
    cellDragArmed = false;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    anchorCell = cell;
    applyRectSelection(table, cell, cell);
    notifySelection();
}

function onTableMouseMove(event) {
    if (!dragging || !anchorCell) {
        return;
    }
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    if (!cellDragArmed && (dx * dx + dy * dy) < 25) {
        return;
    }
    cellDragArmed = true;
    event.preventDefault();
    const table = anchorCell.closest('table');
    if (!table) {
        return;
    }
    table.classList.add('wysiwyg-selecting');
    const cell = cellFromPoint(event.clientX, event.clientY) || cellFromEvent(event);
    if (!cell || cell.closest('table') !== table) {
        return;
    }
    applyRectSelection(table, anchorCell, cell);
}

function onTableMouseUp() {
    if (!dragging) {
        return;
    }
    dragging = false;
    cellDragArmed = false;
    document.querySelectorAll('.wysiwyg-selecting').forEach((el) => {
        el.classList.remove('wysiwyg-selecting');
        if (!el.className) {
            el.removeAttribute('class');
        }
    });
    const table = anchorCell?.closest('table') || getCurrentTable();
    const native = getNativeSelectedCells(table);
    if (native.length > liveSelectedCells().length) {
        paintSelection(native, anchorCell || native[0]);
    }
    notifySelection();
}

function applyRectSelection(table, start, end) {
    const cells = cellsInRect(table, start, end);
    paintSelection(cells, start);
}

function toggleCellInSelection(table, cell) {
    const current = liveSelectedCells();
    if (current.includes(cell) && current.length > 1) {
        paintSelection(current.filter((item) => item !== cell), anchorCell === cell ? current.find((item) => item !== cell) : anchorCell);
        return;
    }
    if (!current.length || !anchorCell) {
        paintSelection([cell], cell);
        return;
    }
    applyRectSelection(table, anchorCell, cell);
}

function paintSelection(cells, anchor = cells[0]) {
    document.querySelectorAll(`.${SELECTED_CLASS}`).forEach((el) => el.classList.remove(SELECTED_CLASS));
    selectedCells = cells;
    anchorCell = anchor;
    cells.forEach((cell) => cell.classList.add(SELECTED_CLASS));
}

function notifySelection() {
    ctx.editor?.dispatchEvent(new Event('wysiwyg-table-selection'));
}

function spanOf(cell) {
    return {
        colSpan: Math.max(1, parseInt(cell.getAttribute('colspan') || String(cell.colSpan || 1), 10)),
        rowSpan: Math.max(1, parseInt(cell.getAttribute('rowspan') || String(cell.rowSpan || 1), 10))
    };
}

function buildGrid(table) {
    const map = new Map();
    const grid = [];
    const rowCount = table.rows.length;
    for (let r = 0; r < rowCount; r += 1) {
        grid[r] = grid[r] || [];
        let c = 0;
        for (const cell of table.rows[r].cells) {
            while (grid[r][c]) {
                c += 1;
            }
            const { colSpan, rowSpan } = spanOf(cell);
            map.set(cell, { row: r, col: c, rowSpan, colSpan });
            for (let dr = 0; dr < rowSpan; dr += 1) {
                grid[r + dr] = grid[r + dr] || [];
                for (let dc = 0; dc < colSpan; dc += 1) {
                    grid[r + dr][c + dc] = cell;
                }
            }
            c += colSpan;
        }
    }
    return {
        grid,
        map,
        rowCount,
        colCount: grid.reduce((max, row) => Math.max(max, row.length), 0)
    };
}

function cellsInRect(table, start, end) {
    const { grid, map } = buildGrid(table);
    const a = map.get(start);
    const b = map.get(end);
    if (!a || !b) {
        return [start];
    }
    const r1 = Math.min(a.row, b.row);
    const r2 = Math.max(a.row + a.rowSpan - 1, b.row + b.rowSpan - 1);
    const c1 = Math.min(a.col, b.col);
    const c2 = Math.max(a.col + a.colSpan - 1, b.col + b.colSpan - 1);
    return uniqueCellsInBox(grid, r1, c1, r2, c2);
}

function uniqueCellsInBox(grid, r1, c1, r2, c2) {
    const set = new Set();
    for (let r = r1; r <= r2; r += 1) {
        for (let c = c1; c <= c2; c += 1) {
            const cell = grid[r]?.[c];
            if (cell) {
                set.add(cell);
            }
        }
    }
    return Array.from(set);
}

function boundingBox(table, cells) {
    const { map } = buildGrid(table);
    let r1 = Infinity;
    let c1 = Infinity;
    let r2 = -1;
    let c2 = -1;
    cells.forEach((cell) => {
        const pos = map.get(cell);
        if (!pos) {
            return;
        }
        r1 = Math.min(r1, pos.row);
        c1 = Math.min(c1, pos.col);
        r2 = Math.max(r2, pos.row + pos.rowSpan - 1);
        c2 = Math.max(c2, pos.col + pos.colSpan - 1);
    });
    return { r1, c1, r2, c2 };
}

function expandBox(table, box) {
    const { grid, map } = buildGrid(table);
    let { r1, c1, r2, c2 } = box;
    let changed = true;
    while (changed) {
        changed = false;
        const seen = new Set();
        for (let r = r1; r <= r2; r += 1) {
            for (let c = c1; c <= c2; c += 1) {
                const cell = grid[r]?.[c];
                if (!cell || seen.has(cell)) {
                    continue;
                }
                seen.add(cell);
                const pos = map.get(cell);
                const next = {
                    r1: Math.min(r1, pos.row),
                    c1: Math.min(c1, pos.col),
                    r2: Math.max(r2, pos.row + pos.rowSpan - 1),
                    c2: Math.max(c2, pos.col + pos.colSpan - 1)
                };
                if (next.r1 !== r1 || next.c1 !== c1 || next.r2 !== r2 || next.c2 !== c2) {
                    ({ r1, c1, r2, c2 } = next);
                    changed = true;
                }
            }
        }
    }
    return { r1, c1, r2, c2, grid, map };
}

export function insertTable(rows, cols) {
    const table = document.createElement('table');
    const tbody = document.createElement('tbody');
    for (let r = 0; r < rows; r += 1) {
        const tr = document.createElement('tr');
        for (let c = 0; c < cols; c += 1) {
            const cell = document.createElement(r === 0 ? 'th' : 'td');
            cell.innerHTML = '<br>';
            tr.appendChild(cell);
        }
        tbody.appendChild(tr);
    }
    table.appendChild(tbody);

    const selection = window.getSelection();
    if (selection.rangeCount) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(table);
    } else if (ctx.editor) {
        ctx.editor.appendChild(table);
    }

    const first = table.querySelector('th, td');
    if (first) {
        paintSelection([first], first);
    }
    handleEditorChange();
}

export function insertRow(where) {
    const cell = getCurrentCell();
    const row = cell?.parentElement;
    if (!row) {
        return;
    }
    const newRow = row.cloneNode(false);
    Array.from(row.cells).forEach(() => {
        const newCell = document.createElement(row.cells[0].tagName.toLowerCase() === 'th' && where === 'above' ? 'th' : 'td');
        newCell.innerHTML = '<br>';
        newRow.appendChild(newCell);
    });
    row.parentNode.insertBefore(newRow, where === 'above' ? row : row.nextSibling);
    handleEditorChange();
}

export function insertColumn(where) {
    const cell = getCurrentCell();
    const table = getCurrentTable();
    if (!cell || !table) {
        return;
    }
    const { map } = buildGrid(table);
    const pos = map.get(cell);
    const insertAt = where === 'before' ? (pos?.col ?? cell.cellIndex) : (pos?.col ?? cell.cellIndex) + (pos?.colSpan ?? 1);
    Array.from(table.rows).forEach((row) => {
        const ref = row.cells[insertAt] || null;
        const newCell = document.createElement(row.cells[0]?.tagName.toLowerCase() === 'th' ? 'th' : 'td');
        newCell.innerHTML = '<br>';
        row.insertBefore(newCell, ref);
    });
    handleEditorChange();
}

export function deleteRow() {
    const cell = getCurrentCell();
    const row = cell?.parentElement;
    const table = getCurrentTable();
    if (!row || !table) {
        return;
    }
    clearCellSelection();
    if (table.rows.length <= 1) {
        table.remove();
    } else {
        row.remove();
    }
    handleEditorChange();
}

export function deleteColumn() {
    const cell = getCurrentCell();
    const table = getCurrentTable();
    if (!cell || !table) {
        return;
    }
    const index = cell.cellIndex;
    clearCellSelection();
    Array.from(table.rows).forEach((row) => {
        if (row.cells[index]) {
            row.cells[index].remove();
        }
    });
    if (Array.from(table.rows).every((row) => row.cells.length === 0)) {
        table.remove();
    }
    handleEditorChange();
}

export function deleteTable() {
    const table = getCurrentTable();
    clearCellSelection();
    table?.remove();
    handleEditorChange();
}

export function toggleHeaderRow() {
    const table = getCurrentTable();
    if (!table || !table.rows[0]) {
        return;
    }
    const firstRow = table.rows[0];
    const toHeader = Array.from(firstRow.cells).some((cell) => cell.tagName.toLowerCase() === 'td');
    Array.from(firstRow.cells).forEach((cell) => {
        const replacement = document.createElement(toHeader ? 'th' : 'td');
        replacement.innerHTML = cell.innerHTML;
        copyCellAttrs(cell, replacement);
        cell.replaceWith(replacement);
    });
    clearCellSelection();
    handleEditorChange();
}

export function selectCurrentRow() {
    const table = getCurrentTable();
    const cell = getCurrentCell();
    if (!table || !cell) {
        return;
    }
    const { grid } = buildGrid(table);
    const source = liveSelectedCells().length ? liveSelectedCells() : [cell];
    const box = boundingBox(table, source);
    const cells = uniqueCellsInBox(grid, box.r1, 0, box.r2, (grid[box.r1] || []).length - 1);
    paintSelection(cells, cell);
    notifySelection();
}

export function selectCurrentColumn() {
    const table = getCurrentTable();
    const cell = getCurrentCell();
    if (!table || !cell) {
        return;
    }
    const { grid, rowCount } = buildGrid(table);
    const source = liveSelectedCells().length ? liveSelectedCells() : [cell];
    const box = boundingBox(table, source);
    const cells = uniqueCellsInBox(grid, 0, box.c1, rowCount - 1, box.c2);
    paintSelection(cells, cell);
    notifySelection();
}

export function mergeSelectedCells() {
    const table = getCurrentTable();
    let cells = liveSelectedCells();
    if (cells.length < 2) {
        const painted = Array.from(document.querySelectorAll(`#editor .${SELECTED_CLASS}`));
        if (painted.length >= 2) {
            cells = painted;
        } else {
            cells = getNativeSelectedCells(table);
        }
        if (cells.length >= 2) {
            paintSelection(cells, cells[0]);
        }
    }
    if (!table || cells.length < 2) {
        return;
    }

    const expanded = expandBox(table, boundingBox(table, cells));
    const { r1, c1, r2, c2, grid } = expanded;
    const block = uniqueCellsInBox(grid, r1, c1, r2, c2);
    const target = grid[r1]?.[c1];
    if (!target) {
        return;
    }

    const content = block
        .map((cell) => cell.innerHTML.replace(/^(<br\s*\/?>)?$/i, '').trim())
        .filter(Boolean)
        .join('<br>');
    target.innerHTML = content || '<br>';

    const colSpan = c2 - c1 + 1;
    const rowSpan = r2 - r1 + 1;
    if (colSpan > 1) {
        target.setAttribute('colspan', String(colSpan));
    } else {
        target.removeAttribute('colspan');
    }
    if (rowSpan > 1) {
        target.setAttribute('rowspan', String(rowSpan));
    } else {
        target.removeAttribute('rowspan');
    }

    block.filter((cell) => cell !== target).forEach((cell) => cell.remove());
    Array.from(table.rows).forEach((row) => {
        if (row.cells.length === 0) {
            row.remove();
        }
    });

    paintSelection([target], target);
    handleEditorChange();
    notifySelection();
}

export function splitCurrentCell() {
    const cell = getCurrentCell();
    if (!cell) {
        return;
    }
    const colSpan = parseInt(cell.getAttribute('colspan') || '1', 10);
    const rowSpan = parseInt(cell.getAttribute('rowspan') || '1', 10);
    if (colSpan === 1 && rowSpan === 1) {
        return;
    }
    const table = cell.closest('table');
    const { map } = buildGrid(table);
    const pos = map.get(cell);
    cell.removeAttribute('colspan');
    cell.removeAttribute('rowspan');
    const row = cell.parentElement;
    for (let i = 1; i < colSpan; i += 1) {
        const extra = document.createElement(cell.tagName);
        extra.innerHTML = '<br>';
        row.insertBefore(extra, cell.nextSibling);
    }
    if (pos && rowSpan > 1) {
        for (let r = 1; r < rowSpan; r += 1) {
            const targetRow = table.rows[pos.row + r];
            if (!targetRow) {
                continue;
            }
            const ref = targetRow.cells[pos.col] || null;
            for (let c = 0; c < colSpan; c += 1) {
                const extra = document.createElement('td');
                extra.innerHTML = '<br>';
                targetRow.insertBefore(extra, ref);
            }
        }
    }
    paintSelection([cell], cell);
    handleEditorChange();
    notifySelection();
}

function copyCellAttrs(from, to) {
    ['colspan', 'rowspan', 'style', 'dir'].forEach((name) => {
        if (from.hasAttribute(name)) {
            to.setAttribute(name, from.getAttribute(name));
        }
    });
}

export function showTablePicker(anchor) {
    closeTablePicker();
    const picker = document.createElement('div');
    picker.className = 'table-picker';
    picker.id = 'table-picker';

    const label = document.createElement('div');
    label.className = 'table-picker-label';
    label.textContent = t('table.size', 0, 0);

    const grid = document.createElement('div');
    grid.className = 'table-picker-grid';

    for (let r = 1; r <= MAX_SIZE; r += 1) {
        for (let c = 1; c <= MAX_SIZE; c += 1) {
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'table-picker-cell';
            cell.dataset.row = String(r);
            cell.dataset.col = String(c);
            grid.appendChild(cell);
        }
    }

    picker.appendChild(label);
    picker.appendChild(grid);
    document.body.appendChild(picker);
    positionPicker(picker, anchor);

    grid.addEventListener('mouseover', (event) => {
        const target = event.target.closest('.table-picker-cell');
        if (!target) {
            return;
        }
        const rows = Number(target.dataset.row);
        const cols = Number(target.dataset.col);
        grid.querySelectorAll('.table-picker-cell').forEach((cell) => {
            const active = Number(cell.dataset.row) <= rows && Number(cell.dataset.col) <= cols;
            cell.classList.toggle('active', active);
        });
        label.textContent = t('table.size', rows, cols);
    });

    grid.addEventListener('click', (event) => {
        const target = event.target.closest('.table-picker-cell');
        if (!target) {
            return;
        }
        insertTable(Number(target.dataset.row), Number(target.dataset.col));
        closeTablePicker();
    });

    setTimeout(() => {
        document.addEventListener('mousedown', onOutside, true);
    }, 0);
}

export function closeTablePicker() {
    document.getElementById('table-picker')?.remove();
    document.removeEventListener('mousedown', onOutside, true);
}

function onOutside(event) {
    const picker = document.getElementById('table-picker');
    if (picker && !picker.contains(event.target) && !event.target.closest('[data-command="insertTable"]')) {
        closeTablePicker();
    }
}

function positionPicker(picker, anchor) {
    const rect = anchor.getBoundingClientRect();
    picker.style.top = `${rect.bottom + 6}px`;
    picker.style.left = `${rect.left}px`;
}

export function renderTableContextToolbar(container) {
    const mergeable = canMergeSelectedCells();
    const actions = [
        { command: 'tableSelectRow', icon: icons.selectRow, title: t('table.selectRow') },
        { command: 'tableSelectCol', icon: icons.selectCol, title: t('table.selectCol') },
        { command: 'tableMerge', icon: icons.merge, title: t('table.merge'), disabled: !mergeable },
        { command: 'tableSplit', icon: icons.split, title: t('table.split') },
        { command: 'tableRowAbove', icon: icons.rowAbove, title: t('table.rowAbove') },
        { command: 'tableRowBelow', icon: icons.rowBelow, title: t('table.rowBelow') },
        { command: 'tableColBefore', icon: icons.colBefore, title: t('table.colBefore') },
        { command: 'tableColAfter', icon: icons.colAfter, title: t('table.colAfter') },
        { command: 'tableDeleteRow', icon: icons.deleteRow, title: t('table.deleteRow') },
        { command: 'tableDeleteCol', icon: icons.deleteCol, title: t('table.deleteCol') },
        { command: 'tableHeader', icon: icons.headerRow, title: t('table.header') },
        { command: 'tableDelete', icon: icons.deleteTable, title: t('table.delete') }
    ];

    container.innerHTML = '';
    actions.forEach((action) => {
        const button = document.createElement('button');
        button.className = 'toolbar-btn';
        if (action.command === 'tableMerge') {
            button.classList.add('toolbar-btn-merge');
        }
        button.innerHTML = action.icon;
        button.title = action.disabled ? t('table.mergeHint') : action.title;
        button.dataset.command = action.command;
        button.disabled = !!action.disabled;
        container.appendChild(button);
    });
}

export function handleTableCommand(command) {
    switch (command) {
        case 'tableSelectRow':
            selectCurrentRow();
            break;
        case 'tableSelectCol':
            selectCurrentColumn();
            break;
        case 'tableRowAbove':
            insertRow('above');
            break;
        case 'tableRowBelow':
            insertRow('below');
            break;
        case 'tableColBefore':
            insertColumn('before');
            break;
        case 'tableColAfter':
            insertColumn('after');
            break;
        case 'tableDeleteRow':
            deleteRow();
            break;
        case 'tableDeleteCol':
            deleteColumn();
            break;
        case 'tableHeader':
            toggleHeaderRow();
            break;
        case 'tableMerge':
            mergeSelectedCells();
            break;
        case 'tableSplit':
            splitCurrentCell();
            break;
        case 'tableDelete':
            deleteTable();
            break;
        default:
            break;
    }
}
