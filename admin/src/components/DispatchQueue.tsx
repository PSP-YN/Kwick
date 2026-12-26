'use client';

import React, { useState } from 'react';
import { Send, MapPin, AlertCircle, CheckCircle, Search, Filter } from 'lucide-react';
import type { ServiceRequest, ProviderProfile } from '../types';
import { assignProviderRpc, formatINR } from '../lib/supabase';

interface DispatchQueueProps {
  requests: ServiceRequest[];
  providers: ProviderProfile[];
  onActionComplete: () => void;
}

export default function DispatchQueue({
  requests,
  providers,
  onActionComplete,
}: DispatchQueueProps) {
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [selectedProviderId, setSelectedProviderId] = useState<string>('');
  const [quotedRupees, setQuotedRupees] = useState<string>('299');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const dispatchableRequests = requests.filter((r) => {
    const matchesStatus = r.status === 'requested' || r.status === 'reviewing';
    const matchesCategory =
      filterCategory === 'all' ||
      r.category_name.toLowerCase().includes(filterCategory.toLowerCase());
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      r.description.toLowerCase().includes(q) ||
      r.address_line.toLowerCase().includes(q) ||
      (r.customer_name && r.customer_name.toLowerCase().includes(q));
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const getEligibleProviders = (req: ServiceRequest) =>
    providers.filter(
      (p) =>
        p.verification_status === 'approved' &&
        p.availability_status !== 'unavailable' &&
        (p.category_ids.length === 0 || p.category_ids.includes(req.category_id))
    );

  const handleAssign = async () => {
    if (!selectedRequest || !selectedProviderId) return;
    const parsed = Number(quotedRupees);
    const quotedMinor =
      Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) : null;

    setIsSubmitting(true);
    setFeedback(null);

    const res = await assignProviderRpc(selectedRequest.id, selectedProviderId, quotedMinor);
    setIsSubmitting(false);

    if (res.success) {
      setFeedback({ type: 'success', message: res.message });
      setSelectedRequest(null);
      setSelectedProviderId('');
      onActionComplete();
    } else {
      setFeedback({ type: 'error', message: res.message });
    }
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
              <CheckCircle className="w-5 h-5 text-emerald-600" />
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

      <div className="flex flex-col sm:flex-row justify-between gap-4 bg-white p-4 rounded-xl border border-zinc-200 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search address, issue description, or customer..."
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm border border-zinc-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-zinc-500" />
          <span className="text-xs font-medium text-zinc-600">Category:</span>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="text-xs sm:text-sm border border-zinc-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Services</option>
            <option value="plumbing">Plumbing</option>
            <option value="electrical">Electrical</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200">
          <h2 className="text-base font-bold text-zinc-900">
            Awaiting Dispatch ({dispatchableRequests.length})
          </h2>
          <p className="text-xs text-zinc-500">
            Requests in <code className="font-mono">requested</code> /{' '}
            <code className="font-mono">reviewing</code> status awaiting a verified partner
          </p>
        </div>

        {dispatchableRequests.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-zinc-800">Dispatch Queue is Clear</h3>
            <p className="text-xs text-zinc-500 mt-1">
              No pending customer requests awaiting partner assignment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-200">
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Customer & Location</th>
                  <th className="py-3 px-4">Issue</th>
                  <th className="py-3 px-4">Quote</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-xs sm:text-sm">
                {dispatchableRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-zinc-50/80 transition">
                    <td className="py-3.5 px-4 font-mono text-xs text-zinc-600">
                      {req.id.slice(0, 8)}
                      <span className="block text-[10px] text-zinc-400 font-sans">
                        {new Date(req.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {req.category_name}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-zinc-900">
                        {req.customer_name || 'Customer'}
                      </div>
                      <div className="flex items-center text-zinc-500 text-xs mt-0.5">
                        <MapPin className="w-3 h-3 mr-1 text-zinc-400 shrink-0" />
                        <span className="truncate max-w-[220px]" title={req.address_line}>
                          {req.address_line} ({req.pincode})
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-zinc-700 truncate" title={req.description}>
                        {req.description}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-zinc-900">
                      {formatINR(req.quoted_price_minor)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedRequest(req);
                          setSelectedProviderId('');
                          setQuotedRupees(
                            req.quoted_price_minor
                              ? String(req.quoted_price_minor / 100)
                              : '299'
                          );
                        }}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Dispatch</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200">
            <h3 className="text-lg font-bold text-zinc-900 mb-1">
              Dispatch Assignment
            </h3>
            <p className="text-xs text-zinc-500 mb-4">
              Request <span className="font-mono text-zinc-800">{selectedRequest.id.slice(0, 8)}</span>{' '}
              ({selectedRequest.category_name})
            </p>

            <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-200 text-xs mb-4 space-y-1">
              <p>
                <span className="font-semibold text-zinc-700">Location:</span>{' '}
                {selectedRequest.address_line} ({selectedRequest.pincode})
              </p>
              <p>
                <span className="font-semibold text-zinc-700">Issue:</span>{' '}
                {selectedRequest.description}
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Quoted Price (INR — stored as integer paise):
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={quotedRupees}
                onChange={(e) => setQuotedRupees(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-zinc-700 mb-2">
                Select Eligible Partner:
              </label>
              {getEligibleProviders(selectedRequest).length === 0 ? (
                <p className="text-xs text-rose-600 bg-rose-50 p-3 rounded border border-rose-200">
                  No approved &amp; available partners match this category.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {getEligibleProviders(selectedRequest).map((pro) => (
                    <label
                      key={pro.id}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition ${
                        selectedProviderId === pro.id
                          ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500'
                          : 'border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <input
                          type="radio"
                          name="provider"
                          value={pro.id}
                          checked={selectedProviderId === pro.id}
                          onChange={() => setSelectedProviderId(pro.id)}
                          className="text-emerald-600 focus:ring-emerald-500"
                        />
                        <div>
                          <div className="font-semibold text-zinc-900 text-xs sm:text-sm">
                            {pro.full_name}
                          </div>
                          <p className="text-[11px] text-zinc-500">
                            {pro.category_names.join(', ') || 'General'} • {pro.experience_years} yrs exp
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          pro.availability_status === 'available'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {pro.availability_status}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3 pt-3 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedProviderId || isSubmitting}
                onClick={handleAssign}
                className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm transition disabled:opacity-50"
              >
                {isSubmitting ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
