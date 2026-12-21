import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  HeartPulse,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  Star,
  Activity,
  Heart,
  Brain,
  Dumbbell,
  Apple,
  ShieldCheck,
  Users,
  Sparkles,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ServiceCard from '../../components/common/ServiceCard';
import MemberHomeView from '../../components/user/MemberHomeView';
import SkeletonCard from '../../components/common/SkeletonCard';
import SeoHead from '../../components/common/SeoHead';
import RevealOnScroll from '../../components/common/RevealOnScroll';

const WELLNESS_FOCUS = [
  {
    title: 'Joint Pain & Mobility',
    desc: 'Gentle physiotherapy and guided movement that eases stiffness and restores confident walking.',
    category: 'Physiotherapy',
    icon: Activity,
  },
  {
    title: 'Diabetes & Heart Nutrition',
    desc: 'Practical, easy-to-digest Indian meal planning tailored to blood sugar and cardiac wellness.',
    category: 'Nutrition Consultation',
    icon: Apple,
  },
  {
    title: 'Arthritis & Stiffness Care',
    desc: 'Low-impact joint strengthening routines designed to relieve daily knee, hip, and back pain.',
    category: 'Physiotherapy',
    icon: HeartPulse,
  },
  {
    title: 'Breathing & Calm Sleep',
    desc: 'Chair yoga and guided pranayama supporting healthy blood pressure, lung capacity, and rest.',
    category: 'Yoga and Meditation',
    icon: Heart,
  },
  {
    title: 'Memory & Emotional Support',
    desc: 'Warm companionship, cognitive games, and mindfulness sessions that combat loneliness.',
    category: 'Mental Wellness Support',
    icon: Brain,
  },
  {
    title: 'Balance & Strength Training',
    desc: 'Senior-safe resistance exercises to preserve muscle mass and prevent everyday falls.',
    category: 'Senior Fitness',
    icon: Dumbbell,
  },
];

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'Choose Your Care Program',
    desc: 'Explore transparent pricing, session durations, and clear wellness benefits tailored for older adults.',
  },
  {
    num: '02',
    title: 'Pick an Available Time Slot',
    desc: 'Select a date and morning or evening slot with real-time availability and zero double booking.',
  },
  {
    num: '03',
    title: 'Confirm Your Way',
    desc: 'Pay securely online with Razorpay or choose Cash on Delivery (COD) for complete convenience.',
  },
  {
    num: '04',
    title: 'Manage & Track Anytime',
    desc: 'View upcoming bookings, cancel easily if plans change, and track your wellness history.',
  },
];

const WHY_ELDERWELL = [
  {
    num: '01',
    title: 'Senior-First Interface',
    desc: 'Large readable text, calm colors, and uncluttered screens built for effortless navigation.',
  },
  {
    num: '02',
    title: 'Verified Care Specialists',
    desc: 'Every session is structured specifically for elderly comfort, safety, and gentle pacing.',
  },
  {
    num: '03',
    title: 'Real-Time Slot Protection',
    desc: 'Atomic slot capacity checks ensure your reserved appointment time is guaranteed.',
  },
  {
    num: '04',
    title: 'Flexible COD & Online Pay',
    desc: 'Support for both Razorpay digital payments and pay-at-session Cash on Delivery.',
  },
  {
    num: '05',
    title: 'Family Peace of Mind',
    desc: 'Adult children can help book, review schedules, and manage sessions cleanly for parents.',
  },
  {
    num: '06',
    title: 'Hassle-Free Cancellations',
    desc: 'One-click cancellation restores slot availability and queues prepaid refunds transparently.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Suresh Iyer, 71',
    role: 'Senior Member',
    challenges: 'Persistent knee stiffness, difficulty climbing stairs, and fear of losing balance.',
    result:
      'After consistent physiotherapy sessions, walking feels steady again and booking weekly slots takes under a minute.',
  },
  {
    name: 'Meena Kulkarni, 66',
    role: 'Senior Member',
    challenges: 'Lower back discomfort, restless sleep, and confusion around complicated health apps.',
    result:
      'Chair yoga and breathing sessions improved my sleep, and I love being able to choose Cash on Delivery.',
  },
  {
    name: 'Ananya Deshmukh',
    role: 'Daughter & Caregiver',
    challenges: 'Coordinating nutrition and fitness consultations for aging parents from another city.',
    result:
      'ElderWell keeps every appointment ID, date, and payment receipt organized in one calm dashboard.',
  },
];

