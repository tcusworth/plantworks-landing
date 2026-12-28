# Plantworks Landing Site

Static site for Plantworks, a Zero Loss Analysis practice for discrete manufacturing.

**Live:** https://plantworks.ai

## Stack

- Static HTML/CSS/JS — no framework, no build step
- Hosted on Netlify
- DNS via Cloudflare (proxy off for SSL provisioning)
- Form submissions captured via Netlify Forms
- Privacy-respecting analytics (PostHog), gated by consent banner

## Files

| File | Purpose |
|------|---------|
| `assets/site.css` | Shared design system for every page |
| `assets/site.js` | Menu, Netlify form submission, consent banner |
| `assets/line.js` | Running production line on the home page |
| `assets/story.js`, `assets/story.css` | Scroll story of the five steps on the home page; falls back to a plain list |
| `assets/training.js` | Dial and two-minute check |
| `assets/archivo.woff2` | Archivo typeface, self-hosted (OFL licence alongside) |
| `index.html` | Landing page |
| `privacy.html` | Privacy policy |
| `terms.html` | Terms of use |
| `plantworks-favicon.svg` | Favicon |
| `plantworks-mark-*.svg` | Logo mark — dark, light, brass variants |
| `plantworks-lockup-*.svg` | Mark + wordmark, dark and light |
| `netlify.toml` | Hosting config and security headers |

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploying

1. Push to `main` — Netlify auto-deploys
2. Form submissions appear in Netlify dashboard under `Forms → plantworks-inquiry`
3. Configure Netlify Forms notifications to forward to `trevor@plantworks.ai`

## Form

Inquiry form fields:

- name, email, company, role
- company-size (select)
- interest (select: briefing / workshop / advisory / exploring)
- message (free text)

Honeypot field `bot-field` filters obvious spam.

## Analytics

PostHog is wired in but **dormant by default**. To activate:

1. Open `assets/site.js`
2. Find the `loadAnalytics()` function
3. Paste PostHog's current snippet there
4. Call `posthog.init` with your actual project key
5. Redeploy

The cookie banner only appears for visitors who haven't yet chosen. Their choice is stored in `localStorage` under the key `pw-consent`. Analytics only loads after explicit acceptance.

To reset the banner for a visitor (e.g. for testing), they can clear localStorage in DevTools, or you can add a "manage cookies" link in the footer that does `localStorage.removeItem('pw-consent')` and reloads.

## Legal pages

- `privacy.html` — covers form data, analytics, cookies, retention, rights (incl. CCPA/CPRA)
- `terms.html` — informational use, IP, acceptable use, liability, governing law (Colorado)

Both pages link to each other in the footer. They are **boilerplate appropriate for a US-based B2B advisory practice** but should be reviewed by an attorney before significant traffic, especially before any EU client engagements.

## Notes

- All copy editable inline in the HTML files
- Tier prices hard-coded in `index.html` engagement section — search "offers"
- Alert orange (`--alert`) is used for the constraint, hidden capacity, and calls to action on dark panels
- The header and footer are repeated in each HTML file, so change them in all ten
- Update the "Effective" / "Last updated" dates on legal pages whenever you make material changes
