-- ============================================================================
-- Kwick Database Schema Migration: 005 Production Hardening & Revenue Engine
-- ============================================================================
-- Fixes critical RLS/security gaps, adds safe signup trigger, counterparty
-- contact lookup, SLA expiry, in-app notifications trigger, account deletion,
-- standardized service catalog, and payments/commission ledger (integer paise).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Safe Auth Signup Trigger (Fixes client-side user_roles RLS failure)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    v_full_name TEXT;
    v_phone TEXT;
    v_requested_role TEXT;
    v_safe_role TEXT;
BEGIN
    v_full_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
    IF v_full_name IS NULL OR length(v_full_name) < 2 THEN
        v_full_name := 'Kwick User';
    END IF;

    v_phone := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone, '')), '');
    IF v_phone IS NOT NULL AND v_phone !~ '^[0-9+\s-]{10,15}$' THEN
        v_phone := NULL;
    END IF;

    -- Explicitly allow ONLY non-privileged self-registration roles
    v_requested_role := lower(COALESCE(NEW.raw_user_meta_data->>'role', 'customer'));
    IF v_requested_role = 'provider' THEN
        v_safe_role := 'provider';
    ELSE
        v_safe_role := 'customer';
    END IF;

    INSERT INTO public.profiles (id, full_name, phone, email, account_status)
    VALUES (NEW.id, v_full_name, v_phone, NEW.email, 'active')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role, granted_by)
    VALUES (NEW.id, v_safe_role, NEW.id)
    ON CONFLICT (user_id, role) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Lock Down bootstrap_admin (Prevent public/client privilege escalation)
-- ----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.bootstrap_admin(UUID) FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Tighten RLS Policies on service_requests, order_events, providers, reviews
-- ----------------------------------------------------------------------------

-- Customers must mutate service requests ONLY via SECURITY DEFINER RPCs
DROP POLICY IF EXISTS "service_requests_update_own" ON public.service_requests;

-- Order events are append-only via RPCs or admins (prevent forged client logs)
DROP POLICY IF EXISTS "order_events_insert_authorized" ON public.order_events;
CREATE POLICY "order_events_insert_admin_only" ON public.order_events
    FOR INSERT TO authenticated
    WITH CHECK (public.is_admin());

-- Prevent providers from modifying admin-managed columns or going online while unapproved
CREATE OR REPLACE FUNCTION public.protect_provider_admin_fields()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT public.is_admin() AND current_user IN ('authenticated', 'anon') THEN
        IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
            RAISE EXCEPTION 'Only operations admins can change verification status.' USING ERRCODE = '42501';
        END IF;
        IF NEW.verification_notes IS DISTINCT FROM OLD.verification_notes THEN
            RAISE EXCEPTION 'Only operations admins can modify verification notes.' USING ERRCODE = '42501';
        END IF;
        IF NEW.approved_by IS DISTINCT FROM OLD.approved_by OR NEW.approved_at IS DISTINCT FROM OLD.approved_at THEN
            RAISE EXCEPTION 'Only operations admins can modify approval metadata.' USING ERRCODE = '42501';
        END IF;
        IF NEW.availability_status = 'available' AND OLD.verification_status <> 'approved' THEN
            RAISE EXCEPTION 'Provider must be approved before going available.' USING ERRCODE = '42501';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_protect_provider_admin_fields ON public.providers;
CREATE TRIGGER trg_protect_provider_admin_fields
    BEFORE UPDATE ON public.providers
    FOR EACH ROW EXECUTE FUNCTION public.protect_provider_admin_fields();

-- Tighten providers_update_own_availability policy
DROP POLICY IF EXISTS "providers_update_own_availability" ON public.providers;
CREATE POLICY "providers_update_own_availability" ON public.providers
    FOR UPDATE TO authenticated
    USING (profile_id = auth.uid())
    WITH CHECK (
        profile_id = auth.uid()
        AND (
            availability_status <> 'available'
            OR verification_status = 'approved'
        )
    );

