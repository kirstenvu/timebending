// Vercel serverless function: checkt of een e-mailadres nog is ingeschreven in
// MailerLite, zodat de Begrotingsplanner na uitschrijven de toegang intrekt.
// Wordt alleen aangeroepen op momenten dat er toch al internet nodig is
// (bijvoorbeeld bij het inladen van een nieuw bankbestand) — niet continu,
// de tool blijft verder offline-first werken.
//
// Vereiste omgevingsvariabele (zelfde als bij begroting-subscribe.js, al
// ingesteld in het Vercel-project "timebending"):
//   MAILERLITE_API_KEY

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const email = (req.query.email || '').toString().trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Ongeldig e-mailadres' });
  }

  const apiKey = process.env.MAILERLITE_API_KEY;
  if (!apiKey) {
    // Geen koppeling ingesteld: we kunnen niets controleren, dus blokkeren
    // we ook niemand op basis van een check die toch niet uitgevoerd kan worden.
    return res.status(200).json({ ok: true, checked: false });
  }

  try {
    const mlRes = await fetch(`https://connect.mailerlite.com/api/subscribers/${encodeURIComponent(email)}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (mlRes.status === 404) {
      // Onbekend bij MailerLite: nooit aangemeld, of het record bestaat niet meer.
      return res.status(200).json({ ok: true, checked: true, status: 'unknown', allowed: false });
    }

    if (!mlRes.ok) {
      // MailerLite-storing of iets anders mis: niet blokkeren op basis van
      // een check die niet goed kon worden uitgevoerd.
      console.error('MailerLite check-subscriber mislukt:', mlRes.status);
      return res.status(200).json({ ok: true, checked: false });
    }

    const data = await mlRes.json();
    const status = data && data.data ? data.data.status : 'unknown';
    const blockedStatuses = ['unsubscribed', 'bounced', 'junk'];
    const allowed = !blockedStatuses.includes(status);

    return res.status(200).json({ ok: true, checked: true, status, allowed });
  } catch (error) {
    console.error('MailerLite check-subscriber error:', error.message);
    return res.status(200).json({ ok: true, checked: false });
  }
}
