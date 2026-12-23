# Secret-scanner file-list repair

The actual repository scan could not start because synchronous Git output exceeded the process helper's 1 MiB buffer. The scanner now receives Git enumeration through its asynchronous process stream; content selection, credential matching and finding reporting are unchanged. Git failures still fail the scan, including after partial output. This does not change trading code or production settings.

The root isolated reproduction uses a real 1,104,390-byte Git list. The independent review executes 22 actual scanner invocations; both modes reach a synthetic finding at the end of a 1,152,014-byte list of 4,501 files, while both baselines fail enumeration. Tracked scans read worktree contents and staged scans read index contents. Missing Git, non-repository execution, failed enumeration and missing contents remain errors. See the [independent review](../secret-scan-file-list-review/README.md).

The actual full-repository scan completed in 87.447 seconds with exit 1: 264 findings in 86 existing files, none in the then-modified source files. Those findings remain unclassified; neither a clean repository nor 264 live credentials is claimed. The compact counts are in the evidence archive; raw source values are not published. This repair removes the scanner failure, not the findings.

[The evidence archive](synthetic-evidence.zip) retains isolated reproduction commands, fixtures, source variants and results. [The manifest](evidence-manifest.json) identifies every member. Limits: no arbitrary list-size or performance certification, no full secret-rule audit, no runtime activation required. The already completed independent Astra review applies to the exact scanner hash in the manifest; no paid Mercury call was made.
