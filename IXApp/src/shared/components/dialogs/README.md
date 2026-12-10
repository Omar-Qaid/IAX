# Dialogs

Provides `AppDialog`, action layout, confirmation/delete dialogs, `FormDialog`, lookup/process dialogs, `AppHistoryDrawer`, typed contracts, and `useDialog`. Feature code owns submitted data and mutations; dialogs own focus/modal presentation and confirmation interaction.

Ask for confirmation with `useConfirmation()` (an awaitable `confirm` plus the `ConfirmationDialog` element to render), not `window.confirm`.

Use the smallest appropriate surface and expose loading/error state explicitly.

[Dialog guide](../../../../docs/shared/dialogs.md) · [Dialog FastTabs pattern](../../../patterns/dialog-fast-tabs/README.md)
