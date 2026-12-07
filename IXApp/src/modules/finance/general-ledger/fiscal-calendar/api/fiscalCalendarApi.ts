import { apiClient } from '@core/api/apiClient';
import type { ApiResponse } from '@core/api/apiResponse';
import { requireApiData } from '@core/api/apiResponseData';

/** D365 FiscalCalendar. */
export interface FiscalCalendarRecord {
  recId: number;
  calendarId: string;
  description: string;
}

/** D365 FiscalCalendarYear. */
export interface FiscalCalendarYearRecord {
  recId: number;
  fiscalCalendar: number;
  name: string;
  startDate: string;
  endDate: string;
}

/** FiscalPeriodType: 0 Operating, 1 Opening, 2 Closing, 3 Adjustment. */
export type FiscalPeriodType = 0 | 1 | 2 | 3;

/** D365 FiscalCalendarPeriod. */
export interface FiscalCalendarPeriodRecord {
  recId: number;
  fiscalCalendar: number;
  fiscalCalendarYear: number;
  name: string;
  shortName: string;
  type: FiscalPeriodType;
  startDate: string;
  endDate: string;
  month: number;
  quarter: number;
}

/** FiscalPeriodStatus: 0 Open, 1 On hold, 2 Permanently closed, 3 Year closed. */
export type FiscalPeriodStatus = 0 | 1 | 2 | 3;

/** D365 LedgerFiscalCalendarPeriod: one ledger's status of one period. */
export interface LedgerFiscalCalendarPeriodRecord {
  recId: number;
  ledger: number;
  fiscalCalendarPeriod: number;
  status: FiscalPeriodStatus;
}

/** LedgerPeriodAccessLevel: 0 All, 1 None, 2 User group. */
export type LedgerPeriodAccessLevel = 0 | 1 | 2;

/** D365 LedgerPeriodModuleAccessControl: who may post into a period, per module. */
export interface LedgerPeriodModuleAccessRecord {
  recId: number;
  ledgerFiscalCalendarPeriod: number;
  ledgerAccessLevel: LedgerPeriodAccessLevel;
  taxAccessLevel: LedgerPeriodAccessLevel;
  bankAccessLevel: LedgerPeriodAccessLevel;
  custAccessLevel: LedgerPeriodAccessLevel;
  vendAccessLevel: LedgerPeriodAccessLevel;
  inventAccessLevel: LedgerPeriodAccessLevel;
  ledgerUserGroupInfo: string;
  taxUserGroupInfo: string;
  bankUserGroupInfo: string;
  custUserGroupInfo: string;
  vendUserGroupInfo: string;
  inventUserGroupInfo: string;
}

/** Module access columns of the Legal entities grid, in the form's order. */
export const MODULE_ACCESS_FIELDS = [
  'ledgerAccessLevel',
  'taxAccessLevel',
  'bankAccessLevel',
  'custAccessLevel',
  'vendAccessLevel',
  'inventAccessLevel',
] as const;
export type ModuleAccessField = (typeof MODULE_ACCESS_FIELDS)[number];

async function list<T>(path: string, name: string, signal?: AbortSignal): Promise<T[]> {
  const { data } = await apiClient.get<ApiResponse<T[]>>(path, { signal });
  return requireApiData(data, name);
}

export const fiscalCalendarApi = {
  calendars: (signal?: AbortSignal) =>
    list<FiscalCalendarRecord>('/v1/FiscalCalendar', 'fiscal calendar', signal),
  years: (signal?: AbortSignal) =>
    list<FiscalCalendarYearRecord>('/v1/FiscalCalendarYear', 'fiscal year', signal),
  periods: (signal?: AbortSignal) =>
    list<FiscalCalendarPeriodRecord>('/v1/FiscalCalendarPeriod', 'fiscal period', signal),
  async createCalendar(calendarId: string, description: string): Promise<FiscalCalendarRecord> {
    const { data } = await apiClient.post<ApiResponse<FiscalCalendarRecord>>('/v1/FiscalCalendar', {
      recId: 0,
      calendarId,
      description,
    });
    return requireApiData(data, 'fiscal calendar');
  },
  async updateCalendar(record: FiscalCalendarRecord): Promise<FiscalCalendarRecord> {
    const { data } = await apiClient.put<ApiResponse<FiscalCalendarRecord>>(
      `/v1/FiscalCalendar/${record.recId}`,
      record
    );
    return requireApiData(data, 'fiscal calendar');
  },
  async deleteCalendar(recId: number): Promise<void> {
    await apiClient.delete(`/v1/FiscalCalendar/${recId}`);
  },
  /** D365 New year: the year with its opening, operating and closing periods. */
  async createYear(input: {
    fiscalCalendar: number;
    name: string;
    startDate: string;
    endDate: string;
    periodLengthMonths: number;
  }): Promise<void> {
    await apiClient.post('/v1/FiscalCalendarYear/with-periods', input);
  },
  async renameYear(record: FiscalCalendarYearRecord, name: string): Promise<void> {
    await apiClient.put(`/v1/FiscalCalendarYear/${record.recId}`, { ...record, name });
  },
  async deleteYear(recId: number): Promise<void> {
    await apiClient.delete(`/v1/FiscalCalendarYear/${recId}/with-periods`);
  },
  async updatePeriod(record: FiscalCalendarPeriodRecord): Promise<void> {
    await apiClient.put(`/v1/FiscalCalendarPeriod/${record.recId}`, record);
  },
  ledgerPeriods: (signal?: AbortSignal) =>
    list<LedgerFiscalCalendarPeriodRecord>('/v1/LedgerFiscalCalendarPeriod', 'ledger period', signal),
  /** Period status changes only through the guarded action (a closed period never reopens). */
  async setPeriodStatus(recId: number, status: FiscalPeriodStatus): Promise<void> {
    await apiClient.post(`/v1/LedgerFiscalCalendarPeriod/${recId}/status`, { status });
  },
  moduleAccess: (signal?: AbortSignal) =>
    list<LedgerPeriodModuleAccessRecord>(
      '/v1/LedgerPeriodModuleAccessControl',
      'module access',
      signal
    ),
  async saveModuleAccess(record: LedgerPeriodModuleAccessRecord): Promise<void> {
    if (record.recId)
      await apiClient.put(`/v1/LedgerPeriodModuleAccessControl/${record.recId}`, record);
    else await apiClient.post('/v1/LedgerPeriodModuleAccessControl', record);
  },
};
