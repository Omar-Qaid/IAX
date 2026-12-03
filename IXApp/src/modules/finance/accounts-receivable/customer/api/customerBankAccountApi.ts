import { createEntityApi } from '@core/api/createEntityApi';
export interface CustomerBankAccountDto extends Record<string, unknown> {
  recId: number;
  accountId: string;
  custAccount: string;
  name: string;
  accountNum: string;
}
export type CustomerBankAccount = CustomerBankAccountDto & { id: string };
export const customerBankAccountApi = createEntityApi<CustomerBankAccountDto, CustomerBankAccount>({
  endpoint: '/v1/CustBankAccount',
  resourceName: 'customer bank accounts',
  toRecord: (dto) => ({ ...dto, id: String(dto.recId) }),
  toDto: ({ id, ...dto }) => {
    void id;
    return dto;
  },
});