-- Ensure review references the actual completed assignment's provider
DROP POLICY IF EXISTS "reviews_insert_customer" ON public.reviews;
CREATE POLICY "reviews_insert_customer" ON public.reviews
    FOR INSERT TO authenticated
    WITH CHECK (
        customer_id = auth.uid()
        AND EXISTS (
            SELECT 1
            FROM public.service_requests sr
            JOIN public.assignments a ON a.request_id = sr.id
            WHERE sr.id = reviews.request_id
              AND sr.customer_id = auth.uid()
              AND sr.status = 'completed'
              AND a.provider_id = reviews.provider_id
              AND a.status = 'completed'
        )
    );

-- Tighten service-request-photos bucket policy (active/completed assignment + exact path match)
DROP POLICY IF EXISTS "service_request_photos_bucket_select" ON storage.objects;
CREATE POLICY "service_request_photos_bucket_select" ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'service-request-photos'
        AND (
            (storage.foldername(name))[1] = auth.uid()::text
            OR public.is_admin()
            OR EXISTS (
                SELECT 1
                FROM public.assignments a
                JOIN public.service_requests sr ON sr.id = a.request_id
                WHERE a.provider_id = public.get_provider_id_for_user(auth.uid())
                  AND a.status IN ('offered', 'accepted', 'completed')
                  AND sr.photo_storage_path = name
            )
        )
    );

-- ----------------------------------------------------------------------------
-- 4. Fix admin_override_request_status (Clean up active assignments & provider)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_override_request_status(
    p_request_id UUID,
    p_new_status TEXT,
    p_reason TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
    v_actor_id UUID;
    v_req RECORD;
    v_assign RECORD;
BEGIN
    v_actor_id := auth.uid();
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrative privileges required.' USING ERRCODE = '42501';
    END IF;

    IF p_new_status NOT IN ('requested', 'reviewing', 'assigned', 'accepted', 'travelling', 'in_progress', 'completed', 'cancelled', 'disputed') THEN
        RAISE EXCEPTION 'Invalid target status: %.', p_new_status USING ERRCODE = 'P0003';
    END IF;

    IF length(trim(COALESCE(p_reason, ''))) < 5 THEN
        RAISE EXCEPTION 'A documented reason of at least 5 characters is required for status overrides.' USING ERRCODE = 'P0003';
    END IF;

    SELECT * INTO v_req FROM public.service_requests WHERE id = p_request_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Request not found.' USING ERRCODE = 'P0002';
    END IF;

    -- Release any active assignment when overriding to terminal/re-queue states
    IF p_new_status IN ('requested', 'reviewing', 'cancelled', 'completed', 'disputed') THEN
        FOR v_assign IN
            SELECT id, provider_id, status
            FROM public.assignments
            WHERE request_id = p_request_id AND status IN ('offered', 'accepted')
            FOR UPDATE
        LOOP
            IF p_new_status = 'completed' AND v_assign.status = 'accepted' THEN
                UPDATE public.assignments SET status = 'completed', updated_at = now() WHERE id = v_assign.id;
            ELSIF p_new_status IN ('requested', 'reviewing', 'cancelled', 'disputed') THEN
                UPDATE public.assignments SET status = 'withdrawn', decline_reason = p_reason, updated_at = now() WHERE id = v_assign.id;
            END IF;

            -- Free provider if marked busy
            UPDATE public.providers
            SET availability_status = 'available', updated_at = now()
            WHERE id = v_assign.provider_id AND availability_status = 'busy';
        END LOOP;
    END IF;

    UPDATE public.service_requests
    SET status = p_new_status,
        cancellation_reason = CASE WHEN p_new_status = 'cancelled' THEN p_reason ELSE cancellation_reason END,
        cancelled_by = CASE WHEN p_new_status = 'cancelled' THEN v_actor_id ELSE cancelled_by END,
        updated_at = now()
    WHERE id = p_request_id;

    INSERT INTO public.admin_audit_logs (
        actor_id, action, target_entity, target_id, before_values, after_values, reason
    ) VALUES (
        v_actor_id, 'override_status', 'service_requests', p_request_id,
        jsonb_build_object('status', v_req.status),
        jsonb_build_object('status', p_new_status),
        p_reason
    );

    INSERT INTO public.order_events (
        request_id, actor_user_id, event_type, old_status, new_status, metadata
    ) VALUES (
        p_request_id, v_actor_id, 'admin_override', v_req.status, p_new_status,
        jsonb_build_object('reason', p_reason)
    );

    RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- ----------------------------------------------------------------------------
-- 5. Safe Counterparty Contact Lookup RPC (Fixes cross-party profile blindness)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_request_counterparty_contact(
    p_request_id UUID
)
RETURNS TABLE (
    role_type TEXT,
    full_name TEXT,
    phone TEXT
) AS $$
DECLARE
    v_caller_id UUID;
    v_provider_id UUID;
    v_req RECORD;
BEGIN
    v_caller_id := auth.uid();
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_req FROM public.service_requests WHERE id = p_request_id;
    IF NOT FOUND THEN
        RETURN;
    END IF;

    v_provider_id := public.get_provider_id_for_user(v_caller_id);

    -- Caller is customer: return assigned provider contact
    IF v_req.customer_id = v_caller_id OR public.is_admin() THEN
        RETURN QUERY
        SELECT 'provider'::TEXT, p.full_name, p.phone
        FROM public.assignments a
        JOIN public.providers pr ON pr.id = a.provider_id
        JOIN public.profiles p ON p.id = pr.profile_id
        WHERE a.request_id = p_request_id
          AND a.status IN ('offered', 'accepted', 'completed')
        ORDER BY a.assigned_at DESC
        LIMIT 1;
    END IF;

    -- Caller is assigned provider (accepted/completed): return customer contact
    IF (v_provider_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.assignments a
        WHERE a.request_id = p_request_id
          AND a.provider_id = v_provider_id
          AND a.status IN ('accepted', 'completed')
    )) OR public.is_admin() THEN
        RETURN QUERY
        SELECT 'customer'::TEXT, p.full_name, p.phone
        FROM public.profiles p
        WHERE p.id = v_req.customer_id;
    END IF;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- ----------------------------------------------------------------------------
