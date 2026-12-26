export const metadata = {
  title: 'Terms of Service — Kwick',
  description: 'Customer and Service Partner Terms of Service for Kwick.',
};

export default function TermsPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12 text-zinc-800 space-y-6">
      <h1 className="text-3xl font-bold text-zinc-900">Terms of Service — Kwick</h1>
      <p className="text-xs text-zinc-500">Effective Date: December 2026</p>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">1. Platform Role</h2>
        <p>
          Kwick operates a curated home-services marketplace connecting customers in Bengaluru with
          independent, background-verified plumbing and electrical professionals.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">2. Pricing &amp; Payments</h2>
        <p>
          Inspection/visit charges and standard service prices are displayed transparently before
          service execution. Any spare parts or out-of-scope repairs require explicit customer
          approval prior to work.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">3. Cancellations &amp; Disputes</h2>
        <p>
          Customers may cancel bookings free of charge while in requested, reviewing, or assigned
          states. Once work is underway, issues may be escalated via the in-app Support &amp;
          Disputes screen.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">4. Independent Partner Terms</h2>
        <p>
          Service partners operate as independent contractors, maintain valid trade skills and
          safety standards, consent to verification checks, and agree to Kwick&apos;s platform
          service fee schedule.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">5. Contact</h2>
        <p>
          Support enquiries:{' '}
          <a href="mailto:support@kwick.in" className="text-emerald-700 underline">
            support@kwick.in
          </a>
        </p>
      </section>
    </main>
  );
}
