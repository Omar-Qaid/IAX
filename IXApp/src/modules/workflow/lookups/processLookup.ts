import { filterBySearchText, lookupPageOf } from '@shared/components/lookups/lookupPage';
import { wfProcessApi } from '../api/wfProcessApi';

export const processLookupColumns = [
  { field: 'code', header: 'wfProcess.fields.code', width: 120 },
  { field: 'name', header: 'wfProcess.fields.name', flex: 1, showInRtl: false },
  { field: 'nameAlias', header: 'workflowSetup.fields.nameAlias', flex: 1, showInLtr: false },
] as const;

export const fetchProcessPage = async ({
  pageNumber,
  pageSize,
  search,
  signal,
}: {
  pageNumber: number;
  pageSize: number;
  search: string;
  signal?: AbortSignal;
}) => {
  const processes = await wfProcessApi.list(signal);
  const filtered = filterBySearchText(
    processes,
    search,
    (process) => `${process.code ?? ''} ${process.name ?? ''} ${process.nameAlias ?? ''}`
  );
  return lookupPageOf(filtered, pageNumber, pageSize);
};
