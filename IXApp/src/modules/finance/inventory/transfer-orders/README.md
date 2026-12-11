<!-- master-detail-feature: InventTransferOrder -->

# Transfer orders

The route keys the document by company and transfer ID. The document controller uses the shared master-detail editing lifecycle. Model, header sections and line columns live in their standard feature folders. The API retains its public exports for existing callers.

New orders save header and lines together. Existing orders are read-only and change through shipment and receipt actions; unsupported update/delete operations are not invented.
