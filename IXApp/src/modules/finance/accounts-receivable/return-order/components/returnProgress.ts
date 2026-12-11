import type { SalesOrderLineRecord } from '../../sales-order/api/salesOrderLinesApi';
import type { ReturnDispositionCode } from '../api/custReturnApi';

/** Use persisted remaining quantities; never repeat the original ordered quantity on resume. */
export function returnProgress(lines: SalesOrderLineRecord[], codes: ReturnDispositionCode[]) {
  const active = lines.filter((line) => line.salesStatus !== 'Canceled');
  const receipts: { salesLineRecId: number; qty: number }[] = [];
  let creditable = false;
  let complete = active.length > 0;
  for (const line of active) {
    const physical = line.remainSalesPhysical;
    const financial = line.remainSalesFinancial;
    if (
      physical === undefined ||
      financial === undefined ||
      !Number.isFinite(physical) ||
      !Number.isFinite(financial)
    )
      return { stage: 'receive' as const, receipts: [], valid: false };
    const action = codes.find(
      (code) => code.dispositionCodeId === line.returnDispositionCodeId
    )?.dispositionAction;
    if (action !== 1 && action !== 2)
      return { stage: 'receive' as const, receipts: [], valid: false };
    if (financial < 0) complete = false;
    if (action === 1 && physical < 0)
      receipts.push({ salesLineRecId: Number(line.id), qty: -physical });
    if ((action === 1 ? physical - financial : -financial) > 0) creditable = true;
  }
  return {
    stage: complete
      ? ('done' as const)
      : receipts.length
        ? ('receive' as const)
        : ('credit' as const),
    receipts,
    valid: active.length > 0 && (complete || receipts.length > 0 || creditable),
  };
}
