import { Transaction } from "../types";
import type { StatementCheck } from "./bankFormats";

/**
 * CODA: het Belgische "gecodeerd dagafschrift" (Febelfin-standaard).
 * Elke regel is 128 tekens breed; het eerste cijfer zegt wat voor regel het is:
 *   0 = begin, 1 = oud saldo, 2.1/2.2/2.3 = beweging, 3.x = extra informatie,
 *   4 = vrije mededeling, 8 = nieuw saldo, 9 = slot (met totalen).
 * Posities hieronder zijn 1-based zoals in de standaard; slice() is 0-based.
 */

const f = (line: string, from: number, to: number) => line.slice(from - 1, to);

/** True als dit eruitziet als een CODA-bestand. */
export function looksLikeCoda(text: string): boolean {
  const lines = codaLines(text).slice(0, 12);
  if (lines.length < 3) return false;
  if (!/^0{5}\d{6}/.test(lines[0])) return false;
  return lines.some(l => l.startsWith("1")) && lines.slice(1).every(l => /^[0-9]/.test(l));
}

/** Regels van 128 tekens; ook bestanden zonder regeleinden worden opgeknipt. */
function codaLines(text: string): string[] {
  const clean = text.replace(/^﻿/, "");
  let lines = clean.split(/\r\n|\r|\n/).filter(l => l.trim().length > 0);
  if (lines.length === 1 && lines[0].length > 128 && lines[0].length % 128 === 0) {
    lines = lines[0].match(/.{128}/g) || [];
  }
  return lines.map(l => l.padEnd(128, " "));
}

/** 15 cijfers: 12 voor de komma en 3 erachter. */
function codaAmount(digits: string): number {
  const n = parseInt(digits.replace(/\D/g, "") || "0", 10);
  return Math.round((n / 1000) * 100) / 100;
}

/** DDMMYY -> YYYY-MM-DD, of "" als de datum leeg/onbekend is. */
function codaDate(ddmmyy: string): string {
  if (!/^\d{6}$/.test(ddmmyy) || ddmmyy === "000000") return "";
  const dd = ddmmyy.slice(0, 2), mm = ddmmyy.slice(2, 4), yy = ddmmyy.slice(4, 6);
  return `20${yy}-${mm}-${dd}`;
}

/** Mededeling uit een veld; gestructureerde mededelingen (code 101/102) worden +++123/4567/89012+++. */
function communication(structured: boolean, zone: string): string {
  if (!structured) return zone.trim();
  const code = zone.slice(0, 3);
  const rest = zone.slice(3);
  if (code === "101" || code === "102") {
    const d = rest.replace(/\D/g, "").slice(0, 12);
    if (d.length === 12) return `+++${d.slice(0, 3)}/${d.slice(3, 7)}/${d.slice(7)}+++`;
  }
  return rest.replace(/\s+/g, " ").trim();
}

function ibanFrom(zone: string): string {
  const compact = zone.toUpperCase().replace(/\s+/g, "");
  const m = compact.match(/[A-Z]{2}\d{2}[A-Z0-9]{8,30}/);
  return m ? m[0] : compact.replace(/[A-Z]{3}$/, "");
}

interface Movement {
  key: string; // volgnummer + detailnummer
  date: string;
  valueDate: string;
  amount: number;
  debit: boolean;
  txType: string; // eerste cijfer van de transactiecode
  detail: string;
  texts: string[];
  name: string;
  counterAccount: string;
  ownAccount: string;
  children: Movement[]; // uitsplitsingen (detailnummer > 0000) bij deze hoofdregel
}

