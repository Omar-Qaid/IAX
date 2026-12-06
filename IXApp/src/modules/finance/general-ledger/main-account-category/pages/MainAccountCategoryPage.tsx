import React, { useMemo, useState } from 'react';
import { Checkbox } from '@mui/material';
import { ListDetailsPage } from '@patterns/list-details/ListDetailsPage';
import type { DetailValues, EnterpriseListDetailsConfig } from '@patterns/list-details/types';
import { PERMISSIONS } from '@core/permissions/permissions';
import { useAuth } from '@core/auth/useAuth';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { ConfirmationDialog } from '@shared/components/dialogs/ConfirmationDialog';
import {
  mainAccountCategoryApi,
  type MainAccountCategoryRecord,
} from '../api/mainAccountCategoryApi';
import { LinkMainAccountsDrawer } from '../components/LinkMainAccountsDrawer';

/** D365 MainAccountType values, in the order the form lists them. */
const ACCOUNT_TYPES = [1, 2, 3, 4, 5] as const;

const empty = (): MainAccountCategoryRecord => ({
  id: `new-${crypto.randomUUID()}`,
  recId: 0,
  accountCategory: '',
  description: '',
  accountCategoryRef: 0,
  accountCategoryDisplayOrder: 0,
  accountType: 1,
  closed: false,
});

interface CloseWarning {
  accounts: string[];
  apply: () => void;
}

/**
 * D365 General ledger > Chart of accounts > Accounts > Main account categories (MainAccountCategory).
 * The reference ID is assigned by the server; closing a category that main accounts use asks for
 * confirmation and lists them; Link main accounts is not available for a closed category.
 */
