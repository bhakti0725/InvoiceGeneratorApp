const CODES =
  'INR USD EUR GBP JPY AUD CAD CHF CNY BRL AED RUB KRW MXN ZAR SGD TRY NZD HKD NOK SEK DKK THB MYR PHP IDR PKR VND EGP ARS BDT CLP COP CZK HUF ISK ILS KWD MAD NGN PLN QAR SAR RSD LKR TZS UAH UGX VES ZMW';

const names = new Intl.DisplayNames('en', { type: 'currency' });
export const CURRENCIES = CODES.split(' ').map((code) => ({ code, name: names.of(code) }));

const formatter = (currency) =>
  // en-IN groups digits as 1,00,000
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency });

export const formatMoney = (amount, currency) => formatter(currency).format(amount);

export const formatDate = (isoDate) =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(isoDate)
  );

/**
 * Works in whole paise/cents, so 0.1 + 0.2 style errors can't creep in and the rows always add
 * up to the total. Discount comes off first, and tax is charged on what is left.
 */
export function calculate({ items, discount, tax, currency }) {
  // 2 decimals for rupees, 0 for yen, 3 for Kuwaiti dinar
  const unit = 10 ** formatter(currency).resolvedOptions().maximumFractionDigits;
  const round = (n) => Math.round(Number(n.toPrecision(12)));

  const amounts = items.map((item) => round(item.qty * item.price * unit));
  const subtotal = amounts.reduce((sum, amount) => sum + amount, 0);
  const discountAmount = round((subtotal * discount) / 100);
  const taxAmount = round(((subtotal - discountAmount) * tax) / 100);

  return {
    amounts: amounts.map((amount) => amount / unit),
    subtotal: subtotal / unit,
    discountAmount: discountAmount / unit,
    taxAmount: taxAmount / unit,
    total: (subtotal - discountAmount + taxAmount) / unit,
  };
}

/** INV-009 becomes INV-010 */
export function nextNumber(number) {
  if (!/\d/.test(number)) return `${number}-2`;
  return number.replace(/\d+(?=\D*$)/, (digits) =>
    String(Number(digits) + 1).padStart(digits.length, '0')
  );
}

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, in local time

export const newItem = () => ({ id: crypto.randomUUID(), name: '', qty: '1', price: '' });

export const newInvoice = () => ({
  number: 'INV-001',
  date: today(),
  dueDate: '',
  currency: 'INR',
  from: { name: '', address: '' },
  to: { name: '', address: '' },
  items: [newItem()],
  discount: '',
  tax: '',
  notes: '',
});

/** Keeps what stays the same between invoices: your details, currency, tax and notes. */
export const followingInvoice = ({ number, from, currency, tax, notes }) => ({
  ...newInvoice(),
  number: nextNumber(number),
  from,
  currency,
  tax,
  notes,
});

const STORAGE_KEY = 'invoice-draft';

export function loadDraft() {
  try {
    return { ...newInvoice(), ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return newInvoice(); // storage blocked or unreadable
  }
}

export function saveDraft(invoice) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(invoice));
  } catch {
    // Storage is blocked or full. The app still works, it just won't remember the draft.
  }
}
