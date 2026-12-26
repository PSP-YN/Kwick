export type OrderStatus =
  | 'requested'
  | 'reviewing'
  | 'assigned'
  | 'accepted'
  | 'travelling'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'disputed';

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type AvailabilityStatus = 'available' | 'busy' | 'unavailable';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type PaymentMethod = 'upi' | 'cash' | 'card' | 'netbanking';
export type PaymentStatus = 'pending' | 'captured' | 'failed' | 'refunded';
export type PayoutStatus = 'pending' | 'scheduled' | 'paid' | 'held';

export interface AdminSessionUser {
  id: string;
  email: string | null;
  full_name: string;
  roles: string[];
}

export interface ServiceRequest {
  id: string;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  category_id: string;
  category_name: string;
  service_area_id: string;
  pincode: string;
  address_line: string;
  description: string;
  status: OrderStatus;
  quoted_price_minor: number | null;
  final_price_minor: number | null;
  customer_notes?: string | null;
  cancellation_reason?: string | null;
  created_at: string;
  scheduled_at?: string | null;
  updated_at: string;
}

export interface ProviderDocument {
  id: string;
  document_type: 'id_proof' | 'trade_certification' | 'address_proof' | 'police_clearance';
  storage_path: string;
  verification_status: 'pending' | 'approved' | 'rejected';
  signed_url?: string | null;
}

export interface ProviderProfile {
  id: string;
  profile_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  experience_years: number;
  verification_status: VerificationStatus;
  availability_status: AvailabilityStatus;
  category_ids: string[];
  category_names: string[];
  documents: ProviderDocument[];
  verification_notes?: string | null;
  approved_at?: string | null;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  request_id: string | null;
  user_id: string;
  issue_category: 'pricing' | 'service_quality' | 'delay' | 'behavior' | 'safety' | 'other';
  description: string;
  status: TicketStatus;
  resolution_notes?: string | null;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  request_id: string;
  customer_id: string;
  provider_id: string | null;
  gross_amount_minor: number;
  commission_bps: number;
  platform_fee_minor: number;
  provider_payout_minor: number;
  currency: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  gateway_provider: string;
  gateway_payment_id: string | null;
  invoice_number: string | null;
  payout_status: PayoutStatus;
  paid_at: string | null;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string;
  action: string;
  target_entity: string;
  target_id: string;
  before_values: Record<string, unknown> | null;
  after_values: Record<string, unknown> | null;
  reason: string | null;
  created_at: string;
}

export interface AdminMetrics {
  pending_requests: number;
  active_jobs: number;
  completed_jobs: number;
  verified_providers: number;
  pending_verifications: number;
  gmv_minor: number;
  platform_revenue_minor: number;
}
