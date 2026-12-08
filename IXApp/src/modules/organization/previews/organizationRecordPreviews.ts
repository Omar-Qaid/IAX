import { listRecordLoader, registerRecordPreview } from '@shared/components/record-preview';
import { ROUTE_PATHS } from '@app/routes/routePaths';
import { hcmWorkerApi, type HcmWorkerRecord } from '../api/hcmWorkerApi';

/** Record preview entities (D365 hover cards) owned by Organization administration. */
export const ORGANIZATION_RECORD_PREVIEWS = { WORKER: 'hcmWorker' } as const;

registerRecordPreview<HcmWorkerRecord>('hcmWorker', {
  masterRoute: ROUTE_PATHS.ORGANIZATION_ADMINISTRATION.HCM_WORKERS,
  load: listRecordLoader(hcmWorkerApi.list, (record) => String(record.recordId)),
  fields: [
    {
      labelKey: 'fields.personnelNumber',
      defaultLabel: 'Personnel number',
      value: 'personnelNumber',
      lookup: true,
    },
    {
      labelKey: 'fields.name',
      defaultLabel: 'Name',
      value: (record) => record.name ?? '',
    },
  ],
});
