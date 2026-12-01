**Acquisition and acceptance commands — prepared, not executed**

The commands below use existing interfaces at `c62d1cd556c5dec054f458ee6eb7bc3f8ef59fd3`. They carry the existing broker-history/stock-download **IEX/raw** baseline explicitly. They remain parameterized because the operator has not selected a date window, credentials source, request cap, fee policy or new private run directory. Unset variables stop the examples rather than selecting those values silently. This packet does not authorize executing them. No shell block, downloader, trading module or replay in this document was run.

**Decisions needed before acquisition**

- Choose one explicit historical UTC interval, `OGZ_HISTORY_START` through `OGZ_HISTORY_END`, and an intended later `OGZ_EVALUATION_START`. Use RFC-3339 timestamps with offsets; a bare date in the downloader means UTC midnight, not a New York session boundary. The end must be historical and suitable for the selected feed's access rules. The older stock tool has a rolling two-year/15-minute default (`config/internals.json:1285–1289`; `scripts/fetch-stock-data.js:64–73`), and the broker history owner has a 2016 query floor (`config/internals.json:970`); neither selects the seven-frame evaluation interval for this task. No date is supplied here.
- Use the committed historical-input baseline **IEX/raw**, supplied by both `broker.alpacaHistorical` and `tooling.stockDownload` (`config/internals.json:962–971,1285–1295`). The template sets `OGZ_HISTORY_FEED=iex` and requests raw prices explicitly because the standalone Python downloader otherwise defaults to SIP/raw. Dashboard stock data has a separate IEX/split owner; it does not override this historical baseline. A separately requested SIP or adjustment experiment must change and label every request/descriptor consistently. Matching these fields does not make replay identical to paper/live execution or establish account entitlement.
- Provide an approved `OGZ_ALPACA_CREDENTIAL_FILE` containing the two named Alpaca market-data keys. The downloader reads that file directly, does not source shell code, and ignores other key names. This plan contains no values and does not establish that a usable key exists. Do not include the credentials file in fixtures, receipts or delivery.
- Set `OGZ_HISTORY_PAGE_CAP` after approving request scope. Supported bounds are 1–100,000 pages per stream. The template uses 10,000 points per page, a 30-second request timeout and **zero automatic retries**; a nonzero return stops the loop and retains its attempt. No account-specific request allowance or cost is assumed.
- Choose a **new repo-relative** `OGZ_HISTORY_FIXTURES` path beneath a `fixtures/` directory, without `..`, hidden path components or symlinks. This is a future private input directory, not any existing frozen packet. Its candle files can later be explicitly copied into isolation; credentials and provider headers cannot. Keep all acquired payloads local unless a separately approved delivery allows them.

The seven CLI frames map directly to Alpaca request frames:

| CLI/native identity | Alpaca request |
| --- | --- |
| `1m` | `1Min` |
| `5m` | `5Min` |
| `15m` | `15Min` |
| `30m` | `30Min` |
| `1h` | `1Hour` |
| `4h` | `4Hour` |
| `1d` | `1Day` |

**1. Acquire all 35 streams with the existing downloader**

This is a future authorized network operation, outside the network-disabled test sandbox. It imports no trading modules. The script identity check prevents this plan from silently executing a changed downloader.

