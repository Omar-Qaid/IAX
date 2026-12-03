import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Button, Stack } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCompanyStore } from '@core/company/useCompanyStore';
import { useAppTranslation } from '@core/localization/useAppTranslation';
import { AppActionDrawer } from '@shared/components/dialogs/AppActionDrawer';
import { AppTextField } from '@shared/components/fields/AppTextField';
import { LoadingState } from '@shared/components/feedback/LoadingState';
import { ErrorState } from '@shared/components/feedback/ErrorState';
import { LookupField } from '@shared/components/lookups/LookupField';
import type { FetchPageFn, LookupOption } from '@shared/components/lookups/types';
import { changePartyAssociationApi } from './changePartyAssociationApi';
import type { PartyAssociation, PartyAssociationRole } from './types';

export interface ChangePartyAssociationDrawerProps {
  open: boolean;
  role: PartyAssociationRole;
  accountNum: string;
  /** False keeps the drawer read-only (the caller lacks edit permission on the account). */
  canEdit?: boolean;
  onClose: () => void;
  /** Called after the server accepted the change, before the drawer closes. */
  onChanged?: (association: PartyAssociation) => void;
}

/** Query keys whose data shows the account's party name or address book data. */
export const PARTY_ASSOCIATION_DEPENDENT_QUERY_KEYS = [
  'party-association',
  'list-details',
  'accounts-receivable',
  'party-balance-currency',
] as const;

type PartyOption = LookupOption & { associatedAccounts: string[] };

/**
 * D365 "Change party association": associates a customer or vendor account with another
 * global address book party. Only the account's party reference changes; the account number,
 * transactions, balances and posted documents stay on the same account.
 */
export function ChangePartyAssociationDrawer(
  props: ChangePartyAssociationDrawerProps
): React.ReactElement | null {
  const company = useCompanyStore((state) => state.currentCompany);
  if (!props.open) return null;
  return (
    <ChangePartyAssociationContent
      key={`${company}:${props.role}:${props.accountNum}`}
      {...props}
      company={company}
    />
  );
}

