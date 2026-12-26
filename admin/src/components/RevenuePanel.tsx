'use client';

import React, { useState } from 'react';
import { IndianRupee, CheckCircle2, AlertCircle } from 'lucide-react';
import type { PaymentRecord } from '../types';
import { formatINR, updatePayoutStatus } from '../lib/supabase';

interface RevenuePanelProps {
  payments: PaymentRecord[];
  onActionComplete: () => void;
}

export default function RevenuePanel({ payments, onActionComplete }: RevenuePanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const totalGmv = payments
    .filter((p) => p.payment_status === 'captured')
    .reduce((sum, p) => sum + p.gross_amount_minor, 0);
  const totalFee = payments
    .filter((p) => p.payment_status === 'captured')
    .reduce((sum, p) => sum + p.platform_fee_minor, 0);
  const pendingPayout = payments
    .filter((p) => p.payment_status === 'captured' && p.payout_status !== 'paid')
    .reduce((sum, p) => sum + p.provider_payout_minor, 0);

  const markPaid = async (paymentId: string) => {
    const ref = `UPI-${globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    setBusyId(paymentId);
    const res = await updatePayoutStatus(paymentId, 'paid', ref);
    setBusyId(null);
    setFeedback({ type: res.success ? 'success' : 'error', message: res.message });
    if (res.success) onActionComplete();
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-4 rounded-lg flex items-center justify-between text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center space-x-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <p className="text-xs font-medium text-zinc-500 uppercase">Gross GMV Captured</p>
          <p className="text-2xl font-bold text-zinc-900 mt-1">{formatINR(totalGmv)}</p>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200 p-5">
          <p className="text-xs font-medium text-emerald-700 uppercase">Kwick Commission Revenue</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{formatINR(totalFee)}</p>
        </div>
        <div className="bg-white rounded-xl border border-amber-200 p-5">
          <p className="text-xs font-medium text-amber-700 uppercase">Pending Partner Payouts</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{formatINR(pendingPayout)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center space-x-2">
          <IndianRupee className="w-5 h-5 text-emerald-600" />
          <h2 className="text-base font-bold text-zinc-900">Payments &amp; Payout Ledger</h2>
        </div>

        {payments.length === 0 ? (
          <div className="p-10 text-center text-xs text-zinc-500">
            No captured payments yet. Completed jobs will appear here once payment is recorded.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-50 font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-200">
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Gross</th>
                  <th className="py-3 px-4">Kwick Fee</th>
                  <th className="py-3 px-4">Partner Payout</th>
                  <th className="py-3 px-4">Payout Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50">
                    <td className="py-3 px-4 font-mono text-zinc-700">
                      {p.invoice_number || p.id.slice(0, 8)}
                    </td>
                    <td className="py-3 px-4 uppercase font-medium">{p.payment_method}</td>
                    <td className="py-3 px-4 font-semibold">{formatINR(p.gross_amount_minor)}</td>
                    <td className="py-3 px-4 text-emerald-700 font-semibold">
                      {formatINR(p.platform_fee_minor)} ({(p.commission_bps / 100).toFixed(0)}%)
                    </td>
                    <td className="py-3 px-4">{formatINR(p.provider_payout_minor)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          p.payout_status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.payout_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {p.payout_status !== 'paid' && (
                        <button
                          disabled={busyId === p.id}
                          onClick={() => markPaid(p.id)}
                          className="px-3 py-1 bg-zinc-900 hover:bg-black text-white rounded-md font-semibold disabled:opacity-50"
                        >
                          {busyId === p.id ? 'Saving...' : 'Mark Paid'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
