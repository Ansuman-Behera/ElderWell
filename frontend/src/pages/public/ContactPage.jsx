import { useState } from 'react';
import { Phone, Mail, MapPin, CheckCircle2, Send } from 'lucide-react';
import api from '../../services/api';
import ErrorMessage from '../../components/common/ErrorMessage';

const ContactPage = () => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
    website: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    if (!/^[A-Za-z][A-Za-z\s.'-]{1,78}[A-Za-z.]$/.test(form.name.trim())) {
      setError('Please enter a valid full name.');
      return;
    }

    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (form.message.trim().length < 10) {
      setError('Message must be at least 10 characters long.');
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post('/contact', form);
      setSuccessMsg(data.message || 'Your message has been sent!');
      setForm({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send your message right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-2xl mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold text-ink">Contact ElderWell Care Support</h1>
        <p className="mt-2 text-lg text-ink-muted">
          Have questions about booking an appointment or choosing a wellness plan? We are happy to help.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-6">
          {[
            { icon: Phone, title: 'Senior Helpline', info: '+91 1800-200-4500', sub: 'Mon - Sat, 8 AM to 8 PM' },
            { icon: Mail, title: 'Email Support', info: 'care@elderwell.in', sub: 'Response within 24 hours' },
            { icon: MapPin, title: 'Care Center', info: 'IRC Village, Nayapalli', sub: 'Bhubaneswar, Odisha 751012' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm flex items-start gap-4">
                <div className="h-11 w-11 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink">{item.title}</h3>
                  <p className="text-base font-medium text-primary mt-0.5">{item.info}</p>
                  <p className="text-sm text-ink-muted mt-0.5">{item.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-8 shadow-sm space-y-5"
        >
          <ErrorMessage message={error} />

          {successMsg && (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-800 text-base">
              <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Hidden honeypot input to block automated spam bots */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            className="hidden"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-base font-medium text-ink mb-1.5">Full Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="block text-base font-medium text-ink mb-1.5">Email Address *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
                placeholder="you@gmail.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-base font-medium text-ink mb-1.5">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
                placeholder="10-digit mobile number"
              />
            </div>
            <div>
              <label className="block text-base font-medium text-ink mb-1.5">Subject *</label>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
                placeholder="How can we help?"
              />
            </div>
          </div>

          <div>
            <label className="block text-base font-medium text-ink mb-1.5">Message *</label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
              placeholder="Write your question or care request..."
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-base font-semibold text-white hover:bg-primary-hover transition disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {loading ? 'Sending Message...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ContactPage;