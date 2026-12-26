'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Header, { type AdminTab } from '../components/Header';
import MetricCards from '../components/MetricCards';
import DispatchQueue from '../components/DispatchQueue';
import ProviderVerification from '../components/ProviderVerification';
import DisputeResolution from '../components/DisputeResolution';
import RevenuePanel from '../components/RevenuePanel';
import AuditLogsPanel from '../components/AuditLogsPanel';
import type {
  AdminAuditLog,
  AdminMetrics,
  AdminSessionUser,
  PaymentRecord,
  ProviderProfile,
  ServiceRequest,
  SupportTicket,
} from '../types';
import {
  fetchAdminMetrics,
  fetchAuditLogs,
  fetchPayments,
  fetchProviders,
  fetchServiceRequests,
  fetchSupportTickets,
  formatINR,
  getAdminSession,
  isSupabaseConfigured,
  signInAdmin,
  signOutAdmin,
} from '../lib/supabase';
import { AlertCircle, Lock, MapPin, ShieldCheck, TrendingUp, Clock, Wrench } from 'lucide-react';
import Link from 'next/link';

const EMPTY_METRICS: AdminMetrics = {
  pending_requests: 0,
  active_jobs: 0,
  completed_jobs: 0,
  verified_providers: 0,
  pending_verifications: 0,
  gmv_minor: 0,
  platform_revenue_minor: 0,
};