function ChangePartyAssociationContent({
  role,
  accountNum,
  canEdit = true,
  onClose,
  onChanged,
  company,
}: ChangePartyAssociationDrawerProps & { company: string }): React.ReactElement {
  const { t } = useAppTranslation();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<PartyOption | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const savingLock = useRef(false);

  const current = useQuery({
    queryKey: ['party-association', company, role, accountNum],
    queryFn: ({ signal }) => changePartyAssociationApi.get(role, accountNum, signal),
    enabled: Boolean(accountNum),
  });

  const fetchPage = useCallback<FetchPageFn<LookupOption>>(
    async ({ pageNumber, pageSize, search, signal }) => {
      const page = await changePartyAssociationApi.parties(role, {
        pageNumber,
        pageSize,
        search,
        signal,
      });
      return {
        ...page,
        data: page.data.map((row): PartyOption => ({
          id: row.recId,
          code: row.partyNumber,
          name: row.name,
          nameAlias: row.nameAlias || null,
          associatedAccounts: row.associatedAccounts ?? [],
        })),
      };
    },
    [role]
  );

  const association = current.data;
  const roleLabel =
    role === 'customer'
      ? t('changePartyAssociation.roles.customer', 'customer')
      : t('changePartyAssociation.roles.vendor', 'vendor');
  const selectionError = useMemo(() => {
    if (!selected || !association) return '';
    if (Number(selected.id) === association.partyRecId)
      return t(
        'changePartyAssociation.errors.sameParty',
        'The account is already associated with this party.'
      );
    const holder = selected.associatedAccounts[0];
    return holder
      ? t('changePartyAssociation.errors.roleConflict', {
          defaultValue: 'This party is already associated with {{role}} account {{account}}.',
          role: roleLabel,
          account: holder,
        })
      : '';
  }, [association, roleLabel, selected, t]);
  const okEnabled =
    canEdit && Boolean(association) && Boolean(selected) && !selectionError && !saving;

  const submit = async () => {
    if (!okEnabled || !selected || !association || savingLock.current) return;
    savingLock.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const updated = await changePartyAssociationApi.change(role, accountNum, {
        newPartyRecId: Number(selected.id),
        expectedCurrentPartyRecId: association.partyRecId || null,
      });
      await queryClient.invalidateQueries({
        predicate: (entry) =>
          (PARTY_ASSOCIATION_DEPENDENT_QUERY_KEYS as readonly string[]).includes(
            String(entry.queryKey[0])
          ),
      });
      onChanged?.(updated);
      onClose();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : t('changePartyAssociation.errors.saveFailed', 'Changing the party association failed.')
      );
      // Show the server's current association before another attempt.
      void current.refetch();
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  };

  return (
    <AppActionDrawer
      open
      onClose={onClose}
      busy={saving}
      width={360}
      viewLabel={t('common.standardView', 'Standard view')}
      title={t('changePartyAssociation.title', 'Change party association')}
      actions={
        <>
          <Button variant="contained" disabled={!okEnabled} onClick={() => void submit()}>
            {t('changePartyAssociation.ok', 'OK')}
          </Button>
          <Button variant="outlined" disabled={saving} onClick={onClose}>
            {t('actions.cancel', 'Cancel')}
          </Button>
        </>
      }
    >
      {current.isPending ? (
        <LoadingState />
      ) : current.isError || !association ? (
        <ErrorState
          message={
            current.error?.message ??
            t('changePartyAssociation.errors.loadFailed', 'Unable to load the party association.')
          }
          onRetry={() => void current.refetch()}
        />
      ) : (
        <Stack spacing={2} sx={{ pt: 1 }}>
          <AppTextField
            label={t('changePartyAssociation.fields.account', 'Account')}
            value={association.accountNum}
            readOnly
          />
          <Stack spacing={1}>
            <AppTextField
              label={t('changePartyAssociation.fields.associatedParty', 'Associated party')}
              value={association.partyName}
              disabled
              placeholder={t('changePartyAssociation.noParty', 'No party')}
            />
            <AppTextField
              value={association.partyNumber}
              disabled
              slotProps={{
                htmlInput: {
                  'aria-label': t('changePartyAssociation.fields.partyNumber', 'Party number'),
                },
              }}
            />
          </Stack>
          <Stack spacing={1}>
            <LookupField
              label={t('changePartyAssociation.fields.newPartyRecord', 'New party record')}
              value={selected?.id ?? null}
              onChange={(_, option) => {
                setSaveError('');
                setSelected(option && !Array.isArray(option) ? (option as PartyOption) : null);
              }}
              fetchPage={fetchPage}
              queryKey={['party-association', company, role, 'parties']}
              sideMode="server"
              disabled={!canEdit || saving}
              required
              error={Boolean(selectionError)}
              helperText={selectionError || undefined}
            />
            <AppTextField
              value={selected?.name ?? ''}
              disabled
              slotProps={{
                htmlInput: {
                  'aria-label': t('changePartyAssociation.fields.newPartyName', 'New party name'),
                },
              }}
            />
          </Stack>
          {!canEdit && (
            <Alert severity="warning">
              {t(
                'changePartyAssociation.readOnly',
                'You can view the party association but do not have permission to change it.'
              )}
            </Alert>
          )}
          <Alert severity="info">
            {t('changePartyAssociation.notice', {
              defaultValue:
                'Only the linked party changes. Transactions, balances, orders and posted documents stay on account {{account}}. The previous party is not renamed, merged or deleted.',
              account: association.accountNum,
            })}
          </Alert>
          {saveError && <Alert severity="error">{saveError}</Alert>}
        </Stack>
      )}
    </AppActionDrawer>
  );
}
