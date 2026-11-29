// Vercel serverless function: stap 1 van het inloggen bij de Timebending®
// Adventkalender. Iemand vult naam + e-mailadres in; als dat e-mailadres
// echt een betaalde koper is (lid van de MailerLite-groep "Adventkalender",
// dezelfde groep waar Kennis.shop kopers na aankoop al in zet), maken we een
// nieuwe, eenmalige inlogcode aan en zetten die als custom field op de
// subscriber. Een MailerLite-automatie (trigger: veld "ak_otp" ingevuld)
// stuurt die code meteen naar het koop-mailadres.
//
// Zo kan iemand die alleen de kalenderlink krijgt doorgestuurd er niet in:
// zonder toegang tot de mailbox van de koper komt er geen code binnen.
//
// Vereiste omgevingsvariabelen (instellen in het Vercel-project "timebending"):
//   MAILERLITE_API_KEY            al in gebruik door de andere functies
//   ADVENTKALENDER_BUYER_GROUP_ID de MailerLite-groep "Adventkalender"
//                                  (id 204320254255432880)

const CODE_EXPIRY_MS = 10 * 60 * 1000; // 10 minuten

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000)); // 6 cijfers
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const email = String((body && body.email) || '').trim().toLowerCase();
  const name = String((body && body.name) || '').trim().slice(0, 100);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(200).json({ ok: true, allowed: false });
  }

  const apiKey = process.env.MAILERLITE_API_KEY;
  const buyerGroupId = process.env.ADVENTKALENDER_BUYER_GROUP_ID;

  if (!apiKey || !buyerGroupId) {
    console.error('Adventkalender request-code: MAILERLITE_API_KEY of ADVENTKALENDER_BUYER_GROUP_ID ontbreekt.');
    return res.status(500).json({ ok: false, error: 'Niet geconfigureerd' });
  }

  try {
    const lookupRes = await fetch(`https://connect.mailerlite.com/api/subscribers/${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
    });

    if (lookupRes.status === 404) {
      return res.status(200).json({ ok: true, allowed: false });
    }
    if (!lookupRes.ok) {
      console.error('Adventkalender request-code: MailerLite lookup mislukt:', lookupRes.status);
      return res.status(502).json({ ok: false, error: 'MailerLite-koppeling mislukt' });
    }

    const subscriber = await lookupRes.json();
    const groups = (subscriber && subscriber.data && subscriber.data.groups) || [];
    const isBuyer = groups.some(g => String(g.id) === String(buyerGroupId));

    if (!isBuyer) {
      return res.status(200).json({ ok: true, allowed: false });
    }

    const otp = generateOtp();
    const expires = Date.now() + CODE_EXPIRY_MS;

    const updateFields = { ak_otp: otp, ak_otp_expires: expires };
    if (name) updateFields.name = undefined; // naam apart meesturen, niet als custom field

    const updateBody = { fields: { ak_otp: otp, ak_otp_expires: expires } };
    if (name) updateBody.name = name;

    const updateRes = await fetch(`https://connect.mailerlite.com/api/subscribers/${encodeURIComponent(email)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(updateBody),
    });

    if (!updateRes.ok) {
      const text = await updateRes.text().catch(() => '');
      console.error('Adventkalender request-code: MailerLite update mislukt:', updateRes.status, text);
      return res.status(502).json({ ok: false, error: 'MailerLite-koppeling mislukt' });
    }

    return res.status(200).json({ ok: true, allowed: true, sent: true });
  } catch (error) {
    console.error('Adventkalender request-code error:', error.message);
    return res.status(500).json({ ok: false, error: 'Interne fout' });
  }
};