function readMovements(text: string): { movements: Movement[]; check: StatementCheck } {
  const lines = codaLines(text);
  const movements: Movement[] = [];
  const bySeq = new Map<string, Movement>(); // volgnummer -> hoofdbeweging (detail 0000)
  const byKey = new Map<string, Movement>(); // volgnummer/detailnummer -> beweging
  let current: Movement | null = null;
  let ownAccount = "";
  let lastSeq = "";

  const accounts = new Set<string>();
  let opening: number | undefined;
  let closing: number | undefined;
  let totalIn = 0, totalOut = 0, haveTrailer = false;

  for (const line of lines) {
    const rec = line[0];
    if (rec === "1") {
      ownAccount = ibanFrom(f(line, 6, 42));
      bySeq.clear(); // volgnummers beginnen per afschrift opnieuw
      byKey.clear();
      accounts.add(ownAccount);
      const bal = codaAmount(f(line, 44, 58)) * (f(line, 43, 43) === "1" ? -1 : 1);
      if (opening === undefined) opening = bal;
    } else if (rec === "2") {
      const art = line[1];
      const seq = f(line, 3, 6);
      const detail = f(line, 7, 10);
      const key = seq + "/" + detail;
      if (art === "1") {
        const structured = f(line, 62, 62) === "1";
        current = {
          key,
          date: codaDate(f(line, 116, 121)) || codaDate(f(line, 48, 53)),
          valueDate: codaDate(f(line, 48, 53)),
          amount: codaAmount(f(line, 33, 47)),
          debit: f(line, 32, 32) === "1",
          txType: f(line, 54, 54),
          detail,
          texts: [communication(structured, f(line, 63, 115))].filter(Boolean),
          name: "",
          counterAccount: "",
          ownAccount,
          children: [],
        };
        movements.push(current);
        byKey.set(key, current);
        const parent = bySeq.get(seq);
        if (detail !== "0000" && parent) parent.children.push(current);
        if (detail === "0000" || !parent) bySeq.set(seq, current);
        lastSeq = seq;
      } else if (current && current.key === key) {
        if (art === "2") {
          const more = f(line, 11, 63).trim();
          if (more) current.texts.push(more);
        } else if (art === "3") {
          current.counterAccount = ibanFrom(f(line, 11, 47));
          current.name = f(line, 48, 82).replace(/\s+/g, " ").trim();
          const more = f(line, 83, 125).trim();
          if (more) current.texts.push(more);
        }
      }
    } else if (rec === "3") {
      // Extra informatie bij de beweging met hetzelfde volgnummer
      const seq = f(line, 3, 6);
      const target = byKey.get(seq + "/" + f(line, 7, 10)) || bySeq.get(seq) || (seq === lastSeq ? current : null);
      if (!target) continue;
      const art = line[1];
      let more = "";
      if (art === "1") more = communication(f(line, 40, 40) === "1", f(line, 41, 113));
      else if (art === "2") more = f(line, 11, 115).trim();
      else if (art === "3") more = f(line, 11, 100).trim();
      if (more && !target.texts.includes(more)) target.texts.push(more);
    } else if (rec === "8") {
      closing = codaAmount(f(line, 43, 57)) * (f(line, 42, 42) === "1" ? -1 : 1);
    } else if (rec === "9") {
      haveTrailer = true;
      totalOut += codaAmount(f(line, 23, 37));
      totalIn += codaAmount(f(line, 38, 52));
    }
  }

  const check: StatementCheck = {};
  if (haveTrailer) {
    check.totalIn = Math.round(totalIn * 100) / 100;
    check.totalOut = Math.round(totalOut * 100) / 100;
  }
  // Saldo-controle alleen als het bestand over één rekening gaat
  if (accounts.size === 1 && opening !== undefined && closing !== undefined) {
    check.opening = Math.round(opening * 100) / 100;
    check.closing = Math.round(closing * 100) / 100;
  }
  return { movements, check };
}

/**
 * Welke bewegingen tellen we? Alleen de hoofdregels (detailnummer 0000).
 * Regels met een detailnummer > 0000 en transactietypes 5, 6, 7, 8, 9 zijn
 * uitsplitsingen van een totaal; die zouden anders dubbel tellen.
 */
function counted(m: Movement): boolean {
  return m.detail === "0000" && !["5", "6", "7", "8", "9"].includes(m.txType) && m.amount > 0;
}

export function codaCheck(text: string): StatementCheck {
  const { movements, check } = readMovements(text);
  return { ...check, rawCount: movements.filter(counted).length };
}

export function parseCoda(
  text: string,
  makeTx: (
    date: string,
    description: string,
    amount: number,
    type: "income" | "expense",
    accounts?: { own?: string; counter?: string; name?: string }
  ) => Transaction
): Transaction[] {
  const { movements } = readMovements(text);
  return movements.filter(counted).map(m => {
    // Uitsplitsingen bij dit totaal leveren soms de naam/rekening van de tegenpartij
    const extra = m.children;
    // Alleen overnemen als alle uitsplitsingen dezelfde tegenpartij hebben (anders is het een verzameltotaal)
    const names = [...new Set(extra.map(o => o.name).filter(Boolean))];
    const accs = [...new Set(extra.map(o => o.counterAccount).filter(Boolean))];
    const name = m.name || (names.length === 1 ? names[0] : "");
    const counter = m.counterAccount || (accs.length === 1 ? accs[0] : "");
    const memo = m.texts.join(" ").replace(/\s+/g, " ").trim();
    const description = name ? (memo ? `${name} - ${memo}` : name) : memo || "Banktransactie";
    return makeTx(m.date || m.valueDate, description, m.amount, m.debit ? "expense" : "income", {
      own: m.ownAccount,
      counter,
      name,
    });
  });
}
