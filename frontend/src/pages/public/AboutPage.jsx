import { Link } from 'react-router-dom';
import { HeartHandshake, Target, Eye, ShieldCheck, ArrowRight } from 'lucide-react';

const AboutPage = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-12 shadow-sm">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-light px-4 py-1.5 text-sm font-semibold text-primary mb-4">
          <HeartHandshake className="w-4 h-4" />
          About ElderWell
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-ink">
          Empowering Healthy, Independent Senior Living
        </h1>
        <p className="mt-4 text-lg text-ink-muted max-w-3xl leading-relaxed">
          ElderWell is a dedicated wellness and care appointment platform built around the
          real comfort needs of senior citizens and their caregivers—combining clear digital
          scheduling with trusted physiotherapy, nutrition, fitness, and emotional support services.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
          <div className="h-12 w-12 rounded-xl bg-primary-light text-primary flex items-center justify-center mb-5">
            <Target className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-ink">Our Mission</h2>
          <p className="mt-3 text-base text-ink-muted leading-relaxed">
            To make preventive wellness care simple, dignified, and accessible for every older
            adult by removing complicated forms, confusing navigation, and scheduling uncertainty.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
          <div className="h-12 w-12 rounded-xl bg-secondary-light text-secondary flex items-center justify-center mb-5">
            <Eye className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-ink">Our Vision</h2>
          <p className="mt-3 text-base text-ink-muted leading-relaxed">
            A community where senior citizens stay active, socially connected, and confident in
            their daily health with dependable family-friendly care support.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 shadow-sm">
        <h2 className="text-2xl font-bold text-ink mb-6">Senior Wellness Objectives</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            'Preserve joint mobility and prevent falls through guided physiotherapy',
            'Support heart, bone, and diabetic wellness with tailored nutrition plans',
            'Promote calm sleep and respiratory health through chair yoga & breathing',
            'Encourage mental sharpness and emotional companionship',
            'Ensure transparent appointment slots and safe payment options',
            'Give family members clear visibility into upcoming care sessions',
          ].map((obj) => (
            <div key={obj} className="flex items-start gap-3 rounded-xl bg-surface p-5 border border-slate-200">
              <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <p className="text-base text-ink">{obj}</p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <Link
            to="/services"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-white hover:bg-primary-hover transition"
          >
            Browse Wellness Services
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;