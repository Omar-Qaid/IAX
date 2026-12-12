import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { CustOpenInvoices } from '@modules/finance/accounts-receivable/invoice/pages/CustOpenInvoices';

const state = vi.hoisted(() => ({ permitted: true, props: null as any, queries: [] as any[] }));
vi.mock('@patterns/simple-list/SimpleListPage', () => ({
  SimpleListPage: (props: unknown) => {
    state.props = props;
    return null;
  },
}));
vi.mock('@core/auth/useAuth', () => ({
  useAuth: () => ({ hasPermission: () => state.permitted }),
}));
vi.mock('@core/company/useCompanyStore', () => ({ useCompanyStore: () => 'HBMC' }));
vi.mock('@core/localization/useAppTranslation', () => ({
  useAppTranslation: () => ({ t: (key: string) => key, isRtl: false }),
}));
vi.mock('@tanstack/react-query', () => ({
  useQuery: (options: unknown) => {
    state.queries.push(options);
    return {
      data: [
        {
          openRecId: 7,
          transRecId: 70,
          invoice: 'INV-25-00017381',
          accountNum: 'C-0000001',
          invoiceAmount: 67206,
          payments: 35617.02,
          amountNotSettled: 31588.98,
          journal: null,
        },
      ],
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    };
  },
}));
afterEach(() => {
  cleanup();
  state.permitted = true;
  state.props = null;
  state.queries.length = 0;
});

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/accounts-receivable/CustOpenInvoicesListPage']}>
      <CustOpenInvoices />
    </MemoryRouter>
  );

it('lists open invoices read-only in the D365 column order, without credit notes', () => {
  renderPage();
  expect(state.props.enterpriseConfig.readOnly).toBe(true);
  expect(state.queries[0].queryKey).toEqual(['cust-open-invoices', 'HBMC', false]);
  expect(state.props.columns.map((column: any) => column.field)).toEqual([
    'invoice',
    'accountNum',
    'name',
    'transDate',
    'dueDate',
    'invoiceAmount',
    'currencyCode',
    'payments',
    'amountNotSettled',
    'department',
    'costCenter',
    'worker',
    'workerName',
  ]);
  const row = state.props.dataSource.rows[0];
  expect(row.id).toBe('7');
  const notSettled = state.props.columns.find((item: any) => item.field === 'amountNotSettled');
  expect(notSettled.renderCell({ row })).toBe('31,588.98');
});

it('does not fetch without view permission', () => {
  state.permitted = false;
  renderPage();
  expect(state.queries.every((query: any) => query.enabled === false)).toBe(true);
  expect(state.props).toBeNull();
});