export function MainAccountCategoryPage(): React.ReactElement {
  const { t } = useAppTranslation();
  const { hasPermission } = useAuth();
  const [linking, setLinking] = useState<MainAccountCategoryRecord | null>(null);
  const [closeWarning, setCloseWarning] = useState<CloseWarning | null>(null);

  /** D365 warns, listing the linked main accounts, before a used category is closed. */
  const confirmClose = async (record: MainAccountCategoryRecord, apply: () => void) => {
    if (!record.recId) return apply();
    try {
      const links = await mainAccountCategoryApi.mainAccounts(record.recId);
      const accounts = links.filter((x) => x.linked).map((x) => x.mainAccountId);
      if (!accounts.length) return apply();
      setCloseWarning({ accounts, apply });
    } catch {
      apply();
    }
  };

  const config = useMemo<EnterpriseListDetailsConfig<MainAccountCategoryRecord>>(
    () => ({
      recordTableName: 'MainAccountCategory',
      filterStorageKey: 'main-account-categories',
      dataSource: {
        type: 'remote',
        key: 'main-account-categories',
        load: mainAccountCategoryApi.list,
        create: mainAccountCategoryApi.create,
        update: mainAccountCategoryApi.update,
        delete: mainAccountCategoryApi.delete,
      },
      createRecord: empty,
      getPrimaryText: (x) => x.accountCategory,
      getSecondaryText: (x) => x.description,
      matchesSearch: (x, q) =>
        `${x.accountCategory} ${x.description} ${x.accountCategoryRef || ''}`
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
      getValues: (x) =>
        ({
          accountCategoryRef: x.accountCategoryRef ? String(x.accountCategoryRef) : '',
          description: x.description,
          accountType: String(x.accountType),
          closed: x.closed,
        }) as DetailValues,
      setValues: (x, v) => ({
        ...x,
        description: String(v.description ?? ''),
        accountType: Number(v.accountType) || 1,
        closed: v.closed === true,
      }),
      headerFields: [
        {
          id: 'accountCategory',
          label: t('mainAccountCategory.fields.accountCategory', 'Main account category'),
          getValue: (x) => x.accountCategory,
          setValue: (x, v) => ({ ...x, accountCategory: String(v).toUpperCase() }),
        },
      ],
      sections: ({ record, onRecordChange }) => [
        {
          id: 'general',
          title: t('common.general', 'General'),
          defaultExpanded: true,
          groups: [
            {
              id: 'identification',
              fields: [
                {
                  name: 'accountCategoryRef',
                  label: t('mainAccountCategory.fields.referenceId', 'Reference ID'),
                  type: 'display',
                  disabled: true,
                },
                {
                  name: 'description',
                  label: t('mainAccountCategory.fields.description', 'Description'),
                  type: 'text',
                },
                {
                  name: 'accountType',
                  label: t('mainAccountCategory.fields.accountType', 'Main account type'),
                  type: 'select',
                  options: ACCOUNT_TYPES.map((value) => ({
                    value: String(value),
                    label: t(`mainAccount.types.${value}`),
                  })),
                },
                {
                  name: 'closed',
                  label: t('mainAccountCategory.fields.closed', 'Closed'),
                  render: ({ value, editing, disabled, onChange }) => (
                    <Checkbox
                      size="small"
                      checked={value === true}
                      disabled={disabled || !editing}
                      onChange={(event) => {
                        const next = event.target.checked;
                        if (!next) return onChange(false);
                        void confirmClose(record, () => {
                          onChange(true);
                          onRecordChange({ ...record, closed: true });
                        });
                      }}
                      slotProps={{
                        input: { 'aria-label': t('mainAccountCategory.fields.closed', 'Closed') },
                      }}
                    />
                  ),
                },
              ],
            },
          ],
        },
      ],
      commands: (record) => [
        {
          id: 'link-main-accounts',
          label: t('mainAccountCategory.commands.linkMainAccounts', 'Link main accounts'),
          requiresSelection: true,
          // D365: not available for a closed category; a new record has nothing to link yet.
          disabled: !record || !record.recId || record.closed,
          onClick: (selected) => selected && setLinking(selected),
        },
      ],
      permissions: {
        view: PERMISSIONS.MAIN_ACCOUNT_VIEW,
        create: PERMISSIONS.MAIN_ACCOUNT_CREATE,
        edit: PERMISSIONS.MAIN_ACCOUNT_EDIT,
        delete: PERMISSIONS.MAIN_ACCOUNT_DELETE,
      },
      validate: (x) => ({
        ...(!x.accountCategory.trim()
          ? {
              accountCategory: t(
                'mainAccountCategory.validation.categoryRequired',
                'Main account category is required.'
              ),
            }
          : x.accountCategory.trim().length > 20
            ? {
                accountCategory: t(
                  'mainAccountCategory.validation.categoryTooLong',
                  'At most 20 characters.'
                ),
              }
            : {}),
        ...(!x.description.trim()
          ? {
              description: t(
                'mainAccountCategory.validation.descriptionRequired',
                'Description is required.'
              ),
            }
          : x.description.length > 60
            ? {
                description: t(
                  'mainAccountCategory.validation.descriptionTooLong',
                  'At most 60 characters.'
                ),
              }
            : {}),
      }),
      advancedFilter: {
        fieldLabel: t('mainAccountCategory.fields.accountCategory', 'Main account category'),
        getValue: (x) => x.accountCategory,
        matches: (x, v) => x.accountCategory.toLowerCase().includes(v.toLowerCase()),
      },
      presentation: { mode: 'list', listWidth: 270, listResizable: true },
    }),
    [t]
  );

  return (
    <>
      <ListDetailsPage
        variant="enterprise"
        title={t('mainAccountCategory.title', 'Main account categories')}
        config={config}
      />
      {linking && (
        <LinkMainAccountsDrawer
          open
          category={linking}
          canEdit={hasPermission(PERMISSIONS.MAIN_ACCOUNT_EDIT)}
          onClose={() => setLinking(null)}
        />
      )}
      <ConfirmationDialog
        open={Boolean(closeWarning)}
        onClose={() => setCloseWarning(null)}
        onConfirm={() => {
          closeWarning?.apply();
          setCloseWarning(null);
        }}
        severity="warning"
        title={t('mainAccountCategory.closeWarning.title', 'Close main account category')}
        message={t('mainAccountCategory.closeWarning.message', {
          defaultValue:
            'This category is linked to main accounts {{accounts}}. After it is closed, it cannot be linked to main accounts. Do you want to continue?',
          accounts: closeWarning?.accounts.join(', ') ?? '',
        })}
        confirmLabel={t('mainAccountCategory.closeWarning.continue', 'Continue')}
        cancelLabel={t('common.cancel', 'Cancel')}
      />
    </>
  );
}
