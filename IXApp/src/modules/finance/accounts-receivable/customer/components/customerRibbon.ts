import type { ActionPaneRibbonGroup } from '@shared/components/action-pane/ActionPaneRibbon';

interface CustomerRibbonContext {
  saved: boolean;
  hasParty: boolean;
  canReadBalances: boolean;
  onContacts: () => void;
  onViewContacts?: () => void;
  onNewContact?: () => void;
  onBankAccounts?: () => void;
  onChangePartyAssociation?: () => void;
  onBalance: () => void;
  onStatistics?: () => void;
  onAging?: () => void;
  onTransactions?: () => void;
  onGlobalTransactions?: () => void;
  onOpenTransactions?: () => void;
  onAttachments: () => void;
}

/** Only basic ERP actions with a confirmed, implemented destination belong in this tab. */
export function buildCustomerRibbonGroups(
  tr: (key: string, fallback: string) => string,
  context: CustomerRibbonContext
): ActionPaneRibbonGroup[] {
  const groups: ActionPaneRibbonGroup[] = [
    {
      id: 'accounts',
      label: tr('customerRibbon.groups.accounts', 'Accounts'),
      actions: [
        ...(context.onBankAccounts
          ? [
              {
                id: 'bank-accounts',
                label: tr('customerBankAccounts.title', 'Customer bank accounts'),
                disabled: !context.saved,
                onClick: context.onBankAccounts,
              },
            ]
          : []),
        {
          id: 'contacts',
          label: context.onViewContacts
            ? tr('contactPerson.contacts', 'Contacts')
            : tr('customerDetails.sections.contacts', 'Contact information'),
          disabled: !context.saved || !context.hasParty,
          onClick: context.onContacts,
          items: context.onViewContacts
            ? [
                {
                  id: 'view-contacts',
                  label: tr('contactPerson.view', 'View contacts'),
                  onClick: context.onViewContacts,
                },
                ...(context.onNewContact
                  ? [
                      {
                        id: 'new-contact',
                        label: tr('contactPerson.new', 'New contact'),
                        onClick: context.onNewContact,
                      },
                    ]
                  : []),
                {
                  id: 'communication',
                  label: tr('customerDetails.sections.contacts', 'Contact information'),
                  onClick: context.onContacts,
                },
              ]
            : undefined,
        },
        ...(context.onChangePartyAssociation
          ? [
              {
                id: 'change-party-association',
                label: tr(
                  'customerRibbon.actions.changePartyAssociation',
                  'Change party association'
                ),
                disabled: !context.saved,
                onClick: context.onChangePartyAssociation,
              },
            ]
          : []),
      ],
    },
  ];
  if (context.canReadBalances && context.onOpenTransactions)
    groups.push({
      id: 'transactions',
      label: tr('customerRibbon.groups.transactions', 'Transactions'),
      actions: [
        {
          id: 'transactions',
          label: tr('customerRibbon.actions.transactions', 'Transactions'),
          disabled: !context.saved,
          onClick: context.onTransactions,
        },
        ...(context.onGlobalTransactions
          ? [
              {
                id: 'global-transactions',
                label: tr('customerRibbon.actions.globalTransactions', 'Global transactions'),
                disabled: !context.saved,
                onClick: context.onGlobalTransactions,
              },
            ]
          : []),
        {
          id: 'open-transactions',
          label: tr('partyBalance.openTransactions', 'Open transactions'),
          disabled: !context.saved,
          onClick: context.onOpenTransactions,
        },
      ],
    });
  if (context.canReadBalances)
    groups.push({
      id: 'balance',
      label: tr('customerRibbon.groups.balance', 'Balance'),
      actions: [
        {
          id: 'balance',
          label: tr('customerRibbon.actions.balance', 'Balance'),
          disabled: !context.saved,
          onClick: context.onBalance,
        },
        ...(context.onStatistics
          ? [
              {
                id: 'statistics',
                label: tr('customerRibbon.actions.statistics', 'Statistics'),
                disabled: !context.saved,
                onClick: context.onStatistics,
              },
            ]
          : []),
        ...(context.onAging
          ? [
              {
                id: 'aging',
                label: tr('customerRibbon.actions.aging', 'Aging'),
                disabled: !context.saved,
                onClick: context.onAging,
              },
            ]
          : []),
      ],
    });
  groups.push({
    id: 'attachments',
    label: tr('customerRibbon.groups.attachments', 'Attachments'),
    actions: [
      {
        id: 'attachments',
        label: tr('customerRibbon.actions.attachments', 'Attachments'),
        disabled: !context.saved,
        onClick: context.onAttachments,
      },
    ],
  });
  return groups;
}
