import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, HelpCircle, MessageSquare } from 'lucide-react';
import { FAQ_CATEGORIES } from '../../data/faqData';
import FaqAccordion from '../../components/common/FaqAccordion';
import SeoHead from '../../components/common/SeoHead';

const FaqPage = () => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [openId, setOpenId] = useState('create-account');

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return FAQ_CATEGORIES.filter(
      (group) => activeCategory === 'ALL' || group.category === activeCategory
    )
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            !query ||
            item.question.toLowerCase().includes(query) ||
            item.answer.toLowerCase().includes(query) ||
            group.category.toLowerCase().includes(query)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [search, activeCategory]);

  const handleToggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const faqStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_CATEGORIES.flatMap((g) =>
      g.items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      }))
    ),
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 animate-fade-up">
      <SeoHead
        title="Frequently Asked Questions (FAQ)"
        description="Find answers to common questions about ElderWell accounts, wellness appointment booking, rescheduling, cancellations, Razorpay, and Cash on Delivery."
        canonicalPath="/faq"
        structuredData={faqStructuredData}
      />

      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-light px-4 py-1.5 text-sm font-semibold text-primary mb-4">
          <HelpCircle className="w-4 h-4" />
          Help Center
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-ink">How Can We Help You?</h1>
        <p className="mt-3 text-lg text-ink-muted">
          Find answers to common questions about ElderWell.
        </p>
      </div>

      {/* Search & Category Filter */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm mb-10 space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search FAQ questions"
            placeholder="Search questions (e.g., booking, OTP, COD, reschedule, cancel)..."
            className="w-full rounded-xl border border-slate-300 pl-12 pr-4 py-3.5 text-base focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('ALL')}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition ${
              activeCategory === 'ALL'
                ? 'bg-primary text-white border-primary'
                : 'bg-surface text-ink-muted border-slate-200 hover:bg-slate-100'
            }`}
          >
            All Topics
          </button>
          {FAQ_CATEGORIES.map((group) => (
            <button
              key={group.category}
              type="button"
              onClick={() => setActiveCategory(group.category)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition ${
                activeCategory === group.category
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface text-ink-muted border-slate-200 hover:bg-slate-100'
              }`}
            >
              {group.category}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center shadow-sm">
          <p className="text-lg font-semibold text-ink">
            No matching questions found for &ldquo;{search}&rdquo;.
          </p>
          <p className="mt-2 text-base text-ink-muted">
            Try searching with different keywords or clear your filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setActiveCategory('ALL');
            }}
            className="mt-5 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-white hover:bg-primary-hover transition"
          >
            Show All Questions
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {filteredCategories.map((group) => (
            <section key={group.category} aria-label={group.category}>
              <h2 className="text-xl sm:text-2xl font-bold text-ink mb-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                {group.category}
              </h2>
              <FaqAccordion
                items={group.items}
                openId={openId}
                onToggle={handleToggle}
              />
            </section>
          ))}
        </div>
      )}

      {/* Support CTA */}
      <div className="mt-14 rounded-2xl bg-white border border-slate-200 p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Still have a question?</h2>
          <p className="mt-1 text-base text-ink-muted">
            Our care support team is ready to assist you and your family.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-base font-semibold text-white hover:bg-primary-hover transition shrink-0"
        >
          <MessageSquare className="w-5 h-5" />
          Contact Support
        </Link>
      </div>
    </div>
  );
};

export default FaqPage;