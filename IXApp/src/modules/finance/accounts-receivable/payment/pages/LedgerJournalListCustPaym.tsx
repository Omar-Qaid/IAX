import React from 'react';
import { CUSTOMER_PAYMENT_JOURNAL } from '../customerPaymentJournal';
import { LedgerJournalListPage } from '../../../general-ledger/journal/pages/LedgerJournalListPage';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { CustPaymentReversalDrawer } from '../components/CustPaymentReversalDrawer';
import type { LedgerJournalKind } from '../../../general-ledger/journal/config/journalKinds';

/** D365 LedgerJournalTable form for customer payment journals. */
export function LedgerJournalListCustPaym() {
  const company = useCompanyStore((s) => s.currentCompany);
  const { hasPermission } = useAuth();
  const { t } = useAppTranslation();
  const [selected, setSelected] = React.useState<{ company: string; journalNum: string } | null>(
    null
  );
  const kind: LedgerJournalKind = {
    ...CUSTOMER_PAYMENT_JOURNAL,
    customize: {
      ...CUSTOMER_PAYMENT_JOURNAL.customize,
      listCommands: (journal) =>
        hasPermission(PERMISSIONS.CUSTOMER_PAYMENT_POST)
          ? [
              {
                id: 'reverse-customer-payment',
                label: t('arOperations.reversePayment', 'Reverse customer payment'),
                requiresSelection: true,
                disabled: !journal || journal.posted !== 1 || Boolean(journal.originalJournalNum),
                onClick: () => {
                  if (journal?.posted === 1 && !journal.originalJournalNum)
                    setSelected({ company, journalNum: journal.journalNum });
                },
              },
            ]
          : [],
    },
  };
  return (
    <>
      <LedgerJournalListPage kind={kind} />
      {selected?.company === company && (
        <CustPaymentReversalDrawer
          key={`${company}:${selected.journalNum}`}
          journalNum={selected.journalNum}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
