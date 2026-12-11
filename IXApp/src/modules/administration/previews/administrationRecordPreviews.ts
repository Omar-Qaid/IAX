import { listRecordLoader, registerRecordPreview } from '@shared/components/record-preview';
import { ADMINISTRATION_ROUTE_PATHS } from '@modules/administration/routes/administrationRoutePaths';
import { sysBackgroundJobApi } from '../api/sysBackgroundJobApi';
import { sysNumberSequenceApi } from '../api/sysNumberSequenceApi';

/** Record preview entities (D365 hover cards) owned by System administration. */
export const ADMINISTRATION_RECORD_PREVIEWS = {
  NUMBER_SEQUENCE: 'numberSequence',
  BATCH_SERVICE: 'batchService',
} as const;

registerRecordPreview('numberSequence', {
  masterRoute: ADMINISTRATION_ROUTE_PATHS.NUMBER_SEQUENCES,
  load: listRecordLoader(sysNumberSequenceApi.list, (record) => String(record.recId)),
  fields: [
    {
      labelKey: 'fields.numberSequenceCode',
      defaultLabel: 'Number sequence code',
      value: 'numberSequence',
      lookup: true,
    },
    { labelKey: 'fields.name', defaultLabel: 'Name', value: 'txt' },
  ],
});

// No master page lists batch services; the card names the service behind the key.
registerRecordPreview('batchService', {
  load: listRecordLoader(sysBackgroundJobApi.services, (record) => record.serviceKey),
  fields: [
    {
      labelKey: 'batchJob.fields.serviceKey',
      defaultLabel: 'Service',
      value: 'serviceKey',
      lookup: true,
    },
    { labelKey: 'fields.name', defaultLabel: 'Name', value: 'name' },
  ],
});
