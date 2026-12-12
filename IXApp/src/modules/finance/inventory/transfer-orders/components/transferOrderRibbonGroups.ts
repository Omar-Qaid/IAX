import type { ActionPaneRibbonGroup } from '@shared/components/action-pane/ActionPaneRibbon';

type Translate = (key: string, fallback: string) => string;

/**
 * D365 Transfer order action tab, shared by the transfer order list and details: Print, View
 * and Clean up. Basic inventory has none of these reports or inquiries, so they show disabled.
 */
export function transferOrderRibbonGroups(t: Translate): ActionPaneRibbonGroup[] {
  const unavailable = (id: string, fallback: string) => ({
    id,
    label: t(`inventTransferOrder.ribbon.${id}`, fallback),
    disabled: true,
    tooltip: t('common.notAvailableYet', 'Not available yet'),
  });
  return [
    {
      id: 'print',
      label: t('inventTransferOrder.ribbon.print', 'Print'),
      actions: [unavailable('transferOverview', 'Transfer overview')],
    },
    {
      id: 'view',
      label: t('inventTransferOrder.ribbon.view', 'View'),
      actions: [
        unavailable('history', 'Transfer order history'),
        unavailable('qualityOrders', 'Quality orders'),
        unavailable('nonConformances', 'Non conformances'),
      ],
    },
    {
      id: 'clean-up',
      label: t('inventTransferOrder.ribbon.cleanUp', 'Clean up'),
      actions: [unavailable('manualCorrection', 'Transfer order manual correction')],
    },
  ];
}
