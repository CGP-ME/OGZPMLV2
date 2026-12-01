# Parent-observed blank TSV boundary, before first execution

Parent's source inspection identified that the initial candidate counted a tab delimiter as record content. A physical record containing only tabs (or spaces and tabs) was previously skipped by `line.trim()` and must remain skipped. Otherwise the unchanged numeric consumers could create an extra zero-valued outcome.

The candidate now treats unquoted tab/space-only records as blank and clears delimiter-detection state after each discarded header-prefix record. A comma-only record remains nonblank, as before. Explicit double-quoted empty/whitespace cells remain records because quote syntax itself marks content; no number or outcome policy changes.

The initial pre-execution source and patch are preserved as `fixtures/candidate-01-command-center.html` and `CANDIDATE-01.patch`. No diagnostic ran against that revision. The first planned before/after run will include whitespace-only TSV records in generic, native and Matrix inputs, plus explicit quoted-empty cells as a distinct control.
