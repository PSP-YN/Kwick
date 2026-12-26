# Risk Register — Kwick / NexHelp

| ID | Risk | Severity | Mitigation |
|---|---|---|---|
| NEX-R01 | First-admin privilege escalation through bootstrap function | Critical pending ACL | Restrict function ACL, one-time bootstrap secret, live privilege regression. |
| NEX-R02 | Admin actions show success after RPC/database failure | Critical operational integrity | Fail closed; remove mock fallback from production. |
| NEX-R03 | Admin dashboard lacks authenticated role gate | High | Server-side verified admin session and role check. |
| NEX-R04 | Schema mismatch routes to mock data | High | Typed schema contract and migration tests; no silent fallback. |
| NEX-R05 | Customer signup cannot create role under RLS | High | Server-side customer-only role provisioning and email-confirmation tests. |
| NEX-R06 | Provider identity/document fraud or exposure | High | Verified reviewer workflow, private storage, retention and least privilege. |
| NEX-R07 | Poor dispatch density harms service reliability | High | Single-zone, limited-trade manual pilot and measurable service coverage. |
| NEX-R08 | Worker injury, property damage or poor workmanship | High | Provider screening, scope boundaries, insurance/legal review, complaint and incident process. |
| NEX-R09 | Incorrect pricing/refunds/payout reconciliation | High | Transparent quote acceptance, immutable transaction ledger and reconciled refund/payout lifecycle. |
| NEX-R10 | SMS/OTP abuse and account takeover | Medium/High | DLT-compliant vendor, rate limits, attempt caps, SIM-swap-aware recovery. |
| NEX-R11 | Customer address, phone, geolocation and ID documents exposed | High | Data minimisation, private storage, short-lived links, encryption and breach response. |
| NEX-R12 | Marketplace fraud / off-platform leakage | Medium | Customer/provider support, verified completion and repeat value; avoid punitive controls before evidence. |

Severity is preliminary pending live DB ACL/RLS tests and an independent security review.