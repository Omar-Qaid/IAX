import { createEntityApi } from '@core/api/createEntityApi';
/** terms: payment terms; methods: customer methods of payment; vendorMethods: vendor methods of payment. */
export type CustomerPaymentSetupKind = 'terms' | 'methods' | 'vendorMethods';
export interface CustomerPaymentSetupRecord {
  id: string;
  recId: number;
  code: string;
  description: string;
  days: number;
  months: number;
  /** Methods of payment: D365 account type (Ledger 0, Bank 6) and payment account (dynamic account). */
  accountType: number;
  paymentLedgerDimension: number;
  source: Record<string, unknown>;
}
interface Dto extends Record<string, unknown> {
  recId: number;
}
export const customerPaymentSetupApi = (kind: CustomerPaymentSetupKind) => {
  const term = kind === 'terms';
  return createEntityApi<Dto, CustomerPaymentSetupRecord>({
    endpoint: term
      ? '/v1/PaymTerm'
      : kind === 'vendorMethods'
        ? '/v1/VendPaymMode'
        : '/v1/CustPaymMode',
    resourceName: term
      ? 'payment terms'
      : kind === 'vendorMethods'
        ? 'vendor payment methods'
        : 'customer payment methods',
    toRecord: (dto) => ({
      id: String(dto.recId),
      recId: dto.recId,
      code: String(dto[term ? 'paymTermId' : 'paymMode'] ?? ''),
      description: String(dto[term ? 'description' : 'name'] ?? ''),
      days: Number(dto[term ? 'numOfDays' : 'discGraceDays'] ?? 0),
      months: Number(dto.numOfMonths ?? 0),
      accountType: Number(dto.accountType ?? 0),
      paymentLedgerDimension: Number(dto.paymentLedgerDimension ?? 0),
      source: dto,
    }),
    toDto: (record) => ({
      ...record.source,
      recId: record.recId,
      [term ? 'paymTermId' : 'paymMode']: record.code.trim(),
      [term ? 'description' : 'name']: record.description.trim(),
      [term ? 'numOfDays' : 'discGraceDays']: record.days,
      ...(term
        ? { numOfMonths: record.months }
        : {
            accountType: record.accountType,
            paymentLedgerDimension: record.paymentLedgerDimension || null,
          }),
    }),
  });
};
