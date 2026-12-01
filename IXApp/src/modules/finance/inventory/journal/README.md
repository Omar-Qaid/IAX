<!-- master-detail-feature: InventJournalTransMovement -->

# InventJournalTransMovement master-details feature

Generated from the standard master-details structure. The page is not registered automatically.

1. Extend details/inventJournalTransMovementModel.ts with the existing document and line fields.
2. Implement the InventJournalTransMovementApi adapter using existing get/list/save APIs, company scoping and validation. Provide a stable, feature-specific queryKey.
3. Configure details/InventJournalTransMovementHeaderSections.ts and lines/InventJournalTransMovementLineColumns.ts using shared fields, lookups and grid editors.
4. Register a route entry that passes source, company, documentId, canEdit, listPath, onSelect and onBack to InventJournalTransMovementDetailsPage. Derive canEdit from permissions and document status. Protect the route using the existing route registry.
5. Add feature-specific actions, new/delete/posting operations and dialogs only when supported by the actual API. The default scaffold edits existing documents; it does not invent these operations.

The pattern owns layout, styling, tabs, Search, Save/Cancel coordination and grid commit behavior. The keyed route entry resets document state when company or document ID changes. Business calculations, API mapping and validation remain in the feature.
