# Core utilities

Pure reusable helpers for dates, enums, formatting, objects, strings, and validation. These files contain no React state and should remain independent of shared UI and business modules.

Use `todayIsoDate()` (dateUtils) for the default of any date-only field or `asOf` query: it is the local calendar date, where `new Date().toISOString().slice(0, 10)` is the UTC date and a day off near midnight. `deepEqual` compares form and draft values for change detection.

Add a helper only when it has multiple infrastructure-level consumers; otherwise keep it near its feature.

[Core](../README.md) · [Shared utilities](../../shared/utilities/README.md)
