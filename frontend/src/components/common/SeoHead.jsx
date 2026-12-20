import { useEffect } from 'react';

const SeoHead = ({
  title,
  description,
  canonicalPath = '',
  structuredData = null,
}) => {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | ElderWell`
      : 'ElderWell – Senior Wellness & Care Management Platform';
    document.title = fullTitle;

    const descText =
      description ||
      'Book senior physiotherapy, chair yoga, geriatric nutrition, and preventive wellness sessions with verified time slots and flexible payment options.';

    const setMeta = (selector, attr, value) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        const [k, v] = attr;
        el.setAttribute(k, v);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    setMeta('meta[name="description"]', ['name', 'description'], descText);
    setMeta('meta[property="og:title"]', ['property', 'og:title'], fullTitle);
    setMeta('meta[property="og:description"]', ['property', 'og:description'], descText);

    const canonicalUrl = `${window.location.origin}${canonicalPath || window.location.pathname}`;
    let linkCanonical = document.querySelector('link[rel="canonical"]');
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.setAttribute('rel', 'canonical');
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.setAttribute('href', canonicalUrl);

    const existingJsonLd = document.getElementById('elderwell-jsonld');
    if (existingJsonLd) existingJsonLd.remove();

    if (structuredData) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.id = 'elderwell-jsonld';
      script.text = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }

    return () => {
      const scriptEl = document.getElementById('elderwell-jsonld');
      if (scriptEl) scriptEl.remove();
    };
  }, [title, description, canonicalPath, structuredData]);

  return null;
};

export default SeoHead;