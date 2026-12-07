import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { DualListSelector } from '@shared/components/fields/DualListSelector';

afterEach(cleanup);
function Fixture() {
  const [value, setValue] = React.useState(['MainAccount']);
  return (
    <DualListSelector
      items={['MainAccount', 'Department', 'CostCenter']}
      value={value}
      onChange={setValue}
      availableLabel="Available"
      selectedLabel="Selected"
      locked={['MainAccount']}
    />
  );
}
it('cannot add the same dimension twice with a retained selection', () => {
  render(<Fixture />);
  fireEvent.click(within(screen.getByRole('list', { name: 'Available' })).getByText('Department'));
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  expect(
    within(screen.getByRole('list', { name: 'Selected' })).getAllByText('Department')
  ).toHaveLength(1);
});
it('retains locked dimensions and disables removing a row no longer selected', () => {
  render(<Fixture />);
  fireEvent.click(screen.getByRole('button', { name: 'Add all' }));
  fireEvent.click(within(screen.getByRole('list', { name: 'Selected' })).getByText('Department'));
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Remove all' }));
  expect(
    within(screen.getByRole('list', { name: 'Selected' })).getByText('MainAccount')
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Remove all' })).toBeDisabled();
});
