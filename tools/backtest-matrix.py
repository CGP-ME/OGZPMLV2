#!/usr/bin/env python3
"""Parameter experiments and frozen-policy gauntlets through the trading runner."""
import argparse
import copy
import csv
from datetime import datetime, timezone
import hashlib
import itertools
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
RESULT_PREFIX = 'MATRIX_CELL_RESULT '

# Explicit current producer ownership, not inferred from flags or field presence.
# StrategyOrchestrator: EMA/MA/pattern/regime use defaults; RSI copies its
# default contract. RSI2MeanReversion emits that configured percentage.
# Other entries name the geometry input consumed by their same-named module
# (BreakRetest -> BreakAndRetest). OGZTPO's signal levels, LiquiditySweep and
# SmartMoneySweep have no supported exitContracts stop axis here.
STOP_OWNERS = {
    'EMASMACrossover': 'stopLossPercent', 'MADynamicSR': 'stopLossPercent',
    'CandlePattern': 'stopLossPercent', 'MarketRegime': 'stopLossPercent',
    'RSI': 'stopLossPercent', 'RSI2MeanReversion': 'stopLossPercent',
    'DonchianBreakout': 'atrStopMult', 'PropSafeEMAPullback': 'atrStopMult',
    'EMATrendRetest': 'atrStopMult', 'TimeSeriesMomentum': 'atrStopMult',
    'BreakRetest': 'stopBufferAtrMultiplier', 'NoWickImbalance': 'stopBufferAtr',
    'OpeningRangeBreakout': 'stopBufferPct',
}

# These strategies compute entry-relative target/trail geometry. Selecting the
# generic percentage seed would leave the requested value unused by the signal.
NATIVE_TARGET_OWNERS = {
    'PropSafeEMAPullback': 'targetRR', 'EMATrendRetest': 'targetRR',
    'OpeningRangeBreakout': 'targetRR', 'NoWickImbalance': 'targetRR',
    'BreakRetest': 'rewardRiskRatio', 'LiquiditySweep': 'native wick/box levels',
    'SmartMoneySweep': 'native sweep/volume-profile levels', 'OGZTPO': 'native TPO levels',
}


def failure(stage, detail, cause=None):
    """A rejected unit is data, never an alternative successful result."""
    result = {'status': 'failed', 'failure': stage + '_failed',
              'stage': stage, 'detail': detail, 'report': None}
    if cause is not None:
        result['cause'] = type(cause).__name__
        if isinstance(cause, OSError):
            result['errno'] = cause.errno
    return result


def rejected(value):
    return isinstance(value, dict) and value.get('status') == 'failed'


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and (isinstance(value, int) or math.isfinite(value))


def selected_strategies(plan, cell):
    if plan.get('mode') == 'competition':
        return []
    if plan.get('mode') in ('strategy_exits', 'strategy_entries'):
        return [cell['strategy']]
    return plan['strategies']


def prepare_exit_variant(settings, cell):
    """Apply explicit exit-only leaves to this strategy's disposable contract."""
    strategy = cell['strategy']
    contracts = settings['exitContracts']
    if strategy == 'default' or strategy not in contracts:
        return failure('plan', f'Unknown strategy exit owner: {strategy}')
    allowed = {'stopLossPercent', 'atrStopMult', 'stopType', 'takeProfitPercent',
        'tpMode', 'tpAtrMultiple', 'trailingStopPercent', 'trailingActivation',
        'trailType', 'trailAtrMult', 'trailChannelBars', 'maxHoldMode',
        'maxHoldTimeMinutes', 'partialExit', 'invalidationConditions',
        'profitManagement', 'rsiExitLong', 'stopLookbackBars', 'stopBufferAtr',
        'stopBufferAtrMultiplier', 'stopBufferPct', 'targetRR', 'rewardRiskRatio',
        'trailActivationR', 'trailDistanceR'}
    contract = contracts[strategy]
    if settings['strategyBehavior']['atrContracts']['enabled']:
        return failure('plan', 'Exit-only comparison requires the common ATR contract override disabled; strategy owners must remain effective')
    for field, value in cell['changes'].items():
        parts = field.split('.')
        if (parts[0] not in allowed or any(not re.fullmatch(r'[A-Za-z][A-Za-z0-9]*', p) for p in parts)
                or any(parts[0] in frame for frame in contract.get('timeframes', {}).values())):
            return failure('plan', f'{strategy}.{field} is not an unshadowed strategy exit control')
        owner = contract
        for part in parts[:-1]:
            if not isinstance(owner.get(part), dict):
                return failure('plan', f'Unknown strategy exit control: {strategy}.{field}')
            owner = owner[part]
        if parts[-1] not in owner:
            return failure('plan', f'Unknown strategy exit control: {strategy}.{field}')
        old = owner[parts[-1]]
        valid = ((finite(old) and finite(value)) or
                 (type(value) is type(old) and not isinstance(value, (dict, int, float))))
        if isinstance(old, bool):
            valid = isinstance(value, bool)
        if isinstance(value, list):
            valid = field == 'invalidationConditions' and all(isinstance(v, str) and v in old for v in value) and len(set(value)) == len(value)
        if not valid:
            return failure('plan', f'{strategy}.{field} must retain its canonical leaf type and finite value')
        if field == 'stopLossPercent' and STOP_OWNERS.get(strategy) != field:
            return failure('plan', f'{strategy} derives its stop from its native setup; select its geometry input instead')
        if field == 'takeProfitPercent' and strategy in NATIVE_TARGET_OWNERS:
            return failure('plan', f'{strategy} derives its target from {NATIVE_TARGET_OWNERS[strategy]}; its percentage seed is not an effective target control')
        if field in ('trailingStopPercent', 'trailingActivation') and strategy in ('PropSafeEMAPullback', 'EMATrendRetest'):
            return failure('plan', f'{strategy} derives trailing geometry from trailDistanceR/trailActivationR')
        if field in ('stopType', 'trailType') and value != old:
            return failure('plan', f'{strategy}.{field} changes a native geometry family; that alternative needs producer support before selection')
        if field == 'tpMode' and value not in ('off', 'percent'):
            return failure('plan', 'ATR-multiple contract targets have no effective target producer; select an implemented target mechanic')
        if field == 'maxHoldMode' and value not in ('off', 'minutes'):
            return failure('plan', 'Session-boundary max hold is not implemented; use off or explicit minutes')
        if field == 'partialExit.remainderTrail' and value != old:
            return failure('plan', 'A partial-exit remainder trail switch has no confirmed fill consumer; select the strategy trail directly')
        if strategy == 'DonchianBreakout' and field.startswith('profitManagement.trail.'):
            return failure('plan', 'Donchian channel trailing is controlled by trailChannelBars; managed trail settings do not select that mechanic')
        owner[parts[-1]] = copy.deepcopy(value)
    return {'strategy': strategy, 'variant': cell['variant'], 'changes': copy.deepcopy(cell['changes'])}


def prepare_entry_variant(settings, cell):
    """Select this owner's confirmation policy in the disposable settings copy."""
    strategy = cell['strategy']
    owner = settings.get('strategies', {}).get(strategy)
    if strategy == 'default' or not isinstance(owner, dict) or not isinstance(owner.get('entryConfirmation'), dict):
        return failure('plan', f'Unknown strategy entry-confirmation owner: {strategy}')
    policy = owner['entryConfirmation']
    fields = {'calibration', 'timeframes', 'check', 'minimumConfirmations',
              'scoreBonusPerConfirmation', 'baseSizeMultiplier', 'sizeBonusPerConfirmation',
              'rsiBuyMax', 'rsiSellMin'}
    if not fields <= policy.keys() or not cell['changes'].keys() <= fields:
        return failure('plan', 'Entry variants require an existing confirmation policy and explicit confirmation controls only')
    policy.update(copy.deepcopy(cell['changes']))
    frames = policy['timeframes']
    if (not isinstance(frames, list) or len(frames) > 7
            or any(not isinstance(frame, str) or frame not in settings['orchestrator']['mtfTimeframes'] for frame in frames)
            or len(set(frames)) != len(frames)):
        return failure('plan', 'Entry-confirmation frames must be unique configured native timeframes')
    if policy['calibration'] not in ('provisional', 'operator_calibrated') or policy['check'] not in ('trend_alignment', 'macd_alignment', 'rsi_extreme'):
        return failure('plan', 'Entry confirmation requires an explicit calibration status and supported check')
    bounds = {'scoreBonusPerConfirmation': (0, 1), 'baseSizeMultiplier': (0, (2**53 - 1) / 8),
              'sizeBonusPerConfirmation': (0, (2**53 - 1) / 8), 'rsiBuyMax': (0, 100), 'rsiSellMin': (0, 100)}
    if any(not finite(policy[key]) or not lower <= policy[key] <= upper for key, (lower, upper) in bounds.items()):
        return failure('plan', 'Entry-confirmation numbers must be finite and within their configuration domains')
    minimum = policy['minimumConfirmations']
    if (type(minimum) is not int or not 0 <= minimum <= len(frames)
            or policy['baseSizeMultiplier'] <= 0 or policy['rsiBuyMax'] >= policy['rsiSellMin']):
        return failure('plan', 'Entry confirmation requires feasible counts, positive base size and ordered RSI thresholds')
    return {'strategy': strategy, 'variant': cell['variant'], 'changes': copy.deepcopy(cell['changes']),
            'policy': copy.deepcopy(policy)}


