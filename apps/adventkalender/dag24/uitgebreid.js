/* Het kompas: haar antwoorden als feit, en daaronder de verdieping. Dit bestand voedt het kompas op het scherm, het blad op A4 en de printversie. */
const laagje = t => t.charAt(0).toLowerCase() + t.slice(1), rijtje = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' en ' + a[a.length - 1];
const zonderPunt = t => t.replace(/[.\s]+$/, '');
/* [dag, wat het is, haar antwoord, bladzijde van de verdieping] in de volgorde van de kalender */
function KOMPAS() {
  const w = HAAR.waarden, vlag = HAAR.berg.slice(0, 3).map((b, i) => i ? laagje(b) : b), rest = HAAR.berg.length - vlag.length, st = STOFFEN.find(x => x.k === HAAR.stof);
  return [
    [3, 'Dit bereikte jij in 2026', vlag.length ? vlag.join(', ') + (rest > 0 ? ' en nog ' + rest + (rest === 1 ? ' vlag' : ' vlaggen') : '') : '', 1],
    [7, 'Hier sta jij voor', w.length > 2 ? rijtje([w[0], laagje(w[1]), laagje(w[2])]) : rijtje(w), 1],
    HAAR.woord || !HAAR.k3 ? [8, 'Jouw woord voor 2027', HAAR.woord, 2] : [8, 'Jouw kaart voor de toekomst', HAAR.k3, 2],
    [10, 'Dit krijgt in 2027 jouw aandacht', HAAR.aandacht, 3],
    [11, 'Zo mag 2027 voelen', HAAR.stofzin || (st ? st.naam : ''), 2],
    [12, 'Hier ga jij naartoe', HAAR.droom, 2],
    [16, 'Dit zeg jij voortaan tegen jezelf', HAAR.om, 3],
    [23, 'Hier begin jij mee in januari', HAAR.stap, 4]];
}
/* De verdieping: haar antwoorden naast elkaar. ant: [dag, label, tekst]. ai = de persoonlijke tekst (in de preview uitgeschreven bij de voorbeeldantwoorden),
   vast = dezelfde bladzijde in een vaste versie, voor als er geen persoonlijke tekst is. zo = hoe ze het inzet. */
