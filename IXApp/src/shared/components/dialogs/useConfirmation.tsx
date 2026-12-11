import React from 'react';
import { ConfirmationDialog, type ConfirmationDialogProps } from './ConfirmationDialog';

export type ConfirmationOptions = Pick<
  ConfirmationDialogProps,
  'title' | 'message' | 'confirmLabel' | 'cancelLabel' | 'severity'
>;

/**
 * Asks for confirmation in the shared ConfirmationDialog (themed, translated, RTL-aware) instead of
 * `window.confirm`. Render `confirmationDialog` once in the component, then
 * `if (!(await confirm({ message }))) return;`.
 */
export function useConfirmation(): {
  confirm: (options: ConfirmationOptions) => Promise<boolean>;
  confirmationDialog: React.ReactElement;
} {
  const [request, setRequest] = React.useState<{
    options: ConfirmationOptions;
    resolve: (confirmed: boolean) => void;
  } | null>(null);

  const confirm = React.useCallback(
    (options: ConfirmationOptions) =>
      new Promise<boolean>((resolve) => setRequest({ options, resolve })),
    []
  );

  const settle = (confirmed: boolean) => {
    request?.resolve(confirmed);
    setRequest(null);
  };

  const confirmationDialog = (
    <ConfirmationDialog
      {...request?.options}
      message={request?.options.message ?? ''}
      open={request !== null}
      onClose={() => settle(false)}
      onConfirm={() => settle(true)}
    />
  );

  return { confirm, confirmationDialog };
}
