import React, { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import {
  financialDimensionApi,
  type FinancialDimensionValueRecord,
} from '../api/financialDimensionApi';

const dateOnly = (value: string | null) => (value ? value.slice(0, 10) : '');

/**
 * D365 Financial dimension values (DimensionAttributeValue + DimensionFinancialTag) of one custom
 * dimension. Active from/to bound when the value may be posted; a suspended value or one blocked
 * for manual entry cannot be entered on new transactions.
 */
export function FinancialDimensionValuesPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const dimension = Number(useParams<{ recId: string }>().recId) || 0;
  const dimensions = useQuery({
    queryKey: ['general-ledger', 'financial-dimensions', company],
    queryFn: ({ signal }) => financialDimensionApi.list(signal),
  });
  const owner = dimensions.data?.find((x) => x.recId === dimension);
  const readOnly = Boolean(owner && !owner.isCustom);

  const config = useMemo<EnterpriseListDetailsConfig<FinancialDimensionValueRecord>>(
    () => ({
      recordTableName: 'DimensionAttributeValue',
      getAuditRecordId: (x) => x.recId,
      filterStorageKey: `financial-dimension-values-${dimension}`,
      subtitle: owner?.name,
      readOnly,
      backCommand: { onClick: () => navigate(GENERAL_LEDGER_ROUTE_PATHS.FINANCIAL_DIMENSIONS) },
      dataSource: {
        type: 'remote',
        key: `financial-dimension-values-${company}-${dimension}`,
        load: (signal) => financialDimensionApi.values(dimension, signal),
        create: financialDimensionApi.createValue,
        update: financialDimensionApi.updateValue,
        delete: financialDimensionApi.deleteValue,
      },
      createRecord: () => ({
        id: `new-${crypto.randomUUID()}`,
        recId: 0,
        dimensionAttribute: dimension,
        displayValue: '',
        description: '',
        activeFrom: null,
        activeTo: null,
        isSuspended: false,
        isBlockedForManualEntry: false,
        isTotal: false,
        groupDimension: '',
      }),
      getPrimaryText: (x) => x.displayValue,
      getSecondaryText: (x) => x.description,
      matchesSearch: (x, q) =>
        `${x.displayValue} ${x.description}`.toLowerCase().includes(q.trim().toLowerCase()),
      getValues: (x) =>
        ({
          activeFrom: dateOnly(x.activeFrom),
          activeTo: dateOnly(x.activeTo),
          isSuspended: x.isSuspended,
          groupDimension: x.groupDimension,
          isTotal: x.isTotal,
          isBlockedForManualEntry: x.isBlockedForManualEntry,
        }) as DetailValues,
      setValues: (x, v) => ({
        ...x,
        activeFrom: String(v.activeFrom ?? '') || null,
        activeTo: String(v.activeTo ?? '') || null,
        isSuspended: v.isSuspended === true,
        groupDimension: String(v.groupDimension ?? ''),
        isTotal: v.isTotal === true,
        isBlockedForManualEntry: v.isBlockedForManualEntry === true,
      }),
      headerFields: [
        {
          id: 'displayValue',
          width: 220,
          label: t('financialDimensionValues.value', 'Dimension value'),
          disabledWhen: (x) => x.recId > 0,
          getValue: (x) => x.displayValue,
          setValue: (x, v) => ({ ...x, displayValue: String(v ?? '') }),
        },
        {
          id: 'description',
          width: 220,
          label: t('financialDimensionValues.description', 'Description'),
          getValue: (x) => x.description,
          setValue: (x, v) => ({ ...x, description: String(v ?? '') }),
        },
      ],
      sections: [
        {
          id: 'general',
          title: t('common.general', 'General'),
          defaultExpanded: true,
          gridTemplateColumns: 'repeat(3, 270px)',
          groups: [
            {
              id: 'dates',
              fields: [
                {
                  name: 'activeFrom',
                  label: t('financialDimensionValues.activeFrom', 'Active from'),
                  type: 'date',
                },
                {
                  name: 'activeTo',
                  label: t('financialDimensionValues.activeTo', 'Active to'),
                  type: 'date',
                },
              ],
            },
            {
              id: 'state',
              fields: [
                {
                  name: 'isSuspended',
                  label: t('financialDimensionValues.suspended', 'Suspended'),
                  type: 'boolean',
                },
                {
                  name: 'groupDimension',
                  label: t('financialDimensionValues.groupDimension', 'Group dimension'),
                  type: 'text',
                },
              ],
            },
            {
              id: 'entry',
              fields: [
                {
                  name: 'isTotal',
                  label: t(
                    'financialDimensionValues.isTotal',
                    'Calculate total from multiple dimension values'
                  ),
                  type: 'boolean',
                },
                {
                  name: 'isBlockedForManualEntry',
                  label: t('financialDimensionValues.blocked', 'Do not allow manual entry'),
                  type: 'boolean',
                },
              ],
            },
          ],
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
        if (!x.displayValue.trim())
          errors.displayValue = t(
            'financialDimensionValues.validation.valueRequired',
            'Dimension value is required.'
          );
        else if (x.displayValue.trim().length > 30)
          errors.displayValue = t(
            'financialDimensionValues.validation.valueTooLong',
            'At most 30 characters.'
          );
        if (x.activeFrom && x.activeTo && x.activeTo < x.activeFrom)
          errors.activeTo = t(
            'financialDimensionValues.validation.dates',
            'Active to must be on or after Active from.'
          );
        return errors;
      },
      presentation: {
        mode: 'list',
        listInitiallyVisible: true,
        listWidth: 280,
        listResizable: true,
      },
    }),
    [company, dimension, navigate, owner?.name, readOnly, t]
  );

  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('financialDimensionValues.title', 'Financial dimension values')}
      config={config}
    />
  );
}
