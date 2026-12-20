import SeoHead from '../../components/common/SeoHead';

const PrivacyPolicyPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 animate-fade-up">
      <SeoHead
        title="Privacy Policy"
        description="Learn how ElderWell protects member account details, bookings, and payment information."
        canonicalPath="/privacy-policy"
      />
      <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 shadow-sm space-y-6">
        <h1 className="text-3xl font-bold text-ink">Privacy Policy</h1>
        <p className="text-base text-ink-muted leading-relaxed">
          ElderWell collects only the information needed to schedule wellness appointments,
          verify accounts, and coordinate safe care—such as your name, email address, phone
          number, optional emergency contact, and Home Visit address when applicable.
        </p>
        <div className="space-y-3 text-base text-ink-muted leading-relaxed">
          <p>
            <strong className="text-ink">Security Measures:</strong> Passwords are hashed using
            bcryptjs, email verification codes are stored as cryptographic hashes, and login
            sessions use HTTP-only JWT cookies.
          </p>
          <p>
            <strong className="text-ink">Payments:</strong> Online transactions are processed
            through Razorpay Checkout and verified server-side. ElderWell never stores raw card
            numbers on its servers.
          </p>
          <p>
            <strong className="text-ink">Support:</strong> For privacy questions, contact{' '}
            <span className="text-primary font-medium">care@elderwell.in</span>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;