function VERDIEPING() {
  const w = HAAR.waarden.slice(0, 3).map(laagje), reis = HAAR.woord || HAAR.k3, K = KOMPAS(), voorbeeld = !window.DAG24 && (lang || !Object.keys(EIGEN).some(k => { const v = VRAGEN.find(x => x[1] === k); return v && String(EIGEN[k]).trim() !== String(v[3]).trim(); }));
  const P = [
    { t: 'Wat jij meeneemt naar 2027', n: 1, ant: [[3, 'Jouw vlaggen van 2026', HAAR.berg.join('\n'), 'lijst'], [7, 'Hier sta jij voor', rijtje(HAAR.waarden.slice(0, 3).map((x, i) => i ? laagje(x) : x))]],
      ai: ['Je verhuisde, je vroeg om hulp en je zei nee tegen dat project. Dat zijn geen kleine dingen voor één jaar.', 'Kijk eens wat er bovenaan je waarden staat: gezondheid, vrijheid en liefde. Je wandelde elke week. Je nee gaf je lucht. En toen je om hulp vroeg, liet je iemand dichtbij komen. Je leefde er dit jaar dus al naar, ook in de weken waarin het niet zo voelde.'],
      vast: !w.length ? ['Lees je vlaggen nog eens terug en zoek die ene waar je het meest trots op bent.', 'Grote kans dat het iets was wat je echt ter harte ging.']
        : !HAAR.berg.length ? ['Dit zijn jouw eerste drie waarden: ' + rijtje(w) + '.', 'Toen dit jaar begon had je ze nog niet op een rijtje gezet. Ze deden al wel mee.']
        : ['Leg je vlaggen eens naast je eerste drie waarden: ' + rijtje(w) + '. Zoek de vlag waar je het meest trots op bent. Grote kans dat je er één van je waarden in terugziet.', 'Je had ze toen nog niet op een rijtje gezet. Ze deden al wel mee.'],
      zo: HAAR.berg.length ? 'Komt er in 2027 iets groots op je af, lees dan eerst je vlaggen terug. Je ziet wat je kunt als iets je ter harte gaat.' : 'Komt er in 2027 iets groots op je af, lees dan eerst je waarden terug. Je ziet meteen waar het jou om gaat.' },
    { t: 'Waar jij naartoe gaat', n: 2, ant: [[12, 'Jouw droom', HAAR.droom], [11, 'Zo mag 2027 voelen', K[4][2]], [8, HAAR.woord ? 'Jouw woord' : 'Jouw kaart voor de toekomst', reis]],
      ai: ['Dat huis met land eromheen kan nog even duren. Die ochtend buiten kan morgen al, bij het huis waar je nu woont.', 'Je schreef dat je wilt dat het vanzelf met je meebeweegt. Zo’n ochtend is daar een mooi begin van, want de rest van de dag loopt achter jou aan. En omdat je kaart vieren zegt: neem je lekkerste koffie mee naar buiten en trek die mooie jas aan.'],
      vast: HAAR.droom ? ['In bijna elke droom zit iets wat nog moet wachten, en iets wat nu al kan. Lees die van jou nog eens en zoek dat tweede stukje op.', 'Daar kun je deze week mee beginnen.' + (K[4][2] ? ' Je merkt vanzelf of het goed zit, want dan voelt het zoals jij 2027 graag wilt.' : '') + (reis ? ' En je woord reist met je mee: ' + laagje(reis) + '.' : '')]
        : K[4][2] ? ['Je weet al hoe je wilt dat 2027 voelt. Daar hoef je niet op te wachten, want dat gevoel mag vandaag al beginnen.'].concat(reis ? ['En je woord reist met je mee: ' + laagje(reis) + '.'] : [])
        : ['Dit woord reist in 2027 met je mee: ' + laagje(reis || '') + '.', 'Je koos het op gevoel, en daarom klopt het.'],
      zo: HAAR.droom ? 'Raak je in de loop van het jaar het gevoel kwijt, lees dan alleen je droom. Doe die dag het stukje dat al kan.' : 'Raak je in de loop van het jaar het gevoel kwijt, lees dit dan nog eens. Doe die dag iets wat erbij past.' },
    { t: 'Wat jou sterk maakt', n: 3, ant: [[16, 'Dit zeg jij voortaan tegen jezelf', HAAR.om], [10, 'Dit krijgt in 2027 jouw aandacht', HAAR.aandacht]],
      ai: ['Lees die zin nog eens, en dan hardop. Jij zorgt goed voor jezelf en de mensen om je heen krijgen daar iets van mee. Zo werkt het ook. Verander je iets bij jezelf, dan beweegt de rest met je mee.', 'Passie krijgt in 2027 meer ruimte, en bij jou heeft dat met de piano te maken. Met deze zin kun je gewoon gaan zitten spelen, ook als er nog was ligt. Ze krijgen er iemand voor terug die weer muziek maakt.'],
      vast: HAAR.om ? ['Lees die zin nog eens, en dan hardop. Hij is van jou, en hij wordt sterker elke keer dat je hem zegt.', HAAR.aandacht ? 'Je kunt hem overal gebruiken, en het meest bij ' + HAAR.aandacht.toLowerCase() + '. Daar wil je in 2027 iets zien veranderen. Verander je daar iets bij jezelf, dan beweegt de rest met je mee.' : 'Je kunt hem overal gebruiken. Verander je iets bij jezelf, dan beweegt de rest met je mee.']
        : ['Bij ' + HAAR.aandacht.toLowerCase() + ' wil je in 2027 iets zien veranderen. Verander je daar iets bij jezelf, dan beweegt de rest met je mee.'],
      zo: HAAR.om ? 'Hoor je in 2027 weer dat “ja, maar…”? Zeg dan in gedachten: “' + HAAR.om.replace(/[.!?…\s]+$/, '') + '”, zodat jij vol vertrouwen de volgende stap kunt zetten.' : 'Geef ' + HAAR.aandacht.toLowerCase() + ' in januari het eerste stukje van je dag, ook als het maar klein is.' },
    { t: 'Wat jij in beweging brengt', n: 4, ant: [[23, 'Hier begin jij mee in januari', HAAR.stap], [19, 'Jouw 2%', HAAR.twee], [18, 'Dit breng jij in beweging', HAAR.beweging]],
      ai: ['De piano laten stemmen. Het klinkt als een klusje voor een dinsdagmiddag. Maar toen je bij het vuur zat, kwam die piano vanzelf boven. Dus met dat ene telefoontje haal je iets terug wat bij jou hoort.', 'Op woensdag ligt je telefoon in de la, dan is er meteen tijd om te spelen. En die praktijk aan huis begint misschien wel daar: in een huis waar jij je eigen plek weer inneemt.'],
      vast: [HAAR.stap && HAAR.beweging ? 'Je stap ziet er misschien klein uit. Leg hem eens naast wat je in 2027 in beweging wilt brengen. Het één maakt ruimte voor het ander.' : HAAR.stap ? 'Je stap ziet er misschien klein uit. Toch maakt hij ruimte voor alles wat erna komt.' : 'Het begint klein, en precies daarom gaat het werken.'].concat(HAAR.twee ? ['En die 2% werkt ondertussen gewoon door, ook in de weken dat je er niet aan denkt.'] : []),
      zo: HAAR.stap ? 'Zet je stap in de eerste week van januari. Dan is het begin er al, voordat het jaar zich met je gaat bemoeien.' : 'Begin in de eerste week van januari. Dan is het begin er al, voordat het jaar zich met je gaat bemoeien.' }
  ];
  /* in de kalender: de persoonlijke tekst als die er is, en anders de vaste tekst. Een deel zonder antwoorden valt weg. */
  const echt = window.DAG24 && window.DAG24.tekst;
  P.forEach(p => { if (window.DAG24) p.ai = echt && echt[p.n]; p.eigen = window.DAG24 ? !!p.ai : voorbeeld; p.tekst = p.eigen ? p.ai : p.vast; p.ant = p.ant.filter(a => a[2]); });
  return P.filter(p => p.ant.length);
}
/* hoe ze het kompas vasthoudt, vanaf januari */
const INZETTEN = { t: 'Je kompas in 2027', tekst: [
  'Dit kompas is van jou. Elk woord erop komt van jezelf, uit een maand waarin je de tijd nam om stil te staan bij wat je wilt.',
  'Geef het een plek waar je het vaak tegenkomt. Naast de spiegel bijvoorbeeld, of aan de binnenkant van een kastdeur, waar alleen jij het ziet.',
  'In januari is alles nog vers. Laat je intentie dan het eerste zijn wat je ’s ochtends leest, nog voor de wereld iets van je wil. Na een tijdje ken je haar vanzelf uit je hoofd.',
  'Er komen dagen waarop je twijfelt, of waarop het jaar heel anders loopt dan je dacht. Ook dan staat hier nog steeds waar je voor staat en waar je naartoe gaat.'] };
