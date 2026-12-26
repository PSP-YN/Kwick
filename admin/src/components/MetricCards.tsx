'use client';

import React from 'react';
import { Clock, CheckCircle2, UserCheck, Activity, IndianRupee } from 'lucide-react';
import type { AdminMetrics } from '../types';
import { formatINR } from '../lib/supabase';

interface MetricCardsProps {
  metrics: AdminMetrics;
}

export default function MetricCards({ metrics }: MetricCardsProps) {
  const cards = [
    {
      title: 'Awaiting Dispatch',
      value: String(metrics.pending_requests),
      subtext: 'Requested / reviewing',
      icon: Clock,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
    },
    {
      title: 'Active Jobs',
      value: String(metrics.active_jobs),
      subtext: 'Assigned to in progress',
      icon: Activity,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
    },
    {
      title: 'Verified Partners',
      value: String(metrics.verified_providers),
      subtext: `${metrics.pending_verifications} pending KYC`,
      icon: UserCheck,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
    },
    {
      title: 'Completed Jobs',
      value: String(metrics.completed_jobs),
      subtext: `GMV ${formatINR(metrics.gmv_minor)}`,
      icon: CheckCircle2,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200',
    },
    {
      title: 'Kwick Revenue',
      value: formatINR(metrics.platform_revenue_minor),
      subtext: 'Platform commission captured',
      icon: IndianRupee,
      color: 'text-teal-700',
      bgColor: 'bg-teal-50',
      borderColor: 'border-teal-200',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`p-4 rounded-xl border ${card.borderColor} bg-white shadow-xs flex items-center justify-between`}
          >
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider truncate">
                {card.title}
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-zinc-900 mt-1 truncate">
                {card.value}
              </p>
              <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{card.subtext}</p>
            </div>
            <div className={`p-2.5 rounded-lg ${card.bgColor} ${card.color} shrink-0 ml-2`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
