import { useCallback } from 'react';
import { useAppTranslation } from '@core/localization/useAppTranslation';

/** D365 InventTransferStatus labels. */
export function useTransferStatusLabel(): (status: number) => string {
  const { t } = useAppTranslation();
  return useCallback(
    (status: number) =>
      [
        t('inventTransferOrder.status.created', 'Created'),
        t('inventTransferOrder.status.shipped', 'Shipped'),
        t('inventTransferOrder.status.received', 'Received'),
        t('inventTransferOrder.status.cancelled', 'Cancelled'),
      ][status] ?? String(status),
    [t]
  );
}
