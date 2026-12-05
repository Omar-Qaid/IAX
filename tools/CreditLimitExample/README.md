# Apply the existing credit-limit fixtures

This opt-in tool previews or applies basic credit settings to the three existing demo customers in company `dat` on local development database `./ERM`. It reads the application's development user secrets without printing the connection string. It refuses a different target, missing/inactive customers, or changed demo names. It does not migrate, seed, or post transactions.

Run from the repository root:

```powershell
dotnet run --project tools/CreditLimitExample
# Only after authorizing the displayed target and changes:
dotnet run --project tools/CreditLimitExample -- --apply
```

The final company policy is BalanceAll, sales/free-invoice checks enabled, and errors for both lines and posting. ARV2-dat-LOCAL gets a mandatory 10,000 SAR limit; ARV2-dat-USD a mandatory 5,000 SAR accounting-currency limit; FNV2-dat-CUSTOMER retains the unlimited zero/non-mandatory example. Warning and zero-mandatory examples are exercised in isolated CreditLimitPolicyTests, not by temporarily weakening the shared company policy.

Customer and company settings commit together in a serializable transaction, through CreditLimitService for the five company settings. The report saves previous values, requested values, persisted overview and unchanged financial document counts. A `.committed` receipt distinguishes a completed commit from a prepared report. Keep both files for the audit. Re-running intentionally reapplies these explicit fixture settings; normal seeding preserves operator-maintained CreditMax and MandatoryCreditLimit on AR and Foundation customers while still rejecting conflicts in the other fixture fields.
