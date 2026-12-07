import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { DualListSelector } from '@shared/components/fields/DualListSelector';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import {
  financialDimensionApi,
  financialDimensionSetApi,
  MAIN_ACCOUNT_DIMENSION,
  type FinancialDimensionSetRecord,
} from '../api/financialDimensionApi';

/**
 * D365 General ledger > Chart of accounts > Dimensions > Financial dimension sets
 * (DimensionHierarchy of type Focus). The selected dimensions, in order, are what reports and
 * the trial balance summarize by. Balances are calculated on demand, so the Create / Update /
 * Clear balances and Unlock commands of the D365 balance cache are not offered.
 */
export function FinancialDimensionSetsPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const company = useCompanyStore((state) => state.currentCompany);
  const dimensions = useQuery({
    queryKey: ['general-ledger', 'financial-dimensions', company],
    queryFn: ({ signal }) => financialDimensionApi.list(signal),
  });
  const items = useMemo(
    () => [MAIN_ACCOUNT_DIMENSION, ...(dimensions.data ?? []).map((x) => x.name)],
    [dimensions.data]
  );

  const config = useMemo<EnterpriseListDetailsConfig<FinancialDimensionSetRecord>>(
    () => ({
      recordTableName: 'DimensionHierarchy',
      getAuditRecordId: (x) => x.recId,
      filterStorageKey: 'financial-dimension-sets',
      dataSource: {
        type: 'remote',
        key: `financial-dimension-sets-${company}`,
        load: financialDimensionSetApi.list,
        create: financialDimensionSetApi.create,
        update: financialDimensionSetApi.update,
        delete: financialDimensionSetApi.delete,
      },
      createRecord: () => ({
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        name: '',
        description: '',
        dimensions: [MAIN_ACCOUNT_DIMENSION],
      }),
      getPrimaryText: (x) => x.name,
      getSecondaryText: (x) => x.description || x.dimensions.join(','),
      matchesSearch: (x, q) =>
        `${x.name} ${x.description}`.toLowerCase().includes(q.trim().toLowerCase()),
      getValues: () => ({}),
      setValues: (x) => x,
      headerFields: [
        {
          id: 'name',
          width: 220,
          label: t('financialDimensionSets.set', 'Financial dimension set'),
          disabledWhen: (x) => x.recId > 0,
          getValue: (x) => x.name,
          setValue: (x, v) => ({ ...x, name: String(v ?? '') }),
        },
        {
          id: 'description',
          width: 220,
          label: t('financialDimensionSets.name', 'Name'),
          getValue: (x) => x.description,
          setValue: (x, v) => ({ ...x, description: String(v ?? '') }),
        },
      ],
      sections: ({ record, editing, onRecordChange }) => [
        {
          id: 'dimensions',
          title: t('financialDimensionSets.dimensions', 'Financial dimensions'),
          defaultExpanded: true,
          content: (
            <DualListSelector
              items={items}
              value={record.dimensions}
              disabled={!editing}
              onChange={(next) => onRecordChange({ ...record, dimensions: next })}
              availableLabel={t(
                'financialDimensionSets.available',
                'Available financial dimensions'
              )}
              selectedLabel={t('financialDimensionSets.selected', 'Selected financial dimensions')}
              labels={{
                add: t('common.add', 'Add'),
                remove: t('common.remove', 'Remove'),
                addAll: t('common.addAll', 'Add all'),
                removeAll: t('common.removeAll', 'Remove all'),
                up: t('common.moveUp', 'Move up'),
                down: t('common.moveDown', 'Move down'),
              }}
            />
          ),
        },
      ],
      commands: [
        {
          id: 'create-balances',
          label: t('financialDimensionSets.commands.create', 'Create balances'),
          disabled: true,
        },
        {
          id: 'update-balances',
          label: t('financialDimensionSets.commands.update', 'Update balances'),
          disabled: true,
        },
        {
          id: 'clear-balances',
          label: t('financialDimensionSets.commands.clear', 'Clear balances'),
          disabled: true,
        },
      ],
      permissions: {
        view: PERMISSIONS.DIMENSION_VIEW,
        create: PERMISSIONS.DIMENSION_CREATE,
        edit: PERMISSIONS.DIMENSION_EDIT,
        delete: PERMISSIONS.DIMENSION_DELETE,
      },
      validate: (x) => {
        const errors: Record<string, string> = {};
        if (!x.name.trim())
          errors.name = t(
            'financialDimensionSets.validation.nameRequired',
            'Financial dimension set is required.'
          );
        if (!x.dimensions.length)
          errors.dimensions = t(
            'financialDimensionSets.validation.dimensions',
            'Select at least one financial dimension.'
          );
        return errors;
      },
      presentation: {
        mode: 'list',
        listInitiallyVisible: true,
        listWidth: 270,
        listResizable: true,
      },
    }),
    [company, items, t]
  );

  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('financialDimensionSets.title', 'Financial dimension sets')}
      config={config}
    />
  );
}
