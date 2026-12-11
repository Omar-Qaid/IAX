import { listRecordLoader, registerRecordPreview } from '@shared/components/record-preview';
import { ORGANIZATION_ROUTE_PATHS } from '@modules/organization/routes/organizationRoutePaths';
import {
  organizationStructureApi,
  type OrganizationPosition,
} from '../api/organizationStructureApi';
import { hcmWorkerApi, type HcmWorkerRecord } from '../api/hcmWorkerApi';
import { todayIsoDate } from '@core/utilities/dateUtils';

/** Record preview entities (D365 hover cards) owned by Organization administration. */
export const ORGANIZATION_RECORD_PREVIEWS = {
  WORKER: 'hcmWorker',
  POSITION: 'hcmPosition',
} as const;

registerRecordPreview<HcmWorkerRecord>('hcmWorker', {
  masterRoute: ORGANIZATION_ROUTE_PATHS.HCM_WORKERS,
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

// Keyed by position record ID, as the reporting lines store it; positions valid today.
registerRecordPreview<OrganizationPosition>('hcmPosition', {
  masterRoute: ORGANIZATION_ROUTE_PATHS.HCM_POSITIONS,
  load: listRecordLoader(
    (signal) => organizationStructureApi.positions(todayIsoDate(), signal),
    (record) => String(record.id)
  ),
  fields: [
    { labelKey: 'fields.position', defaultLabel: 'Position', value: 'code', lookup: true },
    { labelKey: 'fields.description', defaultLabel: 'Description', value: 'name' },
  ],
});
