/* Shared: menu, Netlify forms, consent. */
(() => {
  const $ = id => document.getElementById(id);
  const menu = $('menu'), nav = $('nav');
  if (menu) {
    const set = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; };
    menu.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); menu.focus(); } });
  }

  // Forms marked data-ajax post to Netlify and confirm in place.
  document.querySelectorAll('form[data-ajax]').forEach(form => {
    const btn = form.querySelector('[type=submit]'), label = btn.textContent, msg = form.querySelector('.msg'), done = $(form.dataset.ajax);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      btn.disabled = true; btn.textContent = 'Sending…'; msg.textContent = '';
      try {
        const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        form.hidden = true; done.hidden = false; done.focus();
      } catch (err) { msg.textContent = 'Your message wasn’t sent. Try again, or email trevor@plantworks.ai.'; }
      btn.disabled = false; btn.textContent = label;
    });
  });

  // Consent. Analytics stays off until accepted, and is not configured yet.
  const banner = $('consent');
  if (banner) {
    const KEY = 'pw-consent', get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
    const put = v => { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } banner.hidden = true; if (v === 'accepted') loadAnalytics(); };
    function loadAnalytics() {
      // To switch on PostHog: paste its current snippet here, then call
      // posthog.init('YOUR_POSTHOG_KEY', { api_host: 'https://us.i.posthog.com', persistence: 'localStorage' });
    }
    if (get() === 'accepted') loadAnalytics(); else if (get() !== 'declined') setTimeout(() => { banner.hidden = false; }, 1200);
    $('consent-yes').addEventListener('click', () => put('accepted'));
    $('consent-no').addEventListener('click', () => put('declined'));
  }
})();
