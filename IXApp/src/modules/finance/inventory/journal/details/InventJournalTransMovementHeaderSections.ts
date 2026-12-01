import type { DetailSectionConfig } from '@patterns/list-details/types';
import { INVENTORY_ROUTE_PATHS } from '../../routes/inventoryRoutePaths';
import type { InventJournalTransMovementDocument } from './inventJournalTransMovementModel';

type T = (key: string, fallback: string) => string;
const label = (t: T, key: string, fallback: string) =>
  t(`inventJournalTransMovement.fields.${key}`, fallback);
const heading = (t: T, key: string, fallback: string) =>
  t(`inventJournalTransMovement.groups.${key}`, fallback);

/** Header field values the sections below read. */
export function movementHeaderValues(document: InventJournalTransMovementDocument | undefined) {
  return {
    journalId: document?.journalId ?? '',
    journalNameId: document?.journalNameId ?? '',
    description: document?.description ?? '',
    inventSiteId: document?.inventSiteId ?? '',
    inventLocationId: document?.inventLocationId ?? '',
    numOfLines: document?.numOfLines ?? 0,
    posted: document?.posted ?? false,
  };
}

/** Journal header details shown above the lines (D365 "Journal header details" FastTab). */
export function buildMovementHeaderSummary(t: T): DetailSectionConfig {
  return {
    id: 'journal-header-details',
    title: heading(t, 'journalHeaderDetails', 'Journal header details'),
    visualVariant: 'legalEntity',
    gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
    groups: [
      {
        id: 'journal',
        title: heading(t, 'journal', 'Journal'),
        fields: [
          {
            name: 'journalNameId',
            label: label(t, 'name', 'Name'),
            type: 'display',
            masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
          },
        ],
      },
      {
        id: 'inventory',
        title: heading(t, 'inventoryDimensions', 'Inventory dimensions'),
        fields: [
          { name: 'inventSiteId', label: label(t, 'site', 'Site'), type: 'display' },
          { name: 'inventLocationId', label: label(t, 'warehouse', 'Warehouse'), type: 'display' },
        ],
      },
      {
        id: 'posting',
        title: heading(t, 'posting', 'Posting'),
        fields: [
          { name: 'posted', label: label(t, 'posted', 'Posted'), type: 'boolean' },
          { name: 'numOfLines', label: label(t, 'lines', 'Lines'), type: 'display' },
        ],
      },
    ],
  };
}

/** Header view: the whole journal header. It is set up when the journal is created. */
export function buildInventJournalTransMovementHeaderSections(t: T): DetailSectionConfig[] {
  return [
    {
      id: 'identification',
      title: heading(t, 'identification', 'Identification'),
      visualVariant: 'legalEntity',
      gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
      groups: [
        {
          id: 'journal',
          title: heading(t, 'journal', 'Journal'),
          fields: [
            { name: 'journalId', label: label(t, 'journal', 'Journal'), type: 'display' },
            {
              name: 'journalNameId',
              label: label(t, 'name', 'Name'),
              type: 'display',
              masterRoute: INVENTORY_ROUTE_PATHS.JOURNAL_NAMES,
            },
            { name: 'description', label: label(t, 'description', 'Description'), type: 'display' },
          ],
        },
        {
          id: 'inventory',
          title: heading(t, 'inventoryDimensions', 'Inventory dimensions'),
          fields: [
            { name: 'inventSiteId', label: label(t, 'site', 'Site'), type: 'display' },
            {
              name: 'inventLocationId',
              label: label(t, 'warehouse', 'Warehouse'),
              type: 'display',
            },
          ],
        },
        {
          id: 'posting',
          title: heading(t, 'posting', 'Posting'),
          fields: [
            { name: 'posted', label: label(t, 'posted', 'Posted'), type: 'boolean' },
            { name: 'numOfLines', label: label(t, 'lines', 'Lines'), type: 'display' },
          ],
        },
      ],
    },
  ];
}
