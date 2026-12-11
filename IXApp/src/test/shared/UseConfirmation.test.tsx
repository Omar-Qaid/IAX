import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { render } from '@test/testUtils';
import { useConfirmation } from '@shared/components/dialogs/useConfirmation';

afterEach(cleanup);

const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

let answers: boolean[] = [];

function Probe() {
  const { confirm, confirmationDialog } = useConfirmation();
  return (
    <>
      <button
        onClick={async () => {
          answers.push(await confirm({ title: 'Delete', message: 'Delete this barcode?' }));
        }}
      >
        Ask
      </button>
      {confirmationDialog}
    </>
  );
}

it('resolves true on confirm and false on cancel or Escape, closing the dialog each time', async () => {
  answers = [];
  render(<Probe />);
  expect(screen.queryByRole('dialog')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
  expect(await screen.findByText('Delete this barcode?')).toBeInTheDocument();
  const dialog = screen.getByRole('dialog');
  const buttons = Array.from(dialog.querySelectorAll('button'));
  await act(async () => buttons[buttons.length - 1]!.click());
  expect(answers).toEqual([true]);
  await closed();

  fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
  const again = await screen.findByRole('dialog');
  const againButtons = Array.from(again.querySelectorAll('button'));
  await act(async () => againButtons[againButtons.length - 2]!.click());
  expect(answers).toEqual([true, false]);
  await closed();

  fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
  fireEvent.keyDown(await screen.findByRole('dialog'), { key: 'Escape' });
  await act(async () => undefined);
  expect(answers).toEqual([true, false, false]);
  await closed();
});
