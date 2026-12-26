import { createClient } from '@supabase/supabase-js';
import type {
  AdminAuditLog,
  AdminMetrics,
  AdminSessionUser,
  OrderStatus,
  PaymentRecord,
  PayoutStatus,
  ProviderDocument,
  ProviderProfile,
  ServiceRequest,
  SupportTicket,
  TicketStatus,
  VerificationStatus,
} from '../types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseAnonKey.includes('dummy');

export const supabase = createClient(
  supabaseUrl || 'http://127.0.0.1:54321',
  supabaseAnonKey || 'missing-anon-key'
);

export function formatINR(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return 'On assessment';
  return `₹${(paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function getAdminSession(): Promise<{
  user: AdminSessionUser | null;
  isAuthorizedAdmin: boolean;
  error?: string;
}> {
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr) {
    return { user: null, isAuthorizedAdmin: false, error: sessionErr.message };
  }
  const authUser = sessionData.session?.user;
  if (!authUser) {
    return { user: null, isAuthorizedAdmin: false };
  }

  const [{ data: profile }, { data: rolesData, error: rolesErr }] = await Promise.all([
    supabase.from('profiles').select('full_name, email').eq('id', authUser.id).maybeSingle(),
    supabase.from('user_roles').select('role').eq('user_id', authUser.id),
  ]);

  if (rolesErr) {
    return { user: null, isAuthorizedAdmin: false, error: rolesErr.message };
  }

  const roles = (rolesData || []).map((r) => String(r.role));
  const isAuthorizedAdmin = roles.includes('admin') || roles.includes('super_admin');

  return {
    user: {
      id: authUser.id,
      email: profile?.email || authUser.email || null,
      full_name: profile?.full_name || 'Kwick Operator',
      roles,
    },
    isAuthorizedAdmin,
  };
}

export async function signInAdmin(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return getAdminSession();
}

export async function signOutAdmin() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function fetchAdminMetrics(): Promise<AdminMetrics> {
  const [
    pendingRes,
    activeRes,
    completedRes,
    verifiedProsRes,
    pendingProsRes,
    paymentsRes,
  ] = await Promise.all([
    supabase
      .from('service_requests')
      .select('*', { count: 'exact', head: true })
      .in('status', ['requested', 'reviewing']),
    supabase
      .from('service_requests')
      .select('*', { count: 'exact', head: true })
      .in('status', ['assigned', 'accepted', 'travelling', 'in_progress']),
    supabase
      .from('service_requests')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completed'),
    supabase
      .from('providers')
      .select('*', { count: 'exact', head: true })
      .eq('verification_status', 'approved'),
    supabase
      .from('providers')
      .select('*', { count: 'exact', head: true })
      .eq('verification_status', 'pending'),
    supabase
      .from('payments')
      .select('gross_amount_minor, platform_fee_minor')
      .eq('payment_status', 'captured'),
  ]);

  const firstError =
    pendingRes.error ||
    activeRes.error ||
    completedRes.error ||
    verifiedProsRes.error ||
    pendingProsRes.error ||
    paymentsRes.error;
  if (firstError) {
    throw new Error(`Failed to fetch metrics: ${firstError.message}`);
  }

  const gmvMinor = (paymentsRes.data || []).reduce(
    (sum, row) => sum + Number(row.gross_amount_minor || 0),
    0
  );
  const platformRevenueMinor = (paymentsRes.data || []).reduce(
    (sum, row) => sum + Number(row.platform_fee_minor || 0),
    0
  );

  return {
    pending_requests: pendingRes.count || 0,
    active_jobs: activeRes.count || 0,
    completed_jobs: completedRes.count || 0,
    verified_providers: verifiedProsRes.count || 0,
    pending_verifications: pendingProsRes.count || 0,
    gmv_minor: gmvMinor,
    platform_revenue_minor: platformRevenueMinor,
  };
}

export async function fetchServiceRequests(): Promise<ServiceRequest[]> {
  const { data, error } = await supabase
    .from('service_requests')
    .select(
      `
      id, customer_id, category_id, service_area_id, pincode, address_line,
      description, status, quoted_price_minor, final_price_minor,
      customer_notes, cancellation_reason, scheduled_at, created_at, updated_at,
      service_categories(name)
    `
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch service requests: ${error.message}`);
  }

  const rows = data || [];
  const customerIds = Array.from(new Set(rows.map((r) => r.customer_id)));
  const profileMap = new Map<string, { full_name: string; phone: string | null }>();

  if (customerIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, phone')
      .in('id', customerIds);
    for (const p of profiles || []) {
      profileMap.set(p.id, { full_name: p.full_name, phone: p.phone });
    }
  }

  return rows.map((row) => {
    const cat = Array.isArray(row.service_categories)
      ? row.service_categories[0]
      : row.service_categories;
    const cust = profileMap.get(row.customer_id);
    return {
      id: row.id,
      customer_id: row.customer_id,
      customer_name: cust?.full_name || 'Customer',
      customer_phone: cust?.phone || undefined,
      category_id: row.category_id,
      category_name: cat?.name || 'Service',
      service_area_id: row.service_area_id,
      pincode: row.pincode,
      address_line: row.address_line,
      description: row.description,
      status: row.status as OrderStatus,
      quoted_price_minor: row.quoted_price_minor,
      final_price_minor: row.final_price_minor,
      customer_notes: row.customer_notes,
      cancellation_reason: row.cancellation_reason,
      scheduled_at: row.scheduled_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  });
}

