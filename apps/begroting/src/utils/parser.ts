import { Transaction } from "../types";
import { normalizeIban, BankFileError } from "./bankFormats";

// Generate a random ID
function generateId() {
  return Math.random().toString(36).substring(2, 11);
}

// Clean and parse monetary amount from string (e.g. "1.250,50" or "-15,40" or "400.00")
function cleanAmount(val: string): number {
  if (!val) return 0;
  // Replace comma decimal with dot if there's a comma
  let clean = val.trim();
  // If there's a comma and a dot, e.g. "1.250,50", remove dot and replace comma with dot
  if (clean.includes(",") && clean.includes(".")) {
    if (clean.indexOf(".") < clean.indexOf(",")) {
      // Dutch/European format: "1.250,50" -> "1250.50"
      clean = clean.replace(/\./g, "").replace(",", ".");
    } else {
      // US format: "1,250.50" -> "1250.50"
      clean = clean.replace(/,/g, "");
    }
  } else if (clean.includes(",")) {
    // Single separator comma, e.g. "24,50" -> "24.50" or "1250,00" -> "1250.00"
    // Unless it's thousands separator like "1,250" with no dot - but usually bank exports use comma for decimals in NL
    clean = clean.replace(",", ".");
  }
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : Math.abs(parsed);
}

// ---------------------------------------------------------------------------
// CSV: kolommen herkennen (Nederlandse én Belgische banken, NL/FR/EN kolomnamen)
// ---------------------------------------------------------------------------

