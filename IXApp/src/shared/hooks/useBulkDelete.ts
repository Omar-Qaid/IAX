import { useCallback } from 'react';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { errorMessage } from '@core/errors/errorMessage';
import { useNotifications } from './useNotifications';

/**
 * The `onDelete` a list page hands to its CRUD configuration: delete the selected
 * rows, reload, and report the outcome once. A refusal is shown with the server's
 * message, so the page does not repeat the try/notify block.
 *
 * ```ts
 * crud: { onDelete: useBulkDelete(api.remove, refresh) }
 * ```
 */
export function useBulkDelete<T>(
  remove: (record: T) => Promise<unknown>,
  refresh: () => Promise<unknown> | unknown
): (rows: T[]) => Promise<void> {
  const { t } = useAppTranslation();
  const { notifySuccess, notifyError } = useNotifications();

  return useCallback(
    async (rows: T[]) => {
      try {
        await Promise.all(rows.map((row) => remove(row)));
        await refresh();
        notifySuccess(t('messages.deletedSuccessfully'));
      } catch (error) {
        notifyError(errorMessage(error, t('errors.deleteFailed')));
      }
    },
    [remove, refresh, notifySuccess, notifyError, t]
  );
}
