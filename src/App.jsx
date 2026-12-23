import { useEffect, useState } from 'react';
import {
  CURRENCIES,
  calculate,
  followingInvoice,
  formatMoney,
  loadDraft,
  newItem,
  saveDraft,
} from './invoice';
import InvoicePreview, { Totals } from './InvoicePreview';

function Field({ label, as: Input = 'input', className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      <Input className="field" {...props} />
    </label>
  );
}

export default function App() {
  const [invoice, setInvoice] = useState(loadDraft);
  const [previewOpen, setPreviewOpen] = useState(false);
  const totals = calculate(invoice);

  useEffect(() => saveDraft(invoice), [invoice]);

  const update = (changes) => setInvoice((prev) => ({ ...prev, ...changes }));

  const updateItem = (id, changes) =>
    setInvoice((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }));

  const party = (key, title) => (
    <fieldset className="space-y-3">
      <legend className="mb-3 font-semibold">{title}</legend>
      <Field
        label="Name"
        required
        value={invoice[key].name}
        onChange={(e) => update({ [key]: { ...invoice[key], name: e.target.value } })}
      />
      <Field
        label="Address"
        as="textarea"
        rows={3}
        value={invoice[key].address}
        onChange={(e) => update({ [key]: { ...invoice[key], address: e.target.value } })}
      />
    </fieldset>
  );

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold tracking-tight">Invoice Generator</h1>
        <p className="mt-1 text-slate-600">
          Fill this in, review it, download the PDF. Your draft stays in this browser.
        </p>

        <form
          className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_320px]"
          onSubmit={(e) => {
            e.preventDefault();
            setPreviewOpen(true);
          }}
        >
          <div className="min-w-0 space-y-8 rounded-lg bg-white p-5 shadow-sm sm:p-8">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Invoice number"
                required
                value={invoice.number}
                onChange={(e) => update({ number: e.target.value })}
              />
              <Field
                label="Date"
                type="date"
                required
                value={invoice.date}
                onChange={(e) => update({ date: e.target.value })}
              />
              <Field
                label="Due date (optional)"
                type="date"
                min={invoice.date}
                value={invoice.dueDate}
                onChange={(e) => update({ dueDate: e.target.value })}
              />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {party('from', 'From')}
              {party('to', 'Bill to')}
            </div>

            <fieldset>
              <legend className="mb-3 font-semibold">Items</legend>
              <div
                aria-hidden="true"
                className="label hidden grid-cols-[1fr_80px_120px_120px_36px] gap-2 sm:grid"
              >
                <span>Name</span>
                <span>Qty</span>
                <span>Price</span>
                <span className="text-right">Amount</span>
              </div>
              <ul className="space-y-3">
                {invoice.items.map((item, i) => (
                  <li
                    key={item.id}
                    className="grid grid-cols-[1fr_1fr_36px] items-end gap-2 border-b border-slate-200 pb-3 sm:grid-cols-[1fr_80px_120px_120px_36px] sm:items-center"
                  >
                    <input
                      className="field col-span-3 sm:col-span-1"
                      aria-label={`Item ${i + 1} name`}
                      placeholder="What are you charging for?"
                      required
                      value={item.name}
                      onChange={(e) => updateItem(item.id, { name: e.target.value })}
                    />
                    <label>
                      <span className="label sm:sr-only">Qty</span>
                      <input
                        className="field"
                        aria-label={`Item ${i + 1} quantity`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={item.qty}
                        onChange={(e) => updateItem(item.id, { qty: e.target.value })}
                      />
                    </label>
                    <label>
                      <span className="label sm:sr-only">Price</span>
                      <input
                        className="field"
                        aria-label={`Item ${i + 1} price`}
                        type="number"
                        min="0"
                        step="any"
                        required
                        value={item.price}
                        onChange={(e) => updateItem(item.id, { price: e.target.value })}
                      />
                    </label>
                    <output className="hidden text-right text-sm tabular-nums sm:block">
                      {formatMoney(totals.amounts[i], invoice.currency)}
                    </output>
                    <button
                      type="button"
                      className="cursor-pointer rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-brand disabled:invisible"
                      aria-label={`Remove item ${i + 1}`}
                      disabled={invoice.items.length === 1}
                      onClick={() =>
                        update({ items: invoice.items.filter(({ id }) => id !== item.id) })
                      }
                    >
                      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor">
                        <path strokeLinecap="round" strokeWidth="2" d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-outline mt-3"
                onClick={() => update({ items: [...invoice.items, newItem()] })}
              >
                Add item
              </button>
            </fieldset>

            <Field
              label="Notes (optional)"
              as="textarea"
              rows={3}
              placeholder="Payment details, terms, or a thank-you"
              value={invoice.notes}
              onChange={(e) => update({ notes: e.target.value })}
            />
          </div>

          <aside className="space-y-4 rounded-lg bg-white p-5 shadow-sm lg:sticky lg:top-6">
            <label className="block">
              <span className="label">Currency</span>
              <select
                className="field"
                value={invoice.currency}
                onChange={(e) => update({ currency: e.target.value })}
              >
                {CURRENCIES.map(({ code, name }) => (
                  <option key={code} value={code}>
                    {code} · {name}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Discount %"
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="0"
                value={invoice.discount}
                onChange={(e) => update({ discount: e.target.value })}
              />
              <Field
                label="Tax %"
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="0"
                value={invoice.tax}
                onChange={(e) => update({ tax: e.target.value })}
              />
            </div>
            <div className="border-t border-slate-200 pt-4">
              <Totals invoice={invoice} totals={totals} />
            </div>
            <button type="submit" className="btn btn-primary w-full">
              Review invoice
            </button>
          </aside>
        </form>
      </div>

      <InvoicePreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        onNext={() => {
          setInvoice(followingInvoice(invoice));
          setPreviewOpen(false);
        }}
        invoice={invoice}
        totals={totals}
      />
    </main>
  );
}
