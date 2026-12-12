import React from 'react';
import CheckIcon from '@mui/icons-material/Check';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import type { ColumnDef } from '@shared/components/data-grid/types';
import {
  ReadOnlyFieldGroups,
  type ReadOnlyFieldColumn,
} from '@shared/components/fields/ReadOnlyFieldGroups';
import type { LedgerTransVoucherRecord } from '../api/ledgerTransVoucherApi';

type Translate = (key: string, fallback?: string) => string;

/** Display formatters shared by Voucher transactions and Transactions for <account>. */
export function useLedgerTransFormat() {
  const { t, isRtl } = useAppTranslation();
  const tr = t as Translate;
  return React.useMemo(() => {
    const locale = isRtl ? 'ar-SA' : 'en-US';
    const money = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const rate = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    });
    const label = (group: string, value?: string) =>
      value ? tr(`ledgerTransVoucher.${group}.${value}`, value) : '';
    return {
      money: (value: number | undefined) => money.format(value ?? 0),
      rate: (value: number) => rate.format(value),
      postingLayer: (value?: string) => label('postingLayers', value),
      periodType: (value?: string) => label('periodTypes', value),
      transactionType: (value?: string) => label('transactionTypes', value),
    };
  }, [isRtl, tr]);
}

type LedgerTransRow = LedgerTransVoucherRecord & { id: string };

/**
 * The columns both ledger transaction inquiries show, keyed by field. Each page picks and orders
 * them as its D365 form does, so a column reads the same wherever it appears.
 */
export function useLedgerTransColumns(): Record<string, ColumnDef<LedgerTransRow>> {
  const { t } = useAppTranslation();
  const format = useLedgerTransFormat();
  return React.useMemo(
    () => ({
      journalNumber: {
        field: 'journalNumber',
        headerName: t('ledgerTransVoucher.journalNumber'),
        width: 150,
      },
      voucher: { field: 'voucher', headerName: t('ledgerTransVoucher.voucher'), width: 180 },
      transDate: {
        field: 'transDate',
        headerName: t('ledgerTransVoucher.date'),
        width: 120,
        valueGetter: ({ row }) => row.transDate.slice(0, 10),
      },
      yearClosed: {
        field: 'yearClosed',
        headerName: t('ledgerTransVoucher.yearClosed'),
        width: 100,
        align: 'center',
        renderCell: ({ row }) => (row.yearClosed ? <CheckIcon sx={{ fontSize: 16 }} /> : null),
      },
      periodType: {
        field: 'periodType',
        headerName: t('ledgerTransVoucher.periodType'),
        width: 120,
        valueGetter: ({ row }) => format.periodType(row.periodType),
      },
      ledgerAccount: {
        field: 'ledgerAccount',
        headerName: t('ledgerTransVoucher.ledgerAccount'),
        width: 240,
      },
      accountName: {
        field: 'accountName',
        headerName: t('ledgerTransVoucher.accountName'),
        width: 220,
      },
      description: {
        field: 'description',
        headerName: t('ledgerTransVoucher.description'),
        width: 220,
      },
      currencyCode: {
        field: 'currencyCode',
        headerName: t('ledgerTransVoucher.currency'),
        width: 90,
      },
      amountCur: {
        field: 'amountCur',
        headerName: t('ledgerTransVoucher.amountCur'),
        width: 170,
        align: 'right',
        renderCell: ({ row }) => format.money(row.amountCur),
      },
      amountMst: {
        field: 'amountMst',
        headerName: t('ledgerTransVoucher.amountMst'),
        width: 170,
        align: 'right',
        aggregate: 'sum',
        renderCell: ({ row }) => format.money(row.amountMst),
      },
      amountReporting: {
        field: 'amountReporting',
        headerName: t('ledgerTransVoucher.amountReporting'),
        width: 170,
        align: 'right',
        renderCell: ({ row }) => format.money(row.amountReporting),
      },
      postingType: {
        field: 'postingType',
        headerName: t('ledgerTransVoucher.postingType'),
        width: 190,
      },
      postingLayer: {
        field: 'postingLayer',
        headerName: t('ledgerTransVoucher.postingLayer'),
        width: 120,
        valueGetter: ({ row }) => format.postingLayer(row.postingLayer),
      },
    }),
    [format, t]
  );
}

/**
 * D365 General tab of a posted ledger line (LedgerTrans forms): ORIGIN, TYPE, PERIOD with AMOUNT,
 * REVERSED and REASON. Journal batch number, trace number and reason are not stored for a posted
 * line in this ERP, so they show empty with a hint instead of an invented value.
 */
export function LedgerTransGeneralTab({
  row,
}: {
  row: LedgerTransVoucherRecord | null;
}): React.ReactElement {
  const { t } = useAppTranslation();
  const format = useLedgerTransFormat();
  const field = (key: string) => t(`ledgerTransVoucher.generalTab.${key}`);
  const notStored = t('common.notAvailableYet');
  // D365 shows the rate the line was converted at; the posted amounts carry it.
  const exchangeRate = row && row.amountCur !== 0 ? row.amountMst / row.amountCur : 0;
  const columns: ReadOnlyFieldColumn[] = [
    [
      {
        title: field('origin'),
        fields: [
          { label: field('document'), value: row?.documentNumber },
          { label: field('documentDate'), value: row?.documentDate?.slice(0, 10) },
          { label: field('journalBatchNumber'), unavailableHint: notStored },
          { label: field('level'), value: row ? (row.level ?? 0) : '', kind: 'number' },
        ],
      },
    ],
    [
      {
        title: field('type'),
        fields: [
          { label: field('transactionType'), value: format.transactionType(row?.transactionType) },
          { label: t('ledgerTransVoucher.postingType'), value: row?.postingType },
          { label: field('crediting'), value: row?.crediting, kind: 'toggle' },
          { label: field('correction'), value: row?.correction, kind: 'toggle' },
          {
            label: t('ledgerTransVoucher.postingLayer'),
            value: format.postingLayer(row?.postingLayer),
          },
        ],
      },
    ],
    [
      {
        title: field('period'),
        fields: [{ label: field('reportingDate'), value: row?.reportingDate?.slice(0, 10) }],
      },
      {
        title: field('amount'),
        fields: [
          {
            label: field('quantity'),
            value: row ? format.money(row.quantity) : '',
            kind: 'number',
          },
          {
            label: field('exchangeRate'),
            value: row ? format.rate(exchangeRate) : '',
            kind: 'number',
          },
        ],
      },
    ],
    [
      {
        title: field('reversed'),
        fields: [
          { label: field('reversed'), value: row?.reversed, kind: 'toggle' },
          { label: field('traceNumber'), unavailableHint: notStored },
        ],
      },
    ],
    [
      {
        title: field('reason'),
        fields: [
          { label: field('reasonCode'), unavailableHint: notStored },
          { label: field('reasonComment'), unavailableHint: notStored },
        ],
      },
    ],
  ];
  return (
    <ReadOnlyFieldGroups columns={columns} yesLabel={t('common.yes')} noLabel={t('common.no')} />
  );
}
