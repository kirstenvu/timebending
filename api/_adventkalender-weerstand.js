// Dag 16 van de Adventkalender: een koper schrijft op wat haar stemmetje zegt over haar intentie
// en krijgt die weerstand brutaal omgedraaid terug, in Kirstens stem.
// Er wordt niets opgeslagen: de tekst gaat alleen naar de AI om omgedraaid te worden.
// Draait via api/nummer.js met ?bron=weerstand (Hobby-plan staat max. 12 functies toe).

const fs = require('fs');
const path = require('path');

let STEM_EXTRA = '';
try {
  STEM_EXTRA = fs.readFileSync(path.join(__dirname, 'stem.txt'), 'utf-8');
} catch (e) {
  console.error('stem.txt niet gevonden:', e.message);
}

const STEM = `Je schrijft in de stem van Kirsten van Ulden, oprichter van Timebending®.

Haar toon: warm, direct, eerlijk, met humor en lef. Geen jargon.

Haar taal: gewone Nederlandse zinnen. Korte zinnen. Actief, niet passief.

Harde verboden:
- Geen em-dash of gedachtestreepje (— of –)
- Geen emoji
- Geen drieslagen
- Geen marketingretoriek of hypewoorden
- Geen AI-constructies zoals "Niet X, maar Y" als retorische wending
- Geen coaching-clichés of zweverige taal
- Geen Engelse zinnen of Anglicismen

${STEM_EXTRA}`;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch (e) { body = {}; }
  const stem = String((body && body.stem) || '').trim().slice(0, 300);
  const intentie = String((body && body.intentie) || '').trim().slice(0, 600);
  if (!stem) return res.status(400).json({ error: 'Schrijf eerst op wat je stemmetje zegt.' });

  const prompt = `${STEM}\n\n---\n\n
Iemand opende in de Timebending® Adventkalender het luikje "Verzacht de weerstand".
${intentie ? `Haar intentie voor 2027 is: "${intentie}"\n` : ''}Ze schreef op wat haar stemmetje daarover zegt, de weerstand in haar hoofd:
"${stem}"

Draai deze weerstand om. Dat betekent: je neemt precies haar gedachte en keert hem om, zodat dezelfde gedachte haar juist vooruit helpt. Geen algemene stelling of wijsheid, maar haar eigen zin omgedraaid.

Zo klinkt omdraaien (gedachte → omgedraaid):
- "Wat zouden anderen wel niet denken?" → "Ik laat iedereen even een poepie ruiken."
- "Wie ben ik om dat te doen?" → "Wie ben ik om het níét te doen? Wie stel ik teleur als ik het laat liggen?"
- "Ik heb geen tijd." → "Ik heb wél tijd. Ik deel hem gewoon even anders in."
- "Straks mislukt het." → "Dan heb ik een goed verhaal voor op verjaardagen."
- "Het moet wel goed worden." → "Het is af genoeg. Bijschaven doe ik onderweg."
- "Het is te groot." → "Mooi. Als het niet schuurt, is het niet groot genoeg."

De omgedraaide zin:
- Is in de ik-vorm, zodat ze hem tegen zichzelf kan zeggen
- Is brutaal, met een knipoog, nooit zacht of zoetsappig
- Is 1 of 2 korte zinnen
- Herhaalt de voorbeelden hierboven niet letterlijk

Het babystapje:
- Geef je ALLEEN als haar weerstand laat zien dat ze onzeker is of niet durft te beginnen. Bijvoorbeeld: ze weet niet hoe, ze is bang dat het mislukt, ze vindt het te groot, ze twijfelt of ze het kan
- Gaat haar weerstand over iets anders, zoals tijd, wat anderen denken of geen zin, dan laat je babystap leeg: ""
- Is één heel kleine, concrete beweging die ze vandaag nog kan maken, zodat ze toch in beweging komt
- Gaat precies over wat zij schreef en over haar intentie, nooit een algemene tip
- Eén korte zin, zonder het woord babystapje erin

Voorbeelden:
- "Ik weet niet eens waar ik moet beginnen." → babystap: "Schrijf vandaag op een briefje wat de allereerste handeling is."
- "Wat zouden anderen wel niet denken?" → babystap: ""
- "Ik heb er geen tijd voor." → babystap: ""

Geef de output als JSON in dit formaat:
{
  "omgedraaid": "...",
  "babystap": ""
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
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const data = await response.json();
    const tekst = data?.content?.[0]?.text || '';
    const jsonMatch = tekst.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return res.status(500).json({ error: 'Niet omgedraaid' });
    const uit = JSON.parse(jsonMatch[0]);
    const omgedraaid = String(uit.omgedraaid || '').trim();
    const babystap = String(uit.babystap || '').trim();
    if (!omgedraaid) return res.status(500).json({ error: 'Niet omgedraaid' });
    return res.status(200).json({ omgedraaid, babystap });
  } catch (error) {
    console.error('weerstand fout:', error.message || error);
    return res.status(500).json({ error: 'Er ging iets mis' });
  }
};
