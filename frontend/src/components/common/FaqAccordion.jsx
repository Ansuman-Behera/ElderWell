import { ChevronDown } from 'lucide-react';

const FaqAccordion = ({ items, openId, onToggle }) => {
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        const panelId = `faq-panel-${item.id}`;
        const headingId = `faq-btn-${item.id}`;

        return (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm transition-shadow hover:shadow-md"
          >
            <h3>
              <button
                id={headingId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => onToggle(item.id)}
                className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left text-base sm:text-lg font-semibold text-ink hover:bg-slate-50 transition"
              >
                <span>{item.question}</span>
                <ChevronDown
                  className={`w-5 h-5 text-primary shrink-0 transition-transform duration-300 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </h3>
            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={headingId}
                className="px-6 pb-5 pt-1 text-base text-ink-muted leading-relaxed border-t border-slate-100 animate-fade-in"
              >
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default FaqAccordion;