def prepare_settings(settings, plan, cell):
    """Change only a disposable settings copy, preserving current policy owners."""
    checked = plan_inputs(plan, settings)
    if rejected(checked):
        return checked
    if plan.get('mode') in ('competition', 'strategy_exits', 'strategy_entries'):
        result = copy.deepcopy(settings)
        profile = copy.deepcopy(settings['launchProfiles'][plan['baseProfile']])
        prior_filter = profile['strategies']['soloFilter']
        variant = None
        entry_variant = None
        if plan.get('mode') == 'strategy_exits':
            variant = prepare_exit_variant(result, cell)
            if rejected(variant):
                return variant
        elif plan.get('mode') == 'strategy_entries':
            entry_variant = prepare_entry_variant(result, cell)
            if rejected(entry_variant):
                return entry_variant
        profile['mode'] = 'backtest'
        profile['confirmLive'] = False
        profile['sessionRouter']['mode'] = 'static'
        profile['sessionRouter']['staticSession'] = plan['identity']['assetClass']
        profile['strategies']['soloFilter'] = selected_strategies(plan, cell)
        result['launchProfiles']['matrix-replay'] = profile
        return result, {'baseProfile': plan['baseProfile'], 'replayProfile': 'matrix-replay',
            'mode': plan['mode'], 'priorSoloFilter': prior_filter, 'soloFilter': profile['strategies']['soloFilter'],
            'exitVariant': variant,
            'entryVariant': entry_variant,
            'policySemantics': ('one strategy with explicitly selected exit controls; entry, sizing and other strategy settings unchanged'
                if variant is not None else 'one strategy with explicitly selected entry-confirmation controls; score effects also reach existing confidence sizing and exits'
                if entry_variant is not None else 'all enabled strategies compete with their existing individual settings and regime boosts'),
            'initialState': 'empty isolated account/learned stores; no live state imported',
            'transport': 'file candles, simulated execution, static dataset session, no network',
            'modelAvailability': 'external model services unavailable in offline sandbox; configured TrAI not disabled'}
    if not isinstance(cell, dict) or any(not finite(cell.get(k)) for k in ('confidence', 'atrMinPercent', 'stopLoss')) or not 0 <= cell['confidence'] <= 1 or cell['atrMinPercent'] < 0:
        return failure('plan', 'Cell requires valid numeric axes')
    result = copy.deepcopy(settings)
    base = plan['baseProfile']
    profile = copy.deepcopy(settings['launchProfiles'][base])
    selected = plan['strategies']
    contracts = result['exitContracts']
    if not selected or len(set(selected)) != len(selected):
        return failure('plan', 'strategies must explicitly name unique strategies')
    for strategy in selected:
        if strategy == 'default' or strategy not in contracts:
            return failure('plan', f'Unknown strategy {strategy}')
    paths = plan['stopLoss']['paths']
    if not paths or len(set(paths)) != len(paths):
        return failure('plan', 'stopLoss.paths must name unique current strategy-owned controls')
    allowed = {'stopLossPercent': 'percent', 'atrStopMult': 'atr_multiple',
               'stopBufferAtr': 'atr_multiple', 'stopBufferAtrMultiplier': 'atr_multiple',
               'stopBufferPct': 'percent_buffer'}
    for field in paths:
        parts = field.split('.')
        if len(parts) != 3 or parts[0] != 'exitContracts' or parts[1] not in selected or parts[2] not in allowed:
            return failure('plan', f'Unsupported stop owner: {field}')
        strategy, key = parts[1:]
        if STOP_OWNERS.get(strategy) != key:
            return failure('plan', f'Unsupported current producer stop owner: {field}')
        contract = contracts[strategy]
        if key not in contract or not finite(contract[key]):
            return failure('plan', f'Stop control is not numeric: {field}')
        if plan['stopLoss']['unit'] != allowed[key]:
            return failure('plan', f'{field} requires unit {allowed[key]}')
        if key == 'stopLossPercent':
            if cell['stopLoss'] >= 0:
                return failure('plan', 'stopLossPercent uses a negative risk distance, e.g. -0.5')
            if contract.get('useStructuralExits') or contract.get('stopType') in ('atr', 'structural') or 'atrStopMult' in contract or result['strategyBehavior']['atrContracts']['enabled']:
                return failure('plan', f'{field} is superseded by structural/ATR geometry; choose that strategy\'s actual stop control')
        elif cell['stopLoss'] <= 0:
            return failure('plan', f'{field} requires a positive value')
        if any(key in values for values in contract.get('timeframes', {}).values()):
            return failure('plan', f'{field} has timeframe overrides; explicit support needed rather than an ineffective sweep')
        contract[key] = cell['stopLoss']
    if {p.split('.')[1] for p in paths} != set(selected):
        return failure('plan', 'Every selected strategy needs a stopLoss.paths owner')
    for strategy in selected:
        contracts[strategy]['minConfidence'] = cell['confidence']
        contracts[strategy]['atrMinPercent'] = cell['atrMinPercent']
        for frame in contracts[strategy].get('timeframes', {}).values():
            frame['minConfidence'] = cell['confidence']
            frame['atrMinPercent'] = cell['atrMinPercent']
    profile['mode'] = 'backtest'
    profile['confirmLive'] = False
    profile['sessionRouter']['mode'] = 'static'
    profile['sessionRouter']['staticSession'] = plan['identity']['assetClass']
    profile['confidence']['minTradeConfidence'] = cell['confidence']
    profile['strategies']['soloFilter'] = selected[:]
    result['launchProfiles']['matrix-replay'] = profile
    result['filters']['atrEnabled'] = True
    result['filters']['atrMinPercent'] = cell['atrMinPercent']
    return result, {'baseProfile': base, 'replayProfile': 'matrix-replay',
                    'axes': dict(cell), 'stopPaths': paths,
                    'confidenceSemantics': 'entry threshold and selected strategy contract floors; other confidence logic unchanged',
                    'atrSemantics': 'minimum ATR/price * 100 for selected strategies; filter enabled',
                    'initialState': 'empty isolated account/learned stores; no live state imported',
                    'transport': 'file candles, simulated execution, static dataset session, no network',
                    'modelAvailability': 'external model services unavailable in offline sandbox; configured TrAI not disabled'}


def expand_grid(plan):
    """Stable, deduplicated Cartesian product; confidence is a 0..1 fraction."""
    if isinstance(plan, dict) and plan.get('mode') == 'competition':
        return [{'id': 'competition', 'mode': 'competition'}]
    if isinstance(plan, dict) and plan.get('mode') in ('strategy_exits', 'strategy_entries'):
        variants = plan.get('variants')
        if not isinstance(variants, list) or not variants:
            return failure('plan', f"{plan['mode']} requires explicit nonempty variants")
        cells, names = [], set()
        for variant in variants:
            if (not isinstance(variant, dict) or set(variant) != {'strategy', 'name', 'changes'}
                    or any(not isinstance(variant[k], str) or not re.fullmatch(r'[A-Za-z0-9_-]+', variant[k]) for k in ('strategy', 'name'))
                    or not isinstance(variant['changes'], dict)
                    or any(not isinstance(k, str) for k in variant['changes'])):
                return failure('plan', 'Each variant requires strategy, name and explicit relative changes for its selected mode; {} retains the native policy')
            key = (variant['strategy'], variant['name'])
            if key in names:
                return failure('plan', 'Variant names must be unique within each strategy')
            names.add(key)
            identity = json.dumps(variant, sort_keys=True, separators=(',', ':'))
            cells.append({'id': hashlib.sha256(identity.encode()).hexdigest()[:16],
                'strategy': variant['strategy'], 'variant': variant['name'], 'changes': copy.deepcopy(variant['changes'])})
        return cells
    if not isinstance(plan, dict) or not {'confidence', 'atrMinPercent', 'stopLoss'} <= plan.keys() or not isinstance(plan['stopLoss'], dict) or 'values' not in plan['stopLoss']:
        return failure('plan', 'Grid requires confidence, atrMinPercent and stopLoss.values')
    axes = []
    for name, values in [('confidence', plan['confidence']),
                         ('atrMinPercent', plan['atrMinPercent']),
                         ('stopLoss', plan['stopLoss']['values'])]:
        if not isinstance(values, list) or not values:
            return failure('plan', f'{name} requires a nonempty array')
        unique = []
        for value in values:
            if not finite(value):
                return failure('plan', f'{name} requires finite numbers')
            if name == 'confidence' and not 0 <= value <= 1:
                return failure('plan', 'confidence is a 0..1 fraction')
            if name == 'atrMinPercent' and value < 0:
                return failure('plan', 'ATR minimum percent cannot be negative')
            if value not in unique:
                unique.append(value)
        axes.append(unique)
    cells = []
    for confidence, atr, stop in itertools.product(*axes):
        cell = {'confidence': confidence, 'atrMinPercent': atr, 'stopLoss': stop}
        identity = json.dumps(cell, sort_keys=True, separators=(',', ':'))
        cells.append({'id': hashlib.sha256(identity.encode()).hexdigest()[:16], **cell})
    return cells


def plan_inputs(plan, settings):
    required = {'baseProfile', 'identity', 'strategies', 'confidence', 'atrMinPercent', 'stopLoss'}
    competition = isinstance(plan, dict) and plan.get('mode') == 'competition'
    variants = isinstance(plan, dict) and plan.get('mode') in ('strategy_exits', 'strategy_entries')
    if competition:
        required = {'mode', 'baseProfile', 'identity'}
    elif variants:
        required = {'mode', 'baseProfile', 'identity', 'variants'}
    if not isinstance(plan, dict) or not required <= plan.keys() or not set(plan) <= required | {'feeProfile'}:
        return failure('plan', f'Plan requires {sorted(required)}; feeProfile is optional')
    if not isinstance(settings, dict) or any(not isinstance(settings.get(k), dict) for k in ('launchProfiles', 'exitContracts', 'feeProfiles', 'filters', 'strategyBehavior', 'trai')):
        return failure('settings', 'Settings require operational profiles and policy objects')
    if not isinstance(settings['feeProfiles'].get('definitions'), dict) or not isinstance(settings['strategyBehavior'].get('atrContracts'), dict) or not isinstance(settings['strategyBehavior']['atrContracts'].get('enabled'), bool) or not isinstance(settings['trai'].get('llm'), dict) or not isinstance(settings['trai']['llm'].get('apiKeyEnv'), str):
        return failure('settings', 'Settings require fee definitions, ATR policy and LLM variable name')
    if not isinstance(plan['baseProfile'], str) or plan['baseProfile'] not in settings['launchProfiles'] or not isinstance(settings['launchProfiles'][plan['baseProfile']], dict):
        return failure('plan', 'baseProfile must name an existing operational launch profile')
    if not (competition or variants) and (not isinstance(plan['strategies'], list) or any(not isinstance(s, str) for s in plan['strategies'])):
        return failure('plan', 'strategies must be an array of names')
    profile = settings['launchProfiles'][plan['baseProfile']]
    if any(not isinstance(profile.get(k), dict) for k in ('sessionRouter', 'confidence', 'strategies')):
        return failure('settings', 'Selected profile requires sessionRouter, confidence and strategies')
    if (competition or variants) and not isinstance(profile['strategies'].get('soloFilter'), list):
        return failure('settings', 'Competition profile requires explicit strategies.soloFilter')
    for strategy in plan.get('strategies', []):
        if strategy in settings['exitContracts']:
            contract = settings['exitContracts'][strategy]
            if not isinstance(contract, dict) or not isinstance(contract.get('timeframes', {}), dict) or any(not isinstance(v, dict) for v in contract.get('timeframes', {}).values()):
                return failure('settings', 'Strategy contract requires object/timeframe objects')
    identity = plan['identity']
    if not isinstance(identity, dict) or set(identity) != {'broker', 'assetClass', 'tradingPair', 'symbols', 'candleTimeframe'}:
        return failure('plan', 'identity requires broker, assetClass, tradingPair, symbols, candleTimeframe')
    if (identity['broker'], identity['assetClass']) not in [('alpaca', 'stocks'), ('kraken', 'crypto')]:
        return failure('plan', 'identity must pair alpaca/stocks or kraken/crypto')
    if not isinstance(identity['tradingPair'], str) or not re.fullmatch(r'[A-Z0-9]+(?:-[A-Z0-9]+)?', identity['tradingPair']):
        return failure('plan', 'tradingPair must be a canonical ticker or pair')
    if identity['symbols'] != [identity['tradingPair']]:
        return failure('plan', 'Current replay accepts one symbol per dataset; symbols must match tradingPair')
    if identity['candleTimeframe'] not in ('5sec', '1m', '5m', '15m', '30m', '1h', '4h', '1d'):
        return failure('plan', 'Unsupported candleTimeframe')
    if 'feeProfile' not in plan:
        plan['feeProfile'] = settings['feeProfiles'].get('defaultProfile')
    if not isinstance(plan['feeProfile'], str):
        return failure('plan', 'feeProfile must name an existing profile')
    fee = settings['feeProfiles']['definitions'].get(plan['feeProfile'])
    if not isinstance(fee, dict) or not isinstance(fee.get('assetClasses'), list) or identity['assetClass'] not in fee['assetClasses']:
        return failure('plan', 'feeProfile must explicitly cover the selected asset class')
    if competition or variants:
        return {'status': 'valid'}
    if not isinstance(plan['stopLoss'], dict) or set(plan['stopLoss']) != {'values', 'paths', 'unit'}:
        return failure('plan', 'stopLoss requires exactly values, paths, unit')
    if not isinstance(plan['stopLoss']['paths'], list) or any(not isinstance(p, str) for p in plan['stopLoss']['paths']):
        return failure('plan', 'stopLoss.paths must be an array of canonical paths')
    return {'status': 'valid'}


