import { afterEach, describe, expect, it } from 'vitest';
import { loadDimensionsDisplay } from '@modules/finance/inventory/inquiries/components/InventDimensionsDisplayDialog';
import { aggregateInventOnHandRows } from '@modules/finance/inventory/inquiries/components/aggregateInventOnHandRows';
import type { InventOnHandListRow } from '@modules/finance/inventory/inquiries/api/inventOnHandApi';
import {
  newTransferDocument,
  newTransferLine,
} from '@modules/finance/inventory/transfer-orders/details/inventTransferOrderModel';
afterEach(() => localStorage.clear());
const row = (warehouse: string, quantity: number): InventOnHandListRow => ({
  id: warehouse,
  itemNumber: 'A',
  productName: 'Item A',
  searchName: 'A',
  site: '1',
  warehouse,
  location: '',
  batchNumber: '',
  serialNumber: '',
  inventoryStatus: '',
  licensePlate: '',
  physicalInventory: quantity,
  physicalReserved: 0,
  availablePhysical: quantity,
  orderedInTotal: 0,
  onOrder: 0,
  orderedReserved: 0,
  availableForReservation: quantity,
  totalAvailable: quantity,
  inventoryUnit: 'ea',
  productIdentification: 'A',
});
describe('inventory reference regressions', () => {
  it('does not reuse a remaining line number after deletion', () => {
    const doc = newTransferDocument();
    doc.lines = [1, 3].map((lineNum) => ({ ...newTransferLine(doc), lineNum }));
    expect(newTransferLine(doc).lineNum).toBe(4);
  });
  it('rejects malformed persisted dimension arrays', () => {
    localStorage.setItem('dims', JSON.stringify({ dimensions: 'site' }));
    expect(loadDimensionsDisplay('dims', { dimensions: [] })).toEqual({ dimensions: [] });
  });
  it('drops unsupported and duplicate saved dimensions', () => {
    localStorage.setItem(
      'dims',
      JSON.stringify({ dimensions: ['site', 'site', 'unknown'], closedTransactions: 'false' })
    );
    expect(loadDimensionsDisplay('dims', { dimensions: [], closedTransactions: false })).toEqual({
      dimensions: ['site'],
      closedTransactions: false,
    });
  });
  it('sums hidden dimensions and preserves item boundaries', () => {
    const result = aggregateInventOnHandRows(
      [row('11', 4), row('12', 6), { ...row('11', 9), itemNumber: 'B' }],
      { dimensions: [] }
    );
    expect(result.map((x) => [x.itemNumber, x.physicalInventory, x.warehouse])).toEqual([
      ['A', 10, ''],
      ['B', 9, ''],
    ]);
  });
  it('filters detailed rows before aggregating hidden warehouse', () => {
    const detail = [row('11', 4), row('12', 6)];
    expect(
      aggregateInventOnHandRows(
        detail.filter((x) => x.warehouse === '11'),
        { dimensions: [] }
      )[0].physicalInventory
    ).toBe(4);
    expect(aggregateInventOnHandRows(detail, { dimensions: ['warehouse'] })).toHaveLength(2);
  });
  it('removes closed groups after quantities cancel, unless explicitly included', () => {
    const detail = [row('11', 4), row('12', -4)];
    expect(aggregateInventOnHandRows(detail, { dimensions: [] })).toEqual([]);
    expect(
      aggregateInventOnHandRows(detail, { dimensions: [], closedTransactions: true })
    ).toHaveLength(1);
  });
});
