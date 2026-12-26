'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, MessageSquare, AlertCircle } from 'lucide-react';
import type { OrderStatus, ServiceRequest, SupportTicket, TicketStatus } from '../types';
import { overrideRequestStatusRpc, updateSupportTicketStatus } from '../lib/supabase';

interface DisputeResolutionProps {
  tickets: SupportTicket[];
  requests: ServiceRequest[];
  onActionComplete: () => void;
}

export default function DisputeResolution({
  tickets,
  requests,
  onActionComplete,
}: DisputeResolutionProps) {
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [targetStatus, setTargetStatus] = useState<OrderStatus>('cancelled');
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketStatus, setTicketStatus] = useState<TicketStatus>('resolved');
  const [resolutionNotes, setResolutionNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleOverrideSubmit = async () => {
    if (!selectedRequest) return;
    if (overrideReason.trim().length < 5) {
      setFeedback({
        type: 'error',
        message: 'An authoritative audit reason (min 5 characters) is mandatory.',
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    const res = await overrideRequestStatusRpc(
      selectedRequest.id,
      targetStatus,
      overrideReason.trim()
    );
    setIsSubmitting(false);

    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setSelectedRequest(null);
      setOverrideReason('');
      onActionComplete();
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  const handleTicketUpdate = async () => {
    if (!selectedTicket) return;
    setIsSubmitting(true);
    setFeedback(null);
    const res = await updateSupportTicketStatus(
      selectedTicket.id,
      ticketStatus,
      resolutionNotes.trim()
    );
    setIsSubmitting(false);

    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setSelectedTicket(null);
      setResolutionNotes('');
      onActionComplete();
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
  };

  return (
    <div className="space-y-8">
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
          <button
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-zinc-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-zinc-900">Support Tickets &amp; Disputes</h2>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Track delays, pricing questions, safety escalations, and account deletion requests
          </p>
        </div>

        {tickets.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            No support tickets recorded.
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {tickets.map((tkt) => (
              <div
                key={tkt.id}
                className="p-4 sm:p-5 hover:bg-zinc-50 transition flex flex-col sm:flex-row justify-between items-start gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-zinc-900 text-sm capitalize">
                      {tkt.issue_category.replace('_', ' ')}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                        tkt.status === 'open'
                          ? 'bg-rose-100 text-rose-800'
                          : tkt.status === 'resolved' || tkt.status === 'closed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {tkt.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-700">{tkt.description}</p>
                  {tkt.resolution_notes && (
                    <p className="text-xs text-emerald-700 bg-emerald-50 p-2 rounded border border-emerald-100">
                      Resolution: {tkt.resolution_notes}
                    </p>
                  )}
                  {tkt.request_id && (
                    <p className="text-[10px] text-zinc-400">
                      Request: <span className="font-mono text-zinc-600">{tkt.request_id.slice(0, 8)}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => {
                      setSelectedTicket(tkt);
                      setTicketStatus(tkt.status === 'open' ? 'resolved' : tkt.status);
                      setResolutionNotes(tkt.resolution_notes || '');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition"
                  >
                    Resolve Ticket
                  </button>
                  {tkt.request_id && (
                    <button
                      onClick={() => {
                        const req = requests.find((r) => r.id === tkt.request_id);
                        if (req) {
                          setSelectedRequest(req);
                          setTargetStatus('disputed');
                          setOverrideReason(`Investigating ticket ${tkt.id.slice(0, 8)}`);
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition"
                    >
                      Override Order
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h2 className="text-base font-bold text-zinc-900">Authoritative Order Override</h2>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Executes <code className="font-mono">admin_override_request_status</code>, cleans up active assignments, frees busy providers, and writes an immutable audit log.
          </p>
        </div>

        <div className="p-6 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50 font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-200">
                <th className="py-2.5 px-3">Request ID</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Address</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {requests.slice(0, 10).map((req) => (
                <tr key={req.id} className="hover:bg-zinc-50">
                  <td className="py-3 px-3 font-mono text-zinc-700">{req.id.slice(0, 8)}</td>
                  <td className="py-3 px-3">{req.category_name}</td>
                  <td className="py-3 px-3">
                    <span className="font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-800 text-[11px] capitalize">
                      {req.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-zinc-600 truncate max-w-[220px]">
                    {req.address_line}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => {
                        setSelectedRequest(req);
                        setTargetStatus(req.status === 'in_progress' ? 'completed' : 'cancelled');
                      }}
                      className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded border border-rose-200 transition"
                    >
                      Override
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-200">
            <h3 className="text-base font-bold text-zinc-900 mb-3">Update Support Ticket</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Status</label>
                <select
                  value={ticketStatus}
                  onChange={(e) => setTicketStatus(e.target.value as TicketStatus)}
                  className="w-full text-xs border border-zinc-300 rounded-lg p-2.5 bg-white"
                >
                  <option value="open">open</option>
                  <option value="in_progress">in_progress</option>
                  <option value="resolved">resolved</option>
                  <option value="closed">closed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Resolution Notes
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="w-full text-xs border border-zinc-300 rounded-lg p-2.5"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 pt-4 mt-4 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleTicketUpdate}
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Save Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-200">
            <div className="flex items-center space-x-2 text-rose-600 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-base font-bold text-zinc-900">Authoritative State Override</h3>
            </div>
            <p className="text-xs text-zinc-500 mb-4">
              Request <span className="font-mono text-zinc-800">{selectedRequest.id.slice(0, 8)}</span>
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Target Status
                </label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as OrderStatus)}
                  className="w-full text-xs border border-zinc-300 rounded-lg p-2.5 bg-white"
                >
                  <option value="requested">requested</option>
                  <option value="reviewing">reviewing</option>
                  <option value="assigned">assigned</option>
                  <option value="accepted">accepted</option>
                  <option value="travelling">travelling</option>
                  <option value="in_progress">in_progress</option>
                  <option value="completed">completed</option>
                  <option value="cancelled">cancelled</option>
                  <option value="disputed">disputed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Mandatory Audit Reason (min 5 chars)
                </label>
                <textarea
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="w-full text-xs border border-zinc-300 rounded-lg p-2.5"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 pt-4 mt-4 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleOverrideSubmit}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg disabled:opacity-50"
              >
                {isSubmitting ? 'Overriding...' : 'Execute Override'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
