export const metadata = {
  title: 'Delete Account — Kwick',
  description: 'Request deletion of your Kwick account and personal data.',
};

export default function DeleteAccountPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12 text-zinc-800 space-y-6">
      <h1 className="text-3xl font-bold text-zinc-900">Account Deletion — Kwick</h1>
      <p className="text-sm leading-relaxed">
        In compliance with Google Play, Apple App Store, and India DPDP Act 2023 policies, you may
        permanently request deletion of your Kwick account and associated personal data.
      </p>

      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-2 text-sm">
        <h2 className="font-semibold text-zinc-900">Option 1: In-App Deletion</h2>
        <p>
          Open the Kwick app, go to <strong>Support</strong>, and submit a deletion request. Your
          profile will immediately be marked <code className="font-mono">deletion_pending</code>,
          active push tokens are revoked, and partner availability is turned off.
        </p>
      </div>

      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-2 text-sm">
        <h2 className="font-semibold text-zinc-900">Option 2: Email Request</h2>
        <p>
          Email{' '}
          <a href="mailto:privacy@kwick.in" className="text-emerald-700 font-semibold underline">
            privacy@kwick.in
          </a>{' '}
          from your registered email address with subject{' '}
          <strong>&quot;Delete My Kwick Account&quot;</strong>. Requests are processed within 7
          business days. Financial invoices required by Indian tax law (GST) are retained strictly
          as mandated by statute.
        </p>
      </div>
    </main>
  );
}
