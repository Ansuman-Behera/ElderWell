import SeoHead from '../../components/common/SeoHead';

const TermsPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 animate-fade-up">
      <SeoHead
        title="Terms & Conditions"
        description="Review appointment booking, rescheduling, cancellation, and payment terms for ElderWell."
        canonicalPath="/terms"
      />
      <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 shadow-sm space-y-6">
        <h1 className="text-3xl font-bold text-ink">Terms &amp; Conditions</h1>
        <div className="space-y-4 text-base text-ink-muted leading-relaxed">
          <p>
            <strong className="text-ink">1. Wellness Services:</strong> ElderWell provides
            preventive senior wellness, physiotherapy, yoga, nutrition, fitness, and emotional
            support sessions. For medical emergencies, please contact emergency services (108 / 112).
          </p>
          <p>
            <strong className="text-ink">2. Appointments &amp; Cutoff:</strong> Bookings are
            subject to real-time slot availability and close 30 minutes prior to the scheduled
            session start time (IST). Home Visits require a serviceable 6-digit PIN code.
          </p>
          <p>
            <strong className="text-ink">3. Payments &amp; Cancellations:</strong> Online
            sessions require Razorpay prepaid payment; Home and Center visits support both
            Razorpay and Cash on Delivery (COD). Upcoming appointments can be rescheduled or
            cancelled from your Member Dashboard prior to completion.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TermsPage;