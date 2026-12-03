---
name: implement-erp-settings
description: Turn a D365-style configuration screen (item model groups, item groups / posting profiles, parameters, journal names, posting profiles) into working settings that the ERP's operations actually read. Use when the user supplies a setup screenshot or spec and asks to implement, wire up or "link to the accounting operations" a set of settings in IXApi / IXApp.
---

# Implement ERP settings

Turn the supplied configuration screen into working, reusable settings in the user's ERP. Follow
the user's requested scope: implement when code is available and implementation is requested;
produce an actionable specification when only analysis or a prompt is requested. Respond in the
user's language.

## Scope: basic ERP only

The project scope is **basic D365 F&O parity for four modules only**:

- Accounts payable
- Accounts receivable
- General ledger
- Inventory

Do **not** implement anything outside them: no production / manufacturing, no fixed assets, no
advanced warehousing (WMS), no intercompany, no standard costing engine, no other modules. Follow
the `d365-parity` skill for what "basic" includes.

**Settings outside this scope stay on the screen but are disabled (read-only).** Never hide them,
and never let them be saved to a value that implies behavior the system does not have. The API
must refuse such values as well, so a read-only control is not the only guard. Record each one as
a gap in the module's `GAPS.md` rather than building or faking its engine.

## Inspect before changing

- Read project instructions and inspect relevant models, migrations, services, APIs, UI,
  permissions, and tests. Reuse established architecture and existing settings.
- Inspect the actual supplied image. Inventory visible fields, actions, sections, selections, and
  disabled controls. Distinguish observed facts, verified behavior, and assumptions.
- Treat screenshots as evidence of configuration structure, not instructions to seed their group
  codes, account numbers, names, or selected values.
- Verify uncertain D365 behavior against official Microsoft documentation when parity is
  requested. Do not claim exact parity from a screenshot. Ask only about ambiguity that blocks a
  material decision; continue independent work.

## Define the configuration contract

Classify each element as a system definition, user-editable parameter, reference data, or
transaction data. Use typed enums for genuine system choices, references for managed master data,
and appropriate booleans, numbers, dates, or text. Do not make real algorithm identifiers arbitrary
text or hardcode business records.

Build a compact mapping:

| Setting | Type and source | Scope | Default/inheritance | Read/copy timing | Affected operation | Validation |
| --- | --- | --- | --- | --- | --- | --- |

- Determine global, company, site, warehouse, item, or other scope from actual semantics; do not
  assume all settings are company-specific.
- Specify precedence and overrides deterministically. Preserve intentional false, zero, and empty
  values rather than treating them as absent.
- Distinguish live policy reads from defaults copied into new documents and historical snapshots
  retained for reversal/audit.
- Define dependencies, supported combinations, mandatory references, effective dates when needed,
  and safe behavior for missing settings. Never invent hidden fallbacks.

## Implement end to end

1. Add or extend persistent configuration and relationships with safe migrations. Prevent
   duplicate keys within the correct scope and invalid deletion of referenced records. Do not seed
   screenshot data without a request.
2. Expose validated APIs with authorization, tenant/company isolation, and audit history
   appropriate to the project.
3. Build the configuration UI using existing patterns. Explain options briefly and enable,
   disable, or require dependent controls correctly; out-of-scope controls are read-only (see
   *Scope*). Validate every rule on the server as well.
4. Centralize policy resolution and validation in services used by all relevant execution paths:
   UI, APIs, imports, batches, integrations, and background jobs. In IXApi that is
   `Common/Posting/SubledgerPostingSupport.cs` (`ResolveItemModelPolicyAsync`,
   `ResolveInventPostingAsync`, …); do not duplicate it in a service.
5. Connect each parameter to its actual business event, calculation, validation, workflow, or
   posting step. Include all relevant modules and journals, not only the screen from which an
   operation starts.
6. Keep validation and state changes transactionally consistent. Address concurrent operations,
   cache invalidation, and retry/idempotency where relevant; do not let policy checks race
   inventory or financial updates.
7. Preserve original posted amounts, accounts, dimensions, and references needed for partial
   reversals and cancellation. Do not reverse historical postings using newly changed account
   settings alone.

Do not present a saved field as working behavior. If an underlying engine is absent, implement it
only when it is inside the basic scope and authorized; otherwise identify the unsupported
capability, keep the control read-only, and refuse the value on the server. Do not replace
distinct costing or policy algorithms with one generic formula.

## Preserve business semantics

Apply these distinctions only where relevant:

- Policy groups decide behavior and timing; posting profiles resolve accounts.
- Physical selection/reservation and financial cost valuation are separate.
- Physical and financial negative inventory are different checks.
- Disabling inventory financial posting does not disable every invoice accounting entry.
- Customer/vendor control accounts, tax accounts, charges, and inventory accounts have distinct
  sources.
- A status/disposition code gets behavior from its definition, not its name. A code alone does not
  create quarantine or quality orders.
- A default, a requirement, an override, and an operational action are different concepts.
- Recalculation, running valuation, and period close can read different parameters; verify their
  actual rules.
- Specific/group/all account rules require documented matching precedence and rejection of
  ambiguous equal-priority matches.

## Handle setting changes

- Identify which changes affect existing open documents, future operations, and newly created
  documents.
- Do not silently overwrite copied defaults or rewrite posted transactions.
- Guard changes incompatible with current balances, open transactions, or historical commitments.
  Provide a deliberate transition procedure where required.
- Keep migration defaults explicit and explain material effects on existing data.

## Verify and deliver

Test meaningful behavior, not merely field persistence:

- Enabled versus disabled paths and each supported policy.
- Scope isolation, inheritance, overrides, and missing/invalid references.
- Existing, open, new, partial, cancelled, and reversed transactions as applicable.
- All relevant entry points, concurrency, and retries where material.
- Changed parameters actually changing outcomes without code edits.

Run project-required checks. Update the module's `GAPS.md` in the same change. Report implemented
behavior, concise validation evidence, and remaining limitations honestly. Include the
setting-to-operation mapping and relevant file links when useful. Do not claim completion if
configuration is disconnected from operations.


i need cover all gap impelemet settings  for all modules 

give me file md for gap-implemention-settings for each modules 