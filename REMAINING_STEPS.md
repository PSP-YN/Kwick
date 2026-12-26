# Kwick — Production Deployment & Startup Launch Guide

> **Brand:** Kwick (`com.kwick.app`)  
> **Initial Pilot Market:** Bengaluru South (`560102` — HSR Layout & Koramangala)  
> **Revenue Model:** Transparent ₹199 inspection visit fee + standardized service rate card + **18% platform commission** recorded in exact integer paise (`public.payments`).

---

## 1. Pre-Deployment Checklist (What Is Ready vs. External Credentials)

### Ready in This Repository
- **Supabase PostgreSQL (`supabase/migrations/`):** 5 migrations including safe `auth.users` signup trigger, locked-down `bootstrap_admin`, strict RLS, counterparty contact RPC, override cleanup, standardized `service_catalog` rate card, `payments` / commission ledger, `request_account_deletion` RPC, `expire_stale_assignments` SLA worker, and automatic `notifications` trigger (**16/16 automated DB tests pass**).
- **Kwick Ops Console (`admin/`):** Real Supabase Auth login gate (`admin` / `super_admin` check), schema-matched Dispatch Queue (with quoted price entry), Provider KYC Verification (with signed private Storage URLs), Support & Overrides, Revenue & Payouts ledger, and immutable Audit Logs — zero silent mock fallbacks.
- **Public Legal / Store Compliance Pages (hosted inside `admin/`):** `/privacy`, `/terms`, and `/delete-account` (DPDP Act 2023 + Google Play + Apple App Store compliant).
- **Kwick Mobile App (`lib/`, `android/`, `ios/`, `web/`):** Rebranded to **Kwick**, fixed signup trigger flow, fixed auth stream disposal, fixed order progress tracker, fixed bottom nav state, rejected/suspended partner states, Cash/UPI payment capture on job completion, in-app account deletion request, Android `key.properties` release signing, and debug-only cleartext traffic.
- **Edge Function (`supabase/functions/expire-offers/`):** Automated 15-minute offer SLA expiry worker.

---

## 2. Step-by-Step Production Deployment

### Step 1 — Create Supabase Production Project (`ap-south-1`, Mumbai)
1. Create a new project at [supabase.com](https://supabase.com) in **`ap-south-1` (Mumbai)**.
2. Link and push all 5 migrations:
   ```bash
   supabase login
   supabase link --project-ref <YOUR_PROJECT_REF>
   supabase db push
   ```
3. Verify in Supabase Dashboard:
   - All **17 tables** exist with **RLS Enabled**.
   - Private buckets **`provider-documents`** and **`service-request-photos`** exist.
   - `service_catalog` contains the 6 seeded Bengaluru rate-card services.

### Step 2 — Bootstrap Your First `super_admin` Operator
1. Sign up your founder email in **Supabase Dashboard → Authentication → Users** and copy the User UID.
2. Run in **SQL Editor**:
   ```sql
   SELECT public.bootstrap_admin('PASTE_YOUR_USER_UUID_HERE');
   ```
   *(Note: `bootstrap_admin` is revoked from `PUBLIC`/`anon`/`authenticated` and can only be executed from SQL Editor or `service_role`.)*

### Step 3 — Deploy the SLA Expiry Edge Function
```bash
supabase secrets set CRON_SECRET=<RANDOM_SECRET>
supabase functions deploy expire-offers --no-verify-jwt
```
Schedule a cron trigger (every 5 minutes) with header `x-cron-secret: <RANDOM_SECRET>`.

### Step 4 — Deploy Kwick Ops Console & Legal Pages (`admin/`)
1. Import `PSP-YN/Kwick` in **Vercel**.
2. Set **Root Directory** to `admin`.
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY=<YOUR_PRODUCTION_ANON_KEY>`
4. Deploy and attach custom domains:
   - `ops.kwick.in` → Ops Console (protected by login + `user_roles`)
   - Legal URLs for Play Store / App Store: `https://ops.kwick.in/privacy`, `/terms`, `/delete-account`

### Step 5 — Build & Publish Kwick Android App (`.aab`)
1. Generate upload keystore:
   ```bash
   keytool -genkey -v -keystore android/app/upload-keystore.jks \
     -alias kwick-upload -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Create `android/key.properties` (gitignored):
   ```properties
   storePassword=YOUR_STORE_PASSWORD
   keyPassword=YOUR_KEY_PASSWORD
   keyAlias=kwick-upload
   storeFile=upload-keystore.jks
   ```
3. Build release bundle (`android/app/build.gradle.kts` automatically loads `key.properties`):
   ```bash
   flutter build appbundle --release \
     --dart-define=SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co \
     --dart-define=SUPABASE_ANON_KEY=<YOUR_PRODUCTION_ANON_KEY>
   ```
4. Upload `build/app/outputs/bundle/release/app-release.aab` to **Google Play Console** under `com.kwick.app`.

### Step 6 — Start Generating Revenue (Bengaluru `560102` Pilot)
1. **Before Day 1:** Register Pvt Ltd / LLP, open current bank account, apply for **Startup India (DPIIT)** & **GST** (consult CA on Section 9(5) / TCS e-commerce operator rules), and complete **TRAI DLT** registration for SMS OTP.
2. **Pilot Pricing (seeded in `service_catalog`):**
   - ₹199 Inspection Visit (adjustable against final repair)
   - ₹249–₹399 standardized base jobs (parts extra with customer approval)
   - **18% Kwick platform fee** tracked automatically in `public.payments`
3. **Supply:** Onboard 10–15 verified plumbers & electricians in HSR Layout / Koramangala via the Kwick app and approve them in **Kwick Ops → Provider KYC**.
4. **Payments Evolution:** Start Day 1 accepting **UPI / Cash on completion** (tracked automatically by `record_job_payment`), then plug in **Razorpay Route / Cashfree Easy Split** once merchant KYC approves.
5. **Customer Acquisition:** Partner with HSR/Koramangala apartment RWAs (MyGate / NoBrokerHood), place QR flyers at local hardware shops, and offer a **30-day workmanship warranty** for repeat trust.
