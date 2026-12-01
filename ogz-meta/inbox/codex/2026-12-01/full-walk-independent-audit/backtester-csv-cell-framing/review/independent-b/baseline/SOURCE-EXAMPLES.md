# Source-reasoned framing examples — not executed

All examples are textual illustrations of the pinned code at `c62d1cd556c5dec054f458ee6eb7bc3f8ef59fd3`. No parser, browser, helper or target module was run. The headers are shapes the existing detector itself recognizes; they are not a proposed external monetary schema or a claim that a canonical native producer emitted these exact files.

## TSV cell containing an ordinary comma

In this display, `\t` denotes a literal tab and `\n` a line break:

```text
trade_number\tentry_price\tnet_pnl_dollars\tstrategy_name\n1\t100\t12\tRSI, alternate
```

`parseCSV:204` chooses comma because a comma exists anywhere. The header becomes one tab-containing key; `detectFormat:199` sees the substring `pnl` and selects generic. The row's first comma-separated value still contains tabs, so `processGeneric:429` converts it to NaN and substitutes zero. `buildMetrics` receives one row; the caller can save that imported result. The equivalent simple TSV without the comma is split on tabs and reaches the native converter with separate fields.

## Quoted comma shifts a Matrix result

```csv
strategy,netPnl,profitFactor,winRate
"RSI, alternate",12,2,50
```

The four headers select Matrix. The five naive value fragments map to strategy `RSI`, netPnl `alternate`, profitFactor `12`, winRate `2`; the last `50` has no header and is discarded. The Matrix converter substitutes zero for the invalid numeric netPnl. This is a reachable import of a quoted-cell file, not a claim that current canonical Matrix names contain commas.

## Quoted identifier causes failure before save

```csv
trade_number,trade_id,entry_time,exit_time,entry_price,net_pnl_dollars
1,"scope,not-a-timestamp",1700000000000,1700000060000,100,12
```

The recognized native header maps the third naive fragment `not-a-timestamp` into `entry_time`. `isoTime:318-320` tries to stringify an invalid Date, which throws. `handleFile:771` has not reached `saveRun` at 776; no catch converts this to the existing import error display. The two intended timestamp cells are well formed; the framing error introduces the bad date.

## A quoted line break creates extra records

```csv
strategy,netPnl,profitFactor,winRate
"RSI
alternate",12,2,50
```

The first `split('\n')` produces two data lines. The first is padded to four keys and normalized as a zero-valued Matrix row; the second becomes a separate row with the intended numbers. One logical input record becomes two configurations. Blank physical lines inside quotes are also filtered independently. The parser never checks quote balance.

## Row shape and header identity

```csv
trade_number,entry_price,net_pnl_dollars
1,100
```

The missing last value becomes empty text and the native converter substitutes zero. An additional fourth value would instead be discarded. Duplicate same-name headers overwrite earlier cells at `parseCSV:211`, and an unclosed quote is stripped/accepted rather than identified as malformed.

Separately, `Trade_Number,Entry_Price,Net_Pnl_Dollars` is recognized through the detector's lowercase copy, while the row keys retain that spelling and the native converter reads lowercase keys. That detector/consumer mismatch can produce missing-field defaults; canonical native headers already use the expected spelling. Header spelling is recorded as a related existing contract boundary, not a decision about external monetary fields.