```bash
cd /opt/ogzprime/OGZPMLV2
set -euo pipefail
umask 077
: "${OGZ_HISTORY_START:?Select the historical start first}"
: "${OGZ_HISTORY_END:?Select the historical end first}"
OGZ_HISTORY_FEED=iex
: "${OGZ_ALPACA_CREDENTIAL_FILE:?Select the approved credential-file path}"
: "${OGZ_HISTORY_PAGE_CAP:?Approve the per-stream page cap}"
: "${OGZ_HISTORY_FIXTURES:?Select a new repo-relative fixtures directory}"
ogz_downloader_sha=$(sha256sum tools/fetch-candles.py)
test "${ogz_downloader_sha%% *}" = 18aa669f7f32f38d0e3ee4d2c530e65c06eba72d5522ad88c8fe4dc455306bba
mkdir -p -- "$(dirname -- "$OGZ_HISTORY_FIXTURES")"
mkdir -- "$OGZ_HISTORY_FIXTURES"
mkdir -- "$OGZ_HISTORY_FIXTURES/logs"
for ogz_symbol in TSLA NVDA COIN MARA RIOT; do
  for ogz_frame in 1m 5m 15m 30m 1h 4h 1d; do
    python3 tools/fetch-candles.py \
      --asset stocks --symbol "$ogz_symbol" --timeframe "$ogz_frame" \
      --sources alpaca --start "$OGZ_HISTORY_START" --end "$OGZ_HISTORY_END" \
      --feed "$OGZ_HISTORY_FEED" --adjustment raw \
      --env-file "$OGZ_ALPACA_CREDENTIAL_FILE" \
      --page-size 10000 --max-pages "$OGZ_HISTORY_PAGE_CAP" \
      --timeout 30 --retries 0 \
      --output "$OGZ_HISTORY_FIXTURES/$ogz_symbol/$ogz_frame" \
      > "$OGZ_HISTORY_FIXTURES/logs/$ogz_symbol-$ogz_frame.stdout.log" \
      2> "$OGZ_HISTORY_FIXTURES/logs/$ogz_symbol-$ogz_frame.stderr.log"
  done
done
```

Source: `tools/fetch-candles.py:68–130,336–362,550–581,665–763`. The API page cap is not a proof of expected request count: short pages can still have a next token. With the template's zero retries, the upper bound is 35 × the chosen page cap, and all 35 successful nonempty streams require at least 35 calls. A successful set normally has 140 principal downloader files plus 70 redirected logs. Actual bytes and rows remain unknown; raw/admitted pages, normalized candles and receipts all consume disk, and rows accumulate in memory before publication. Do not use that file count as a storage estimate.

**2. Examine actual receipts and establish a coherent mature interval**

Before building a replay descriptor, inspect all 35 stdout/stderr pairs, final receipts, attempt receipts and admitted-page records. Require matching symbol/frame/source/feed/adjustment/requested interval, successful retrieval-only outcomes, exhausted pagination, no page-cap failure, and nonempty candle artifacts. Preserve response/input hashes, sorted-response and duplicate/filter counts, gap/boundary qualifications and every failure. A `coverageUnknown: true` receipt remains unknown coverage even when retrieval succeeds.

Count actual supplied closed bars available by the proposed `OGZ_EVALUATION_START`; do not infer counts from calendar duration or page count. The check must cover all five stocks and all seven observation frames, with the five configured entry frames kept distinct. Current source examples are 15 bars for entry-loop warmup, 30 for MTF readiness but 50 for its slow SMA, and 225/207/202 for the checked longer-history strategy consumers. These are not interchangeable thresholds or an exhaustive maximum. Require the actual enabled strategy/feature requirements and additional evaluation observations after warmup. Do not impose 225 on observation-only 30m/1d without a requiring consumer.

Preserve native New York daily boundaries and provider-supplied intraday starts. The downloader excludes a bar whose computed close exceeds the requested end or invocation time. It has no regular-session filter and no session/holiday gap assessment. Do not convert daily bars into 390-minute sessions, invent a `sessionProfile`, or aggregate lower frames. Check the supplied daily intervals against the current replay's fixed-duration contract. Earlier daily history may provide causal context without a daily close during a short scoring window.

There is no evaluation-start switch in the traced native descriptor/Matrix path. The runner processes warmup history too and may trade before all frames mature. Record that behavior and its positions/capital; full-run financial totals cannot be relabeled as evaluation-only totals. An enforced warmup-only/scoring split is a named additional capability gap if it is required for the acceptance question.

**3. Bind existing candle files into descriptors without changing candles**

