import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy — Kwick',
  description: 'Kwick Home Services privacy policy compliant with India DPDP Act 2023.',
};

export default function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12 text-zinc-800 space-y-6">
      <h1 className="text-3xl font-bold text-zinc-900">Privacy Policy — Kwick</h1>
      <p className="text-xs text-zinc-500">Effective Date: December 2026</p>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">1. Information We Collect</h2>
        <p>
          Kwick collects account details (name, email, phone number), service address and pincode,
          issue descriptions, booking history, and (for service partners) trade credentials and
          masked government ID documents for verification.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">2. How We Use Information</h2>
        <p>
          We use your data strictly to dispatch verified plumbers and electricians, process
          bookings and invoices, prevent fraud, provide customer support, and send essential order
          status notifications. We never sell personal data to third parties.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">3. Data Security &amp; Access Control</h2>
        <p>
          All records are protected in PostgreSQL with Row-Level Security (RLS). Unassigned
          service partners cannot access customer addresses or phone numbers. KYC documents are
          stored in private encrypted storage buckets accessible only via short-lived signed URLs.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">4. Your Rights &amp; Account Deletion</h2>
        <p>
          Under India&apos;s Digital Personal Data Protection (DPDP) Act, 2023, you may request
          access, correction, or deletion of your personal data at any time. See our{' '}
          <Link href="/delete-account" className="text-emerald-700 font-semibold underline">
            Account Deletion Page
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">5. Grievance Officer</h2>
        <p>
          For privacy or data requests, contact our Grievance Officer at{' '}
          <a href="mailto:privacy@kwick.in" className="text-emerald-700 underline">
            privacy@kwick.in
          </a>
          .
        </p>
      </section>
    </main>
  );
}
