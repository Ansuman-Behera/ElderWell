import { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, Contrast, Check } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';

const AccessibilityMenu = () => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);
  const { fontScale, setFontScale, highContrast, setHighContrast } = useAccessibility();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((p) => !p)}
        title="Accessibility Settings"
        aria-label="Accessibility Settings"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`h-10 w-10 rounded-full border flex items-center justify-center transition ${
          open || fontScale !== 'normal' || highContrast
            ? 'border-primary bg-primary-light text-primary ring-2 ring-primary/20'
            : 'border-slate-200 bg-white text-ink-muted hover:bg-slate-50 hover:text-ink'
        }`}
      >
        <SlidersHorizontal className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Accessibility Settings"
          className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl p-4 z-50 animate-scale-in"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Accessibility Settings
          </p>

          <div className="space-y-3.5">
            <div>
              <p className="text-sm font-semibold text-ink mb-2">Text Size</p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {[
                  { id: 'normal', label: 'Standard' },
                  { id: 'large', label: 'Large' },
                  { id: 'xlarge', label: 'Extra' },
                ].map((opt) => {
                  const selected = fontScale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setFontScale(opt.id)}
                      className={`rounded-lg py-1.5 text-xs font-semibold flex items-center justify-center gap-1 transition ${
                        selected
                          ? 'bg-white text-primary shadow-sm ring-1 ring-primary/30'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Contrast className="w-4 h-4 text-primary" />
                <span>High Contrast</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={highContrast}
                aria-label="Toggle High Contrast"
                onClick={() => setHighContrast((p) => !p)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                  highContrast ? 'bg-primary' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                    highContrast ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccessibilityMenu;