'use client';

import React from 'react';
import { History } from 'lucide-react';
import type { AdminAuditLog } from '../types';

interface AuditLogsPanelProps {
  logs: AdminAuditLog[];
}

export default function AuditLogsPanel({ logs }: AuditLogsPanelProps) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 shadow-xs overflow-hidden">
      <div className="px-6 py-4 border-b border-zinc-200 flex items-center space-x-2">
        <History className="w-5 h-5 text-zinc-700" />
        <h2 className="text-base font-bold text-zinc-900">Immutable Admin Audit Logs</h2>
      </div>
      {logs.length === 0 ? (
        <div className="p-10 text-center text-xs text-zinc-500">No audit entries yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50 font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-200">
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Target ID</th>
                <th className="py-3 px-4">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-zinc-50">
                  <td className="py-3 px-4 text-zinc-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-zinc-800">{log.action}</td>
                  <td className="py-3 px-4 text-zinc-600">{log.target_entity}</td>
                  <td className="py-3 px-4 font-mono text-zinc-600">{log.target_id.slice(0, 8)}</td>
                  <td className="py-3 px-4 text-zinc-700 max-w-sm truncate">{log.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
