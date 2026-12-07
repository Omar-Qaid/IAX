import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { GENERAL_LEDGER_ROUTE_PATHS } from '../../routes/generalLedgerRoutePaths';
import { financialDimensionApi, type FinancialDimensionRecord } from '../api/financialDimensionApi';

const empty = (): FinancialDimensionRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  name: '',
  reportColumnName: '',
  isCustom: true,
  useValuesFrom: '',
  copyValuesOnCreate: false,
  valueCount: 0,
  inUse: false,
});

/** D365 dimension names: a letter first, then letters, digits and underscores (no spaces). */
const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;

/**
 * D365 General ledger > Chart of accounts > Dimensions > Financial dimensions (DimensionAttribute).
 * A new dimension is a custom dimension whose values are entered on Financial dimension values;
 * a dimension backed by an entity (customer, vendor, ...) takes its values from that table.
 * A dimension used by an account structure or a dimension set cannot be deleted.
 */
export function FinancialDimensionsPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const navigate = useNavigate();
  const company = useCompanyStore((state) => state.currentCompany);
  const custom = t('financialDimensions.customDimension', '< Custom dimension >');

  const config = useMemo<EnterpriseListDetailsConfig<FinancialDimensionRecord>>(
    () => ({
      recordTableName: 'DimensionAttribute',
      getAuditRecordId: (x) => x.recId,
      filterStorageKey: 'financial-dimensions',
      dataSource: {
        type: 'remote',
        key: `financial-dimensions-${company}`,
        load: financialDimensionApi.list,
        create: financialDimensionApi.create,
        update: financialDimensionApi.update,
        delete: financialDimensionApi.delete,
      },
      createRecord: empty,
      getPrimaryText: (x) => x.name,
      // The basic ledger activates a dimension when it is saved (no Activate all batch).
      getSecondaryText: () => t('financialDimensions.active', 'Active'),
      matchesSearch: (x, q) => x.name.toLowerCase().includes(q.trim().toLowerCase()),
      getValues: (x) =>
        ({
          copyValuesOnCreate: x.copyValuesOnCreate,
          valueCount: String(x.valueCount),
        }) as DetailValues,
      setValues: (x, v) => ({ ...x, copyValuesOnCreate: v.copyValuesOnCreate === true }),
      headerFields: [
        {
          id: 'useValuesFrom',
          width: 220,
          label: t('financialDimensions.useValuesFrom', 'Use values from'),
          type: 'display',
          disabled: true,
          getValue: (x) => (x.isCustom ? custom : x.useValuesFrom),
          setValue: (x) => x,
        },
        {
          id: 'name',
          width: 220,
          label: t('financialDimensions.name', 'Dimension name'),
          disabledWhen: (x) => x.recId > 0 && x.inUse,
          getValue: (x) => x.name,
          setValue: (x, v) => ({ ...x, name: String(v ?? '') }),
        },
        {
          id: 'reportColumnName',
          width: 110,
          label: t('financialDimensions.reportColumnName', 'Report column name'),
          getValue: (x) => x.reportColumnName,
          setValue: (x, v) => ({ ...x, reportColumnName: String(v ?? '') }),
        },
        {
          id: 'status',
          width: 160,
          label: t('financialDimensions.status', 'Status'),
          type: 'display',
          disabled: true,
          getValue: () => t('financialDimensions.active', 'Active'),
          setValue: (x) => x,
        },
      ],
      sections: [
        {
          id: 'administration',
          title: t('financialDimensions.administration', 'Administration'),
          defaultExpanded: true,
          groups: [
            {
              id: 'administration',
              title: t('financialDimensions.administration', 'Administration'),
              fields: [
                {
                  name: 'copyValuesOnCreate',
                  label: t(
                    'financialDimensions.copyValuesOnCreate',
                    'Copy values to this dimension on each new entity creation'
                  ),
                  type: 'boolean',
                },
                {
                  name: 'valueCount',
                  label: t('financialDimensions.valueCount', 'Number of values'),
                  type: 'display',
                  disabled: true,
                },
              ],
            },
          ],
        },
      ],
      commands: (record) => [
        {
          id: 'dimension-values',
          label: t('financialDimensions.commands.values', 'Dimension values'),
          requiresSelection: true,
          disabled: !record?.recId,
          onClick: (selected) =>
            selected?.recId &&
            navigate(GENERAL_LEDGER_ROUTE_PATHS.financialDimensionValues(selected.recId)),
        },
        {
          id: 'dimension-sets',
          label: t('financialDimensions.commands.sets', 'Financial dimension sets'),
          onClick: () => navigate(GENERAL_LEDGER_ROUTE_PATHS.FINANCIAL_DIMENSION_SETS),
        },
      ],
      permissions: {
        view: PERMISSIONS.DIMENSION_VIEW,
        create: PERMISSIONS.DIMENSION_CREATE,
        edit: PERMISSIONS.DIMENSION_EDIT,
        delete: PERMISSIONS.DIMENSION_DELETE,
      },
      validate: (x): Record<string, string> => {
        const name = x.name.trim();
        if (!name)
          return {
            name: t('financialDimensions.validation.nameRequired', 'Dimension name is required.'),
          };
        if (!NAME_PATTERN.test(name) || name.length > 30)
          return {
            name: t(
              'financialDimensions.validation.nameFormat',
              'Use at most 30 letters, digits or underscores, starting with a letter.'
            ),
          };
        return {};
      },
      presentation: {
        mode: 'list',
        listInitiallyVisible: true,
        listWidth: 270,
        listResizable: true,
      },
    }),
    [company, custom, navigate, t]
  );

  return (
    <ListDetailsPage
      variant="enterprise"
      title={t('financialDimensions.title', 'Financial dimensions')}
      config={config}
    />
  );
}
