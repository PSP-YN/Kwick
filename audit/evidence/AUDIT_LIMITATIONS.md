# Audit Limitations — Kwick / NexHelp

1. Remote GitHub access cannot inspect local dirty/untracked files, ignored files, unpushed commits or local-only branches.
2. No test, build, lint, migration or SQL test was run.
3. No live Supabase function ACL, RLS, Auth, Storage or service-role configuration was queried.
4. No production admin authentication/session was exercised.
5. No SMS OTP, DLT registration, push token, payment, refund, payout or customer-support flow was tested.
6. No Android/iOS device build, signing, store submission or field dispatch was performed.
7. No real providers/customers, customer interviews, GMV, CAC, revenue, refund, retention or margin data were inspected.
8. No independent penetration test, legal/privacy review, accessibility, load or disaster-recovery test was conducted.
9. Some schema/table names and RPC permissions need verification against the complete deployed Supabase schema; conclusions from base migrations must be checked for later remote SQL changes.
10. No app source, production data, deployment, repo visibility or GitHub Actions configuration was changed by this audit.