def validate_plan(plan, settings):
    checked = plan_inputs(plan, settings)
    if rejected(checked):
        return checked
    cells = expand_grid(plan)
    if rejected(cells):
        return cells
    for cell in cells:
        prepared = prepare_settings(settings, plan, cell)
        if rejected(prepared):
            return prepared
    return cells


def validate_candles(candles, identity):
    if not isinstance(identity, dict) or any(not isinstance(identity.get(k), str) for k in ('tradingPair', 'candleTimeframe')):
        return failure('candles', 'Candles require explicit symbol/timeframe identity')
    if not isinstance(candles, list) or not candles:
        return failure('candles', 'Historical data must be a nonempty OHLCV array')
    previous = None
    for index, candle in enumerate(candles):
        if not isinstance(candle, dict):
            return failure('candles', f'candle[{index}] must be an object')
        numbers = []
        for long, short in [('timestamp', 't'), ('open', 'o'), ('high', 'h'), ('low', 'l'), ('close', 'c'), ('volume', 'v')]:
            value = candle.get(long, candle.get(short))
            if not finite(value):
                return failure('candles', f'candle[{index}].{long} must be finite')
            numbers.append(value)
        stamp, opening, high, low, close, volume = numbers
        # Accept seconds or milliseconds, as the canonical OHLC normalizer does.
        normalized = stamp * 1000 if stamp < 1e12 else stamp
        if normalized <= 0 or (previous is not None and normalized <= previous):
            return failure('candles', f'candle[{index}] timestamps must be unique and increasing')
        previous = normalized

        if low <= 0 or high < max(opening, close, low) or low > min(opening, close) or volume < 0:
            return failure('candles', f'candle[{index}] has invalid OHLCV geometry')
        for key, expected in [('symbol', identity['tradingPair']), ('timeframe', identity['candleTimeframe'])]:
            if key in candle and candle[key] != expected:
                return failure('candles', f'candle[{index}].{key} conflicts with identity')
        if candle.get('complete') is False or candle.get('isClosed') is False:
            return failure('candles', f'candle[{index}] is not completed')
    return candles


def require_isolation():
    marker = read_json(Path('/run/ogz-helper-isolation.json'), 'isolation')
    if rejected(marker):
        return marker
    if not isinstance(marker, dict) or marker.get('projectRoot') != str(ROOT) or not isinstance(marker.get('hostNamespaces'), dict) or set(marker['hostNamespaces']) != {'mnt', 'net', 'pid'}:
        return failure('isolation', 'Cell execution requires scripts/test-isolated.py namespaces')
    try:
        shared = any(
            os.readlink(f'/proc/self/ns/{key}') == value
            for key, value in marker['hostNamespaces'].items())
    except OSError as error:
        return failure('isolation', 'Cannot read namespace identity', error)
    if shared:
        return failure('isolation', 'Cell execution requires scripts/test-isolated.py namespaces')
    return {'status': 'isolated'}


def read_json(path, stage):
    try:
        text = path.read_text()
    except (OSError, UnicodeError) as error:
        return failure(stage, 'Cannot read JSON input', error)
    return parse_json(text, stage)


def parse_json(text, stage):
    constants = []
    def invalid_constant(token):
        constants.append(token)
        return token
    try:
        value = json.loads(text, parse_constant=invalid_constant)
    except (ValueError, UnicodeError, RecursionError) as error:
        return failure(stage, 'Malformed JSON input', error)
    pending = [value]
    while pending:
        item = pending.pop()
        if isinstance(item, float) and not math.isfinite(item):
            return failure(stage, 'Nonfinite JSON numbers are unusable')
        if isinstance(item, dict):
            pending.extend(item.values())
        elif isinstance(item, list):
            pending.extend(item)
    if constants:
        return failure(stage, 'Nonfinite JSON numbers are unusable')
    return value


def diagnostic(result):
    print('MATRIX_FAILURE ' + json.dumps(result, allow_nan=False), file=sys.stderr, flush=True)


def consumer_evidence(report, plan, cell, resolved=None, decisions=None):
    """Read persisted trade policy facts; no trades is no policy evidence."""
    if not isinstance(report, dict) or not isinstance(report.get('trades'), list):
        return failure('report', 'Report requires an explicit trades array')
    trades = report['trades']
    for trade in trades:
        if not isinstance(trade, dict) or not isinstance(trade.get('strategyName'), str) or not isinstance(trade.get('frozenExitPolicy'), dict) or not isinstance(trade['frozenExitPolicy'].get('contract'), dict):
            return failure('report', 'Trade requires strategyName and frozen contract')
    evidence = {'status': 'observed' if trades else 'no_trade_policy_evidence',
                'observedTrades': len(trades), 'mismatches': [], 'strategies': {}}
    resolved = resolved or {}
    evidence['stopChecks'] = []
    if plan.get('mode') == 'strategy_entries':
        path = f"strategies.{cell['strategy']}.entryConfirmation"
        policy = resolved.get(path)
        evidence['entryVariant'] = entry = {'strategy': cell['strategy'], 'name': cell['variant'],
            'requested': cell['changes'], 'resolvedPolicy': policy, 'proposals': [], 'tradeChecks': [],
            'limits': ['A proposal is not a fill. Confirmation multipliers precede existing account caps and quantity rounding; score changes also affect confidence sizing and exits.']}
        for field, value in cell['changes'].items():
            observed = policy.get(field) if isinstance(policy, dict) else None
            if observed != value:
                evidence['mismatches'].append({'field': path + '.' + field, 'requested': value, 'observed': observed})
        if not isinstance(decisions, dict) or decisions.get('status') != 'complete':
            return failure('entry_receipt', 'Entry variants require complete production decision evidence')
        for row in decisions['rows']:
            if row['source'] != 'trading_loop':
                continue
            for candidate in row['strategySignals'] + row['orchestratorDecision']['filteredStrategies']:
                attribution = candidate.get('decisionAttribution') or {}
                confirmation = attribution.get('entryConfirmation')
                if confirmation is None:
                    continue  # Earlier producer rejection can precede the confirmation check.
                entry['proposals'].append({'traceId': row.get('traceId'), 'candleTimestamp': row['candleTimestamp'],
                    'timeframe': row['timeframe'], 'strategy': candidate.get('name'),
                    'confirmation': confirmation, 'selection': attribution.get('selection'),
                    'rejectedBy': candidate.get('rejectedBy'), 'rejectReason': candidate.get('rejectReason'),
                    'decision': row['decision'], 'skipReason': row.get('skipReason')})
                if (candidate.get('name') != cell['strategy'] or not isinstance(confirmation, dict)
                        or confirmation.get('owner') != cell['strategy'] or confirmation.get('policy') != policy):
                    evidence['mismatches'].append({'traceId': row.get('traceId'), 'field': 'candidate_entry_confirmation_owner_or_policy'})
        for trade in trades:
            attribution = trade.get('winnerDecisionAttribution') or {}
            confirmation = attribution.get('entryConfirmation')
            matches = (isinstance(confirmation, dict) and confirmation.get('policy') == policy
                and confirmation.get('owner') == cell['strategy'] and confirmation.get('eligible') is True
                and trade['strategyName'] == cell['strategy']
                and trade['frozenExitPolicy'].get('strategyName') == cell['strategy'])
            check = {'tradeId': trade.get('tradeId'), 'confirmation': confirmation,
                'entryOrderQuantity': trade.get('entryOrderQuantity'), 'quantityUnit': trade.get('entryOrderQuantityUnit'),
                'status': 'matches' if matches else 'mismatch'}
            entry['tradeChecks'].append(check)
            if not matches:
                evidence['mismatches'].append(check)
        entry['observedProposals'] = len(entry['proposals'])
        entry['eligibleProposals'] = sum(row['confirmation'].get('eligible') is True
                                          for row in entry['proposals'] if isinstance(row['confirmation'], dict))
        return evidence
    if plan.get('mode') == 'strategy_exits':
        evidence['exitVariant'] = {'strategy': cell['strategy'], 'name': cell['variant'],
            'requested': cell['changes'], 'resolved': {}, 'policyChecks': [],
            'limits': ['Derived geometry and adapted profit tiers require behavior evidence; configuration agreement alone does not establish their effect.']}
        for field, value in cell['changes'].items():
            path = f"exitContracts.{cell['strategy']}.{field}"
            observed = resolved.get(path)
            evidence['exitVariant']['resolved'][field] = observed
            if path not in resolved or observed != value:
                evidence['mismatches'].append({'field': path, 'requested': value, 'observed': observed})
        for trade in trades:
            policy = trade['frozenExitPolicy']
            if trade['strategyName'] != cell['strategy'] or policy.get('strategyName') != cell['strategy']:
                evidence['mismatches'].append({'tradeId': trade.get('tradeId'), 'field': 'strategyName',
                    'requested': cell['strategy'], 'observed': [trade['strategyName'], policy.get('strategyName')]})
            for field, value in cell['changes'].items():
                parts = field.split('.')
                observed = policy if field.startswith('profitManagement.') else policy['contract']
                for part in parts:
                    observed = observed.get(part) if isinstance(observed, dict) else None
                tiers = policy.get('profitManagement', {}).get('tieredExit', {}).get('tiers', [])
                if field.startswith('profitManagement.tieredExit.profitTiers.'):
                    tier = next((tier for tier in tiers if tier.get('name') == parts[-1]), {})
                    observed = tier.get('baseTargetProfitMove')
                elif field in ('profitManagement.tieredExit.tier1ExitFraction', 'profitManagement.tieredExit.tier2ExitFraction', 'profitManagement.tieredExit.tier3ExitFraction'):
                    tier = next((tier for tier in tiers if tier.get('name') == parts[-1].replace('ExitFraction', '')), {})
                    observed = tier.get('exitFraction')
                check = {'tradeId': trade.get('tradeId'), 'policyHash': policy.get('policyHash'),
                    'field': field, 'requested': value, 'observed': observed}
                if field in ('stopLossPercent', 'takeProfitPercent'):
                    adjustment = resolved[f"exitContracts.{cell['strategy']}"]['profitManagement']['contractVolatilityAdjustment']
                    multiplier = adjustment['stopMultiplier' if field == 'stopLossPercent' else 'targetMultiplier']
                    if field == 'takeProfitPercent' and policy['contract']['tpMode'] == 'off':
                        check['status'] = 'inactive_target_mode_off'
                    elif finite(observed) and any(math.isclose(observed, expected, rel_tol=1e-12, abs_tol=1e-12) for expected in (value, value * multiplier)):
                        check['status'] = 'compatible_volatility_trigger_unverified'
                    else:
                        check['status'] = 'mismatch'
                elif observed is None and field not in policy['contract']:
                    check['status'] = 'derived_setting_effect_requires_behavior_evidence'
                else:
                    check['status'] = 'matches' if observed == value else 'mismatch'
                evidence['exitVariant']['policyChecks'].append(check)
                if check['status'] == 'mismatch':
                    evidence['mismatches'].append(check)
        evidence['policySemantics'] = 'One explicit strategy owner per variant; persisted contracts retain effective exits separately from requested settings'
        return evidence
    for trade in trades:
        strategy = trade.get('strategyName')
        contract = (trade.get('frozenExitPolicy') or {}).get('contract', {})
        observed = evidence['strategies'].setdefault(strategy, {'confidenceFloors': [], 'atrMinimums': [], 'stopDistances': []})
        for key, column in [('minConfidence', 'confidenceFloors'), ('atrMinPercent', 'atrMinimums'), ('stopLossPercent', 'stopDistances')]:
            value = contract.get(key)
            if value not in observed[column]:
                observed[column].append(value)
        if plan.get('mode') == 'competition':
            continue
        expected = {'minConfidence': cell['confidence'], 'atrMinPercent': cell['atrMinPercent']}
        for field in plan['stopLoss']['paths']:
            _, owner, key = field.split('.')
            if owner == strategy and key == 'stopLossPercent':
                base = resolved.get(field)
                effective = contract.get(key)
                adjustment = resolved.get(f'exitContracts.{owner}.profitManagement.contractVolatilityAdjustment')
                check = {'tradeId': trade.get('tradeId'), 'strategy': strategy,
                         'requestedBase': cell['stopLoss'], 'resolvedBase': base,
                         'effectiveObserved': effective,
                         'status': 'unverified_missing_resolved_adjustment'}
                evidence['stopChecks'].append(check)
                if field in resolved and base != cell['stopLoss']:
                    evidence['mismatches'].append({'tradeId': trade.get('tradeId'), 'strategy': strategy,
                        'field': field, 'requested': cell['stopLoss'], 'observed': base})
                # PolicyBuilder drops the contract adjustment and creation context.
                # ATR-at-entry / fill price and later policy volatility are not
                # necessarily the orchestrator's exact ATR/price trigger inputs.
                if (finite(base) and isinstance(adjustment, dict)
                        and finite(adjustment.get('threshold')) and finite(adjustment.get('stopMultiplier'))):
                    candidates = [base, base * adjustment['stopMultiplier']]
                    check.update(allowedEffective=candidates, adjustment=adjustment,
                                 status='compatible_trigger_unverified')
                    if not finite(effective) or not any(math.isclose(effective, v, rel_tol=1e-12, abs_tol=1e-12) for v in candidates):
                        check['status'] = 'mismatch'
                        evidence['mismatches'].append({'tradeId': trade.get('tradeId'), 'strategy': strategy,
                            'field': key, 'requested': cell['stopLoss'], 'allowedEffective': candidates, 'observed': effective})
                evidence['status'] = 'partially_verified'
        for key, value in expected.items():
            if contract.get(key) != value:
                evidence['mismatches'].append({'tradeId': trade.get('tradeId'), 'strategy': strategy,
                    'field': key, 'requested': value, 'observed': contract.get(key)})
    if plan.get('mode') == 'competition':
        evidence['policySemantics'] = 'Observed strategy-owned frozen contracts; no common parameter axes applied'
    elif plan['stopLoss']['unit'] != 'percent':
        evidence['stopVerification'] = 'Resolved owner and observed derived distances; geometry effect requires strategy-specific comparison'
    return evidence