export default function AdminPage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<AdminSessionUser | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [metrics, setMetrics] = useState<AdminMetrics>(EMPTY_METRICS);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsRefreshing(true);
    setDataError(null);
    try {
      const [m, r, p, t, pay, logs] = await Promise.all([
        fetchAdminMetrics(),
        fetchServiceRequests(),
        fetchProviders(),
        fetchSupportTickets(),
        fetchPayments(),
        fetchAuditLogs(),
      ]);
      setMetrics(m);
      setRequests(r);
      setProviders(p);
      setTickets(t);
      setPayments(pay);
      setAuditLogs(logs);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load data from Supabase.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const check = async () => {
      if (!isSupabaseConfigured) {
        if (active) setAuthChecking(false);
        return;
      }
      const session = await getAdminSession();
      if (!active) return;
      setUser(session.user);
      setIsAuthorized(session.isAuthorizedAdmin);
      if (session.error) setAuthError(session.error);
      setAuthChecking(false);
      if (session.user && session.isAuthorizedAdmin) {
        setLoading(true);
        await loadData();
      }
    };
    check();
    return () => {
      active = false;
    };
  }, [loadData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const session = await signInAdmin(loginEmail.trim(), loginPassword);
      setUser(session.user);
      setIsAuthorized(session.isAuthorizedAdmin);
      if (!session.isAuthorizedAdmin) {
        setAuthError(
          'This account does not have admin or super_admin privileges in public.user_roles.'
        );
      } else {
        setLoading(true);
        await loadData();
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setUser(null);
    setIsAuthorized(false);
    setMetrics(EMPTY_METRICS);
    setRequests([]);
    setProviders([]);
    setTickets([]);
    setPayments([]);
    setAuditLogs([]);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-zinc-500 font-medium">Verifying Kwick Ops session...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 px-4">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl shadow-sm p-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-sm">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-900">Kwick Ops Console</h1>
              <p className="text-xs text-zinc-500">Protected internal operations portal</p>
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Configure <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to connect this
                console to your production Supabase project.
              </span>
            </div>
          )}

          {authError && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Operator Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="ops@kwick.in"
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
            <button
              type="submit"
              disabled={isSigningIn || !isSupabaseConfigured}
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>{isSigningIn ? 'Signing in...' : 'Sign In to Ops Console'}</span>
            </button>
          </form>

          {user && !isAuthorized && (
            <button
              onClick={handleSignOut}
              className="mt-4 w-full py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 border border-zinc-200 rounded-lg"
            >
              Sign out ({user.email})
            </button>
          )}

          <div className="mt-6 pt-4 border-t border-zinc-100 flex justify-center space-x-4 text-[11px] text-zinc-500">
            <Link href="/privacy" className="hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms
            </Link>
            <Link href="/delete-account" className="hover:underline">
              Delete Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onRefresh={loadData}
        onSignOut={handleSignOut}
        isRefreshing={isRefreshing}
        user={user}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {dataError && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-zinc-500 font-medium">Loading Kwick Operations Data...</p>
          </div>
        ) : (
          <>
            <MetricCards metrics={metrics} />

            {activeTab === 'overview' && (
              <div className="space-y-8">
                <div className="bg-gradient-to-r from-emerald-800 to-teal-900 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-5 h-5 text-emerald-300" />
                      <h2 className="text-lg font-bold">Kwick — Bengaluru South Pilot (560102)</h2>
                    </div>
                    <p className="text-xs text-emerald-100 max-w-xl">
                      Live PostgreSQL-backed operations portal for HSR Layout and Koramangala. Every
                      dispatch, KYC decision, payment capture, and override is audited under RLS.
                    </p>
                  </div>
                  <div className="flex items-center space-x-3 bg-white/10 px-4 py-2 rounded-xl">
                    <ShieldCheck className="w-6 h-6 text-emerald-300" />
                    <div>
                      <p className="text-[11px] text-emerald-200 uppercase font-semibold">
                        Security
                      </p>
                      <p className="text-xs font-bold text-white">Auth + RLS Verified</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl border border-zinc-200 shadow-xs p-5">
                    <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-zinc-600" />
                        <h3 className="text-sm font-bold text-zinc-900">Recent Service Requests</h3>
                      </div>
                      <button
                        onClick={() => setActiveTab('dispatch')}
                        className="text-xs text-emerald-700 font-semibold hover:underline"
                      >
                        View Queue →
                      </button>
                    </div>
                    <div className="divide-y divide-zinc-100 mt-2">
                      {requests.length === 0 ? (
                        <p className="py-6 text-center text-xs text-zinc-500">
                          No service requests yet.
                        </p>
                      ) : (
                        requests.slice(0, 5).map((req) => (
                          <div key={req.id} className="py-3 flex justify-between items-center text-xs">
                            <div>
                              <span className="font-semibold text-zinc-800">
                                {req.category_name}
                              </span>
                              <p className="text-zinc-500 text-[11px] truncate max-w-[260px]">
                                {req.address_line}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-800 capitalize">
                                {req.status.replace('_', ' ')}
                              </span>
                              <p className="text-[11px] font-medium text-zinc-800 mt-0.5">
                                {formatINR(req.final_price_minor ?? req.quoted_price_minor)}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-zinc-200 shadow-xs p-5">
                    <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                      <div className="flex items-center space-x-2">
                        <TrendingUp className="w-4 h-4 text-zinc-600" />
                        <h3 className="text-sm font-bold text-zinc-900">Partner Roster</h3>
                      </div>
                      <button
                        onClick={() => setActiveTab('providers')}
                        className="text-xs text-emerald-700 font-semibold hover:underline"
                      >
                        Manage KYC →
                      </button>
                    </div>
                    <div className="divide-y divide-zinc-100 mt-2">
                      {providers.length === 0 ? (
                        <p className="py-6 text-center text-xs text-zinc-500">
                          No partners onboarded yet.
                        </p>
                      ) : (
                        providers.slice(0, 5).map((pro) => (
                          <div key={pro.id} className="py-3 flex justify-between items-center text-xs">
                            <div>
                              <span className="font-semibold text-zinc-900">{pro.full_name}</span>
                              <p className="text-zinc-500 text-[11px]">
                                {pro.category_names.join(', ') || 'General'} • {pro.experience_years}{' '}
                                yrs exp
                              </p>
                            </div>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 capitalize">
                              {pro.verification_status}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'dispatch' && (
              <DispatchQueue
                requests={requests}
                providers={providers}
                onActionComplete={loadData}
              />
            )}

            {activeTab === 'providers' && (
              <ProviderVerification providers={providers} onActionComplete={loadData} />
            )}

            {activeTab === 'disputes' && (
              <DisputeResolution
                tickets={tickets}
                requests={requests}
                onActionComplete={loadData}
              />
            )}

            {activeTab === 'revenue' && (
              <RevenuePanel payments={payments} onActionComplete={loadData} />
            )}

            {activeTab === 'audit' && <AuditLogsPanel logs={auditLogs} />}
          </>
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white py-4 mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-zinc-500">
          <span>Kwick Operations Platform • Bengaluru South Pilot • PostgreSQL + RLS</span>
          <div className="flex space-x-4">
            <Link href="/privacy" className="hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms
            </Link>
            <Link href="/delete-account" className="hover:underline">
              Account Deletion
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