-- 6. Standardized Service Catalog / Rate Card (Revenue Transparency)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES public.service_categories(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (length(trim(title)) >= 3),
    description TEXT,
    base_price_minor BIGINT NOT NULL CHECK (base_price_minor >= 0),
    is_inspection_fee BOOLEAN NOT NULL DEFAULT false,
    estimated_duration_mins INT NOT NULL DEFAULT 60 CHECK (estimated_duration_mins > 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_catalog_category ON public.service_catalog(category_id);

CREATE TRIGGER set_service_catalog_updated_at
    BEFORE UPDATE ON public.service_catalog
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.service_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_catalog FORCE ROW LEVEL SECURITY;

CREATE POLICY "service_catalog_read_active" ON public.service_catalog
    FOR SELECT TO anon, authenticated
    USING (is_active = true OR public.is_admin());

CREATE POLICY "service_catalog_admin_manage" ON public.service_catalog
    FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Seed Kwick pilot rate card (Bengaluru South 560102) in integer paise
INSERT INTO public.service_catalog (id, category_id, title, description, base_price_minor, is_inspection_fee, estimated_duration_mins, sort_order)
VALUES
    ('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Plumbing Inspection Visit', 'On-site diagnosis. Adjusted against final repair if booked.', 19900, true, 30, 1),
    ('d0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'Tap / Faucet Repair or Replacement', 'Standard tap washer, cartridge, or full faucet swap (parts extra).', 29900, false, 45, 2),
    ('d0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'Drain & Sink Blockage Clearing', 'Mechanical clearing for kitchen or bathroom drain choke.', 39900, false, 60, 3),
    ('d0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000002', 'Electrical Inspection Visit', 'Fault diagnosis and safety check. Adjusted against repair.', 19900, true, 30, 1),
    ('d0000000-0000-0000-0000-000000000005', 'c0000000-0000-0000-0000-000000000002', 'Switch / Socket Repair or Install', 'Single switchboard point repair or replacement (parts extra).', 24900, false, 45, 2),
    ('d0000000-0000-0000-0000-000000000006', 'c0000000-0000-0000-0000-000000000002', 'Ceiling Fan / Light Fixture Install', 'Standard mounting and connection testing.', 34900, false, 60, 3)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    base_price_minor = EXCLUDED.base_price_minor,
    is_inspection_fee = EXCLUDED.is_inspection_fee,
    estimated_duration_mins = EXCLUDED.estimated_duration_mins,
    sort_order = EXCLUDED.sort_order;

-- ----------------------------------------------------------------------------
-- 7. Payments, Platform Commission & Payout Ledger (Integer Paise)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID UNIQUE NOT NULL REFERENCES public.service_requests(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    provider_id UUID REFERENCES public.providers(id) ON DELETE RESTRICT,
    gross_amount_minor BIGINT NOT NULL CHECK (gross_amount_minor >= 0),
    commission_bps INT NOT NULL DEFAULT 1800 CHECK (commission_bps >= 0 AND commission_bps <= 5000), -- 1800 bps = 18.00%
    platform_fee_minor BIGINT NOT NULL CHECK (platform_fee_minor >= 0),
    provider_payout_minor BIGINT NOT NULL CHECK (provider_payout_minor >= 0),
    currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('upi', 'cash', 'card', 'netbanking')),
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'captured', 'failed', 'refunded')),
    gateway_provider TEXT NOT NULL DEFAULT 'direct_pilot' CHECK (gateway_provider IN ('direct_pilot', 'razorpay', 'cashfree')),
    gateway_order_id TEXT,
    gateway_payment_id TEXT,
    invoice_number TEXT UNIQUE,
    collected_by UUID REFERENCES auth.users(id),
    payout_status TEXT NOT NULL DEFAULT 'pending' CHECK (payout_status IN ('pending', 'scheduled', 'paid', 'held')),
    payout_reference TEXT,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (platform_fee_minor + provider_payout_minor = gross_amount_minor)
);

CREATE INDEX IF NOT EXISTS idx_payments_customer ON public.payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_provider ON public.payments(provider_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(payment_status);
CREATE INDEX IF NOT EXISTS idx_payments_payout_status ON public.payments(payout_status);

CREATE TRIGGER set_payments_updated_at
    BEFORE UPDATE ON public.payments
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;

CREATE POLICY "payments_select_authorized" ON public.payments
    FOR SELECT TO authenticated
    USING (
        customer_id = auth.uid()
        OR provider_id = public.get_provider_id_for_user(auth.uid())
        OR public.is_admin()
    );

CREATE POLICY "payments_admin_manage" ON public.payments
    FOR ALL TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Atomic payment capture & commission calculation RPC
CREATE OR REPLACE FUNCTION public.record_job_payment(
    p_request_id UUID,
    p_gross_amount_minor BIGINT,
    p_payment_method TEXT,
    p_gateway_provider TEXT DEFAULT 'direct_pilot',
    p_gateway_order_id TEXT DEFAULT NULL,
    p_gateway_payment_id TEXT DEFAULT NULL,
    p_commission_bps INT DEFAULT 1800
)
RETURNS UUID AS $$
DECLARE
    v_actor_id UUID;
    v_provider_id UUID;
    v_req RECORD;
    v_assign_provider_id UUID;
    v_platform_fee BIGINT;
    v_provider_payout BIGINT;
    v_payment_id UUID;
    v_invoice_no TEXT;
BEGIN
    v_actor_id := auth.uid();
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
    END IF;

    IF p_gross_amount_minor IS NULL OR p_gross_amount_minor < 0 THEN
        RAISE EXCEPTION 'Gross payment amount must be non-negative.' USING ERRCODE = 'P0003';
    END IF;

    IF p_payment_method NOT IN ('upi', 'cash', 'card', 'netbanking') THEN
        RAISE EXCEPTION 'Unsupported payment method: %.', p_payment_method USING ERRCODE = 'P0003';
    END IF;

    SELECT * INTO v_req FROM public.service_requests WHERE id = p_request_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Service request not found.' USING ERRCODE = 'P0002';
    END IF;

    SELECT a.provider_id INTO v_assign_provider_id
    FROM public.assignments a
    WHERE a.request_id = p_request_id AND a.status IN ('accepted', 'completed')
    ORDER BY a.assigned_at DESC
    LIMIT 1;

    v_provider_id := public.get_provider_id_for_user(v_actor_id);
    IF NOT public.is_admin() AND (v_provider_id IS NULL OR v_provider_id IS DISTINCT FROM v_assign_provider_id) THEN
        RAISE EXCEPTION 'Only the assigned provider or an admin can record payment.' USING ERRCODE = '42501';
    END IF;

    -- Use integer math in paise to avoid floating-point drift
    v_platform_fee := (p_gross_amount_minor * p_commission_bps) / 10000;
    v_provider_payout := p_gross_amount_minor - v_platform_fee;
    v_invoice_no := 'KWK-' || to_char(now(), 'YYYYMM') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') from 1 for 6));

    INSERT INTO public.payments (
        request_id, customer_id, provider_id,
        gross_amount_minor, commission_bps, platform_fee_minor, provider_payout_minor,
        payment_method, payment_status, gateway_provider,
        gateway_order_id, gateway_payment_id, invoice_number,
        collected_by, payout_status, paid_at
    ) VALUES (
        p_request_id, v_req.customer_id, v_assign_provider_id,
        p_gross_amount_minor, p_commission_bps, v_platform_fee, v_provider_payout,
        p_payment_method, 'captured', p_gateway_provider,
        p_gateway_order_id, p_gateway_payment_id, v_invoice_no,
        v_actor_id, 'pending', now()
    )
    ON CONFLICT (request_id) DO UPDATE SET
        gross_amount_minor = EXCLUDED.gross_amount_minor,
        commission_bps = EXCLUDED.commission_bps,
        platform_fee_minor = EXCLUDED.platform_fee_minor,
        provider_payout_minor = EXCLUDED.provider_payout_minor,
        payment_method = EXCLUDED.payment_method,
        payment_status = 'captured',
        gateway_provider = EXCLUDED.gateway_provider,
        gateway_order_id = COALESCE(EXCLUDED.gateway_order_id, public.payments.gateway_order_id),
        gateway_payment_id = COALESCE(EXCLUDED.gateway_payment_id, public.payments.gateway_payment_id),
        paid_at = now(),
        updated_at = now()
    RETURNING id INTO v_payment_id;

    UPDATE public.service_requests
    SET final_price_minor = p_gross_amount_minor, updated_at = now()
    WHERE id = p_request_id;

    INSERT INTO public.order_events (
        request_id, actor_user_id, event_type, old_status, new_status, metadata
    ) VALUES (
        p_request_id, v_actor_id, 'payment_captured', v_req.status, v_req.status,
        jsonb_build_object(
            'payment_id', v_payment_id,
            'gross_amount_minor', p_gross_amount_minor,
            'platform_fee_minor', v_platform_fee,
            'provider_payout_minor', v_provider_payout,
            'payment_method', p_payment_method,
            'invoice_number', v_invoice_no
        )
    );

    RETURN v_payment_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- ----------------------------------------------------------------------------
-- 8. Account Deletion Request RPC (DPDP Act 2023 + Play Store / App Store)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_account_deletion(
    p_reason TEXT DEFAULT 'User requested deletion'
)
RETURNS BOOLEAN AS $$
DECLARE
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
    END IF;

    UPDATE public.profiles
    SET account_status = 'deletion_pending', updated_at = now()
    WHERE id = v_user_id;

    UPDATE public.providers
    SET availability_status = 'unavailable', updated_at = now()
    WHERE profile_id = v_user_id;

    UPDATE public.device_tokens
    SET is_revoked = true, updated_at = now()
    WHERE user_id = v_user_id;

    INSERT INTO public.support_tickets (
        user_id, issue_category, description, status
    ) VALUES (
        v_user_id,
        'other',
        'Account deletion requested: ' || left(COALESCE(NULLIF(trim(p_reason), ''), 'No reason provided'), 500),
        'open'
    );

    RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- ----------------------------------------------------------------------------
-- 9. Stale Assignment Expiry Worker (15-min SLA)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.expire_stale_assignments(
    p_timeout_minutes INT DEFAULT 15
)
RETURNS INT AS $$
DECLARE
    v_expired_count INT := 0;
    v_row RECORD;
BEGIN
    FOR v_row IN
        SELECT a.id, a.request_id, a.provider_id
        FROM public.assignments a
        WHERE a.status = 'offered'
          AND a.assigned_at < now() - make_interval(mins => p_timeout_minutes)
        FOR UPDATE SKIP LOCKED
    LOOP
        UPDATE public.assignments
        SET status = 'expired',
            decline_reason = 'Offer expired after ' || p_timeout_minutes || ' minutes',
            responded_at = now(),
            updated_at = now()
        WHERE id = v_row.id;

        UPDATE public.service_requests
        SET status = 'requested', updated_at = now()
        WHERE id = v_row.request_id AND status = 'assigned';

        INSERT INTO public.order_events (
            request_id, actor_user_id, event_type, old_status, new_status, metadata
        ) VALUES (
            v_row.request_id, NULL, 'assignment_expired', 'assigned', 'requested',
            jsonb_build_object('assignment_id', v_row.id, 'provider_id', v_row.provider_id)
        );

        v_expired_count := v_expired_count + 1;
    END LOOP;

    RETURN v_expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE EXECUTE ON FUNCTION public.expire_stale_assignments(INT) FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 10. Automatic In-App Notification Trigger (No PII in push payload)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enqueue_order_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_customer_id UUID;
    v_provider_user_id UUID;
BEGIN
    SELECT customer_id INTO v_customer_id
    FROM public.service_requests
    WHERE id = NEW.request_id;

    IF NEW.event_type = 'provider_assigned' THEN
        SELECT pr.profile_id INTO v_provider_user_id
        FROM public.providers pr
        WHERE pr.id = (NEW.metadata->>'provider_id')::UUID;

        IF v_provider_user_id IS NOT NULL THEN
            INSERT INTO public.notifications (recipient_id, notification_type, title, body, payload)
            VALUES (
                v_provider_user_id,
                'job_offered',
                'New Job Assigned on Kwick',
                'Open the app to review and accept this booking within 15 minutes.',
                jsonb_build_object('request_id', NEW.request_id, 'status', NEW.new_status)
            );
        END IF;

        IF v_customer_id IS NOT NULL THEN
            INSERT INTO public.notifications (recipient_id, notification_type, title, body, payload)
            VALUES (
                v_customer_id,
                'provider_assigned',
                'Professional Assigned',
                'A verified Kwick professional has been matched to your request.',
                jsonb_build_object('request_id', NEW.request_id, 'status', NEW.new_status)
            );
        END IF;
    ELSIF NEW.event_type IN ('assignment_accepted', 'order_travelling', 'order_in_progress', 'order_completed', 'request_cancelled') THEN
        IF v_customer_id IS NOT NULL THEN
            INSERT INTO public.notifications (recipient_id, notification_type, title, body, payload)
            VALUES (
                v_customer_id,
                NEW.event_type,
                CASE NEW.event_type
                    WHEN 'assignment_accepted' THEN 'Booking Confirmed'
                    WHEN 'order_travelling' THEN 'Pro Is On The Way'
                    WHEN 'order_in_progress' THEN 'Work Started'
                    WHEN 'order_completed' THEN 'Service Completed'
                    WHEN 'request_cancelled' THEN 'Booking Cancelled'
                END,
                'Tap to view the latest status of your Kwick booking.',
                jsonb_build_object('request_id', NEW.request_id, 'status', NEW.new_status)
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_enqueue_order_notification ON public.order_events;
CREATE TRIGGER trg_enqueue_order_notification
    AFTER INSERT ON public.order_events
    FOR EACH ROW EXECUTE FUNCTION public.enqueue_order_notification();