def position_counts_match(report):
    """Reconcile completed-position count separately from preserved exit rows."""
    trades = report.get('trades')
    summary = report.get('summary')
    if not isinstance(trades, list) or not isinstance(summary, dict):
        return False
    if any(not isinstance(t, dict) or type(t.get('isPartialClose')) is not bool for t in trades):
        return False
    completed = sum(t['isPartialClose'] is False for t in trades)
    return (type(summary.get('totalTrades')) is int
            and summary['totalTrades'] == completed
            and ('totalExitEvents' not in summary or summary['totalExitEvents'] == len(trades)))


def reconcile_economics(report):
    """Compare recorded fills, allocated fees and account movement for each run."""
    errors, positions = [], {}
    totals = {'gross': 0.0, 'fees': 0.0, 'net': 0.0}
    for index, trade in enumerate(report['trades']):
        fields = ('entryPrice', 'exitPrice', 'closedOrderQuantity', 'entryOrderQuantity',
                  'rawPnlDollars', 'entryOrderFeeDollars', 'entryFeeDollars', 'exitFeeDollars', 'feesDollars', 'netPnlDollars')
        if (any(not finite(trade.get(key)) for key in fields) or trade.get('direction') not in ('long', 'short')
                or not isinstance(trade.get('tradeId'), str) or trade['entryOrderQuantity'] <= 0 or trade['closedOrderQuantity'] <= 0):
            errors.append({'row': index, 'reason': 'missing_finite_fill_economics'})
            continue
        gross = (trade['exitPrice'] - trade['entryPrice']) * trade['closedOrderQuantity'] * (1 if trade['direction'] == 'long' else -1)
        fees = trade['entryFeeDollars'] + trade['exitFeeDollars']
        allocated_entry_fee = trade['entryOrderFeeDollars'] * trade['closedOrderQuantity'] / trade['entryOrderQuantity']
        for field, expected in [('rawPnlDollars', gross), ('entryFeeDollars', allocated_entry_fee),
                                ('feesDollars', fees), ('netPnlDollars', gross - fees)]:
            if not math.isclose(trade[field], expected, rel_tol=1e-9, abs_tol=1e-7):
                errors.append({'row': index, 'field': field, 'expected': expected, 'recorded': trade[field]})
        totals['gross'] += gross
        totals['fees'] += fees
        totals['net'] += gross - fees
        position = positions.setdefault(trade['tradeId'], {'closed': 0, 'entered': trade['entryOrderQuantity'],
            'entryOrderFee': trade['entryOrderFeeDollars'], 'allocatedEntryFees': 0, 'finalExits': 0})
        position['closed'] += trade['closedOrderQuantity']
        position['allocatedEntryFees'] += trade['entryFeeDollars']
        position['finalExits'] += trade.get('isPartialClose') is False
        if position['entered'] != trade['entryOrderQuantity']:
            errors.append({'row': index, 'reason': 'position_entry_quantity_changed'})
        if position['entryOrderFee'] != trade['entryOrderFeeDollars']:
            errors.append({'row': index, 'reason': 'position_entry_fee_changed'})
    for trade_id, position in positions.items():
        if position['finalExits'] != 1 or not math.isclose(position['closed'], position['entered'], rel_tol=1e-9, abs_tol=1e-9):
            errors.append({'tradeId': trade_id, 'reason': 'closed_quantity_or_final_exit_mismatch', **position})
        if not math.isclose(position['allocatedEntryFees'], position['entryOrderFee'], rel_tol=1e-9, abs_tol=1e-7):
            errors.append({'tradeId': trade_id, 'reason': 'allocated_entry_fees_do_not_match_order'})
    summary = report['summary']
    for key, expected in [('totalPnL', totals['net']), ('netPnlDollars', totals['net']), ('totalFeesPaid', totals['fees'])]:
        if not finite(summary.get(key)) or not math.isclose(summary[key], expected, rel_tol=1e-9, abs_tol=1e-7):
            errors.append({'field': key, 'expected': expected, 'recorded': summary.get(key)})
    if (not finite(summary.get('initialBalance')) or not finite(summary.get('finalBalance'))
            or not math.isclose(summary['finalBalance'] - summary['initialBalance'], totals['net'], rel_tol=1e-9, abs_tol=1e-7)):
        errors.append({'reason': 'account_movement_does_not_match_net_fills'})
    account = report.get('executionAccount')
    if (not isinstance(account, dict) or account.get('owner') != 'StateManager'
            or account.get('initialBalance') != summary.get('initialBalance') or account.get('openPositions') != 0
            or not finite(account.get('realizedPnL'))
            or not math.isclose(account['realizedPnL'], totals['net'], rel_tol=1e-9, abs_tol=1e-7)):
        errors.append({'reason': 'execution_account_does_not_match_recorded_fills', 'executionAccount': account})
    return {'status': 'reconciled' if not errors else 'mismatch', 'exitRows': len(report['trades']),
             'completedPositions': len(positions), 'totals': totals, 'executionAccount': account, 'mismatches': errors}


def decision_evidence(report_root, report, active_strategies):
    """Retain the production decision writer's records, not reconstructed votes."""
    rows, sources = [], []
    try:
        paths = sorted((report_root / 'ledger').glob('autopsy_*.jsonl'))
        for path in paths:
            raw = path.read_bytes()
            sources.append({'file': path.name, 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw)})
            for line_number, line in enumerate(raw.splitlines(), 1):
                record = parse_json(line, 'decision_receipt')
                if rejected(record) or not isinstance(record, dict):
                    return failure('decision_receipt', f'Malformed decision at {path.name}:{line_number}')
                rows.append(record)
    except OSError as error:
        return failure('decision_receipt', 'Cannot read production decision receipts', error)
    expected = report['dataCoverage'].get('entryEvaluationCount')
    entries, seen = [], set()
    summary = {'records': len(rows), 'entryEvaluations': 0, 'exitOnlyRecords': 0,
               'selectedByStrategy': {}, 'skipReasons': {}, 'regimes': {}}
    for row in rows:
        if (row.get('_type') != 'decision_autopsy' or row.get('executionMode') != 'backtest'
                or row.get('configuration', {}).get('fingerprint') != report['configuration'].get('fingerprint')
                or not isinstance(row.get('orchestratorDecision'), dict)
                or not isinstance(row.get('strategySignals'), list)
                or not isinstance(row.get('decision'), dict)):
            return failure('decision_receipt', 'Decision source, mode, configuration or structure does not match replay')
        if row.get('source') == 'trading_loop':
            key = (row.get('symbol'), row.get('timeframe'), row.get('candleTimestamp'))
            if any(value is None for value in key) or key in seen:
                return failure('decision_receipt', 'Entry decision identity is missing or duplicated')
            seen.add(key)
            entries.append(row)
            winner = row['orchestratorDecision'].get('winnerStrategy')
            if winner is not None:
                if winner not in active_strategies:
                    return failure('decision_receipt', 'Winner is not an active strategy in this run')
                summary['selectedByStrategy'][winner] = summary['selectedByStrategy'].get(winner, 0) + 1
            reason = row.get('skipReason')
            if reason is not None:
                summary['skipReasons'][reason] = summary['skipReasons'].get(reason, 0) + 1
            regime = row.get('regime')
            label = json.dumps(regime.get('currentRegime') if isinstance(regime, dict) else None)
            summary['regimes'][label] = summary['regimes'].get(label, 0) + 1
        elif row.get('source') == 'exit_only':
            summary['exitOnlyRecords'] += 1
        else:
            return failure('decision_receipt', 'Unrecognized production decision source')
    summary['entryEvaluations'] = len(entries)
    if type(expected) is not int or len(entries) != expected:
        return {**failure('decision_receipt', 'Production decision records do not cover every replay entry evaluation'),
                'expected': expected, 'observed': len(entries), 'sourceFiles': sources}
    return {'status': 'complete', 'source': 'TradingLoop -> DecisionAutopsyLogger',
            'semantics': 'Decision intent before execution; selection/execute status is not proof of a fill. Actual fills are report.trades.',
            'sourceFiles': sources, 'summary': summary, 'rows': rows}


def strategy_regime_performance(report):
    """Group actual completed positions; partial exits are not separate trades."""
    positions, groups = {}, {}
    for row in report['trades']:
        key = (row['strategyName'], row.get('regimeAtEntry'), row.get('timeframe'))
        if any(value is not None and not isinstance(value, str) for value in key):
            return failure('regime_receipt', 'Trade strategy, regime and timeframe must be text or explicitly absent')
        position = positions.setdefault(row['tradeId'], {'key': key, 'gross': 0.0, 'fees': 0.0, 'net': 0.0})
        if position['key'] != key:
            return failure('regime_receipt', 'Entry strategy/regime/timeframe changed between position exit rows')
        for field, source in [('gross', 'rawPnlDollars'), ('fees', 'feesDollars'), ('net', 'netPnlDollars')]:
            position[field] += row[source]
    for position in positions.values():
        key = position['key']
        group = groups.setdefault(key, {'strategy': key[0], 'regimeAtEntry': key[1], 'timeframe': key[2],
            'completedPositions': 0, 'wins': 0, 'losses': 0, 'breakeven': 0,
            'grossPnl': 0.0, 'fees': 0.0, 'netPnl': 0.0})
        group['completedPositions'] += 1
        group['wins' if position['net'] > 0 else 'losses' if position['net'] < 0 else 'breakeven'] += 1
        for field, source in [('grossPnl', 'gross'), ('fees', 'fees'), ('netPnl', 'net')]:
            group[field] += position[source]
    for group in groups.values():
        group['averageNetPnl'] = group['netPnl'] / group['completedPositions']
        group['winRate'] = group['wins'] / group['completedPositions']
    return {'basis': 'Actual completed selected trades; unselected candidates have no simulated outcome in this run',
            'regimeSource': 'BacktestRecorder.regimeAtEntry; null stays unrecorded',
            'groups': sorted(groups.values(), key=lambda group: json.dumps([group['strategy'], group['regimeAtEntry'], group['timeframe']]))}


