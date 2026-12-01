# Parent decision before authoring

The parent approved the bounded page parser and immediate visible import-error plumbing, with this refinement to the original proposal (which remains unchanged):

- Retain the existing **unquoted-cell** trim and leading/trailing apostrophe cleanup. The unchanged numeric consumer would otherwise turn previously accepted `'25'` into zero. This is retained legacy behavior, not a newly supported single-quote framing dialect.
- Decode **double-quoted cells** without that unquoted cleanup. Preserve their decoded delimiters, newlines, whitespace, escaped double quotes and literal apostrophes.
- Keep header trimming; validate blank/duplicate header names and construct own header properties without overwriting inherited object properties.
- Strict double-quote placement and visible refusal of ambiguous unquoted comma/tab headers are approved structural behavior.

The parent's reason is to avoid introducing a monetary regression while the separate generic-format choice remains pending. No financial interpretation, fee, balance, event, saved-record or trading-policy change is authorized. Only `public/command-center.html` may change in production. The native and Matrix CSV writers remain unchanged. No independent reviewer packet is to be read before this candidate/evidence freeze.

Verification uses the actual complete before/after inline scripts and callback/save/reopen path under the mandatory isolated launcher, with synthetic browser I/O and genuine previously generated synthetic native/Matrix CSV controls. Every attempt and its complete output will be preserved. No new Jest, trading worker, provider/runtime/state operation, shared CHANGELOG or git mutation is authorized.
