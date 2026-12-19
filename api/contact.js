// Vercel serverless function: receives website enquiries and emails them via Resend.
// Required environment variables (set in Vercel > Project > Settings > Environment Variables):
//   RESEND_API_KEY      your Resend API key
//   CONTACT_TO_EMAIL    inbox that receives enquiries (e.g. rajath@oztalabs.com)
//   CONTACT_FROM_EMAIL  sender, e.g. "Ozta Labs Website <enquiries@oztalabs.com>" (domain must be verified in Resend)

const hits = new Map(); // best-effort per-instance rate limit
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 5;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : '');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  // Only accept requests coming from this site (or a Vercel preview of it)
  const origin = req.headers.origin;
  if (origin) {
    let oh = '';
    try { oh = new URL(origin).host; } catch (e) {}
    if (oh !== req.headers.host) return res.status(403).json({ error: 'Request not allowed.' });
  }

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) return res.status(429).json({ error: 'Too many messages. Please try again later.' });
  recent.push(now);
  hits.set(ip, recent);

  const b = req.body && typeof req.body === 'object' ? req.body : {};

  // Spam checks: honeypot field filled, or form submitted impossibly fast
  if (clean(b.website, 200) || Number(b.elapsed) < 2500) {
    return res.status(200).json({ ok: true }); // pretend success, drop silently
  }

  const name = clean(b.name, 120);
  const email = clean(b.email, 200);
  const company = clean(b.company, 160);
  const area = clean(b.area, 120);
  const message = clean(b.message, 5000);

  if (!name || !email || !message) return res.status(400).json({ error: 'Please fill in your name, email and message.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });

  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO_EMAIL || !CONTACT_FROM_EMAIL) {
    console.error('Missing RESEND_API_KEY / CONTACT_TO_EMAIL / CONTACT_FROM_EMAIL');
    return res.status(500).json({ error: 'The enquiry service is not configured yet. Please email us directly.' });
  }

  const text = `New website enquiry\n\nName: ${name}\nEmail: ${email}\nCompany: ${company || '-'}\nArea of interest: ${area || '-'}\n\nMessage:\n${message}\n`;
  const html = `<h2>New website enquiry</h2>
<p><b>Name:</b> ${esc(name)}<br><b>Email:</b> ${esc(email)}<br><b>Company:</b> ${esc(company || '-')}<br><b>Area of interest:</b> ${esc(area || '-')}</p>
<p><b>Message:</b></p><p style="white-space:pre-wrap">${esc(message)}</p>`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL,
        to: CONTACT_TO_EMAIL.split(',').map((s) => s.trim()),
        reply_to: email,
        subject: `New enquiry from ${name}${company ? ' (' + company + ')' : ''}`.replace(/[\r\n]/g, ' '),
        text,
        html,
      }),
    });
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text());
      return res.status(502).json({ error: 'We could not send your message. Please try again or email us directly.' });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('Send failed', e);
    return res.status(502).json({ error: 'We could not send your message. Please try again or email us directly.' });
  }
};