def run_cell(payload):
    """Execute the real bot in the disposable source tree, never on the host."""
    isolation = require_isolation()
    if rejected(isolation):
        return isolation
    if not isinstance(payload, dict) or not {'plan', 'cell'} <= payload.keys() or ('candles' in payload) == ('streams' in payload):
        return failure('worker_input', 'Worker requires plan, cell and exactly one of candles/streams')
    plan, cell = payload['plan'], payload['cell']
    settings_path = ROOT / 'config/settings.json'
    original = read_json(settings_path, 'settings_input')
    if rejected(original):
        return original
    cells = validate_plan(plan, original)
    if rejected(cells):
        return cells
    if cell not in cells:
        return failure('worker_input', 'Cell must be an exact member of the validated grid')
    native_streams = payload.get('streams')
    if native_streams is None:
        checked = validate_candles(payload['candles'], plan['identity'])
        if rejected(checked):
            return checked
        expected_candles = len(payload['candles'])
    else:
        if not isinstance(native_streams, list) or not native_streams:
            return failure('worker_input', 'Native streams must be nonempty')
        expected_candles = 0
        for stream in native_streams:
            if not isinstance(stream, dict) or not {'symbol', 'timeframe', 'provider', 'candles', 'metadata'} <= stream.keys():
                return failure('worker_input', 'Native stream requires identity, candles and metadata')
            checked = validate_candles(stream['candles'], {
                'tradingPair': stream['symbol'], 'candleTimeframe': stream['timeframe']})
            if rejected(checked):
                return checked
            expected_candles += len(stream['candles'])
    prepared = prepare_settings(original, plan, cell)
    if rejected(prepared):
        return prepared
    settings, receipt = prepared
    receipt['settingsSha256'] = hashlib.sha256(json.dumps(settings, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
    llm_key = settings['trai']['llm']['apiKeyEnv']
    if not isinstance(llm_key, str) or not re.fullmatch(r'[A-Z][A-Z0-9_]*', llm_key):
        return failure('configuration', 'Invalid configured LLM credential variable name')
    saved = write_json(settings_path, settings)
    if rejected(saved):
        return saved
    identity = plan['identity']
    try:
        work = Path(tempfile.mkdtemp(prefix='matrix-cell-'))
    except OSError as error:
        return failure('worker_storage', 'Cannot create cell workspace', error)
    data = work / f"{identity['tradingPair'].lower()}-{identity['candleTimeframe']}.json"
    if native_streams is None:
        saved = write_json(data, payload['candles'])
        if rejected(saved):
            return saved
        data_descriptor = {'candleFile': str(data)}
    else:
        declared = []
        for index, stream in enumerate(native_streams):
            data = work / f'native-{index}.json'
            saved = write_json(data, {'metadata': stream['metadata'], 'candles': stream['candles']})
            if rejected(saved):
                return saved
            declared.append({'candleFile': str(data), **{k: stream[k] for k in
                ('symbol', 'timeframe', 'provider', 'feed', 'adjustment', 'sessionProfile') if k in stream}})
        data_descriptor = {'streams': declared}
    if 'evaluationWindow' in payload:
        data_descriptor['evaluationWindow'] = payload['evaluationWindow']
    descriptor = {'schemaVersion': 1, 'launchProfile': 'matrix-replay',
        'identity': identity, 'data': data_descriptor,
        'report': {'tag': cell['id'], 'outputDir': str(work / 'reports')},
        'state': {'stateFile': str(work / 'state/state.json'), 'dataDir': str(work / 'state'), 'freshStart': True},
        'services': {'dashboard': False, 'notifications': False, 'sentry': False, 'webhookOrders': False},
        'feeProfile': plan['feeProfile'], 'overrides': {}}
    descriptor_path = work / 'run.json'
    saved = write_json(descriptor_path, descriptor)
    if rejected(saved):
        return saved
    # Inert constructor inputs, not credentials: the namespace has no network,
    # no host environment and no operator .env. No broker/model response is mocked.
    env_file = work / 'offline.env'
    key_names = ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET']
    key_names.append(llm_key)
    try:
        env_file.write_text(''.join(f'{k}=offline-unusable-no-network\n' for k in key_names))
    except OSError as error:
        return failure('worker_storage', 'Cannot write offline constructor inputs', error)
    environment = dict(os.environ, BACKTEST_RUN_DESCRIPTOR_PATH=str(descriptor_path),
                       DOTENV_CONFIG_PATH=str(env_file))
    receipt['credentialInputs'] = 'inert offline constructor tokens; no real credentials or service responses'
    config_script = """
const loader = require('./foundation/ConfigLoader');
const s = loader.load({silent: true});
const paths = JSON.parse(process.argv[1]);
const resolved = Object.fromEntries(paths.map(p => [p, p.split('.').reduce((v, k) => v?.[k], s.config)]));
// Ask the same native registration/filter owner the replay uses; do not keep
// a second strategy-to-toggle table or turn disabled strategies on for a sweep.
const {StrategyOrchestrator} = require('./core/StrategyOrchestrator');
const {CandleAggregator} = require('./core/CandleAggregator');
const candleIntervals = new CandleAggregator();
const baseTimeframe = [...s.config.orchestrator.mtfTimeframes].sort(
  (a, b) => candleIntervals.getIntervalMs(a) - candleIntervals.getIntervalMs(b))[0];
const orchestrator = new StrategyOrchestrator({mtfBaseTimeframe: baseTimeframe});
const requested = s.config.strategies.soloFilter;
const active = orchestrator.strategies.map(strategy => strategy.name);
const registered = orchestrator.registeredStrategies.map(strategy => strategy.name);
const inactive = requested.filter(name => !active.includes(name));
console.log(JSON.stringify({resolved, fingerprint: s.fingerprint, fees: s.config.fees,
  warnings: s.warnings, strategySelection: {requested, active, inactive, registered,
    disabled: registered.filter(name => !active.includes(name))},
  entryInputs: requested.map(name => loader.getStrategyEntryInput(name))}));
"""
    competition = plan.get('mode') == 'competition'
    exit_variants = plan.get('mode') == 'strategy_exits'
    entry_variants = plan.get('mode') == 'strategy_entries'
    tracked_paths = ['confidence.minTradeConfidence', 'filters.atrEnabled', 'filters.atrMinPercent',
                     'strategyBehavior.emaCrossover', 'trai.enabled', 'features.enableLearning']
    if competition:
        tracked_paths += ['strategies', 'exitContracts', 'regimeBoosts', 'strategyBehavior',
                          'orchestrator', 'entryLogic', 'features', 'internals.decisionRecords.autopsyEnabled']
    elif exit_variants:
        tracked_paths += ['strategies', f"exitContracts.{cell['strategy']}"]
        tracked_paths += [f"exitContracts.{cell['strategy']}.{field}" for field in cell['changes']]
    elif entry_variants:
        tracked_paths += [f"strategies.{cell['strategy']}.entryConfirmation",
                          f"exitContracts.{cell['strategy']}", 'internals.decisionRecords.autopsyEnabled']
    else:
        tracked_paths += plan['stopLoss']['paths']
        tracked_paths += [f'exitContracts.{s}.{k}' for s in plan['strategies'] for k in ('minConfidence', 'atrMinPercent')]
        tracked_paths += [f'exitContracts.{s}.profitManagement.contractVolatilityAdjustment' for s in plan['strategies']]
    try:
        probe = subprocess.run(['node', '-e', config_script, json.dumps(tracked_paths)], cwd=ROOT,
                               env=environment, text=True, capture_output=True)
    except (OSError, UnicodeError) as error:
        return failure('configuration_probe', 'Cannot execute configuration probe', error)
    outcome = {'cell': cell, 'policy': receipt, 'status': 'failed', 'report': None}
    if probe.returncode:
        outcome['failure'] = 'configuration_resolution_failed'
        outcome['log'] = probe.stdout + probe.stderr
        return outcome
    lines = probe.stdout.strip().splitlines()
    resolved = parse_json(lines[-1] if lines else '', 'configuration_report')
    if rejected(resolved):
        return resolved
    if not isinstance(resolved, dict) or not isinstance(resolved.get('resolved'), dict) or not isinstance(resolved.get('fingerprint'), str) or not isinstance(resolved.get('strategySelection'), dict):
        return failure('configuration_report', 'Probe requires resolved values, fingerprint and strategy selection')
    selection = resolved['strategySelection']
    requested = selected_strategies(plan, cell)
    if any(not isinstance(selection.get(k), list) or any(not isinstance(v, str) for v in selection[k]) for k in ('requested', 'active', 'inactive')) or selection['requested'] != requested or selection['inactive'] != [s for s in requested if s not in selection['active']]:
        return failure('configuration_report', 'Probe strategy selection is inconsistent')
    outcome.update(resolved)
    if resolved['strategySelection']['inactive']:
        outcome['failure'] = 'inactive_strategy_selection'
        outcome['log'] = probe.stdout + probe.stderr
        return outcome
    if competition and (not selection['active'] or resolved['resolved'].get('internals.decisionRecords.autopsyEnabled') is not True):
        return {**outcome, **failure('competition_configuration', 'Competition requires enabled strategies and the existing decision recorder enabled')}
    if entry_variants:
        inputs = resolved.get('entryInputs')
        path = f"strategies.{cell['strategy']}.entryConfirmation"
        expected_policy = receipt['entryVariant']['policy']
        if (not isinstance(inputs, list) or len(inputs) != 1 or inputs[0].get('path') != path
                or inputs[0].get('issues') != [] or inputs[0].get('policy') != expected_policy
                or resolved['resolved'].get(path) != expected_policy
                or resolved['resolved'].get('internals.decisionRecords.autopsyEnabled') is not True):
            return {**outcome, **failure('entry_configuration', 'Entry variant must resolve unchanged through its canonical owner with valid policy and decision recording enabled')}
    try:
        with (work / 'runner.log').open('w+') as log:
            process = subprocess.run(['node', 'run-empire-v2.js'], cwd=ROOT, env=environment,
                                     stdout=log, stderr=subprocess.STDOUT)
            log.seek(0)
            outcome['log'] = log.read()
    except (OSError, UnicodeError) as error:
        return {**outcome, **failure('runner_execution', 'Cannot execute/read runner', error)}
    outcome['runnerExitCode'] = process.returncode
    reports = list((work / 'reports').rglob('report-*.json'))
    if len(reports) != 1:
        outcome['failure'] = f'expected_one_structured_report_found_{len(reports)}'
        return outcome
    try:
        raw = reports[0].read_bytes()
    except OSError as error:
        return {**outcome, **failure('report_read', 'Cannot read runner report', error)}
    report = parse_json(raw, 'report')
    if rejected(report):
        return {**outcome, **report}
    if not isinstance(report, dict) or any(not isinstance(report.get(k), dict) for k in ('summary', 'dataCoverage', 'configuration')) or not isinstance(report.get('windowEndPositions'), list):
        return {**outcome, **failure('report', 'Report requires summary, coverage, configuration and windowEndPositions')}
    outcome['report'] = report
    outcome['reportSha256'] = hashlib.sha256(raw).hexdigest()
    if competition or entry_variants:
        outcome['decisionEvidence'] = decision_evidence(work / 'reports', report, selection['active'])
        if rejected(outcome['decisionEvidence']):
            outcome['failure'] = 'production_decisions_incomplete'
            return outcome
    outcome['consumerEvidence'] = consumer_evidence(report, plan, cell, resolved['resolved'], outcome.get('decisionEvidence'))
    if rejected(outcome['consumerEvidence']):
        return {**outcome, **outcome['consumerEvidence']}
    summary, coverage = report.get('summary', {}), report.get('dataCoverage', {})
    outcome['accounting'] = reconcile_economics(report)
    window_matches = True
    if 'evaluationWindow' in payload:
        expected_window = payload['evaluationWindow']
        actual_window = coverage.get('evaluationWindow')
        window_matches = isinstance(actual_window, dict) and all(
            actual_window.get(key) == value for key, value in expected_window.items())
        for trade in report['trades']:
            for key in ('entryTime', 'exitTime'):
                try:
                    stamp = datetime.fromisoformat(trade[key].replace('Z', '+00:00'))
                    window_matches = window_matches and stamp.tzinfo is not None and (
                        expected_window['startTimeMs'] <= stamp.timestamp() * 1000 < expected_window['endTimeMs'])
                except (KeyError, TypeError, ValueError, AttributeError):
                    window_matches = False
    if process.returncode != 0 or summary.get('executionComplete') is not True or coverage.get('complete') is not True:
        outcome['failure'] = 'runner_incomplete'
    elif report.get('configuration', {}).get('fingerprint') != resolved['fingerprint']:
        outcome['failure'] = 'runner_configuration_identity_mismatch'
    elif coverage.get('candlesProcessed') != expected_candles or not position_counts_match(report):
        outcome['failure'] = 'report_count_mismatch'
    elif outcome['consumerEvidence']['mismatches']:
        outcome['failure'] = 'requested_parameters_differ_from_observed_trade_policy'
    elif outcome['accounting']['status'] != 'reconciled':
        outcome['failure'] = 'recorded_economics_do_not_reconcile'
    elif not window_matches:
        outcome['failure'] = 'evaluation_window_or_trade_timestamp_mismatch'
    else:
        if competition:
            outcome['strategyRegimePerformance'] = strategy_regime_performance(report)
            if rejected(outcome['strategyRegimePerformance']):
                outcome['failure'] = 'competition_regime_performance_incomplete'
                return outcome
        outcome['status'] = 'complete' if report['trades'] else 'no_trades'
    return outcome


def source_manifest():
    """Use the launcher's eligibility owner, with deterministic file loading."""
    import runpy
    try:
        module = runpy.run_path(str(ROOT / 'scripts/test-isolated.py'))
        tracked = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT, stderr=subprocess.PIPE).decode().split('\0')
        return {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()
                for name in sorted(set(tracked)) if name and module['eligible'](Path(name))
                and (ROOT / name).is_file() and not (ROOT / name).is_symlink()}
    except (OSError, UnicodeError, subprocess.SubprocessError) as error:
        return failure('source_manifest', 'Cannot fingerprint source snapshot', error)


def write_json(path, value):
    temporary = path.with_suffix(path.suffix + '.tmp')
    try:
        temporary.write_text(json.dumps(value, indent=2, allow_nan=False) + '\n')
        os.replace(temporary, path)
    except (OSError, ValueError, TypeError, UnicodeError) as error:
        result = failure('publication', 'Cannot publish JSON artifact', error)
        diagnostic(result)
        return result
    return {'status': 'published'}


def dispatch_cell(payload, output, expected_candles):
    cell = payload['cell']
    command = ['python3', 'scripts/test-isolated.py', '--', 'python3', 'tools/backtest-matrix.py', '--cell']
    try:
        process = subprocess.run(command, cwd=ROOT, input=json.dumps(payload), text=True,
                                 capture_output=True, env={'PATH': os.environ.get('PATH', '/usr/bin:/bin'),
                                                          'TMPDIR': os.environ.get('TMPDIR', str(output))})
    except (OSError, UnicodeError) as error:
        return {'cell': cell, **failure('worker_execution', 'Cannot execute isolated worker', error)}
    messages = [line[len(RESULT_PREFIX):] for line in process.stdout.splitlines() if line.startswith(RESULT_PREFIX)]
    if len(messages) == 1:
        result = parse_json(messages[0], 'worker_report')
        if not isinstance(result, dict) or result.get('status') not in ('failed', 'complete', 'no_trades'):
            result = failure('worker_report', 'Worker receipt requires an explicit outcome')
        elif result.get('report') is not None and (not isinstance(result['report'], dict) or not isinstance(result['report'].get('summary'), dict) or not isinstance(result['report'].get('windowEndPositions'), list)):
            result = failure('worker_report', 'Worker receipt has an unusable report')
        elif not rejected(result) and (result.get('cell') != cell or result.get('report') is None):
            result = failure('worker_report', 'Worker receipt does not match cell/report structure')
        elif not rejected(result):
            # Reconcile external success with the native run_cell contract.
            # This is receipt admission, not another trading-policy gate.
            report = result['report']
            summary = report['summary']
            coverage = report.get('dataCoverage')
            configuration = report.get('configuration')
            trades = report.get('trades')
            if not isinstance(trades, list) or any(not isinstance(t, dict) or not isinstance(t.get('strategyName'), str) or not isinstance(t.get('frozenExitPolicy'), dict) or not isinstance(t['frozenExitPolicy'].get('contract'), dict) for t in trades) or not isinstance(coverage, dict) or not isinstance(configuration, dict):
                result = failure('worker_report', 'Success requires trades, coverage and configuration')
            elif type(result.get('runnerExitCode')) is not int or result['runnerExitCode'] != 0 or summary.get('executionComplete') is not True or coverage.get('complete') is not True:
                result = failure('worker_report', 'Success requires completed runner execution and coverage')
            elif not isinstance(result.get('fingerprint'), str) or not result['fingerprint'] or configuration.get('fingerprint') != result['fingerprint']:
                result = failure('worker_report', 'Success configuration fingerprints must match')
            elif not position_counts_match(report) or type(coverage.get('candlesProcessed')) is not int or coverage['candlesProcessed'] != expected_candles:
                result = failure('worker_report', 'Success report counts do not reconcile')
            elif result['status'] != ('complete' if trades else 'no_trades'):
                result = failure('worker_report', 'Success status conflicts with trade count')
    else:
        result = {'status': 'failed', 'failure': 'sandbox_no_unique_receipt', 'report': None, 'log': process.stdout}
    result['cell'] = cell
    result['sandboxExitCode'] = process.returncode
    if process.returncode != 0:
        result['status'] = 'failed'
        result.setdefault('failure', 'sandbox_nonzero_exit')
    decision_receipt = result.get('decisionEvidence')
    if isinstance(decision_receipt, dict) and 'rows' in decision_receipt:
        rows = decision_receipt.pop('rows')
        receipt_path = output / f"{cell['id']}-decisions.jsonl"
        try:
            body = ''.join(json.dumps(row, allow_nan=False) + '\n' for row in rows).encode()
            receipt_path.write_bytes(body)
            decision_receipt['artifact'] = {'file': receipt_path.name,
                'sha256': hashlib.sha256(body).hexdigest(), 'records': len(rows)}
        except (OSError, UnicodeError, ValueError, TypeError) as error:
            result['status'] = 'failed'
            result['failure'] = 'decision_publication_failed'
            decision_receipt['artifact'] = None
            decision_receipt['publicationError'] = failure('publication', 'Cannot publish decision timeline', error)
    log = result.pop('log', '')
    if not isinstance(log, str):
        result = {'cell': cell, **failure('worker_report', 'Worker log must be text')}
        log = ''
    try:
        (output / f"{cell['id']}.log").write_text(log + '\n' + process.stderr)
    except (OSError, UnicodeError) as error:
        result = {'cell': cell, **failure('publication', 'Cannot publish worker log', error)}
    return result


def execute_matrix(plan, candles, output, workers=1):
    from concurrent.futures import ThreadPoolExecutor, as_completed
    settings = read_json(ROOT / 'config/settings.json', 'settings_input')
    if rejected(settings):
        return settings
    cells = validate_plan(plan, settings)
    if rejected(cells):
        return cells
    checked = validate_candles(candles, plan['identity'])
    if rejected(checked):
        return checked
    if not isinstance(workers, int) or isinstance(workers, bool) or workers < 1:
        return failure('plan', 'workers must be positive')
    manifest = source_manifest()
    if rejected(manifest):
        return manifest
    for required in ['tools/backtest-matrix.py', 'scripts/test-isolated.py']:
        if required not in manifest:
            return failure('source_manifest', f'{required} must be tracked so the isolation launcher includes it')
    try:
        output.mkdir(parents=True, exist_ok=False)
    except OSError as error:
        return failure('publication', 'Output requires a new writable directory', error)
    for name, value in [('plan.json', plan), ('sources.json', manifest)]:
        saved = write_json(output / name, value)
        if rejected(saved):
            return saved
    data_hash = hashlib.sha256(json.dumps(candles, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
    aggregate = {'schemaVersion': 1, 'status': 'running', 'publicationFailures': [], 'plan': plan, 'dataSha256': data_hash,
        'sourceManifestSha256': hashlib.sha256(json.dumps(manifest, sort_keys=True).encode()).hexdigest(),
        'expectedCells': len(cells), 'finishedCells': 0, 'failedCells': 0, 'results': [],
        'limitations': ['Single-symbol, single-native-timeframe OHLC replay; absent MTF inputs remain unavailable.',
            'No tick tape: live intrabar order, latency and broker fills are not reproduced.',
            'Fresh isolated learned/account state, not the deployed learned banks.',
            'External TrAI model service unavailable offline; local code stays configured.',
            'Window-end exits use the production executor and are included in trade P&L; their diagnostic rows must not be counted again.']}
    saved = write_json(output / 'matrix.json', aggregate)
    if rejected(saved):
        return saved


    with ThreadPoolExecutor(max_workers=workers) as executor:
        futures = {executor.submit(dispatch_cell, {'plan': plan, 'cell': cell,
            'candles': candles, 'sources': manifest}, output, len(candles)): cell for cell in cells}
        for future in as_completed(futures):
            cell = futures[future]
            try:
                result = future.result()
            except Exception as error:
                result = {'cell': cell, **failure('worker_execution', 'Worker future failed unexpectedly', error)}
            if rejected(result):
                diagnostic({k: v for k, v in result.items() if k not in ('report', 'log')})
            saved = write_json(output / f"{cell['id']}.json", result)
            published = not rejected(saved)
            if not published:
                result = {'cell': cell, **saved}
                aggregate['publicationFailures'].append({'cell': cell, **saved})
            report = result.get('report') or {}
            row = {'cell': cell, 'status': result['status'], 'failure': result.get('failure'),
                   'receipt': f"{cell['id']}.json" if published else None, 'summary': report.get('summary'),
                   'windowEndPositions': len(report['windowEndPositions']) if isinstance(report.get('windowEndPositions'), list) else None,
                   'consumerEvidence': result.get('consumerEvidence')}
            aggregate['results'].append(row)
            order = {c['id']: i for i, c in enumerate(cells)}
            aggregate['results'].sort(key=lambda r: order[r['cell']['id']])
            aggregate['finishedCells'] += 1
            aggregate['failedCells'] += result['status'] == 'failed'
            saved = write_json(output / 'matrix.json', aggregate)
            if rejected(saved):
                aggregate['publicationFailures'].append(saved)
            print(f"{aggregate['finishedCells']}/{len(cells)} {cell['id']} {result['status']} {result.get('failure') or ''}", flush=True)
    cell_fields = (['id', 'strategy', 'variant', 'changes'] if plan.get('mode') in ('strategy_exits', 'strategy_entries')
        else ['id', 'mode'] if plan.get('mode') == 'competition'
        else ['id', 'confidence', 'atrMinPercent', 'stopLoss'])
    economics = ['totalTrades', 'totalPnL', 'totalFeesPaid', 'maxDrawdownPercent', 'winRate']
    fields = cell_fields + ['status'] + economics + ['windowEndPositions', 'failure']
    try:
        with (output / 'matrix.csv.tmp').open('w', newline='') as stream:
            writer = csv.DictWriter(stream, fieldnames=fields)
            writer.writeheader()
            for row in aggregate['results']:
                summary = row['summary'] or {}
                values = {key: (json.dumps(row['cell'][key], sort_keys=True) if key == 'changes' else row['cell'][key]) for key in cell_fields}
                writer.writerow({**values, 'status': row['status'],
                    **{k: summary.get(k) for k in economics},
                    'windowEndPositions': row['windowEndPositions'], 'failure': row['failure']})
        os.replace(output / 'matrix.csv.tmp', output / 'matrix.csv')
    except (OSError, UnicodeError, csv.Error) as error:
        result = failure('publication', 'Cannot publish comparison CSV', error)
        diagnostic(result)
        aggregate['publicationFailures'].append(result)
    aggregate['status'] = 'failed' if aggregate['failedCells'] or aggregate['publicationFailures'] else 'complete'
    saved = write_json(output / 'matrix.json', aggregate)
    if rejected(saved):
        aggregate['status'] = 'failed'
        aggregate['publicationFailures'].append(saved)
    return aggregate


def utc_date(value):
    """Experiment dates are explicit UTC calendar boundaries."""
    if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', value):
        return None
    try:
        return datetime.strptime(value, '%Y-%m-%d').replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def candle_interval(row, timeframe):
    """Read native availability for slicing; never manufacture an OHLC bar."""
    interval = re.fullmatch(r'(\d+)(sec|m|h|d)', timeframe)
    if interval is None:
        return failure('data', 'Unsupported native timeframe')
    duration = int(interval[1]) * {'sec': 1000, 'm': 60000, 'h': 3600000, 'd': 86400000}[interval[2]]
    starts = [row[key] for key in ('timestamp', 't') if key in row]
    if not starts or any(not finite(value) for value in starts):
        return failure('data', 'Native candle requires a finite timestamp/t')
    starts = [value * 1000 if value < 1e12 else value for value in starts]
    if any(value <= 0 or value > 8640000000000000 or value != int(value) for value in starts):
        return failure('data', 'Native timestamps require exact positive integer milliseconds')
    if len(set(starts)) != 1:
        return failure('data', 'Native candle timestamp aliases disagree')
    ends = []
    for key in ('etime', 'endTime', 'end'):
        if key not in row:
            continue
        value = row[key]
        if finite(value):
            ends.append(value * 1000 if value < 1e12 else value)
        elif isinstance(value, str):
            try:
                parsed = datetime.fromisoformat(value.replace('Z', '+00:00'))
                if parsed.tzinfo is None:
                    return failure('data', 'Native end timestamp needs an explicit timezone')
                ends.append(parsed.timestamp() * 1000)
            except ValueError:
                return failure('data', 'Native end timestamp is invalid')
        else:
            return failure('data', 'Native end timestamp is invalid')
    end = starts[0] + duration
    if ends and any(value != end for value in ends):
        return failure('data', 'Native interval end conflicts with timeframe/start')
    return starts[0], end


def prepare_gauntlet(spec, settings, internals):
    """Every declared strategy variant receives every chronological check."""
    required = {'schemaVersion', 'experiment', 'windows', 'baselineSymbols', 'crossTickers', 'warmupBars', 'streams'}
    if not isinstance(spec, dict) or set(spec) != required or spec['schemaVersion'] != 1:
        return failure('gauntlet', f'Gauntlet keys must be exactly {sorted(required)}; schemaVersion is 1')
    plan = spec['experiment']
    cells = validate_plan(plan, settings)
    if rejected(cells):
        return cells
    variants = plan.get('mode') in ('strategy_exits', 'strategy_entries')
    if not variants and (len(cells) != 1 or (plan.get('mode') != 'competition' and len(plan['strategies']) != 1)):
        return failure('gauntlet', 'Freeze one competition policy or one strategy/parameter choice before held-out evaluation')
    baseline, cross = spec['baselineSymbols'], spec['crossTickers']
    if (not isinstance(baseline, list) or not baseline or not isinstance(cross, list) or not cross
            or any(not isinstance(symbol, str) or not re.fullmatch(r'[A-Z0-9]+(?:-[A-Z0-9]+)?', symbol)
                   for symbol in baseline + cross) or len(set(baseline + cross)) != len(baseline + cross)
            or plan['identity']['tradingPair'] not in baseline):
        return failure('gauntlet', 'Use distinct canonical baselineSymbols/crossTickers; the experiment ticker must be a baseline symbol')
    if type(spec['warmupBars']) is not int or spec['warmupBars'] < 0:
        return failure('gauntlet', 'warmupBars must explicitly specify a nonnegative number of preceding bars per frame')
    windows = spec['windows']
    if not isinstance(windows, dict) or set(windows) != {'baseline', 'before', 'after'}:
        return failure('gauntlet', 'windows requires baseline, before and after')
    resolved = {}
    for name in ('baseline', 'before', 'after'):
        window = windows[name]
        if not isinstance(window, dict) or set(window) != {'start', 'end'}:
            return failure('gauntlet', f'{name} window requires start/end UTC dates')
        start, end = utc_date(window['start']), utc_date(window['end'])
        if start is None or end is None or start >= end or start.timestamp() <= 0:
            return failure('gauntlet', f'{name} window must contain increasing YYYY-MM-DD UTC dates')
        resolved[name] = {'startTimeMs': int(start.timestamp() * 1000), 'endTimeMs': int(end.timestamp() * 1000)}
    if (resolved['before']['endTimeMs'] != resolved['baseline']['startTimeMs']
            or resolved['baseline']['endTimeMs'] != resolved['after']['startTimeMs']):
        return failure('gauntlet', 'Before, baseline and after must be adjacent nonoverlapping windows')
    frames = settings['orchestrator']['mtfTimeframes']
    declarations = spec['streams']
    required_keys = {'candleFile', 'symbol', 'timeframe', 'provider'}
    optional_keys = {'feed', 'adjustment', 'sessionProfile'}
    if not isinstance(declarations, list) or not declarations:
        return failure('gauntlet', 'streams must explicitly identify native input files')
    stream_keys = []
    for stream in declarations:
        if (not isinstance(stream, dict) or not required_keys <= stream.keys()
                or not set(stream) <= required_keys | optional_keys
                or any(not isinstance(v, str) or not v.strip() for v in stream.values())
                or stream['provider'] != plan['identity']['broker']):
            return failure('gauntlet', 'Every stream needs a file/symbol/frame/native provider and optional provenance strings')
        stream_keys.append((stream['symbol'], stream['timeframe']))
    expected = {(symbol, frame) for symbol in baseline + cross for frame in frames}
    if len(set(stream_keys)) != len(stream_keys) or set(stream_keys) != expected:
        return failure('gauntlet', 'Native streams must exactly cover the selected tickers and configured observation frames; no aggregation or omitted frames')
    policies = {}
    for cell in cells:
        policy = prepare_settings(settings, plan, cell)
        if rejected(policy):
            return policy
        policies[cell['id']] = hashlib.sha256(json.dumps(policy[0], sort_keys=True, separators=(',', ':')).encode()).hexdigest()
    cases = []
    for phase in ('baseline', 'before', 'after', 'cross_ticker'):
        for window_name in (('baseline', 'before', 'after') if phase == 'cross_ticker' else (phase,)):
            for symbol in (cross if phase == 'cross_ticker' else baseline):
                for cell in cells:
                    case_id = f'{phase}-{window_name}-{symbol}'
                    if variants:
                        case_id += f"-{cell['strategy']}-{cell['variant']}-{cell['id']}"
                    cases.append({'id': case_id, 'phase': phase, 'windowName': window_name,
                        'symbol': symbol, 'evaluationWindow': resolved[window_name],
                        'cellId': cell['id'], 'policySha256': policies[cell['id']]})
    two_year_windows = all(utc_date(w['end']).year - utc_date(w['start']).year == 2
        and w['end'][5:] == w['start'][5:] for w in windows.values())
    return {'cases': cases, 'cells': cells, 'policies': policies,
            **({'cell': cells[0], 'policySha256': policies[cells[0]['id']]} if not variants else {}),
            'observationTimeframes': frames, 'entryTimeframes': settings['orchestrator']['entryTimeframes'],
            'workingHistoryCapacity': internals['candleStore']['maxCandles'],
            'twoYearWindows': two_year_windows,
            'holdoutStatus': 'operator-declared; software cannot certify these data were never previously inspected',
            'experimentMode': plan['mode'] if plan.get('mode') in ('competition', 'strategy_exits', 'strategy_entries') else 'single_strategy',
            'policySemantics': 'each variant frozen across every window/ticker; separate fresh account per case; no winner shortlisting or automatic tuning'}


def load_gauntlet_inputs(spec, prepared):
    """Inventory exact supplied bytes before starting any trading worker."""
    inputs = {}
    for declaration in spec['streams']:
        path = Path(declaration['candleFile'])
        if not path.is_absolute():
            path = ROOT / path
        try:
            raw = path.read_bytes()
        except OSError as error:
            return failure('data', f'Cannot read declared native file {path}', error)
        packet = parse_json(raw, 'data')
        if rejected(packet):
            return packet
        rows = packet.get('candles') if isinstance(packet, dict) else packet
        metadata = packet.get('metadata', {}) if isinstance(packet, dict) else {}
        if not isinstance(metadata, dict):
            return failure('data', f'{path} has non-object metadata')
        checked = validate_candles(rows, {'tradingPair': declaration['symbol'], 'candleTimeframe': declaration['timeframe']})
        if rejected(checked):
            return {**checked, 'dataFile': str(path)}
        for field in ('symbol', 'timeframe', 'provider', 'feed', 'adjustment', 'sessionProfile'):
            if field in metadata and field in declaration and metadata[field] != declaration[field]:
                return failure('data', f'{path} metadata.{field} conflicts with the stream declaration')
        ends = []
        for index, row in enumerate(rows):
            interval = candle_interval(row, declaration['timeframe'])
            if rejected(interval):
                return {**interval, 'dataFile': str(path), 'rowIndex': index}
            ends.append(interval[1])
        key = (declaration['symbol'], declaration['timeframe'])
        inputs[key] = {'declaration': declaration, 'metadata': metadata, 'candles': rows, 'ends': ends,
            'receipt': {'path': str(path), 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw),
                        'rows': len(rows), 'firstAvailableMs': ends[0], 'lastAvailableMs': ends[-1],
                        'declaredProvenance': declaration, 'suppliedMetadata': metadata}}
    return inputs


def gauntlet_case_input(spec, prepared, inputs, case):
    from bisect import bisect_left
    streams, coverage, failures = [], [], []
    start, end = case['evaluationWindow']['startTimeMs'], case['evaluationWindow']['endTimeMs']
    for frame in prepared['observationTimeframes']:
        source = inputs[(case['symbol'], frame)]
        first = bisect_left(source['ends'], start)
        last = bisect_left(source['ends'], end)
        warmup_start = max(0, first - spec['warmupBars'])
        selected = source['candles'][warmup_start:last]
        row = {'symbol': case['symbol'], 'timeframe': frame, 'sourceSha256': source['receipt']['sha256'],
            'requestedWindow': case['evaluationWindow'], 'sourceRows': len(source['candles']),
            'warmupRequested': spec['warmupBars'], 'warmupAvailable': first - warmup_start,
            'evaluationRows': last - first, 'firstAvailableMs': source['ends'][first] if first < last else None,
            'lastAvailableMs': source['ends'][last - 1] if first < last else None,
            'sourceBracketsEnd': source['ends'][-1] >= end,
            'coverageBasis': 'provided native rows; market-session completeness is not independently certified'}
        coverage.append(row)
        if first < spec['warmupBars'] or last == first or source['ends'][-1] < end:
            failures.append(row)
        streams.append({**{k: v for k, v in source['declaration'].items() if k != 'candleFile'},
                        'metadata': source['metadata'], 'candles': selected})
    if failures:
        return {**failure('coverage', 'Required period/warm-up coverage is missing; no shorter period substituted'), 'coverage': coverage}
    plan = copy.deepcopy(spec['experiment'])
    plan['identity']['tradingPair'] = case['symbol']
    plan['identity']['symbols'] = [case['symbol']]
    cell = next(cell for cell in prepared['cells'] if cell['id'] == case['cellId'])
    return {'plan': plan, 'cell': cell, 'streams': streams,
            'evaluationWindow': case['evaluationWindow'], 'coverage': coverage}


def execute_gauntlet(spec, output, workers=1, dry_run=False):
    from concurrent.futures import ThreadPoolExecutor, as_completed
    settings = read_json(ROOT / 'config/settings.json', 'settings')
    internals = read_json(ROOT / 'config/internals.json', 'internals')
    for value in (settings, internals):
        if rejected(value):
            return value
    prepared = prepare_gauntlet(spec, settings, internals)
    if rejected(prepared):
        return prepared
    inputs = load_gauntlet_inputs(spec, prepared)
    if rejected(inputs):
        return inputs
    admission = []
    for case in prepared['cases']:
        payload = gauntlet_case_input(spec, prepared, inputs, case)
        admission.append({'case': case, 'status': 'failed' if rejected(payload) else 'ready',
                          'failure': payload.get('detail'), 'coverage': payload['coverage']})
    aggregate = {'schemaVersion': 1,
        'kind': 'frozen_policy_gauntlet' if prepared['experimentMode'] == 'competition' else 'frozen_strategy_gauntlet',
        'status': 'input_rejected' if any(row['status'] == 'failed' for row in admission) else 'ready',
        'prepared': prepared, 'admission': admission, 'results': [],
        'profitabilityVerdict': 'not_assigned; execution and accounting checks do not establish a profitable strategy',
        'data': [source['receipt'] for source in inputs.values()]}
    if dry_run:
        return aggregate
    try:
        output.mkdir(parents=True, exist_ok=False)
    except OSError as error:
        return failure('publication', 'Gauntlet output requires a new writable directory', error)
    manifest = source_manifest()
    if rejected(manifest):
        return manifest
    for name, value in [('gauntlet-plan.json', spec), ('sources.json', manifest), ('gauntlet.json', aggregate)]:
        saved = write_json(output / name, value)
        if rejected(saved):
            return saved
    if aggregate['status'] == 'input_rejected':
        return aggregate
    aggregate['sourceManifestSha256'] = hashlib.sha256(json.dumps(manifest, sort_keys=True).encode()).hexdigest()
    aggregate['status'] = 'running'

    def run_case(case):
        directory = output / case['id']
        try:
            directory.mkdir()
        except OSError as error:
            return failure('publication', 'Cannot create gauntlet case directory', error), False
        payload = gauntlet_case_input(spec, prepared, inputs, case)
        if rejected(payload):
            return payload, False
        payload['sources'] = manifest
        expected = sum(len(stream['candles']) for stream in payload['streams'])
        result = dispatch_cell(payload, directory, expected)
        if result.get('status') in ('complete', 'no_trades') and result.get('policy', {}).get('settingsSha256') != case['policySha256']:
            result.update(status='failed', failure='frozen_policy_changed')
        result['gauntletCase'] = case
        result['selectedCoverage'] = payload['coverage']
        result['frozenPolicySha256'] = case['policySha256']
        saved = write_json(directory / 'result.json', result)
        return (saved, False) if rejected(saved) else (result, True)

    for phase in ('baseline', 'before', 'after', 'cross_ticker'):
        cases = [case for case in prepared['cases'] if case['phase'] == phase]
        with ThreadPoolExecutor(max_workers=workers) as executor:
            futures = {executor.submit(run_case, case): case for case in cases}
            for future in as_completed(futures):
                case = futures[future]
                try:
                    result, published = future.result()
                except Exception as error:
                    result = failure('worker_execution', 'Gauntlet worker failed unexpectedly', error)
                    published = False
                report = result.get('report') or {}
                aggregate['results'].append({'case': case, 'status': result['status'], 'failure': result.get('failure'),
                    'receipt': f"{case['id']}/result.json" if published else None, 'summary': report.get('summary'),
                    'failureDetails': {key: result[key] for key in ('stage', 'detail', 'cause', 'errno') if key in result},
                    'configurationFingerprint': result.get('fingerprint'), 'policySha256': result.get('policy', {}).get('settingsSha256'),
                    'accounting': result.get('accounting'), 'strategySelection': result.get('strategySelection'),
                     'consumerEvidence': result.get('consumerEvidence'),
                    'decisionEvidence': result.get('decisionEvidence'),
                    'strategyRegimePerformance': result.get('strategyRegimePerformance')})
                order = {row['id']: i for i, row in enumerate(prepared['cases'])}
                aggregate['results'].sort(key=lambda row: order[row['case']['id']])
                saved = write_json(output / 'gauntlet.json', aggregate)
                if rejected(saved):
                    return saved
                print(f"{len(aggregate['results'])}/{len(prepared['cases'])} {case['id']} {result['status']}", flush=True)
        # Strategy variants are independent experiments: retain a failed case and
        # finish the declared schedule for every variant, without shortlisting.
        if prepared['experimentMode'] not in ('strategy_exits', 'strategy_entries') and any(row['status'] == 'failed' for row in aggregate['results']):
            break
    aggregate['status'] = 'execution_complete' if len(aggregate['results']) == len(prepared['cases']) and all(
        row['status'] in ('complete', 'no_trades') for row in aggregate['results']) else 'failed'
    saved = write_json(output / 'gauntlet.json', aggregate)
    return saved if rejected(saved) else aggregate


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plan', type=Path, help='JSON numeric grid, competition or strategy entry/exit-variant plan')
    parser.add_argument('--gauntlet', type=Path, help='Frozen strategy, three time windows and cross-ticker native-data plan')
    parser.add_argument('--data', type=Path, help='Raw historical REST OHLCV JSON array')
    parser.add_argument('--output', type=Path, help='New result directory (never overwrites a run)')
    parser.add_argument('--workers', type=int, default=1, help='Concurrent isolated cells; default 1')
    parser.add_argument('--fee-profile', help='Opt-in fee schedule; omitted fees resolve to the canonical zero profile')
    parser.add_argument('--dry-run', action='store_true', help='Validate plan/data and print cells without running bot')
    parser.add_argument('--cell', action='store_true', help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    if args.cell:
        result = require_isolation()
        if not rejected(result):
            payload = parse_json(sys.stdin.read(), 'worker_input')
            if rejected(payload):
                result = payload
            elif not isinstance(payload, dict) or not isinstance(payload.get('sources'), dict) or not payload['sources'] or not isinstance(payload.get('cell'), dict):
                result = failure('worker_input', 'Worker requires cell and nonempty source manifest')
            else:
                changed = []
                for name, digest in payload['sources'].items():
                    path = Path(name)
                    if path.is_absolute() or '..' in path.parts or not isinstance(digest, str):
                        result = failure('worker_input', 'Source manifest requires relative paths and digests')
                        break
                    try:
                        if not (ROOT / name).is_file() or hashlib.sha256((ROOT / name).read_bytes()).hexdigest() != digest:
                            changed.append(name)
                    except OSError as error:
                        result = failure('source_read', 'Cannot verify source snapshot', error)
                        break
                else:
                    if changed:
                        result = {'cell': payload['cell'], 'status': 'failed', 'failure': 'source_changed_before_cell', 'changed': changed, 'report': None}
                    else:
                        result = run_cell(payload)
        print(RESULT_PREFIX + json.dumps(result, allow_nan=False), flush=True)
        return 1 if result['status'] == 'failed' else 0
    if args.gauntlet is not None:
        if args.plan is not None or args.data is not None or (args.output is None and not args.dry_run):
            parser.error('--gauntlet replaces --plan/--data and requires --output unless --dry-run')
        if args.workers < 1:
            parser.error('--workers must be positive')
        spec = read_json(args.gauntlet, 'gauntlet_input')
        if args.fee_profile is not None and isinstance(spec, dict) and isinstance(spec.get('experiment'), dict):
            plan = spec['experiment']
            if 'feeProfile' in plan and plan['feeProfile'] != args.fee_profile:
                parser.error('--fee-profile conflicts with experiment.feeProfile; remove or match the plan selection')
            plan['feeProfile'] = args.fee_profile
        result = spec if rejected(spec) else execute_gauntlet(spec,
            args.output.resolve() if args.output else None, args.workers, args.dry_run)
        if args.dry_run or rejected(result):
            print(json.dumps(result, indent=2, allow_nan=False))
        else:
            print(f"Gauntlet: {args.output.resolve() / 'gauntlet.json'} ({result['status']})", flush=True)
        return 0 if result['status'] in ('ready', 'execution_complete') else 1
    if args.plan is None or args.data is None or (args.output is None and not args.dry_run):
        parser.error('--plan and --data are required, plus --output unless --dry-run')
    if args.workers < 1:
        parser.error('--workers must be positive')
    plan = read_json(args.plan, 'plan_input')
    candles = read_json(args.data, 'data_input')
    settings = read_json(ROOT / 'config/settings.json', 'settings_input')
    for value in (plan, candles, settings):
        if rejected(value):
            diagnostic(value)
            return 2
    if args.fee_profile is not None and isinstance(plan, dict):
        if 'feeProfile' in plan and plan['feeProfile'] != args.fee_profile:
            parser.error('--fee-profile conflicts with feeProfile; remove or match the plan selection')
        plan['feeProfile'] = args.fee_profile
    cells = validate_plan(plan, settings)
    if rejected(cells):
        diagnostic(cells)
        return 2
    checked = validate_candles(candles, plan['identity'])
    if rejected(checked):
        diagnostic(checked)
        return 2
    if args.dry_run:
        print(json.dumps({'cells': cells, 'total': len(cells), 'candles': len(candles), 'plan': plan}, indent=2))
        return 0

    aggregate = execute_matrix(plan, candles, args.output.resolve(), args.workers)
    if rejected(aggregate):
        diagnostic({k: v for k, v in aggregate.items() if k not in ('results', 'plan')})
        return 1
    print(f"Results: {args.output.resolve() / 'matrix.json'}", flush=True)
    return 1 if aggregate['failedCells'] else 0


if __name__ == '__main__':
    sys.exit(main())
