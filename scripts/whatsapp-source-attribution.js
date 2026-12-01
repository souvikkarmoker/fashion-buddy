/* Fashion Buddy WhatsApp source attribution — lightweight, privacy-conscious
 * On WhatsApp click, add the page and campaign source to the prefilled message.
 * Does not send data to a server or collect analytics.
 */
(() => {
  const clean = (s) => (s || '').replace(/[\\r\\n]+/g, ' ').slice(0,180);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href*="wa.me"],a[href*="whatsapp.com/send"]');
    if (!link || link.dataset.fbSourceTagged) return;
    try {
      const url = new URL(link.href);
      const page = clean(location.pathname || '/');
      const params = new URLSearchParams(location.search);
      const campaign = clean(params.get('utm_campaign') || params.get('utm_source') || params.get('fb_source') || '');
      const sourceLine = 'Source: Fashion Buddy website page ' + page + (campaign ? ' | Campaign: ' + campaign : '');
      const existing = url.searchParams.get('text') || '';
      if (!existing.includes('Source: Fashion Buddy website page')) {
        url.searchParams.set('text', (existing ? existing + '\\n\\n' : '') + sourceLine);
      }
      link.href = url.toString();
      link.dataset.fbSourceTagged = 'true';
    } catch (_) {}
  }, true);
})();
