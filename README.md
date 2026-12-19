# Ozta Labs website

Static site (HTML/CSS/JS) hosted on Vercel, with one serverless function (`api/contact.js`) that emails enquiries via Resend.

## Files
- `index.html`, `about-us.html`, `careers.html`: pages
- `assets/`: images extracted from the original single-file site
- `api/contact.js`: enquiry endpoint
- `vercel.json`: clean URLs, apex-to-www redirect, security headers
- `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`: SEO / AI-search files

## You must add before going live
- `startupKar.svg` and `dpiit.svg` in the repo root (the original site served these from oztalabs.com)

## Environment variables (Vercel > Settings > Environment Variables)
| Name | Example |
|---|---|
| `RESEND_API_KEY` | `re_...` |
| `CONTACT_TO_EMAIL` | `rajath@oztalabs.com` |
| `CONTACT_FROM_EMAIL` | `Ozta Labs Website <enquiries@oztalabs.com>` |

Deployment steps: see the chat instructions (GitHub push, Vercel import, domain, Resend, Search Console).