After the preceding checks, select an explicit `OGZ_REPLAY_FEE_PROFILE` and `OGZ_RUN_TAG`. Current stock fee-profile names are `ttp_real` and `zero`; their existence does not establish the actual brokerage fee schedule. A zero-fee diagnostic cannot establish acceptance with real costs. The following future metadata-only block creates both the Matrix dataset projection and a full canonical `backtest-all` run descriptor. It does not generate, filter, aggregate or relabel candle rows. Use a separately approved source/configuration identity for replay.

```bash
export OGZ_HISTORY_START OGZ_HISTORY_END OGZ_HISTORY_FEED OGZ_HISTORY_FIXTURES
export OGZ_REPLAY_FEE_PROFILE OGZ_RUN_TAG
python3 - <<'PY'
from pathlib import Path
from datetime import datetime, timezone
import hashlib, json, os

root = Path('/opt/ogzprime/OGZPMLV2')
relative = Path(os.environ['OGZ_HISTORY_FIXTURES'])
assert not relative.is_absolute() and '..' not in relative.parts
assert 'fixtures' in relative.parts and not any(p.startswith('.') for p in relative.parts)
base = root / relative
fee = os.environ['OGZ_REPLAY_FEE_PROFILE']
tag = os.environ['OGZ_RUN_TAG']
assert fee in {'ttp_real', 'zero'} and tag and '/' not in tag and '\\' not in tag
def utc(value):
    dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
    assert dt.tzinfo is not None
    return dt.astimezone(timezone.utc).isoformat().replace('+00:00', 'Z')
start, end = utc(os.environ['OGZ_HISTORY_START']), utc(os.environ['OGZ_HISTORY_END'])
symbols = ['TSLA', 'NVDA', 'COIN', 'MARA', 'RIOT']
frames = ['1m', '5m', '15m', '30m', '1h', '4h', '1d']
streams, bindings = [], []
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
for symbol in symbols:
    for frame in frames:
        folder = base / symbol / frame
        receipt_path = folder / 'receipt.json'
        receipt = json.loads(receipt_path.read_text())
        for key, value in {'status':'success', 'source':'alpaca', 'asset':'stocks',
                           'symbol':symbol, 'timeframe':frame, 'feed':os.environ['OGZ_HISTORY_FEED'],
                           'adjustment':'raw', 'start':start, 'end':end}.items():
            assert receipt.get(key) == value, (symbol, frame, key)
        assert len(receipt['attempts']) == 1
        attempt = receipt['attempts'][0]
        assert attempt['status'] == 'success' and attempt['statusScope'] == 'retrieval_only'
        assert attempt['paginationExhausted'] is True and attempt['requestedWindowScanned'] is True
        assert receipt['bars'] > 0
        candle_file = folder / 'candles.json'
        assert candle_file.is_file()
        stream = dict(candleFile=str(candle_file.relative_to(root)), symbol=symbol,
                      timeframe=frame, provider='alpaca', feed=receipt['feed'], adjustment=receipt['adjustment'])
        streams.append(stream)
        bindings.append(dict(stream=stream, candleSha256=sha(candle_file),
                             receiptSha256=sha(receipt_path),
                             attemptSha256=sha(folder / 'attempt-01-alpaca.json'),
                             pagesSha256=sha(folder / 'attempt-01-alpaca-pages.jsonl'),
                             coverageUnknown=receipt['coverageUnknown']))
identity = dict(broker='alpaca', assetClass='stocks', tradingPair='TSLA',
                symbols=symbols, candleTimeframe='15m')
dataset = dict(schemaVersion=1, identity=identity, data={'streams':streams}, overrides={})
output = base / 'replay-output'
run = dict(schemaVersion=1, launchProfile='backtest-all', tuningProfile=None,
           feeProfile=fee, identity=identity, data={'streams':streams}, overrides={},
           report={'tag':tag, 'outputDir':str(output)},
           state={'stateFile':str(output / 'state' / 'account.json'),
                  'dataDir':str(output / 'state'), 'freshStart':True},
           services={'dashboard':False, 'notifications':False, 'sentry':False, 'webhookOrders':False})
for name, value in [('dataset.json', dataset), ('run.json', run), ('input-bindings.json', bindings)]:
    with (base / name).open('x') as out:
        json.dump(value, out, indent=2)
        out.write('\n')
PY
```

