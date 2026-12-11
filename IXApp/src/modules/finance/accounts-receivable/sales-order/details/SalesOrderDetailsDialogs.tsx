import React from 'react';
import { Alert, Snackbar } from '@mui/material';
import { LogisticsPostalAddressDrawer } from '@modules/Shared/components/logistics/LogisticsPostalAddressDrawer';
import { DocumentTotalsDrawer } from '@patterns/document/DocumentTotalsDrawer';
import { DocumentCopyDrawer } from '@patterns/document/DocumentCopyDrawer';
import { salesOrderCopyApi } from '../api/salesOrderCopyApi';
import { SalesOrderConfirmationDialog } from '../../sales-order-confirm/components/SalesOrderConfirmationDialog';
import { SalesOrderPackingSlipPostingDialog } from '../components/SalesOrderPackingSlipPostingDialog';
import { SalesOrderInvoicePostingDialog } from '../components/SalesOrderInvoicePostingDialog';
import type { SalesOrderDocumentView } from './useSalesOrderDocument';
import type { buildSalesOrderTotals } from './salesOrderTotals';
import { errorMessage } from '@core/errors/errorMessage';
import { CustReturnOrderDialog } from '../../return-order/components/CustReturnOrderDialog';

type DialogScope = SalesOrderDocumentView & ReturnType<typeof buildSalesOrderTotals>;

/** Dialog workflows shared by the original and master-details sales-order pages. */
export function SalesOrderDetailsDialogs({ scope }: { scope: DialogScope }): React.ReactElement {
  const {
    order,
    t,
    invalidateOrder,
    canEditHeader,
    canInvoice,
    activeHeader,
    saveNewDeliveryAddress,
    deliveryAddressDrawerOpen,
    setDeliveryAddressDrawerOpen,
    deliveryAddressInitialData,
    totalsOpen,
    setTotalsOpen,
    totalsSections,
    confirmationsOpen,
    setConfirmationsOpen,
    packingSlipPostingOpen,
    setPackingSlipPostingOpen,
    invoicePostingOpen,
    setInvoicePostingOpen,
    confirmationMode,
    confirmNowError,
    setConfirmNowError,
    copyMode,
    setCopyMode,
    setCopySourceId,
    copyBusy,
    setCopyBusy,
    copyError,
    setCopyError,
    copySourcesQuery,
    copyLinesQuery,
  } = scope;
  return (
    <>
      {scope.returnOpen && (
        <CustReturnOrderDialog
          key={`${scope.company}:${order.id}`}
          open
          custAccount={order.invoiceAccount || order.customerAccount}
          customerName={order.customerName}
          canPost={scope.canPostReturn}
          initialReturnId={order.salesType === 4 ? order.recId : undefined}
          sourceSalesId={order.salesType === 4 ? undefined : order.salesId}
          onClose={() => {
            scope.setReturnOpen(false);
            void invalidateOrder(order.id);
          }}
        />
      )}
      <DocumentTotalsDrawer
        open={totalsOpen}
        onClose={() => setTotalsOpen(false)}
        title={t('salesOrder.ui.totals')}
        viewLabel={t('pages.customers.standardView')}
        sections={totalsSections}
        okLabel={t('common.ok', 'OK')}
      />
      <Snackbar
        open={Boolean(confirmNowError)}
        onClose={() => setConfirmNowError('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity="error" onClose={() => setConfirmNowError('')}>
          {confirmNowError}
        </Alert>
      </Snackbar>
      <SalesOrderConfirmationDialog
        open={confirmationsOpen}
        mode={confirmationMode}
        orderId={order.id}
        salesId={order.salesId}
        customerName={order.customerName}
        canPost={Boolean(canEditHeader) && !activeHeader}
        onClose={() => setConfirmationsOpen(false)}
        onPosted={async () => {
          await Promise.all([invalidateOrder(order.id)]);
        }}
      />
      <SalesOrderPackingSlipPostingDialog
        open={packingSlipPostingOpen}
        orderId={order.id}
        salesId={order.salesId}
        canPost={Boolean(canEditHeader) && !activeHeader}
        onClose={() => setPackingSlipPostingOpen(false)}
        onPosted={async () => {
          await Promise.all([invalidateOrder(order.id)]);
        }}
      />
      <SalesOrderInvoicePostingDialog
        open={invoicePostingOpen}
        orderId={order.id}
        salesId={order.salesId}
        customerName={order.customerName}
        currencyCode={order.currencyCode}
        canPost={canInvoice && !activeHeader}
        onClose={() => setInvoicePostingOpen(false)}
        onPosted={async () => {
          await Promise.all([invalidateOrder(order.id)]);
        }}
      />
      <DocumentCopyDrawer
        open={Boolean(copyMode)}
        title={
          copyMode === 'fromJournal'
            ? t('salesOrder.ui.copyFromJournal')
            : t('salesOrder.ui.copyFromAll')
        }
        sourceSectionLabel={
          copyMode === 'fromJournal'
            ? t('salesOrder.ui.confirmationJournals', 'Confirmation journals')
            : t('salesOrder.ui.salesOrders', 'Sales orders')
        }
        additionalSections={
          copyMode === 'fromJournal'
            ? ['Quotations', 'Packing slips', 'Invoices', 'Project invoices']
            : ['Quotations', 'Confirmation']
        }
        sources={copySourcesQuery.data ?? []}
        lines={copyLinesQuery.data ?? []}
        loadingSources={copySourcesQuery.isLoading}
        loadingLines={copyLinesQuery.isLoading}
        busy={copyBusy}
        error={
          copyError ||
          errorMessage(copySourcesQuery.error, '') ||
          errorMessage(copyLinesQuery.error, '')
        }
        onSourceChange={(source) => setCopySourceId(source?.id)}
        onClose={() => {
          if (copyBusy) return;
          setCopyMode(undefined);
          setCopySourceId(undefined);
          setCopyError('');
        }}
        onCopy={async (lineIds, options) => {
          if (!order || !copyMode || copyBusy || !canEditHeader || activeHeader) return;
          setCopyBusy(true);
          setCopyError('');
          try {
            await salesOrderCopyApi.copy(order.id, copyMode, lineIds, options);
            await Promise.all([invalidateOrder(order.id)]);
            setCopyMode(undefined);
            setCopySourceId(undefined);
          } catch (error) {
            setCopyError(errorMessage(error, t('errors.generic')));
          } finally {
            setCopyBusy(false);
          }
        }}
      />
      <LogisticsPostalAddressDrawer
        open={deliveryAddressDrawerOpen}
        onClose={() => setDeliveryAddressDrawerOpen(false)}
        onSave={(address) => {
          void saveNewDeliveryAddress(address);
        }}
        initialData={deliveryAddressInitialData}
      />
    </>
  );
}
