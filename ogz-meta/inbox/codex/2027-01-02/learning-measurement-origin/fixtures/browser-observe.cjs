'use strict';
// Authorized read-only customer observation. No trading imports, settings writes,
// synthetic frames, source overrides, forced saves or orders.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require('/home/linuxuser/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const packet = path.resolve(__dirname, '../runtime');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const source = JSON.parse(fs.readFileSync(path.join(packet, 'browser-source.json')));
const activation = JSON.parse(fs.readFileSync(path.join(packet, 'activation.json')));
assert.equal(activation.exitCode, 0);
for (const [file, digest] of Object.entries(source.files)) assert.equal(hash(fs.readFileSync(file)), digest, file);
const preserved = Object.fromEntries(['config/settings.json', 'config/internals.json', '.env'].map(file => [file, hash(fs.readFileSync(file))]));
const output = path.join(packet, 'browser.json');
assert(!fs.existsSync(output), 'Preserve completed or failed observations');
const canonicalize = value => Array.isArray(value) ? value.map(canonicalize) : value && typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])])) : value;
const expectedConfig = Object.fromEntries(['settings', 'internals'].map(name => [name + 'Hash', hash(JSON.stringify(canonicalize(JSON.parse(fs.readFileSync('config/' + name + '.json')))))]));
let token = null;
const redact = message => (token ? String(message).split(token).join('[redacted]') : String(message))
  .replace(/([?&](?:token|ticket|key|auth)[^=\s]*=)[^\s&]+/gi, '$1[redacted]');

