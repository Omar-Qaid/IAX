import { listRecordLoader, registerRecordPreview } from '@shared/components/record-preview';
import { ROUTE_PATHS } from '@app/routes/routePaths';
import { sysNumberSequenceApi } from '../api/sysNumberSequenceApi';

/** Record preview entities (D365 hover cards) owned by System administration. */
export const ADMINISTRATION_RECORD_PREVIEWS = { NUMBER_SEQUENCE: 'numberSequence' } as const;

registerRecordPreview('numberSequence', {
  masterRoute: ROUTE_PATHS.SYSTEM_ADMINISTRATION.NUMBER_SEQUENCES,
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
