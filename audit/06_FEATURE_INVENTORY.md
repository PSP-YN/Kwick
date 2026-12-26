# Feature Inventory — Kwick / NexHelp

| Feature | Evidence | Status | Verification boundary |
|---|---|---|---|
| Customer registration/login | `SupabaseService.signUp/signIn`, auth controller | Partially implemented | Signup role write conflicts with visible RLS policy; not runtime tested. |
| Customer service catalogue | Supabase service methods and category screens | Implemented in code | Backend/schema linkage not run. |
| Service booking | Booking screen calls `create_service_request` RPC | Implemented in code | Transactional RPC validates auth, category, area, description and address; no live acceptance. |
| Provider profile/onboarding | Provider models/controllers and schema | Partially implemented | Verification, identity document handling and operational checks require live tests. |
| Provider assignment / job progression | RPCs and service wrappers | Implemented in code | State machine and concurrency constraints not run against DB. |
| Admin dispatch queue | `admin/src/app/page.tsx`, `DispatchQueue.tsx` | Visual UI present; production data path unverified | Admin auth gate not observed; mock fallback can display fictitious state. |
| Provider verification | Admin panel and `admin_verify_provider` RPC | Partially implemented | Admin RPC errors are caught and simulated locally while success is returned. |
| Dispute/support tickets | Flutter models/services and admin UI | Partially implemented | Production workflow, notification and escalation unverified. |
| Notifications / device tokens | Schema and service methods | Partially implemented | Push provider and delivery lifecycle not accepted end-to-end. |
| Provider/customer document storage | Private Supabase Storage buckets and RLS | Configured in migration | Live object ACL, signed access and retention not tested. |
| SMS OTP | Supabase phone auth configuration docs | Not configured in repository | Indian SMS vendor and DLT setup remain manual. |
| Android signed release | Release guide | Not established | Signing key/build/store submission are external gates. |
| iOS release | iOS project and CI guide | Not established | macOS/Xcode and Apple certificates required. |

## Missing or unverified product capabilities

- Live and independently verified provider identity/credentials.
- Real dispatch service levels, acceptance timeouts, cancellation and replacement.
- Customer pricing/quote acceptance, payment, refund and provider payout lifecycle.
- Location-based provider availability and reliable service-area coverage.
- Customer support, complaint resolution and provider suspension.
- Production auth/role setup, admin authorization and secure dashboard data source.
- End-to-end notifications, SMS, offline behavior and app store release.