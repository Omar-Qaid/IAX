import {
  matchesEnterpriseFilter,
  type EnterpriseFilterCondition,
} from '@shared/components/data-grid/EnterpriseFilterPanel';
import type { InventTransRecord } from '../api/inventTransApi';
const fields = ['site', 'warehouse', 'batchNumber', 'serialNumber'];
const operators = ['contains', 'equals', 'startsWith', 'endsWith', 'notEquals', 'doesNotContain'];
/** Only the supported inventory dimensions may be carried from the on-hand filter pane. */
export function parseInventoryTransactionFilters(value: string): EnterpriseFilterCondition[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is EnterpriseFilterCondition =>
        item != null &&
        typeof item === 'object' &&
        fields.includes(item.field) &&
        operators.includes(item.operator) &&
        typeof item.value === 'string'
    );
  } catch {
    return [];
  }
}
export function matchesInventoryTransactionFilters(
  row: InventTransRecord,
  conditions: EnterpriseFilterCondition[],
  locale: string
): boolean {
  return conditions.every((condition) =>
    matchesEnterpriseFilter(row[condition.field as keyof InventTransRecord], condition, locale)
  );
}
