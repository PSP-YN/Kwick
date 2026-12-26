# Product Roadmap — Kwick / NexHelp

## Phase 0 — Security and truthfulness (P0)

- Fix `bootstrap_admin`: explicit auth, one-time credential, explicit function ACL and test.
- Add admin login/session/role guard and server-side privileged actions.
- Remove success-on-error and production mock-data fallbacks.
- Reconcile admin query names/status fields with the canonical schema.
- Fix customer signup role assignment through server-side customer-only provisioning.
- Validate photo path ownership, address area and service-zone constraints.

## Phase 1 — Operational MVP in one micro-zone (P1)

- Choose plumbing and electrical in Bengaluru South only.
- Verify a small cohort of providers manually and store minimum necessary evidence.
- Make request → dispatcher review → offer → provider accept → job progress → completion/cancellation auditable.
- Add SMS/push retry, idempotency, rate limit and human support.
- Define price quote acceptance, cancellation, refund, dispute and provider payout policy before payment integration.

## Phase 2 — Pilot economics (P1)

Track job completion rate, time to assign, time to provider accept, travel radius, cancellation, refund, complaint, repeat booking, provider retention, gross margin per completed job, support minutes and acquisition cost. Concierge-operate the pilot rather than automate low-volume edge cases prematurely.

## Phase 3 — Trust and release readiness (P1/P2)

- Independent security review and full RLS/storage/privilege regression.
- Production SMS/OTP, privacy/terms, retention and account deletion.
- Android signed build and Play policy review; iOS signing only if demand justifies.
- Monitoring, incident response, backup/restore, rollback and support staffing.

## Phase 4 — Controlled expansion (P2)

Expand to adjacent PIN codes/service categories only when provider coverage, assignment speed, repeat rate and contribution margin are healthy. Add payments, route optimisation and dynamic pricing only after a validated transaction model.

## Non-goals for v1

Nationwide launch, dozens of trades, autonomous provider dispatch without fallback, escrow/payment custody, insurance or financing, and broad AI features before marketplace liquidity exists.