const FAQS = [
  {
    q: 'How do I book an appointment for myself or my parents?',
    a: 'Create an ElderWell account, select any wellness service, choose an available date and time slot, and confirm using Razorpay Online Payment or Cash on Delivery.',
  },
  {
    q: 'Can I pay in cash at the time of the session instead of online?',
    a: 'Yes. ElderWell supports Cash on Delivery (COD) as well as secure Razorpay online payments.',
  },
  {
    q: 'What happens if I need to cancel or change a booking?',
    a: 'Open your Member Dashboard → Upcoming Bookings and click Cancel Booking. Your slot opens up immediately and prepaid refunds are queued automatically.',
  },
  {
    q: 'Are the wellness programs safe for seniors with arthritis or mobility limits?',
    a: 'Yes. Every physiotherapy, chair yoga, nutrition, and senior fitness program is designed around gentle, low-impact pacing.',
  },
];

const HomePage = () => {
  const { user } = useAuth();
  const [featuredServices, setFeaturedServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const { data } = await api.get('/services');
        setFeaturedServices((data.services || []).slice(0, 6));
      } catch {
        setFeaturedServices([]);
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  const primaryActionRoute = user
    ? user.role === 'ADMIN'
      ? '/admin'
      : '/dashboard/book'
    : '/register';

    const homeStructuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'MedicalBusiness',
        name: 'ElderWell',
        description:
          'Senior wellness and preventive care appointment platform for physiotherapy, chair yoga, nutrition, and active aging.',
        telephone: '+91-1800-200-4500',
        email: 'care@elderwell.in',
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  };

  if (user?.role === 'USER') {
    return (
      <>
        <SeoHead
          title="Member Home"
          description="Your ElderWell upcoming visits, schedule, and wellness bookings."
          canonicalPath="/"
        />
        <MemberHomeView />
      </>
    );
  }

  return (
    <div className="overflow-hidden bg-surface">
      <SeoHead
        title="Senior Wellness & Care Management Platform"
        description="Book senior physiotherapy, chair yoga, geriatric nutrition, and mental wellness sessions easily with verified time slots, Cash on Delivery, and Razorpay."
        canonicalPath="/"
        structuredData={homeStructuredData}
      />
      {/* 1. Editorial Hero + 2x2 Lifestyle Photo Collage */}
      <section className="relative bg-white border-b border-slate-200/80">
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-emerald-100/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-teal-100/40 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-primary-light px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Move Better &bull; Feel Stronger &bull; Live Happier
            </span>

            <h1 className="text-4xl sm:text-5xl font-bold text-ink tracking-tight leading-[1.15]">
              Healthy Aging Starts With{' '}
              <span className="text-primary">Compassionate Senior Wellness</span>
            </h1>

            <p className="mt-6 text-lg text-ink-muted leading-relaxed">
              Stay active, confident, and pain-free with ElderWell&apos;s guided physiotherapy,
              chair yoga, geriatric nutrition, and mental wellness sessions.
            </p>

            <p className="mt-3 text-base text-ink-muted">
              Built for seniors who value clarity and independence, and for families who want
              transparent, reliable care scheduling.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <Link
                to={primaryActionRoute}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 text-base font-semibold text-white hover:bg-primary-hover active:scale-[0.98] transition-all shadow-sm hover:shadow-md"
              >
                {user ? 'Book Wellness Session' : 'Start Your Wellness Journey'}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-8 py-4 text-base font-semibold text-ink hover:bg-slate-50 transition"
              >
                Explore All Services
              </Link>
            </div>
          </div>

          {/* 2x2 Lifestyle Grid */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-4 animate-fade-up animate-delay-200">
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm group">
                <img
                  src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80"
                  alt="Senior physiotherapy mobility care"
                  className="h-44 sm:h-52 w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm group">
                <img
                  src="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80"
                  alt="Gentle yoga and breathing for seniors"
                  className="h-36 sm:h-44 w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
            <div className="space-y-4 pt-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm group">
                <img
                  src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=600&q=80"
                  alt="Active aging strength training"
                  className="h-36 sm:h-44 w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm group">
                <img
                  src="https://images.unsplash.com/photo-1516307365426-bea591f05011?auto=format&fit=crop&w=600&q=80"
                  alt="Compassionate senior companionship"
                  className="h-44 sm:h-52 w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. High-Contrast Trust Metric Strip */}
      <section className="bg-secondary text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {[
            { value: '6+', label: 'Specialized Care Programs' },
            { value: '100%', label: 'Verified Time Slots' },
            { value: '98%+', label: 'Member Comfort Rating' },
            { value: 'COD + UPI', label: 'Flexible Payment Options' },
          ].map((stat, idx) => (
            <RevealOnScroll key={stat.label} delay={idx * 80}>
              <div>
                <p className="text-3xl sm:text-4xl font-bold tracking-tight">{stat.value}</p>
                <p className="mt-1 text-sm sm:text-base text-teal-100">{stat.label}</p>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </section>

      {/* 3. All-Round Wellness Services Grid (Live from MongoDB) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <RevealOnScroll>
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-ink">
              All-Round Care for Happier, Healthier Seniors
            </h2>
            <p className="mt-3 text-lg text-ink-muted">
              Blending compassionate expertise with simple scheduling so every senior experiences
              safer recovery, stronger mobility, and long-term wellbeing.
            </p>
          </div>
        </RevealOnScroll>

        {loading ? (
          <SkeletonCard count={3} />
        ) : featuredServices.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredServices.map((service, idx) => (
              <RevealOnScroll key={service._id} delay={(idx % 3) * 100}>
                <ServiceCard service={service} />
              </RevealOnScroll>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-ink-muted">
            Wellness services are being updated. Please check back shortly.
          </div>
        )}

        <div className="mt-10 text-center">
          <Link
            to="/services"
            className="inline-flex items-center gap-2 rounded-full border border-primary bg-white px-7 py-3.5 text-base font-semibold text-primary hover:bg-primary hover:text-white transition"
          >
            View All Services &amp; Filters <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 4. Health & Wellness Conditions Grid */}
      <section className="bg-white border-y border-slate-200 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold text-ink">
                Health &amp; Mobility Needs We Support
              </h2>
              <p className="mt-3 text-lg text-ink-muted">
                Choose a focus area below to explore matching ElderWell care programs.
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WELLNESS_FOCUS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <RevealOnScroll key={item.title} delay={(idx % 3) * 90}>
                  <Link
                    to={`/services?category=${encodeURIComponent(item.category)}`}
                    className="group block h-full rounded-2xl border border-slate-200 bg-surface p-7 hover:bg-white hover:border-primary/40 hover:shadow-md hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="h-12 w-12 rounded-xl bg-primary-light text-primary flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-ink group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-base text-ink-muted leading-relaxed">{item.desc}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      Explore Program <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </Link>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Family / Parents Care Split Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="rounded-3xl bg-white border border-slate-200 p-8 sm:p-12 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <RevealOnScroll>
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-secondary-light px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-secondary mb-4">
                <Users className="w-4 h-4" />
                For Seniors &amp; Families
              </span>
              <h2 className="text-3xl font-bold text-ink">
                Help Your Parents Stay Active, Independent &amp; Happy
              </h2>
              <p className="mt-3 text-lg text-ink-muted">
                Give your loved ones consistent wellness care — physiotherapy, fitness, nutrition,
                and emotional companionship with complete scheduling transparency.
              </p>

              <div className="mt-7 space-y-4">
                {[
                  {
                    title: 'Gentle Guided Care',
                    desc: 'Paced comfortably around each senior’s mobility and stamina.',
                  },
                  {
                    title: 'Stronger Every Week',
                    desc: 'Structured routines that improve balance, posture, and daily confidence.',
                  },
                  {
                    title: 'Clear Family Visibility',
                    desc: 'Every booking ID, appointment time, and payment receipt is easy to track.',
                  },
                ].map((pt) => (
                  <div key={pt.title} className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="text-base font-bold text-ink">{pt.title}</p>
                      <p className="text-sm text-ink-muted">{pt.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8">
                <Link
                  to={primaryActionRoute}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-semibold text-white hover:bg-primary-hover transition"
                >
                  Schedule a Session for Your Parents <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delay={150}>
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=80"
                alt="Senior citizen wellness consultation"
                className="rounded-2xl w-full h-[360px] object-cover border border-slate-200 shadow-md"
              />
              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:left-5 bg-white rounded-2xl border border-slate-200 shadow-lg px-5 py-4 flex items-center gap-3 animate-float-slow">
                <ShieldCheck className="w-8 h-8 text-primary" />
                <div>
                  <p className="text-sm font-bold text-ink">Safe &amp; Transparent Care</p>
                  <p className="text-xs text-ink-muted">Instant slot confirmation &amp; receipts</p>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 6. 4-Step Path to Healthier Aging */}
      <section className="bg-white border-y border-slate-200 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold text-ink">
                Your Path to Stronger, Healthier Aging Made Simple
              </h2>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {JOURNEY_STEPS.map((st, idx) => (
              <RevealOnScroll key={st.num} delay={idx * 90}>
                <div className="h-full rounded-2xl bg-surface border border-slate-200 p-7 hover:bg-white hover:shadow-md transition-all">
                  <span className="inline-block rounded-xl bg-primary-light px-3 py-1 text-lg font-bold text-primary mb-4">
                    {st.num}
                  </span>
                  <h3 className="text-lg font-bold text-ink">{st.title}</h3>
                  <p className="mt-2 text-base text-ink-muted leading-relaxed">{st.desc}</p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Why Families Choose ElderWell (6 Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <RevealOnScroll>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-ink">
              Why Families Choose ElderWell
            </h2>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {WHY_ELDERWELL.map((item, idx) => (
            <RevealOnScroll key={item.num} delay={(idx % 3) * 90}>
              <div className="h-full rounded-2xl bg-white border border-slate-200 p-7 shadow-sm hover:shadow-md transition">
                <span className="text-sm font-bold text-secondary">{item.num}</span>
                <h3 className="mt-2 text-xl font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-base text-ink-muted leading-relaxed">{item.desc}</p>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </section>

      {/* 8. Member Stories (Challenges -> Results) */}
      <section className="bg-white border-y border-slate-200 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold text-ink">
                How ElderWell Supports Daily Confidence
              </h2>
              <p className="mt-2 text-lg text-ink-muted">
                Real improvements experienced by older adults and their families.
              </p>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t, idx) => (
              <RevealOnScroll key={t.name} delay={idx * 100}>
                <div className="h-full rounded-2xl bg-surface border border-slate-200 p-7 flex flex-col justify-between">
                  <div>
                    <div className="flex gap-1 text-amber-500 mb-4">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Challenges
                    </p>
                    <p className="mt-1 text-sm text-ink-muted">{t.challenges}</p>

                    <p className="mt-4 text-xs font-bold uppercase tracking-wider text-primary">
                      Results
                    </p>
                    <p className="mt-1 text-base text-ink leading-relaxed">
                      &ldquo;{t.result}&rdquo;
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-200">
                    <p className="text-base font-bold text-ink">{t.name}</p>
                    <p className="text-xs text-ink-muted">{t.role}</p>
                  </div>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ Accordion */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <RevealOnScroll>
          <h2 className="text-3xl font-bold text-ink text-center mb-10">
            Frequently Asked Questions
          </h2>
        </RevealOnScroll>
        <div className="space-y-4">
          {FAQS.map((faq, idx) => (
            <div
              key={faq.q}
              className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="w-full flex items-center justify-between px-6 py-5 text-left text-lg font-semibold text-ink hover:bg-slate-50 transition"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-5 h-5 text-primary shrink-0 transition-transform duration-300 ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-6 pb-5 text-base text-ink-muted leading-relaxed animate-fade-in">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 10. Bottom Call-To-Action Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-primary px-8 py-12 sm:px-14 text-center text-white shadow-lg">
          <h2 className="text-2xl sm:text-4xl font-bold">
            Empowering Every Senior to Move, Smile, and Live With Confidence
          </h2>
          <p className="mt-3 text-lg text-emerald-100 max-w-2xl mx-auto">
            Book your first guided wellness session in minutes with flexible payment options.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
            <Link
              to={primaryActionRoute}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-base font-bold text-primary hover:bg-emerald-50 transition"
            >
              <CalendarCheck className="w-5 h-5" />
              {user ? 'Book Appointment Now' : 'Get Started Free'}
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center rounded-full border border-emerald-200 px-8 py-3.5 text-base font-semibold text-white hover:bg-emerald-700 transition"
            >
              Talk to Care Support
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;