The schema is supported by `tools/matrix-sweep.js:234–301` and `foundation/ConfigLoader.js:770–848,899–1014,1834–1877`. The receipt assertions only bind retrieval identity; they do not replace the maturity, calendar, coverage and replay checks. Optional `sessionProfile` is deliberately absent because this downloader does not produce one. The source/capture manifests must preserve the full input-binding file separately; it is not an extra allowed field in the Matrix projection.

**4. Execute production acceptance only after the source and offline bootstrap are ready**

The launcher snapshots current eligible working files. Before execution, the parent must approve the exact source/configuration set or prepare pinned copies for restoration **inside isolation**, with their hashes recorded. Do not change the inherited host checkout to make this plan appear clean. The current inherited ConfigLoader/settings/strategy/loop changes prevent equating an unprepared invocation with the committed source pin.

Also identify an approved `OGZ_OFFLINE_DOTENV_FIXTURE`: a repo-relative file beneath `fixtures/` with a launcher-supported suffix, containing only synthetic offline bootstrap values if needed by the production constructors. Do not use the acquisition credential file. Its compatibility is a remaining execution prerequisite; it was not inspected, created or tested here. `DOTENV_CONFIG_PATH` selects that file in ConfigLoader. This plan does not claim that a missing fixture or arbitrary synthetic values will boot successfully.

For a full `backtest-all` replay without Matrix-generated solo/tuning overrides, the supported command shape is below. `OGZ_CAPTURE_LOG` must be a new private host-side path. The export step matters: without it, isolation deletes reports when the child exits. The encoded archive contains only the newly created sandbox output, never real operator state. Preserve the entire log and exit status even if replay fails.

```bash
cd /opt/ogzprime/OGZPMLV2
: "${OGZ_OFFLINE_DOTENV_FIXTURE:?Supply the reviewed synthetic offline bootstrap fixture}"
: "${OGZ_CAPTURE_LOG:?Choose a new private capture-log path}"
ogz_fixture_args=(--fixture "$OGZ_HISTORY_FIXTURES/run.json"
                  --fixture "$OGZ_HISTORY_FIXTURES/dataset.json"
                  --fixture "$OGZ_OFFLINE_DOTENV_FIXTURE")
for ogz_symbol in TSLA NVDA COIN MARA RIOT; do
  for ogz_frame in 1m 5m 15m 30m 1h 4h 1d; do
    ogz_fixture_args+=(--fixture "$OGZ_HISTORY_FIXTURES/$ogz_symbol/$ogz_frame/candles.json")
  done
done
test ! -e "$OGZ_CAPTURE_LOG"
python3 scripts/test-isolated.py "${ogz_fixture_args[@]}" -- bash -c '
  set -o pipefail
  DOTENV_CONFIG_PATH="$2" BACKTEST_RUN_DESCRIPTOR_PATH="$1" node run-empire-v2.js
  ogz_run_status=$?
  if [ -d "$3" ]; then
    printf "\nOGZ_RESULTS_TGZ_BASE64_BEGIN\n"
    tar -C "$3" -czf - . | base64
    ogz_archive_status=$?
    printf "OGZ_RESULTS_TGZ_BASE64_END\n"
    if [ "$ogz_run_status" -eq 0 ] && [ "$ogz_archive_status" -ne 0 ]; then
      ogz_run_status=$ogz_archive_status
    fi
  fi
  printf "OGZ_REPLAY_EXIT_CODE=%s\n" "$ogz_run_status"
  exit "$ogz_run_status"
' _ "$PWD/$OGZ_HISTORY_FIXTURES/run.json" "$PWD/$OGZ_OFFLINE_DOTENV_FIXTURE" \
    "$PWD/$OGZ_HISTORY_FIXTURES/replay-output" > "$OGZ_CAPTURE_LOG" 2>&1
```

