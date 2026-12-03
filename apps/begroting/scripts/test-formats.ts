import { readFileSync } from "fs";
import { detectFormat, groupIntoLines, parsePdfLines, parseBankFile, evaluateCheck } from "../src/utils/bankFormats";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

const dir = process.argv[2];
const show = (name: string, fmt: string, txs: any[], w: string[] = [], check?: any) => {
  console.log(`\n== ${name}  [${fmt}]  ${txs.length} transacties`);
  for (const t of txs) console.log(`  ${t.date}  ${t.type === "income" ? "+" : "-"}${t.amount.toFixed(2).padStart(9)}  ${t.description}${t.counterparty ? `  [${t.counterparty}]` : ""}${t.counterAccount ? `  {${t.counterAccount}}` : ""}`);
  w.forEach(x => console.log("  ! " + x));
  if (check) {
    const o = evaluateCheck(check, txs);
    const parts: string[] = [];
    if (o.count) parts.push(`aantal ${o.count.ok ? "ok" : "FOUT"} (${o.count.got}/${o.count.expected})`);
    if (o.totals) parts.push(`totalen ${o.totals.ok ? "ok" : "FOUT"}`);
    if (o.balance) parts.push(`saldo ${o.balance.ok ? "ok" : "FOUT"} (${o.balance.opening} -> ${o.balance.closing})`);
    console.log("  controle: " + (parts.join(", ") || "geen"));
  }
};
async function pdf(file: string) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(readFileSync(file)) }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const c = await (await doc.getPage(p)).getTextContent();
    pages.push((c.items as any[]).filter(i => typeof i.str === "string").map(i => ({ str: i.str, x: i.transform[4], y: i.transform[5], width: i.width })));
  }
  return parsePdfLines(groupIntoLines(pages));
}
(async () => {
  for (const f of process.argv.slice(3)) {
    const bytes = new Uint8Array(readFileSync(`${dir}/${f}`));
    const fmt = detectFormat(bytes, f);
    if (fmt === "pdf") { const r = await pdf(`${dir}/${f}`); show(f, fmt, r.transactions, r.warnings); }
    else {
      try { const r = await parseBankFile(bytes, f); show(f, fmt, r.transactions, r.warnings, r.check); }
      catch (e: any) { console.log(`\n== ${f} [${fmt}] -> geweigerd: ${e.message}`); }
    }
  }
})();
