'use strict';

// One reporting contract for native replay, its consumers and the CSV page.
// Exit events stay intact. Only an explicitly completed, quantity-reconciled
// position contributes one observation to trade-performance statistics.
function collectPositionResults(exits) {
  const groups = new Map(), errors = [];
  for (const [index, row] of exits.entries()) {
    if (typeof row.tradeId !== 'string' || !row.tradeId.trim()
        || typeof row.scopeKey !== 'string' || !row.scopeKey.trim()) {
      errors.push({ row: index + 1, code: 'position_identity_unavailable' });
      continue;
    }
    const key = JSON.stringify([row.scopeKey, row.tradeId]);
    let group = groups.get(key);
    if (!group) {
      group = { first: row, last: row, indexes: [], quantity: 0,
        gross: 0, net: 0, fees: 0, entryFees: 0, exitFees: 0, closed: false, invalid: false };
      groups.set(key, group);
    }
    const first = group.first;
    const validNumbers = ['entryOrderQuantity', 'closedOrderQuantity', 'entryPrice',
      'rawPnlDollars', 'netPnlDollars', 'feesDollars', 'entryFeeDollars', 'exitFeeDollars']
      .every(field => Number.isFinite(row[field]));
    if (group.closed || !validNumbers || row.entryOrderQuantity <= 0
        || row.closedOrderQuantity <= 0 || row.entryPrice <= 0
        || typeof row.isPartialClose !== 'boolean'
        || row.entryOrderQuantity !== first.entryOrderQuantity
        || row.entryPrice !== first.entryPrice || row.direction !== first.direction
        || row.strategyName !== first.strategyName) {
      errors.push({ row: index + 1, tradeId: row.tradeId, code: 'position_exit_contract_mismatch' });
      group.invalid = true;
      continue;
    }
    group.last = row;
    group.indexes.push(index);
    group.quantity += row.closedOrderQuantity;
    group.gross += row.rawPnlDollars;
    group.net += row.netPnlDollars;
    group.fees += row.feesDollars;
    group.entryFees += row.entryFeeDollars;
    group.exitFees += row.exitFeeDollars;
    // This tolerance covers floating-point addition, not missing broker units.
    const tolerance = Number.EPSILON * 32 * Math.max(first.entryOrderQuantity, group.quantity);
    const fullQuantity = Math.abs(group.quantity - first.entryOrderQuantity) <= tolerance;
    if (group.quantity > first.entryOrderQuantity + tolerance
        || (row.isPartialClose === false && !fullQuantity)
        || (row.isPartialClose === true && fullQuantity)) {
      errors.push({ row: index + 1, tradeId: row.tradeId, code: 'position_exit_quantity_mismatch' });
      group.invalid = true;
    }
    group.closed = row.isPartialClose === false;
  }
  const completed = [], pending = [];
  for (const group of groups.values()) {
    if (group.invalid) continue;
    if (!group.closed) {
      pending.push({ tradeId: group.first.tradeId, scopeKey: group.first.scopeKey,
        closedQuantity: group.quantity, remainingQuantity: group.first.entryOrderQuantity - group.quantity });
      continue;
    }
    const size = group.first.entryPrice * group.first.entryOrderQuantity;
    completed.push({ ...group.last, size, closedOrderQuantity: group.quantity,
      rawPnlDollars: group.gross, netPnlDollars: group.net,
      netPnlPercent: group.net / size * 100, pnlPerShare: group.net / group.quantity,
      feesDollars: group.fees,
      entryFeeDollars: group.entryFees, exitFeeDollars: group.exitFees,
      exitEventCount: group.indexes.length, exitIndexes: group.indexes });
  }
  completed.sort((a, b) => a.exitIndexes.at(-1) - b.exitIndexes.at(-1));
  return { completed, pending, errors, totalExitEvents: exits.length };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { collectPositionResults };