export async function fetchProviders(): Promise<ProviderProfile[]> {
  const { data, error } = await supabase
    .from('providers')
    .select(
      `
      id, profile_id, experience_years, verification_status, availability_status,
      verification_notes, approved_at, created_at,
      profiles(full_name, phone, email),
      provider_services(category_id, is_active, service_categories(name)),
      provider_documents(id, document_type, storage_path, verification_status)
    `
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch providers: ${error.message}`);
  }

  return (data || []).map((row) => {
    const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    const services = Array.isArray(row.provider_services) ? row.provider_services : [];
    const activeServices = services.filter((s) => s.is_active);
    const docs: ProviderDocument[] = (
      Array.isArray(row.provider_documents) ? row.provider_documents : []
    ).map((d) => ({
      id: d.id,
      document_type: d.document_type as ProviderDocument['document_type'],
      storage_path: d.storage_path,
      verification_status: d.verification_status as ProviderDocument['verification_status'],
    }));

    return {
      id: row.id,
      profile_id: row.profile_id,
      full_name: prof?.full_name || 'Service Partner',
      phone: prof?.phone || null,
      email: prof?.email || null,
      experience_years: row.experience_years,
      verification_status: row.verification_status as VerificationStatus,
      availability_status: row.availability_status as ProviderProfile['availability_status'],
      category_ids: activeServices.map((s) => s.category_id),
      category_names: activeServices.map((s) => {
        const sc = Array.isArray(s.service_categories)
          ? s.service_categories[0]
          : s.service_categories;
        return sc?.name || 'Service';
      }),
      documents: docs,
      verification_notes: row.verification_notes,
      approved_at: row.approved_at,
      created_at: row.created_at,
    };
  });
}

export async function getSignedDocumentUrl(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('provider-documents')
    .createSignedUrl(storagePath, 120);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate signed document URL.');
  }
  return data.signedUrl;
}

export async function fetchSupportTickets(): Promise<SupportTicket[]> {
  const { data, error } = await supabase
    .from('support_tickets')
    .select('id, request_id, user_id, issue_category, description, status, resolution_notes, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch support tickets: ${error.message}`);
  }
  return (data || []) as SupportTicket[];
}

export async function updateSupportTicketStatus(
  ticketId: string,
  status: TicketStatus,
  resolutionNotes: string
): Promise<{ success: boolean; message: string }> {
  const { error } = await supabase
    .from('support_tickets')
    .update({ status, resolution_notes: resolutionNotes || null })
    .eq('id', ticketId);

  if (error) {
    return { success: false, message: error.message };
  }
  return { success: true, message: `Ticket updated to ${status}.` };
}

export async function fetchPayments(): Promise<PaymentRecord[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch payments: ${error.message}`);
  }
  return (data || []) as PaymentRecord[];
}

export async function updatePayoutStatus(
  paymentId: string,
  payoutStatus: PayoutStatus,
  payoutReference?: string
): Promise<{ success: boolean; message: string }> {
  const { error } = await supabase
    .from('payments')
    .update({
      payout_status: payoutStatus,
      payout_reference: payoutReference || null,
    })
    .eq('id', paymentId);

  if (error) {
    return { success: false, message: error.message };
  }
  return { success: true, message: `Payout marked ${payoutStatus}.` };
}

export async function fetchAuditLogs(): Promise<AdminAuditLog[]> {
  const { data, error } = await supabase
    .from('admin_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(`Failed to fetch audit logs: ${error.message}`);
  }
  return (data || []) as AdminAuditLog[];
}

export async function assignProviderRpc(
  requestId: string,
  providerId: string,
  quotedPriceMinor: number | null
): Promise<{ success: boolean; message: string }> {
  const { data, error } = await supabase.rpc('assign_provider_to_request', {
    p_request_id: requestId,
    p_provider_id: providerId,
    p_quoted_price_minor: quotedPriceMinor,
  });

  if (error) {
    return { success: false, message: error.message };
  }
  return { success: true, message: `Provider assigned (Assignment ID: ${data}).` };
}

export async function verifyProviderRpc(
  providerId: string,
  status: VerificationStatus,
  notes: string
): Promise<{ success: boolean; message: string }> {
  const { error } = await supabase.rpc('admin_verify_provider', {
    p_provider_id: providerId,
    p_status: status,
    p_notes: notes,
  });

  if (error) {
    return { success: false, message: error.message };
  }
  return { success: true, message: `Provider status updated to ${status}.` };
}

export async function overrideRequestStatusRpc(
  requestId: string,
  newStatus: OrderStatus,
  reason: string
): Promise<{ success: boolean; message: string }> {
  const { error } = await supabase.rpc('admin_override_request_status', {
    p_request_id: requestId,
    p_new_status: newStatus,
    p_reason: reason,
  });

  if (error) {
    return { success: false, message: error.message };
  }
  return { success: true, message: `Status updated to ${newStatus}.` };
}