/** Kolomnaam gelijktrekken: kleine letters, geen accenten/aanhalingstekens, geen ":" of "." aan het eind. */
function normHeader(h: string): string {
  return (h || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/["']/g, "")
    .replace(/[\s:.]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function detectDelimiter(line: string): string {
  const count = (d: string) => {
    let n = 0, q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === d && !q) n++;
    }
    return n;
  };
  const options = [";", "\t", ","].map(d => ({ d, n: count(d) }));
  options.sort((a, b) => b.n - a.n);
  return options[0].n > 0 ? options[0].d : "";
}

function splitLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

const SYN = {
  date: ["boekingsdatum", "boekdatum", "datum", "uitvoeringsdatum", "verrichtingsdatum", "datum verrichting", "transactiedatum",
    "date", "date comptable", "date de comptabilisation", "date dexecution", "date doperation", "date de loperation",
    "booking date", "execution date", "transaction date",
    // pas als laatste keus: valutadatum
    "valutadatum", "rentedatum", "date valeur", "value date"],
  amount: ["bedrag", "bedrag (eur)", "bedrag v/d verrichting", "bedrag van de verrichting", "bedrag verrichting", "transactiebedrag",
    "montant", "montant (eur)", "montant de loperation", "amount", "amount (eur)"],
  credit: ["credit", "bij", "ontvangsten", "inkomend", "credit amount"],
  debit: ["debet", "debit", "af", "uitgaven", "uitgaand", "debit amount"],
  direction: ["af bij", "af/bij", "debet/credit", "credit/debet", "debit/credit", "d/c", "c/d", "sens"],
  name: ["naam tegenpartij", "naam van de tegenpartij", "naam v/d tegenpartij", "naam tegenpartij bevat", "tegenpartij naam",
    "naam begunstigde", "nom contrepartie", "nom de la contrepartie", "nom du beneficiaire", "counterparty name"],
  counterAccount: ["rekeningnummer tegenpartij", "rekening tegenpartij", "tegenrekening", "tegenrekening iban/bban", "tegenrekening iban",
    "tegenpartij rekeningnummer", "rekening van de tegenpartij", "rekening v/d tegenpartij", "iban tegenpartij",
    "numero de compte contrepartie", "compte contrepartie", "compte de la contrepartie", "counterparty account",
    // kan een naam óf een rekeningnummer bevatten; per regel bekeken
    "tegenpartij", "contrepartie", "counterparty"],
  own: ["iban/bban", "rekeningnummer", "rekening", "nr v/d rekening", "nummer van de rekening", "iban", "numero de compte", "compte", "account", "account number"],
  desc: ["omschrijving", "mededeling", "mededelingen", "vrije mededeling", "gestructureerde mededeling", "bericht", "beschrijving",
    "details", "detail", "detail van de omzet", "transactie", "type verrichting", "communication", "communication libre",
    "communication structuree", "description", "libelle", "details de loperation", "type de transaction", "transaction type"],
  balance: ["saldo", "saldo na trn", "saldo na verrichting", "solde", "balance"],
  status: ["status", "statut"],
};

export interface CsvColumns {
  date: number; amount: number; credit: number; debit: number; direction: number;
  name: number; counterAccount: number; own: number; balance: number; status: number;
  desc: number[];
}

function mapColumns(headers: string[]): CsvColumns {
  const find = (names: string[], exclude: number[] = []) => {
    for (const n of names) {
      const idx = headers.findIndex((h, i) => h === n && !exclude.includes(i));
      if (idx !== -1) return idx;
    }
    return -1;
  };
  const date = find(SYN.date);
  let amount = find(SYN.amount);
  if (amount === -1) {
    amount = headers.findIndex(h => /^(bedrag|montant|amount)\b/.test(h) && !/vanaf|tot|min|max|a partir|jusqu/.test(h));
  }
  const credit = find(SYN.credit);
  const debit = find(SYN.debit);
  const direction = find(SYN.direction);
  const name = find(SYN.name);
  const counterAccount = find(SYN.counterAccount, [name]);
  const own = find(SYN.own, [counterAccount]);
  const balance = find(SYN.balance);
  const status = find(SYN.status);
  const used = [date, amount, credit, debit, direction, name, counterAccount, own, balance, status];
  const desc = headers
    .map((h, i) => (!used.includes(i) && (SYN.desc.includes(h) || /^(omschrijving|mededeling|communication|description)\b/.test(h)) ? i : -1))
    .filter(i => i !== -1);
  return { date, amount, credit, debit, direction, name, counterAccount, own, balance, status, desc };
}

export interface CsvLayout {
  headerIndex: number;
  delimiter: string;
  headers: string[];
  cols: CsvColumns;
}

/**
 * Zoekt de regel met kolomnamen. Sommige banken (o.a. Belfius) zetten eerst een paar
 * regels met zoekcriteria boven de echte kolomnamen.
 */
export function locateCsvHeader(lines: string[]): CsvLayout | null {
  for (let i = 0; i < Math.min(lines.length, 30); i++) {
    const delimiter = detectDelimiter(lines[i]);
    if (!delimiter) continue;
    const headers = splitLine(lines[i], delimiter).map(normHeader);
    if (headers.length < 3) continue;
    const cols = mapColumns(headers);
    if (cols.date !== -1 && (cols.amount !== -1 || (cols.credit !== -1 && cols.debit !== -1))) {
      return { headerIndex: i, delimiter, headers, cols };
    }
  }
  return null;
}

/** Bedrag met teken: "-1.250,50", "1 250,50-", "+12,00", "€ 12,50". */
function signedAmount(val: string): number {
  let v = (val || "").replace(/[\s  ]/g, "").replace(/eur|€/gi, "");
  if (!v) return 0;
  let neg = false;
  if (v.startsWith("-")) { neg = true; v = v.slice(1); }
  else if (v.endsWith("-")) { neg = true; v = v.slice(0, -1); }
  else if (/^\(.*\)$/.test(v)) { neg = true; v = v.slice(1, -1); }
  v = v.replace(/^\+/, "");
  const n = cleanAmount(v);
  return neg ? -n : n;
}

function isRejected(status: string): boolean {
  return /geweigerd|geannuleerd|refus|annul|rejected|cancel/i.test(status || "");
}

/** Bedrag met teken voor één regel, volgens de gevonden kolommen. */
function rowAmount(cols: CsvColumns, row: string[]): number {
  if (cols.amount !== -1 && (row[cols.amount] || "").trim()) {
    const raw = row[cols.amount];
    let amt = signedAmount(raw);
    if (cols.direction !== -1) {
      const d = normHeader(row[cols.direction] || "");
      if (/^(af|d|debet|debit|-)$/.test(d)) amt = -Math.abs(amt);
      else if (/^(bij|c|credit|\+)$/.test(d)) amt = Math.abs(amt);
    }
    return amt;
  }
  const c = cols.credit !== -1 ? Math.abs(signedAmount(row[cols.credit])) : 0;
  const d = cols.debit !== -1 ? Math.abs(signedAmount(row[cols.debit])) : 0;
  if (c > 0) return c;
  if (d > 0) return -d;
  return 0;
}

/**
 * Kolomnamen voor in een foutmelding, zodat die veilig doorgestuurd kan worden.
 * Alleen de eerste regel, en we stoppen zodra een cel op een waarde lijkt
 * (rekeningnummer, datum, bedrag). Cijfers worden #.
 */
function safeHeaderList(line: string): string {
  const delimiter = detectDelimiter(line) || ",";
  const out: string[] = [];
  for (const raw of splitLine(line, delimiter)) {
    const h = raw.replace(/["']/g, "").trim();
    if (/\d{3,}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|[A-Z]{2}\d{2}/.test(h)) break;
    if (h) out.push(h.replace(/\d+/g, "#").slice(0, 40));
    if (out.length >= 30) break;
  }
  return out.join(" | ") || "(geen kolomnamen gevonden)";
}

function unknownColumnsError(lines: string[]): Error {
  return new BankFileError(
    `De kolommen in dit CSV-bestand werden niet herkend. De app zag deze kolomnamen: ${safeHeaderList(lines[0] || "")}. ` +
    `Stuur deze melding gerust door aan Kirsten: er staan alleen kolomnamen in, geen bedragen of namen, en daarmee kan de app worden aangepast.`
  );
}

// Parse custom formats or CSV lines
export function parseBankStatementCSV(content: string, filename: string): Transaction[] {
  const lines = content.split(/\r\n|\r|\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  const layout = locateCsvHeader(lines);
  if (!layout) {
    // Geen kolommen gevonden. Is het wel een tabel (met scheidingstekens)? Dan eerlijk melden
    // in plaats van te gokken; anders proberen we het als losse geplakte tekst.
    if (detectDelimiter(lines[0])) throw unknownColumnsError(lines);
    return parseRawUnstructuredText(content);
  }

  const { headerIndex, delimiter, headers, cols } = layout;
  const transactions: Transaction[] = [];

  // Bekende Nederlandse exports houden hun eigen, geteste verwerking
  // 1. ING: "Datum","Naam / Omschrijving","Rekening","Tegenrekening","Code","Af Bij","Bedrag (EUR)","MutatieSoort","Mededelingen"
  const isING = headers.includes("af bij") && headers.includes("naam / omschrijving") &&
    (headers.includes("bedrag (eur)") || headers.includes("bedrag"));
  // 2. Rabobank: "IBAN/BBAN","Munt","Datum","Rentedatum","Bedrag","Tegenrekening","Naam tegenpartij","Code","Omschrijving"
  // Nieuwere Rabobank-exports gebruiken "Omschrijving-1", "Omschrijving-2", "Omschrijving-3"
  const isRabo = headers.includes("iban/bban") && headers.includes("naam tegenpartij") && headers.includes("bedrag") &&
    (headers.includes("omschrijving") || headers.includes("omschrijving-1"));
  // 3. ABN AMRO: "rekeningnummer", "munt", "transactiedatum", "rentebedrag", "beginsaldo", "eindsaldo", "boekdatum", "bedrag", "omschrijving"
  const isABN = headers.includes("transactiedatum") && headers.includes("beginsaldo") && headers.includes("bedrag") && headers.includes("omschrijving");

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const cols2 = splitLine(lines[i], delimiter).map(c => c.replace(/["']/g, ""));
    if (cols2.length < 3) continue;

    try {
      let date = "";
      let description = "";
      let amount = 0;
      let type: "income" | "expense" = "expense";
      let counterparty = "";
      const colOf = (...names: string[]) => {
        for (const n of names) {
          const idx = headers.indexOf(n);
          if (idx !== -1) return cols2[idx] || "";
        }
        return "";
      };
      let ownAccount = normalizeIban(colOf("iban/bban", "rekening", "rekeningnummer", "iban"));
      let counterAccount = normalizeIban(colOf("tegenrekening iban/bban", "tegenrekening", "tegenrekening iban", "tegenrekeningnummer"));

      if (isING) {
        const dateIdx = headers.indexOf("datum");
        const nameIdx = headers.indexOf("naam / omschrijving");
        const afBijIdx = headers.indexOf("af bij");
        const amountIdx = headers.indexOf("bedrag (eur)") !== -1 ? headers.indexOf("bedrag (eur)") : headers.indexOf("bedrag");
        const descIdx = headers.indexOf("mededelingen");

        date = cols2[dateIdx] || "";
        const name = cols2[nameIdx] || "";
        counterparty = name.trim();
        const memo = cols2[descIdx] || "";
        description = name + (memo ? ` - ${memo}` : "");
        amount = cleanAmount(cols2[amountIdx]);

        const direction = (cols2[afBijIdx] || "").toLowerCase();
        type = direction === "bij" || direction === "b" || direction === "credit" ? "income" : "expense";
      }
      else if (isRabo) {
        const dateIdx = headers.indexOf("datum");
        const nameIdx = headers.indexOf("naam tegenpartij");
        const amountIdx = headers.indexOf("bedrag");
        const descIdxs = headers
          .map((h, idx) => (h === "omschrijving" || /^omschrijving-\d$/.test(h) ? idx : -1))
          .filter(idx => idx !== -1);

        date = cols2[dateIdx] || "";
        const name = cols2[nameIdx] || "";
        counterparty = name.trim();
        const memo = descIdxs.map(idx => cols2[idx] || "").filter(Boolean).join(" ");
        description = name + (memo ? ` - ${memo}` : "");

        const rawAmountStr = cols2[amountIdx] || "0";
        amount = cleanAmount(rawAmountStr);
        type = rawAmountStr.startsWith("-") ? "expense" : "income";
      }
      else if (isABN) {
        const dateIdx = headers.indexOf("transactiedatum");
        const amountIdx = headers.indexOf("bedrag");
        const descIdx = headers.indexOf("omschrijving");

        date = cols2[dateIdx] || "";
        description = cols2[descIdx] || "";
        const rawAmountStr = cols2[amountIdx] || "0";
        amount = cleanAmount(rawAmountStr);
        type = rawAmountStr.startsWith("-") ? "expense" : "income";
      }
      else {
        // Alle andere banken (o.a. KBC, Belfius, BNP Paribas Fortis, ING België, Argenta):
        // kolommen op naam herkend, in het Nederlands, Frans of Engels.
        if (cols.status !== -1 && isRejected(cols2[cols.status])) continue;
        const signed = rowAmount(cols, cols2);
        amount = Math.abs(signed);
        type = signed < 0 ? "expense" : "income";
        date = cols2[cols.date] || "";

        let name = cols.name !== -1 ? (cols2[cols.name] || "").trim() : "";
        const counterRaw = cols.counterAccount !== -1 ? (cols2[cols.counterAccount] || "").trim() : "";
        const counterIban = normalizeIban(counterRaw);
        if (counterIban) counterAccount = counterIban;
        else if (counterRaw && !name && /[a-z]/i.test(counterRaw)) name = counterRaw; // kolom "Tegenpartij" met een naam
        if (cols.own !== -1) ownAccount = normalizeIban(cols2[cols.own]) || ownAccount;

        counterparty = name;
        const memoParts: string[] = [];
        for (const idx of cols.desc) {
          const v = (cols2[idx] || "").replace(/\s+/g, " ").trim();
          if (v && v !== name && !memoParts.includes(v)) memoParts.push(v);
        }
        const memo = memoParts.join(" ");
        description = name ? name + (memo ? ` - ${memo}` : "") : memo || "Banktransactie";
      }

      date = standardizeDate(date);

      if (description.trim() && amount > 0) {
        transactions.push({
          ...(ownAccount ? { ownAccount } : {}),
          ...(counterAccount && counterAccount !== ownAccount ? { counterAccount } : {}),
          ...(counterparty ? { counterparty: counterparty.substring(0, 80) } : {}),
          id: generateId(),
          date,
          description: description.substring(0, 200),
          amount,
          type,
          category: "Niet gecategoriseerd"
        });
      }
    } catch (err) {
      console.warn("Fout bij parsen van CSV regel:", lines[i], err);
    }
  }

  if (transactions.length === 0) throw unknownColumnsError(lines);
  return transactions;
}

/**
 * Controlegegevens uit een CSV: aantal regels en (als er een saldokolom is, zoals
 * "Saldo na trn" bij Rabobank) begin- en eindsaldo. De volgorde (oud→nieuw of
 * nieuw→oud) wordt bepaald door te kijken welke kant de saldo's sluitend maakt.
 */
export function csvCheck(content: string): import("./bankFormats").StatementCheck {
  const lines = content.split(/\r\n|\r|\n/).map(l => l.trim()).filter(Boolean);
  const layout = locateCsvHeader(lines);
  if (!layout) return {};
  const { headerIndex, delimiter, cols } = layout;
  const rows = lines
    .slice(headerIndex + 1)
    .map(l => splitLine(l, delimiter).map(c => c.replace(/["']/g, "")))
    .filter(c => c.length >= 3)
    .filter(c => cols.status === -1 || !isRejected(c[cols.status]));
  const data = rows.map(c => ({ amt: rowAmount(cols, c), saldo: cols.balance !== -1 ? signedAmount(c[cols.balance]) : 0 }))
    .filter(d => d.amt !== 0);
  const check: import("./bankFormats").StatementCheck = { rawCount: data.length };
  if (cols.balance === -1 || data.length < 2) return check;
  if (data.every(d => d.saldo === 0)) return check; // saldokolom niet gevuld

  const near = (a: number, b: number) => Math.abs(a - b) < 0.015;
  let ascBad = 0, descBad = 0;
  for (let i = 1; i < data.length; i++) {
    if (!near(data[i - 1].saldo + data[i].amt, data[i].saldo)) ascBad++;
    if (!near(data[i].saldo + data[i - 1].amt, data[i - 1].saldo)) descBad++;
  }
  const n = data.length - 1;
  // Loopt de saldokolom niet mee met de boekingen (bv. overal hetzelfde actuele saldo)?
  // Dan is hij niet bruikbaar als controle en laten we hem weg.
  if (Math.min(ascBad, descBad) > n / 2) return check;
  if (ascBad <= descBad) {
    check.opening = Math.round((data[0].saldo - data[0].amt) * 100) / 100;
    check.closing = data[n].saldo;
  } else {
    check.opening = Math.round((data[n].saldo - data[n].amt) * 100) / 100;
    check.closing = data[0].saldo;
  }
  return check;
}

// Intelligent fallback parser for unstructured text (like a copy-pasted bank list or bank overview)
export function parseRawUnstructuredText(content: string): Transaction[] {
  const lines = content.split(/\r\n|\r|\n/).map(line => line.trim()).filter(Boolean);
  const transactions: Transaction[] = [];

  // Dutch date formats regex: e.g. "10-02-2025", "10/02/2025", "10 feb 2025", "2025-02-10"
  const dateRegex = /(\b\d{1,2}[-/\s](?:\d{1,2}|jan|feb|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec)[-/\s]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b)/i;
  
  // Money regex: match positive/negative numbers with commas/dots like -15,50, € 1.250,00, 45.00
  const moneyRegex = /(?:[€$]\s*)?(-?\b\d{1,3}(?:\.\d{3})*(?:,\d{2})\b|-?\b\d+(?:[.,]\d{2})?\b)/;

  for (const line of lines) {
    // Skip header lines
    if (line.toLowerCase().includes("datum") && line.toLowerCase().includes("bedrag")) continue;

    const dateMatch = line.match(dateRegex);
    if (!dateMatch) continue;

    const remainingText = line.replace(dateMatch[0], "");
    const moneyMatch = remainingText.match(moneyRegex);
    if (!moneyMatch) continue;

    const dateStr = standardizeDate(dateMatch[0]);
    const amountStr = moneyMatch[1];
    const amount = cleanAmount(amountStr);
    
    // Determine type based on +/- signs or keyword
    let type: "income" | "expense" = "expense";
    if (amountStr.startsWith("+") || line.toLowerCase().includes(" bij ") || line.toLowerCase().includes("bijschrijving") || line.toLowerCase().includes("ontvangen")) {
      type = "income";
    } else if (amountStr.startsWith("-") || line.toLowerCase().includes(" af ") || line.toLowerCase().includes("afschrijving") || line.toLowerCase().includes("betaald")) {
      type = "expense";
    } else {
      // Guess based on description keywords
      const lowerLine = line.toLowerCase();
      const incomeKeywords = ["omzet", "factuur", "invoice", "payment from", "betaling van", "teruggaaf", "salaris", "storting"];
      if (incomeKeywords.some(kw => lowerLine.includes(kw))) {
        type = "income";
      }
    }

    // The description is the text with date and money removed
    let description = remainingText.replace(moneyMatch[0], "").replace(/[€\s\-\+;,]+/g, " ").trim();
    if (!description) {
      description = "Banktransactie";
    }

    if (amount > 0) {
      transactions.push({
        id: generateId(),
        date: dateStr,
        description: description,
        amount,
        type,
        category: "Niet gecategoriseerd"
      });
    }
  }

  return transactions;
}

// Convert arbitrary dates into standard Dutch string format YYYY-MM-DD
function standardizeDate(rawDate: string): string {
  let dateStr = rawDate.trim().replace(/["']/g, "");
  if (!dateStr) return new Date().toISOString().split("T")[0];

  // ING: YYYYMMDD
  if (/^\d{8}$/.test(dateStr)) {
    return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
  }

  // If already in YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }

  // Handle DD-MM-YYYY or DD/MM/YYYY
  const parts = dateStr.split(/[-/.]/);
  if (parts.length === 3) {
    // Check if YYYY is first or last
    if (parts[0].length === 4) {
      // YYYY-MM-DD
      return `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
    } else if (parts[2].length === 4) {
      // DD-MM-YYYY -> YYYY-MM-DD
      return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
    } else if (parts[2].length === 2) {
      // DD-MM-YY -> YYYY-MM-DD (assuming 20xx)
      return `20${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
    }
  }

  // Dutch text months support: "15 feb 2025" or "10 februari 2025"
  const months: Record<string, string> = {
    jan: "01", janari: "01",
    feb: "02", februari: "02",
    mrt: "03", maart: "03",
    apr: "04", april: "04",
    mei: "05",
    jun: "06", juni: "06",
    jul: "07", juli: "07",
    aug: "08", augustus: "08",
    sep: "09", september: "09",
    okt: "10", oktober: "10",
    nov: "11", november: "11",
    dec: "12", december: "12"
  };

  const textParts = dateStr.toLowerCase().split(/[\s,]+/);
  if (textParts.length === 3) {
    const day = textParts[0].padStart(2, "0");
    const monthWord = textParts[1].substring(0, 3);
    const month = months[monthWord] || "01";
    let year = textParts[2];
    if (year.length === 2) year = `20${year}`;
    if (/^\d{2}$/.test(day) && /^\d{4}$/.test(year)) {
      return `${year}-${month}-${day}`;
    }
  }

  // Fallback to standard JS parse
  try {
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split("T")[0];
    }
  } catch (e) {}

  return new Date().toISOString().split("T")[0];
}
