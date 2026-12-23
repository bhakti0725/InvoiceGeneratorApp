import { calculate, formatMoney, nextNumber } from './invoice';
import { pageBreaks } from './pdf';

const invoice = (changes) => ({
  items: [{ qty: '1', price: '100' }],
  discount: '',
  tax: '',
  currency: 'INR',
  ...changes,
});

test('takes the discount off before adding tax', () => {
  const totals = calculate(
    invoice({ items: [{ qty: '2', price: '500' }], discount: '10', tax: '18' })
  );

  expect(totals).toEqual({
    amounts: [1000],
    subtotal: 1000,
    discountAmount: 100,
    taxAmount: 162,
    total: 1062,
  });
});

test('never changes prices when the currency changes', () => {
  expect(calculate(invoice({ currency: 'USD' })).total).toBe(100);
  expect(calculate(invoice({ currency: 'INR' })).total).toBe(100);
});

test('avoids floating point errors and rounds to what the currency allows', () => {
  const items = [
    { qty: '1', price: '0.1' },
    { qty: '1', price: '0.2' },
  ];
  expect(calculate(invoice({ items })).total).toBe(0.3);
  expect(calculate(invoice({ items: [{ qty: '1', price: '1.005' }] })).total).toBe(1.01);
  expect(calculate(invoice({ items: [{ qty: '3', price: '99.5' }], currency: 'JPY' })).total).toBe(
    299
  );
});

test('formats rupees the Indian way', () => {
  expect(formatMoney(150000, 'INR')).toBe('₹1,50,000.00');
});

test.each([
  ['INV-009', 'INV-010'],
  ['2026/12-99', '2026/12-100'],
  ['7', '8'],
  ['ACME', 'ACME-2'],
])('after %s comes %s', (current, next) => {
  expect(nextNumber(current)).toBe(next);
});

test('breaks pages between rows, not through them', () => {
  expect(pageBreaks([40, 80, 120, 160], 160, 100)).toEqual([0, 80, 160]);
  expect(pageBreaks([50], 50, 100)).toEqual([0, 50]);
  expect(pageBreaks([250], 250, 100)).toEqual([0, 100, 200, 250]); // one block taller than a page
});