This is source-derived command syntax, not a rehearsed acceptance command. Any approved source restoration/capture fixture must be included before the child command; none is silently supplied by this plan. Decode the base64 section into a new private archive for inspection, retaining the original log. No automatic extraction or publication is proposed here.

Require actual admission and processing evidence for all 35 streams, matching input hashes and effective configuration, native-close ordering, causal per-frame histories/features, entry decisions from only the five entry frames, observation-only exit protection, actual trade/fee/slippage outcomes, and terminal marks per symbol. Inspect errors, unavailable features, open positions and the complete report/state/trace outputs. Do not force signals or call zero trades proof of entry/exit behavior. Whole-report results include the supplied warmup period.

**5. Check Matrix/Lab transport separately when that experiment is authorized**

Within a prepared isolation invocation carrying the same 35 candle fixtures and dataset projection, the existing Matrix command is below. These are **inner sandbox commands**, not host commands. The launcher clears the host environment: pass the chosen values as positional arguments to `bash -c`, as in step 4, and assign them inside that shell. Include the approved synthetic dotenv fixture and select it explicitly; exporting host variables alone does not carry them into the child.

```bash
DOTENV_CONFIG_PATH="$OGZ_OFFLINE_DOTENV_FIXTURE" node tools/matrix-sweep.js \
  --dataset-descriptor "$OGZ_HISTORY_FIXTURES/dataset.json" \
  --profile "$OGZ_MATRIX_PROFILE" --fee-profile "$OGZ_REPLAY_FEE_PROFILE" \
  --phase "$OGZ_MATRIX_PHASE" --solo "$OGZ_MATRIX_STRATEGY" \
  --output-dir "$OGZ_MATRIX_OUTPUT"
```

Choose the three experiment parameters explicitly from current source before running; no Matrix trial is selected by this plan. Canonical tuning names are `current-eval`, `backtest-masr`, `backtest-rsi`, `ttp-5k-max`, `trey-spec`, `legacy-wide`. They have different launch profiles/overlays. Matrix phases are `full`, `quick`, `exits`, `conf`; structural-exit strategies can be excluded from exit-geometry phases. Do not add unsupported `--workers`, `--max-configs` or `--dry-run` flags. Current examples are 24 cells for RSI/conf and 27 for RSI/quick, with CPU-derived concurrency. Omit auto-harvest, whose current default is false. Preserve all per-worker descriptors/identity receipts, raw logs and reports before sandbox teardown using an approved capture step; the bare command alone does not export them.

For a completed native Matrix JSON report, Strategy Lab's supported comparison command, also inside the prepared isolation/capture context, is:

```bash
DOTENV_CONFIG_PATH="$OGZ_OFFLINE_DOTENV_FIXTURE" node tools/strategy-lab.js --input "$OGZ_MATRIX_REPORT" \
  --fee-profile "$OGZ_REPLAY_FEE_PROFILE" --out-dir "$OGZ_LAB_OUTPUT"
```

Use the actual emitted JSON report path, not a guessed filename or the CSV as native identity evidence. Preserve its referenced worker reports and dataset/configuration identity. Command Center may display the emitted results CSV; it is not an acquisition or replay route and browser behavior remains untested here.

**Supported next action**

Resolve the historical interval/evaluation intent, credential source, page cap and new private input location, then authorize only the 35-stream acquisition using the existing IEX/raw baseline if that scope fits the desired acceptance. A different feed is a separate experiment choice. Examine real receipts before choosing a replay window or committing to the experiment size. Source reconstruction, offline bootstrap, daily-boundary compatibility, mature coverage, scoring-period interpretation and complete sandbox output capture remain explicit acceptance prerequisites. The frozen dated-file inventory is unchanged; it neither proves nor disproves successful new acquisition.