/* elke foto vliegt in FOTO_REIS seconden langs; om de fotoGat seconden komt er een bij. Alles komt één keer voorbij */
const FOTO_REIS = 6, fotoGat = n => n > 1 ? Math.min(1.8, 16 / (n - 1)) : 1.8;
const fotoTijd = () => { const n = HAAR.fotos.length; return n ? Math.max(9, (n - 1) * fotoGat(n) + FOTO_REIS + 1.5) : 12; };
/* Het tweede moment van een scherm: alles wordt stil, het goud vormt een kring en daarin staat één zin. */
const OOGOPENER = {
  minuut: [() => 10.5 + (HAAR.klok ? 2 : 0) + (HAAR.perfect ? 6 : 0), () => 'Tijd staat niet vast. Je hebt het zelf gevoeld.'], berg: [0, () => 'Een jaar duurt zo lang als jij het je herinnert.'], fotos: [() => fotoTijd() - 2, () => 'Jij maakt het de moeite waard.'],
  waarden: [11, () => 'Je kernwaarden kiezen al je hele leven met je mee.'], kaarten: [14, () => (KAARTEN[HAAR.woord || HAAR.k3] || KAARTEN.Nu)[1].replace(/([^?.!])$/, '$1.')],
  wiel: [11.5, () => 'Het verschil zit niet in hoe hard je duwt. Het zit in je wiel.'], droom: [12.5, () => 'Je toekomst fluistert al.'],
  beweeg: [7, () => 'Wees die druppel in het water en laat de rimpeling doorwerken.'], twee: [13, () => 'Dat is 2%. En die werkt door.'],
  vuur: [12.5, () => 'In de stilte begint alles wat jij straks gaat leven.'], kaars: [8, () => '2027 is van jou. | Verras jezelf, | steun jezelf, | wijs jezelf de weg.'], stap: [10.5, () => 'Soms is de stap al het plan.']
};
