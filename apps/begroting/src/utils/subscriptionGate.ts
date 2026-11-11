// Houdt bij of iemand nog toegang heeft tot de Begrotingsplanner, gekoppeld
// aan de inschrijving in MailerLite. De tool blijft offline-first: we
// controleren alleen op momenten dat er toch al internet nodig is (bij het
// inladen van een bankbestand), en onthouden het antwoord voor 30 dagen.
// Kan de tool niet online checken binnen die 30 dagen, dan sluiten we
// iemand niet per ongeluk buiten op basis van een storing — pas als we
// expliciet "uitgeschreven" terugkrijgen, of de 30 dagen echt voorbij zijn
// zonder nieuwe geslaagde check, trekken we de toegang in.

import { getStoredOptIn } from "../components/OptInGate";

const VERIFY_KEY = "begrotingsapp_verify_v1";
const GRACE_PERIOD_MS = 30 * 24 * 60 * 60 * 1000; // 30 dagen

interface VerifyState {
  email: string;
  lastVerifiedAt: string; // ISO-tijdstip van de laatste geslaagde check
  status: "active" | "blocked";
}

function readVerifyState(): VerifyState | null {
  try {
    const raw = localStorage.getItem(VERIFY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as VerifyState;
  } catch {
    return null;
  }
}

function writeVerifyState(state: VerifyState) {
  try {
    localStorage.setItem(VERIFY_KEY, JSON.stringify(state));
  } catch {
    // opslag onbeschikbaar — dan kunnen we niets onthouden, geen harde blokkade
  }
}

// Zet de klok op "net bevestigd". Gebruik dit direct na het invullen van het
// aanmeldformulier, want dan is iemand per definitie net (opnieuw) ingeschreven.
export function markJustVerified(email: string) {
  writeVerifyState({ email, lastVerifiedAt: new Date().toISOString(), status: "active" });
}

// Mag deze persoon de tool op dit moment gebruiken, puur op basis van wat we
// al lokaal weten (geen netwerkaanroep, dus altijd meteen een antwoord)?
function isAccessAllowed(email: string | undefined): boolean {
  if (!email) return true;
  const state = readVerifyState();
  if (!state || state.email !== email) {
    // Nog nooit (op dit apparaat, voor dit adres) gecheckt: niet blokkeren.
    // De eerstvolgende bestandsimport legt de status alsnog vast.
    return true;
  }
  if (state.status === "blocked") return false;
  const age = Date.now() - new Date(state.lastVerifiedAt).getTime();
  return age < GRACE_PERIOD_MS;
}

// Combineert "heeft ooit het formulier ingevuld" met "is niet inmiddels
// geblokkeerd of te lang niet meer gecontroleerd". Dit is de check die de
// tool bij het openen gebruikt om te beslissen of iemand erin mag.
export function hasValidAccess(): boolean {
  const optin = getStoredOptIn();
  if (!optin) return false;
  return isAccessAllowed(optin.email);
}

// Vraagt op de achtergrond (zonder de gebruiker te laten wachten) bij
// MailerLite na of dit e-mailadres nog is ingeschreven, en legt het
// resultaat vast voor de eerstvolgende keer openen. Wordt aangeroepen op
// momenten dat er toch al internet nodig is, zoals bij het inladen van een
// nieuw bankbestand (dat moet immers eerst bij de bank gedownload worden).
export async function revalidateSubscription(email: string | undefined): Promise<void> {
  if (!email) return;
  try {
    const res = await fetch(`/api/begroting-check-subscriber?email=${encodeURIComponent(email)}`);
    if (!res.ok) return;
    const data = await res.json();
    if (!data?.checked) return; // kon niet gecontroleerd worden: laat de bestaande status staan
    writeVerifyState({
      email,
      lastVerifiedAt: new Date().toISOString(),
      status: data.allowed ? "active" : "blocked",
    });
  } catch {
    // geen internet, of MailerLite tijdelijk onbereikbaar: niets aanpassen,
    // de resterende dagen van de proefperiode blijven gewoon gelden
  }
}
