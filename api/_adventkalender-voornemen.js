// Dag 15 van de Adventkalender: een koper schrijft haar eigen goede voornemen op
// en krijgt het terug als intentie, in Kirstens stem, alsof het al waar is.
// Er wordt niets opgeslagen: de tekst gaat alleen naar de AI om omgeschreven te worden.
// Los van de LIV-tool (api/intentie.js): die blijft precies zoals hij is.
// Draait via api/nummer.js met ?bron=voornemen (Hobby-plan staat max. 12 functies toe).

const fs = require('fs');
const path = require('path');

let STEM_EXTRA = '';
try {
  STEM_EXTRA = fs.readFileSync(path.join(__dirname, 'stem.txt'), 'utf-8');
} catch (e) {
  console.error('stem.txt niet gevonden:', e.message);
}

const STEM = `Je schrijft in de stem van Kirsten van Ulden, oprichter van Timebending®.

Haar toon: warm, direct, eerlijk, zonder jargon. Ze stelt scherpe vragen maar oordeelt niet.

Haar taal: gewone Nederlandse zinnen. Geen opsommingen. Geen liggend streepje (—). Actief, niet passief. Korte zinnen. Liever twee zinnen van tien woorden dan één van twintig.

Harde verboden:
- Geen em-dash of gedachtestreepje (— of –)
- Geen drieslagen (drie opeenvolgende elementen als opsomming in één zin)
- Geen Oxford-komma
- Geen marketingretoriek: "oplossingen bieden", "de sleutel tot succes", "ontzorgen", "proactief", "synergie"
- Geen hypewoorden of superlatieven: "geweldig", "fantastisch", "revolutionair", "game-changing"
- Geen AI-constructies zoals "Niet X, maar Y" als retorische wending
- Geen wollige openers of slotformules als pitch
- Geen Anglicismen als zinsconstructie
- Te vermijden woorden: ontzorgen, optimaliseren (tenzij technisch bedoeld), aan de slag gaan, meer uit je tijd halen

${STEM_EXTRA}`;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch (e) { body = {}; }
  const voornemen = String((body && body.voornemen) || '').trim().slice(0, 300);
  if (!voornemen) return res.status(400).json({ error: 'Schrijf eerst je voornemen op.' });

  const prompt = `${STEM}\n\n---\n\n
Iemand opende in de Timebending® Adventkalender het luikje over intenties. Ze schreef dit goede voornemen op, zoals ze het zelf zou zeggen:
"${voornemen}"

Schrijf dit voornemen om tot één intentie.

De intentie:
- Is geschreven in de ik-vorm, vanuit de toekomst, alsof het al werkelijkheid is
- Richt zich op wat ze wél wil, op waar ze naartoe gaat. Een voornemen om te stoppen of te minderen wordt iets wat ze is gaan doen of wat ze nu heeft
- Houdt de kern van wat ze schreef, maar maakt het concreter en voelbaar
- Is 2 tot 3 korte zinnen lang
- Gebruikt geen coaching-clichés of vage termen
- Klinkt als Kirstens stem: warm, direct, zonder zweverigheid

Geef de output als JSON in dit formaat:
{
  "intentie": "..."
}

Geef alleen de JSON terug, geen uitleg of inleiding.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': (process.env.ANTHROPIC_API_KEY || '').trim(),
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 400,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await response.json();
    const tekst = data?.content?.[0]?.text || '';
    const jsonMatch = tekst.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return res.status(500).json({ error: 'Geen intentie gemaakt' });
    const uit = JSON.parse(jsonMatch[0]);
    const intentie = String(uit.intentie || '').trim();
    if (!intentie) return res.status(500).json({ error: 'Geen intentie gemaakt' });
    return res.status(200).json({ intentie });
  } catch (error) {
    console.error('voornemen fout:', error.message || error);
    return res.status(500).json({ error: 'Er ging iets mis' });
  }
};
