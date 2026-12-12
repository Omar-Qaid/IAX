import React, { useMemo, useState } from 'react';
import { errorMessageOrNull } from '@core/errors/errorMessage';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SimpleListPage, type EnterpriseListConfig } from '@patterns/simple-list/SimpleListPage';
import { queryClient } from '@core/api/queryClient';
import { PERMISSIONS } from '@core/permissions/permissions';
import type { ColumnDef } from '@shared/components/data-grid/types';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { localizedName } from '@shared/utilities/localizedName';
import { releasedProductApi, type ReleasedProductRecord } from '../api/releasedProductApi';
import { ReleasedProductCreateDrawer } from '../components/ReleasedProductCreateDrawer';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { PRODUCT_INFORMATION_ROUTE_PATHS } from '@modules/finance/product-information/routes/productInformationRoutePaths';

export function EcoResProductListPage(): React.ReactElement {
  const { t, currentLanguage, isRtl } = useAppTranslation();
  const navigate = useNavigate();
  const currentCompany = useCompanyStore((state) => state.currentCompany);
  const [creating, setCreating] = useState(false);
  const query = useQuery({
    queryKey: ['inventory', 'released-products', currentCompany],
    queryFn: ({ signal }) => releasedProductApi.list(signal),
  });

  const columns = useMemo<ColumnDef<ReleasedProductRecord>[]>(
    () => [
      {
        field: 'itemNumber',
        preview: { entity: 'releasedProduct' },
        headerName: 'releasedProduct.fields.itemNumber',
        width: 135,
        pinned: 'left',
        getDetailHref: (row) => PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.id),
      },
      {
        field: 'name',
        headerName: 'releasedProduct.fields.productName',
        width: 185,
        valueGetter: ({ row }) =>
          localizedName({ name: row.name, nameAlias: row.nameAliasLocalized }, isRtl),
      },
      {
        field: 'nameAliasLocalized',
        headerName: 'releasedProduct.fields.arabicName',
        width: 185,
        align: 'right',
        headerAlign: 'right',
      },
      { field: 'productType', headerName: 'releasedProduct.fields.productType', width: 120 },
      { field: 'productSubtype', headerName: 'releasedProduct.fields.productSubtype', width: 150 },
      {
        field: 'salesPrice',
        headerName: 'releasedProduct.fields.salesPrice',
        width: 105,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        renderCell: ({ row }) =>
          row.salesPrice.toLocaleString(currentLanguage.code, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
      },
      {
        field: 'purchasePrice',
        headerName: 'releasedProduct.fields.purchasePrice',
        width: 115,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        renderCell: ({ row }) =>
          row.purchasePrice.toLocaleString(currentLanguage.code, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
      },
      {
        field: 'costPrice',
        headerName: 'releasedProduct.fields.costPrice',
        width: 105,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        renderCell: ({ row }) =>
          row.costPrice.toLocaleString(currentLanguage.code, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
      },
    ],
    [currentLanguage.code, isRtl]
  );

  const config: EnterpriseListConfig<ReleasedProductRecord> = {
    contextLabel: t('releasedProduct.title', 'Released products'),
    searchMode: 'quick',
    searchFields: [
      { field: 'itemNumber', label: t('releasedProduct.fields.itemNumber') },
      { field: 'name', label: t('releasedProduct.fields.productName') },
      { field: 'nameAliasLocalized', label: t('releasedProduct.fields.arabicName') },
    ],
    recordTableName: 'InventTable',
    crud: {
      editPermission: PERMISSIONS.INVENTORY_TRANSACTION_EDIT,
      newPermission: PERMISSIONS.INVENTORY_TRANSACTION_CREATE,
      onEdit: (row) => navigate(PRODUCT_INFORMATION_ROUTE_PATHS.releasedProductDetails(row.id)),
      onNew: () => setCreating(true),
    },
    utilities: {
      personalizeLabel: t('common.personalize'),
      guideLabel: t('common.guide'),
      openWindowLabel: t('common.openWindow'),
    },
  };

  return (
    <SimpleListPage
      title={t('releasedProduct.title', 'Released products')}
      enterpriseConfig={config}
      recordTableName="InventTable"
      dataSource={{ type: 'controlled', rows: query.data ?? [] }}
      columns={columns}
      loading={query.isLoading}
      error={errorMessageOrNull(query.error)}
      onRetry={() => query.refetch()}
      dataGridProps={{ storageKey: 'inventory.released-products.standard-view' }}
      dialogs={
        <ReleasedProductCreateDrawer
          open={creating}
          onClose={() => setCreating(false)}
          onCreated={async () => {
            setCreating(false);
            await queryClient.invalidateQueries({
              queryKey: ['inventory', 'released-products', currentCompany],
            });
          }}
        />
      }
    />
  );
}