(async () => {
  const receipt = { startedAt: new Date().toISOString(), sourceCommit: activation.sourceCommit,
    helperSha256: hash(fs.readFileSync(__filename)), servedSource: [], windows: [], pageErrors: [],
    settingsChanged: false, sourceOverride: false, fabricatedFrames: false };
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US' });
  const page = await context.newPage(), pending = [];
  try {
    page.on('pageerror', error => receipt.pageErrors.push(redact(error.message)));
    page.on('response', response => {
      const url = new URL(response.url()), file = 'public' + url.pathname;
      if (source.files[file]) pending.push(response.body().then(body => {
        receipt.servedSource.push({ file, sha256: hash(body), status: response.status(), cacheControl: response.headers()['cache-control'] });
      }));
    });
    await page.goto('https://ogzprime.com/control-panel.html', { waitUntil: 'domcontentloaded' });
    await page.locator('#cpSignIn').waitFor({ state: 'visible' });
    token = require('dotenv').parse(fs.readFileSync('.env')).WEBSOCKET_AUTH_TOKEN;
    assert(typeof token === 'string' && token);
    await page.locator('#cpToken').fill(token);
    await page.locator('#cpSubmit').click();
    const owner = page.locator('select[aria-label="Settings bot owner"]');
    await page.waitForFunction(() => document.querySelector('select[aria-label="Settings bot owner"]')?.options.length > 1);
    const choices = await owner.locator('option').evaluateAll(options => options.map(option => ({ value: option.value, label: option.textContent })));
    const available = choices.filter(option => option.value);
    assert.equal(available.length, 1, 'Require one actual bot settings owner');
    await owner.selectOption(available[0].value);
    await page.getByLabel('Search settings', { exact: true }).fill('patternMemory.dtwThreshold');
    const field = page.locator('.settings-field[data-path="patternMemory.dtwThreshold"]');
    await field.waitFor({ state: 'visible' });
    receipt.thresholdControl = await field.evaluate(row => ({ label: row.querySelector('label strong')?.textContent,
      value: row.querySelector('input')?.value, disabled: row.querySelector('input')?.disabled,
      path: row.dataset.path, effect: row.querySelector('.settings-effect')?.textContent }));
    assert.equal(receipt.thresholdControl.label, 'Pattern memory feature similarity threshold');
    assert.equal(Number(receipt.thresholdControl.value), JSON.parse(fs.readFileSync('config/settings.json')).patternMemory.dtwThreshold);
    assert.equal(receipt.thresholdControl.disabled, false);
    await field.screenshot({ path: path.join(packet, 'private/threshold-control.png') });
    receipt.settingsOwner = available[0].value;

    for (const phase of ['initial', 'refresh']) {
      const response = phase === 'initial' ? await page.goto('https://ogzprime.com/unified-dashboard-v2.html', { waitUntil: 'domcontentloaded' })
        : await page.reload({ waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200); assert.match(response.headers()['cache-control'], /no-store/);
      await page.waitForFunction(() => window.OGZ?.get('Socket')?.isConnected());
      await page.locator('.ws-card[data-symbol="BTC"]').click();
      await page.waitForFunction(() => window.OGZ?.get('PatternCard')?._compute().currentSymbol === 'BTC-USD');
      await page.evaluate(() => {
        const socket = window.OGZ.get('Socket');
        const observation = window.__originObservation = { startedAt: Date.now(), frames: [], settings: [], states: [], disconnects: [] };
        observation.requestId = crypto.randomUUID();
        socket.registerHandler('settings_result', frame => {
          if (frame.requestId === observation.requestId) observation.settings.push({ ownerId: frame.ownerId, success: frame.success,
            profile: frame.profile, configuration: frame.configuration });
        });
        socket.registerHandler('state_update', frame => {
          const scope = frame.runtimeScope || frame.state?.runtimeScope;
          if (scope && observation.states.length < 10) observation.states.push({ ownerId: frame.ownerId, scope });
        });
        socket.registerHandler('bot_disconnected', () => observation.disconnects.push('bot'));
        socket.registerHandler('socket_disconnected', () => observation.disconnects.push('socket'));
        socket.registerHandler('pattern_analysis', frame => {
          if (frame.symbol !== 'BTC-USD' || observation.frames.length >= 12) return;
          const card = window.OGZ.get('PatternCard')._compute(), element = document.getElementById('patternCard');
          const text = selector => element?.querySelector(selector)?.textContent?.trim() ?? null;
          observation.frames.push({ timestamp: frame.timestamp, symbol: frame.symbol, timeframe: frame.timeframe,
            brokerId: frame.brokerId, accountId: frame.accountId, executionMode: frame.executionMode, assetClass: frame.assetClass,
            pattern: frame.pattern, patternMemory: frame.patternMemory,
            rendered: { selectedSymbol: card.currentSymbol, currentPattern: card.currentPattern,
              confidenceLabel: text('.pc-conf-label'), confidenceValue: text('.pc-conf-val'),
              evidenceMeaning: text('.pc-evidence-meaning'), directionAuthority: text('.pc-direction-authority'), origins: text('.pc-measurement-origins') } });
        });
        socket.send({ type: 'get_settings', requestId: observation.requestId });
      });
      await page.waitForFunction(() => {
        const o = window.__originObservation;
        return o.frames.length >= 3 && o.settings.length === 1 && o.states.length > 0;
      }, null, { timeout: 180000 });
      const observed = await page.evaluate(() => window.__originObservation);
      const cleanScope = scope => ({ symbol: scope.symbol, timeframe: scope.timeframe, brokerId: scope.brokerId,
        assetClass: scope.assetClass, executionMode: scope.executionMode, accountHash: hash(scope.accountId),
        scopeComplete: scope.scopeComplete, runtimeScopeStatus: scope.runtimeScopeStatus });
      observed.frames = observed.frames.map(frame => { const { accountId, ...rest } = frame; return { ...rest, accountHash: hash(accountId) }; });
      observed.states = observed.states.map(state => ({ ownerId: state.ownerId, scope: cleanScope(state.scope) }));
      receipt.windows.push({ phase, ...observed });
      assert.equal(observed.disconnects.length, 0);
      const settings = observed.settings[0];
      assert(settings.success && settings.profile === 'paper' && settings.ownerId === receipt.settingsOwner);
      for (const [key, value] of Object.entries(expectedConfig)) assert.equal(settings.configuration[key], value);
      for (const frame of observed.frames) {
        assert(frame.timestamp >= observed.startedAt && frame.timestamp >= Date.parse(activation.completedAt));
        assert.equal(frame.executionMode, 'paper'); assert.equal(frame.rendered.selectedSymbol, frame.symbol);
        assert(observed.states.some(state => state.ownerId === settings.ownerId && state.scope.accountHash === frame.accountHash
          && state.scope.brokerId === frame.brokerId && state.scope.assetClass === frame.assetClass && state.scope.executionMode === frame.executionMode));
        assert(frame.pattern?.featureOrigin?.indicatorSettings, 'Natural current origin must be supplied by the running producer');
        const origin = frame.pattern.featureOrigin.indicatorSettings;
        const configured = JSON.parse(fs.readFileSync('config/settings.json')).indicators.engine;
        assert.equal(origin.rsi.period, configured.rsiPeriod);
        assert.equal(origin.atr.period, configured.atrPeriod);
        assert.equal(origin.bollingerBands.period, configured.bbPeriod);
        assert.equal(origin.macd.fastPeriod, configured.macdFast);
        assert.equal(origin.superTrend.multiplier, configured.superTrendMultiplier);
        assert.deepEqual(frame.rendered.currentPattern.featureOrigin, frame.pattern.featureOrigin);
        assert.deepEqual(frame.rendered.currentPattern.matchedMeasurementOrigins, frame.pattern.matchedMeasurementOrigins);
        assert(frame.rendered.origins.includes('RSI: ' + origin.rsi.period + ' periods'));
        if (frame.pattern.matchedMeasurementOrigins?.representative == null && frame.pattern.matchedMeasurementOrigins)
          assert(frame.rendered.origins.includes('Origin unknown'));
        for (const pattern of frame.pattern?.allPatterns || []) {
          assert.notEqual(pattern.name, 'DTW_MATCH');
          if (pattern.name === 'LEARNED_PATTERN') assert.equal(pattern.directionAuthority, 'none');
        }
      }
      await page.locator('.pc-measurement-origins summary').click();
      await page.locator('#patternCard').screenshot({ path: path.join(packet, 'private/pattern-' + phase + '.png') });
    }
    await Promise.all(pending);
    for (const served of receipt.servedSource) {
      assert.equal(served.status, 200); assert.equal(served.sha256, source.files[served.file], served.file);
      if (served.file.endsWith('.html')) assert.match(served.cacheControl, /no-store/);
    }
    assert.deepEqual(receipt.pageErrors, []);
    for (const [file, digest] of Object.entries({ ...source.files, ...preserved })) assert.equal(hash(fs.readFileSync(file)), digest, file);
    const frames = receipt.windows.flatMap(window => window.frames);
    receipt.summary = { frames: frames.length, learnedPatternFrames: frames.filter(frame => frame.pattern?.allPatterns?.some(pattern => pattern.name === 'LEARNED_PATTERN')).length,
      fuzzyCounterStart: frames[0].patternMemory.dtwMatches, fuzzyCounterEnd: frames.at(-1).patternMemory.dtwMatches,
      fuzzyLookupsDuringWindow: frames.at(-1).patternMemory.dtwMatches - frames[0].patternMemory.dtwMatches,
      exactCounterStart: frames[0].patternMemory.exactMatches, exactCounterEnd: frames.at(-1).patternMemory.exactMatches,
      configurationAndPinnedSourcesPreserved: true };
    receipt.completed = true;
  } catch (error) { receipt.failure = redact(error.stack); process.exitCode = 1; }
  finally {
    receipt.finishedAt = new Date().toISOString();
    receipt.limits = ['Natural current measurement origins are observed; actual settings are preserved. Determine matched-history coverage from the captured matchedMeasurementOrigins fields, not from this generic limits text. Historical settings changes, retained outcome mixtures and closure/reload custody are executed separately in isolation.',
      'No settings Save, synthetic browser frames, forced trade/close or learned sizing enablement. Natural completed outcomes with new metadata may not occur in this window; old positions legitimately have unknown origin.'];
    await Promise.allSettled(pending);
    fs.writeFileSync(output, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    await context.close(); await browser.close();
    console.log(JSON.stringify({ completed: receipt.completed || false, failure: receipt.failure, summary: receipt.summary }));
  }
})().catch(error => { console.error(redact(error.stack)); process.exitCode = 1; });
