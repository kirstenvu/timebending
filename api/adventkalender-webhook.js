// Vercel serverless function: ontvangt de "Na aankoop acties → Webhook" van
// Kennis.shop zodra de Timebending® Adventkalender (checkout 30325, product
// 29049) echt betaald is. Zet meteen een inlogcode klaar (24 uur geldig, één keer te gebruiken)
// en zorgt dat de koper in de MailerLite-groep "Adventkalender" zit. Het
// bijwerken van het veld "ak_otp" triggert de MailerLite-automatie die de
// code naar de koper mailt — dezelfde automatie die ook gebruikt wordt als
// iemand later op een ander apparaat een nieuwe code aanvraagt
// (api/adventkalender-request-code.js).
//
// Kennis.shop stuurt GEEN secret-header mee (zie hun eigen webhook-documentatie),
// dus de URL zelf is het geheim: deze functie accepteert alleen requests met de
// juiste ?key=... in de query-string.
//
// Vereiste omgevingsvariabelen (instellen in het Vercel-project "timebending"):
//   ADVENTKALENDER_WEBHOOK_SECRET   lange willekeurige string, ook in de
//                                   webhook-URL die in Kennis.shop staat
//   MAILERLITE_API_KEY              al in gebruik door de andere functies
//   ADVENTKALENDER_BUYER_GROUP_ID   MailerLite-groep "Adventkalender"
//                                   (id 204320254255432880)

const ADVENTKALENDER_PRODUCT_ID = 29049;
// 24 uur: zelfde termijn als MailerLite's limiet van 1 code-mail per 24 uur.
const { smtpConfigured, sendCodeMail } = require('./_adventkalender-mail');

const FIRST_CODE_EXPIRY_MS = 24 * 60 * 60 * 1000 + 5 * 60 * 1000;

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000)); // 6 cijfers
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const secret = process.env.ADVENTKALENDER_WEBHOOK_SECRET;
  if (!secret || req.query.key !== secret) {
    return res.status(404).end();
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const data = body && body.data;

  if (!data || !data.order_id || !data.customer_email) {
    return res.status(400).json({ ok: false, error: 'Onvolledige payload' });
  }

  const boughtProducts = Array.isArray(data.bought_products) ? data.bought_products : [];
  const isAdventkalender = boughtProducts.some(p => Number(p.product_id) === ADVENTKALENDER_PRODUCT_ID);

  if (!isAdventkalender) {
    // Andere betaalpagina/product: niets doen, wel 2xx teruggeven.
    return res.status(200).json({ ok: true, skipped: true });
  }

  const apiKey = process.env.MAILERLITE_API_KEY;
  const buyerGroupId = process.env.ADVENTKALENDER_BUYER_GROUP_ID;

  if (!apiKey || !buyerGroupId) {
    console.error('Adventkalender webhook: MAILERLITE_API_KEY of ADVENTKALENDER_BUYER_GROUP_ID ontbreekt.');
    return res.status(500).json({ ok: false, error: 'Niet geconfigureerd' });
  }

  const email = String(data.customer_email).trim().toLowerCase();
  const firstName = data.customer_first_name || '';
  const otp = generateOtp();
  const expires = Date.now() + FIRST_CODE_EXPIRY_MS;

  try {
    const mlRes = await fetch('https://connect.mailerlite.com/api/subscribers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        email,
        // Eigen mailbox ingesteld: code in ak_code en zelf mailen.
        // Anders: oude route via ak_otp en de MailerLite-automatie.
        fields: smtpConfigured()
          ? { name: firstName, ak_code: otp, ak_code_expires: Date.now() + 24 * 60 * 60 * 1000 }
          : { name: firstName, ak_otp: otp, ak_otp_expires: expires },
        groups: [buyerGroupId],
      }),
    });

    if (!mlRes.ok) {
      const text = await mlRes.text().catch(() => '');
      console.error('Adventkalender webhook: MailerLite mislukt:', mlRes.status, text);
      return res.status(502).json({ ok: false, error: 'MailerLite-koppeling mislukt' });
    }

    if (smtpConfigured()) {
      try { await sendCodeMail(email, firstName, otp); }
      catch (e) { console.error('Adventkalender webhook: code-mail mislukt:', e.message); }
    }

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Adventkalender webhook error:', error.message);
    return res.status(500).json({ ok: false, error: 'Interne fout' });
  }
};
