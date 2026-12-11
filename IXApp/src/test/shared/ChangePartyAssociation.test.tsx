import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@test/testUtils';
import { ChangePartyAssociationDrawer } from '@modules/Shared/components/change-party-association/ChangePartyAssociationDrawer';
import { changePartyAssociationApi } from '@modules/Shared/components/change-party-association/changePartyAssociationApi';
import { buildCustomerRibbonGroups } from '@modules/finance/accounts-receivable/customer/components/customerRibbon';

vi.mock('@modules/Shared/components/change-party-association/changePartyAssociationApi', () => ({
  changePartyAssociationApi: { get: vi.fn(), parties: vi.fn(), change: vi.fn() },
}));

const api = vi.mocked(changePartyAssociationApi);

beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockResolvedValue({
    role: 'customer',
    accountNum: 'C-0000002',
    partyRecId: 5637145001,
    partyNumber: '000007309',
    partyName: 'Sarh Technical Contracting Company',
    partyNameAlias: '',
  });
  api.parties.mockResolvedValue({ data: [], pageNumber: 1, totalPages: 1, totalRecords: 0 });
});

describe('ChangePartyAssociationDrawer', () => {
  it('shows the account and its current party read-only, with OK disabled until a party is chosen', async () => {
    render(
      <ChangePartyAssociationDrawer open role="customer" accountNum="C-0000002" onClose={vi.fn()} />
    );

    await waitFor(() => expect(screen.getByDisplayValue('C-0000002')).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledWith('customer', 'C-0000002', expect.anything());
    expect(screen.getByDisplayValue('Sarh Technical Contracting Company')).toBeDisabled();
    expect(screen.getByDisplayValue('000007309')).toBeDisabled();
    expect(screen.getByRole('button', { name: /^(OK|موافق)$/ })).toBeDisabled();
    expect(api.change).not.toHaveBeenCalled();
  });

  it('renders nothing while closed', () => {
    render(
      <ChangePartyAssociationDrawer
        open={false}
        role="vendor"
        accountNum="V-0001"
        onClose={vi.fn()}
      />
    );
    expect(api.get).not.toHaveBeenCalled();
  });
});

describe('customer ribbon', () => {
  const base = {
    saved: true,
    hasParty: true,
    canReadBalances: false,
    onContacts: vi.fn(),
    onBalance: vi.fn(),
    onAttachments: vi.fn(),
  };
  const ids = (groups: ReturnType<typeof buildCustomerRibbonGroups>) =>
    groups.flatMap((group) => group.actions.map((action) => action.id));

  it('offers Change party association only when the page supplies a handler', () => {
    expect(ids(buildCustomerRibbonGroups((_, fallback) => fallback, base))).not.toContain(
      'change-party-association'
    );
    expect(
      ids(
        buildCustomerRibbonGroups((_, fallback) => fallback, {
          ...base,
          onChangePartyAssociation: vi.fn(),
        })
      )
    ).toContain('change-party-association');
  });
});
