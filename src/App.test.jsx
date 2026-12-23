import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

beforeEach(() => localStorage.clear());
afterEach(cleanup);

async function fillIn(user) {
  const [fromName, toName] = screen.getAllByLabelText('Name');
  await user.type(fromName, 'Bhakti Studio');
  await user.type(toName, 'Acme');
  await user.type(screen.getByLabelText('Item 1 name'), 'Logo design');
  await user.type(screen.getByLabelText('Item 1 price'), '1000');
}

test('shows the same amounts in the preview as in the form', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillIn(user);
  await user.type(screen.getByLabelText('Tax %'), '18');
  await user.selectOptions(screen.getByLabelText('Currency'), 'USD');
  await user.click(screen.getByRole('button', { name: 'Review invoice' }));

  const dialog = within(await screen.findByRole('dialog', { name: 'Invoice' }));
  expect(dialog.getByText('Acme')).toBeTruthy();
  expect(dialog.getAllByText('$1,000.00')).toHaveLength(3); // price, amount, subtotal
  expect(dialog.getByText('$1,180.00')).toBeTruthy();
});

test('removes an item without opening the preview', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillIn(user);
  await user.click(screen.getByRole('button', { name: 'Add item' }));
  await user.click(screen.getByRole('button', { name: 'Remove item 2' }));

  expect(screen.queryByLabelText('Item 2 name')).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('the next invoice keeps your details and clears the customer', async () => {
  const user = userEvent.setup();
  render(<App />);
  await fillIn(user);
  await user.click(screen.getByRole('button', { name: 'Review invoice' }));
  await user.click(await screen.findByRole('button', { name: 'Next invoice' }));

  const [fromName, toName] = screen.getAllByLabelText('Name');
  expect(screen.getByLabelText('Invoice number').value).toBe('INV-002');
  expect(fromName.value).toBe('Bhakti Studio');
  expect(toName.value).toBe('');
  expect(screen.getByLabelText('Item 1 name').value).toBe('');
});

test('keeps the draft after a refresh', async () => {
  const user = userEvent.setup();
  const { unmount } = render(<App />);
  await fillIn(user);
  unmount();

  render(<App />);
  expect(screen.getByLabelText('Item 1 name').value).toBe('Logo design');
});
