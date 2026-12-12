import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SetupPage } from '@patterns/setup/SetupPage';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAuth } from '@core/auth/useAuth';
import { PERMISSIONS } from '@core/permissions/permissions';
import { taxParametersApi } from '../api/taxParametersApi';
import {
  taxParameterInput,
  taxParameterSections,
  taxParameterValues,
} from '../config/taxParameterSections';
import { errorMessage } from '@core/errors/errorMessage';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { ErrorState } from '@shared/components/feedback/ErrorState';

/** D365 General ledger parameters > Sales tax (TaxParameters). */
export function TaxParametersPage(): React.ReactElement {
  const company = useCompanyStore((state) => state.currentCompany);
  return <CompanyTaxParameters key={company} company={company} />;
}

function CompanyTaxParameters({ company }: { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.TAX_GROUP_EDIT);
  const cache = useQueryClient();
  const key = ['tax', 'parameters', company] as const;
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => taxParametersApi.get(signal) });
  const sections = taxParameterSections(t);
  if (query.isLoading) return <LoadingState />;
  if (query.error || !query.data)
    return (
      <ErrorState
        message={errorMessage(query.error, t('errors.generic'))}
        onRetry={() => void query.refetch()}
      />
    );
  const data = query.data;
  return (
    <SetupPage
      title={t('taxParameters.title', 'Sales tax parameters')}
      viewLabel={t('pages.customerParameters.standardView')}
      optionsLabel={t('customerCommands.options')}
      navigationItems={sections.map((section) => ({ id: section.id, label: section.title }))}
      sections={sections}
      initialValues={taxParameterValues(data)}
      saveLabel={t('actions.save')}
      savedMessage={t('taxParameters.saved', 'Sales tax parameters saved.')}
      yesLabel={t('common.yes', 'Yes')}
      noLabel={t('common.no', 'No')}
      readOnly={!canEdit}
      onSave={async (values) => {
        cache.setQueryData(key, await taxParametersApi.save(taxParameterInput(values)));
      }}
    />
  );
}
