import type { InventOnHandListRow } from '../api/inventOnHandApi';
import type {
  InventDimensionsDisplay,
  InventDisplayDimension,
} from './InventDimensionsDisplayDialog';
export const ON_HAND_DIMENSIONS = {
  site: 'site',
  warehouse: 'warehouse',
  location: 'location',
  batch: 'batchNumber',
  serial: 'serialNumber',
  status: 'inventoryStatus',
  licensePlate: 'licensePlate',
} as const;
const quantities = [
  'physicalInventory',
  'physicalReserved',
  'availablePhysical',
  'orderedInTotal',
  'onOrder',
  'orderedReserved',
  'availableForReservation',
  'totalAvailable',
] as const;
/** Preserve server-calculated availability; filter detail rows before summing hidden dimensions. */
export function aggregateInventOnHandRows(
  rows: InventOnHandListRow[],
  display: InventDimensionsDisplay
): InventOnHandListRow[] {
  const groups = new Map<string, InventOnHandListRow>();
  for (const row of rows) {
    const id = JSON.stringify([
      row.itemNumber,
      ...display.dimensions.map((d) => row[ON_HAND_DIMENSIONS[d]]),
    ]);
    const current = groups.get(id);
    if (current) {
      for (const field of quantities) current[field] += row[field];
    } else {
      const group = { ...row, id };
      for (const dimension of Object.keys(ON_HAND_DIMENSIONS) as InventDisplayDimension[]) {
        if (!display.dimensions.includes(dimension)) group[ON_HAND_DIMENSIONS[dimension]] = '';
      }
      groups.set(id, group);
    }
  }
  return [...groups.values()].filter(
    (row) =>
      display.closedTransactions ||
      [
        'physicalInventory',
        'physicalReserved',
        'orderedInTotal',
        'onOrder',
        'orderedReserved',
      ].some((field) => row[field as keyof InventOnHandListRow] !== 0)
  );
}
