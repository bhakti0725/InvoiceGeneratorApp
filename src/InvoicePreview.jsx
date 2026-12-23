import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { useRef, useState } from 'react';
import { formatDate, formatMoney } from './invoice';

function Party({ label, name, address }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 font-semibold">{name}</p>
      <p className="whitespace-pre-line text-slate-600">{address}</p>
    </div>
  );
}

export default function InvoicePreview({ open, onClose, onNext, invoice, totals }) {
  const paper = useRef(null);
  const [status, setStatus] = useState('idle');
  const money = (amount) => formatMoney(amount, invoice.currency);

  async function handleDownload() {
    setStatus('working');
    try {
      const { downloadPdf } = await import('./pdf'); // large, so only loaded when needed
      await downloadPdf(paper.current, `${invoice.number.replace(/[^\w-]+/g, '-')}.pdf`);
      setStatus('idle');
    } catch (error) {
      console.error(error);
      setStatus('failed');
    }
  }

  return (
    <Dialog open={open} onClose={onClose} className="relative z-10">
      <DialogBackdrop className="fixed inset-0 bg-slate-900/60" />
      <div className="fixed inset-0 overflow-y-auto p-3 sm:p-8">
        <DialogPanel className="mx-auto max-w-[760px] overflow-hidden rounded-lg bg-white shadow-xl">
          <div className="overflow-x-auto p-5 sm:p-10">
            <div ref={paper} className="text-sm text-slate-900">
              <div data-block className="flex flex-wrap items-start justify-between gap-4 pb-8">
                <DialogTitle className="text-3xl font-bold tracking-tight text-brand">
                  Invoice
                </DialogTitle>
                <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1">
                  <dt className="text-slate-500">Number</dt>
                  <dd className="text-right font-semibold">{invoice.number}</dd>
                  <dt className="text-slate-500">Date</dt>
                  <dd className="text-right">{formatDate(invoice.date)}</dd>
                  {invoice.dueDate && (
                    <>
                      <dt className="text-slate-500">Due</dt>
                      <dd className="text-right">{formatDate(invoice.dueDate)}</dd>
                    </>
                  )}
                </dl>
              </div>

              <div data-block className="grid grid-cols-2 gap-6 pb-8 wrap-anywhere">
                <Party label="From" {...invoice.from} />
                <Party label="Bill to" {...invoice.to} />
              </div>

              <table className="w-full tabular-nums">
                <thead>
                  <tr className="border-b-2 border-slate-900 text-left">
                    <th className="py-2 pr-3 font-semibold">Item</th>
                    <th className="px-3 py-2 text-right font-semibold">Qty</th>
                    <th className="px-3 py-2 text-right font-semibold">Price</th>
                    <th className="py-2 pl-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, i) => (
                    <tr key={item.id} data-block className="border-b border-slate-200 align-top">
                      <td className="w-full py-2 pr-3 wrap-anywhere">{item.name}</td>
                      <td className="px-3 py-2 text-right">{Number(item.qty)}</td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        {money(item.price)}
                      </td>
                      <td className="py-2 pl-3 text-right whitespace-nowrap">
                        {money(totals.amounts[i])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div data-block className="ml-auto max-w-72 pt-4">
                <Totals invoice={invoice} totals={totals} />
              </div>

              {invoice.notes && (
                <div data-block className="pt-8 wrap-anywhere">
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Notes
                  </p>
                  <p className="mt-1 whitespace-pre-line text-slate-600">{invoice.notes}</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4">
            {status === 'failed' && (
              <p role="alert" className="mr-auto text-sm text-red-700">
                Could not make the PDF. Please try again.
              </p>
            )}
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Back to edit
            </button>
            <button type="button" className="btn btn-outline" onClick={onNext}>
              Next invoice
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDownload}
              disabled={status === 'working'}
            >
              {status === 'working' ? 'Making PDF…' : 'Download PDF'}
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}

export function Totals({ invoice, totals }) {
  const money = (amount) => formatMoney(amount, invoice.currency);
  return (
    <dl className="grid w-full grid-cols-[1fr_auto] gap-y-2 text-sm tabular-nums">
      <dt className="text-slate-600">Subtotal</dt>
      <dd className="text-right">{money(totals.subtotal)}</dd>
      {Number(invoice.discount) > 0 && (
        <>
          <dt className="text-slate-600">Discount ({Number(invoice.discount)}%)</dt>
          <dd className="text-right">−{money(totals.discountAmount)}</dd>
        </>
      )}
      {Number(invoice.tax) > 0 && (
        <>
          <dt className="text-slate-600">Tax ({Number(invoice.tax)}%)</dt>
          <dd className="text-right">{money(totals.taxAmount)}</dd>
        </>
      )}
      <dt className="border-t border-slate-300 pt-2 text-base font-bold">Total</dt>
      <dd className="border-t border-slate-300 pt-2 text-right text-base font-bold">
        {money(totals.total)}
      </dd>
    </dl>
  );
}
