import { expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@test/testUtils';
import { useLocation } from 'react-router-dom';
import { CredManCreditLimitAdjTablePage } from '@modules/finance/credit-limit-management/pages/CreditCollectionsPages';
vi.mock('@core/auth/useAuth', () => ({ useAuth: () => ({ hasPermission: () => true }) }));
vi.mock('@modules/finance/credit-limit-management/api/creditCollectionsApi', () => ({
  creditCollectionsApi: {
    list: async () => [
      {
        id: '1',
        recId: 1,
        journalId: 'J-1',
        description: 'Draft adjustment',
        posted: 0,
        adjustmentType: 0,
        status: 0,
      },
      {
        id: '2',
        recId: 2,
        journalId: 'J-2',
        description: 'Posted adjustment',
        posted: 1,
        adjustmentType: 0,
        status: 0,
      },
    ],
  },
}));
function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}
it('filters posted journals and opens lines only from the journal link', async () => {
  render(
    <>
      <CredManCreditLimitAdjTablePage />
      <Location />
    </>
  );
  const journal = await screen.findByRole('button', { name: 'J-1' });
  expect(screen.queryByRole('button', { name: 'J-2' })).toBeNull();
  fireEvent.click(screen.getByText('Draft adjustment'));
  expect(screen.getByTestId('location').textContent).toBe('/');
  fireEvent.click(journal);
  expect(screen.getByTestId('location').textContent).toBe(
    '/credit-limit-management/adjustments/J-1/lines'
  );
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Show' }));
  fireEvent.click(screen.getByRole('option', { name: 'Posted' }));
  expect(await screen.findByRole('button', { name: 'J-2' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'J-1' })).toBeNull();
});
