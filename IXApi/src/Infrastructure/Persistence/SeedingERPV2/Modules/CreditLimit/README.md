# Credit limit master seed data

Registered by `AddAllModulesPhaseOneSeeding`, used by normal development startup and the
existing `--seed-example-data` maintenance command. Every row is company-scoped.

- `CredManGroup`: CLV2, CLV2-LOCAL, CLV2-USD. Reference groups only; seeding does not assign customers or combine exposure.
- `CredManReasonTable`: CLV2-READY, CLV2-CANCL, CLV2-MODIF. Existing reason fields and codes are preserved and validated.
- `CredManParameters`: one Key=0 row, initially referencing those three reasons. Reruns preserve operator settings and validate active same-company references.
- `CredManStatusCheckSetup`: DocumentStatus 3, 5, 7 (confirmation, packing slip, invoice). Each required checkpoint is validated independently.

The mapped credit tables are classified in CreditLimitTableCatalog. CustTable/CustParameters
belong to AccountsReceivable; their maintained credit limits and policies are preserved.
CredManTable, CredManBlockReason and credit-adjustment headers/lines are transactional;
this master-data seed does not fabricate holds, adjustments, or postings. Advanced credit
processing remains unimplemented; having setup rows does not enable it.

Verification covers first execution, stable IDs and counts on rerun, preservation of parameter
edits, another company with the same business keys, missing/cross-company reason rejection,
and rejection of missing required checkpoints even when another checkpoint keeps the total count unchanged.
