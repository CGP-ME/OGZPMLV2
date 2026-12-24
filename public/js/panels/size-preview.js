/**
 * Entry sizing receipts for current positions. The executor owns sizing;
 * this panel only formats the saved entry evidence in state_update.
 * The existing module/mount names are retained for dashboard integration.
 */
(function (OGZ) {
    'use strict';

    const ROOT_ID = 'sizePreview';
    let latestSnapshot = null;
    let initialized = false;
    let connection = 'Waiting for the bot position snapshot.';

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
    }
    const number = (value, digits = 2) => Number.isFinite(value) ? value.toFixed(digits) : 'Unavailable';
    const dollars = value => Number.isFinite(value) ? '$' + number(value) : 'Unavailable';
    const percent = value => Number.isFinite(value) ? number(value * 100) + '%' : 'Unavailable';
    const multiplier = value => Number.isFinite(value) ? number(value, 4) + 'x' : 'Unavailable';

    function cell(grid, label, value) {
        const node = element('div', undefined, 'sp-cell');
        node.append(element('div', label, 'sp-cell-k'), element('div', value, 'sp-cell-v'));
        grid.append(node);
    }
    function render() {
        const root = document.getElementById(ROOT_ID);
        if (!root) return;
        const sameOwner = root.dataset.ownerId === latestSnapshot?.ownerId;
        const scrollTop = sameOwner ? root.scrollTop : 0;
        const expandedTrades = new Set(sameOwner
            ? [...root.querySelectorAll('.sp-position')]
                .filter(row => row.querySelector('details')?.open)
                .map(row => row.dataset.tradeId)
            : []);
        root.dataset.ownerId = latestSnapshot?.ownerId ?? '';
        root.replaceChildren(element('div', 'Entry sizing receipts', 'sp-head'));
        if (!latestSnapshot) {
            root.append(element('p', connection, 'sp-foot'));
            return;
        }
        {
            const { ownerId, ...snapshot } = latestSnapshot;
            const owner = element('section', undefined, 'sp-owner');
            owner.append(element('div', 'Latest snapshot from bot ' + ownerId, 'sp-foot'));
            const observed = Number.isFinite(snapshot.timestamp) ? new Date(snapshot.timestamp) : null;
            owner.append(element('div', observed && Number.isFinite(observed.getTime()) ? 'Snapshot ' + observed.toISOString() : 'Snapshot time unavailable', 'sp-foot'));
            root.append(owner);
            if (!Array.isArray(snapshot.positions)) {
                owner.append(element('p', 'Position snapshot unavailable; sizing cannot be displayed.', 'sp-foot'));
                return;
            }
            if (!snapshot.positions.length) {
                owner.append(element('p', 'No open positions. No current entry sizing receipt.', 'sp-foot'));
                return;
            }
            for (const position of snapshot.positions) {
                const row = element('section', undefined, 'sp-position');
                row.dataset.tradeId = position.tradeId;
                row.append(element('strong', [position.symbol, position.side, position.strategy, position.timeframe].filter(Boolean).join(' · ')));
                row.append(element('div', [position.brokerId, position.executionMode, 'Trade ' + position.tradeId].filter(Boolean).join(' · '), 'sp-foot'));
                const opened = Number.isFinite(position.openedAt) ? new Date(position.openedAt) : null;
                row.append(element('div', opened && Number.isFinite(opened.getTime()) ? 'Entry ' + opened.toISOString() : 'Entry time unavailable', 'sp-foot'));
                owner.append(row);
                const receipt = position.entrySizing;
                if (!receipt || typeof receipt !== 'object') {
                    row.append(element('p', 'Sizing receipt unavailable for this position.', 'sp-foot'));
                    continue;
                }
                const grid = element('div', undefined, 'sp-grid');
                cell(grid, 'Executed entry', dollars(receipt.finalSizeUsd));
                cell(grid, 'Equity at entry', dollars(receipt.accountEquity));
                cell(grid, 'Entry allocation', percent(receipt.finalPercent));
                cell(grid, 'Confidence size factor', multiplier(receipt.confidenceMultiplier));
                cell(grid, 'Combined size factor', multiplier(receipt.confluenceMultiplier));
                cell(grid, 'Configured base', percent(receipt.basePercent));
                row.append(grid);
                const detail = element('details', undefined, 'sp-detail');
                detail.open = expandedTrades.has(String(position.tradeId));
                detail.append(element('summary', 'Sizing calculation and limits'));
                if (typeof receipt.formula === 'string') detail.append(element('p', receipt.formula, 'sp-foot'));
                const budget = receipt.sizingBudget;
                const limits = budget?.limits;
                const amounts = element('div', undefined, 'sp-grid');
                cell(amounts, 'Requested', dollars(budget?.requestedSizeUsd));
                cell(amounts, 'After limits', dollars(budget?.limitedSizeUsd));
                cell(amounts, 'Rounded plan', dollars(budget?.plannedSizeUsd));
                cell(amounts, 'Position maximum', dollars(limits?.configuredPositionMaximumUsd));
                cell(amounts, 'Absolute position cap', dollars(limits?.absolutePositionCapUsd));
                cell(amounts, 'Remaining book allowance', dollars(limits?.aggregateRemainingUsd));
                cell(amounts, 'Available capital at entry', dollars(limits?.availableCapitalUsd));
                detail.append(amounts);
                row.append(detail, element('p', 'Recorded entry decision. Amounts and limits belong to that entry; they are not a new order or a guaranteed maximum loss.', 'sp-foot'));
            }
        }
        root.scrollTop = scrollTop;
    }

    function init() {
        if (initialized || !document.getElementById(ROOT_ID)) return;
        initialized = true;
        const style = element('style');
        style.id = 'ogz-size-preview-styles';
        style.textContent = `
            #${ROOT_ID}{background:rgba(15,15,15,.72);border:1px solid rgba(220,38,38,.14);border-radius:8px;padding:10px 12px;margin-bottom:10px}
            #${ROOT_ID} .sp-head{font:10px 'JetBrains Mono',monospace;text-transform:uppercase;letter-spacing:.12em;color:#a1a1aa;margin-bottom:8px}
            #${ROOT_ID} .sp-owner{margin-bottom:10px}
            #${ROOT_ID} .sp-position{border-top:1px solid #333;padding:8px 0}
            #${ROOT_ID} .sp-position>strong{font:11px 'JetBrains Mono',monospace;color:#f5f5f5}
            #${ROOT_ID} .sp-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
            #${ROOT_ID} .sp-cell{padding:6px 8px;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.04);border-radius:5px}
            #${ROOT_ID} .sp-cell-k{font:9px 'JetBrains Mono',monospace;color:#a1a1aa;text-transform:uppercase}
            #${ROOT_ID} .sp-cell-v{font:13px 'JetBrains Mono',monospace;color:#f5f5f5;margin-top:2px}
            #${ROOT_ID} .sp-foot,#${ROOT_ID} .sp-detail{font:10px 'JetBrains Mono',monospace;line-height:1.5;color:#a1a1aa;overflow-wrap:anywhere}
        `;
        document.head.appendChild(style);
        render();
        const socket = OGZ.get('Socket');
        socket.registerHandler('state_update', message => {
            if (typeof message.ownerId !== 'string' || !message.ownerId) {
                latestSnapshot = null;
                connection = 'Bot owner unavailable; sizing cannot be attributed.';
            } else {
                latestSnapshot = { ownerId: message.ownerId, positions: message.state?.positions, timestamp: message.timestamp };
            }
            render();
        });
        socket.registerHandler('socket_disconnected', () => {
            latestSnapshot = null;
            connection = 'Disconnected. Waiting for a fresh bot position snapshot.';
            render();
        });
    }

    OGZ.register('SizePreview', { init });
})(window.OGZ);
