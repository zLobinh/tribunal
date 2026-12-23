// Tribunal: as falas escritas (Alegação, Retruca, Truque, testemunha) esperam o mestre.
// A fila vive só no navegador do mestre: ele lê com calma, mostra pra mesa quando quiser e tira quando quiser.
// O localStorage é o mesmo pro fundo e pro painel, então os dois enxergam a mesma fila.
import { AVISO } from "./comum.js?v=20";

const CHAVE = "futuropoke.tribunal/falas";
export const SINAL_FALAS = "futuropoke.tribunal/falas-mudou";
const vazio = () => ({ modo: "eu", ritmo: 1, fila: [], noAr: null, ultima: null });
let mem = null; // se o navegador não deixar guardar, vale a memória
export function lerFalas() {
  if (mem) return mem;
  try { return { ...vazio(), ...JSON.parse(localStorage.getItem(CHAVE) ?? "{}") }; } catch { return (mem = vazio()); }
}
async function salvar(OBR, s) {
  if (mem) mem = s; else try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch { mem = s; }
  await OBR.broadcast.sendMessage(SINAL_FALAS, {}, { destination: "LOCAL" });
}
const mandar = (OBR, d) => OBR.broadcast.sendMessage(AVISO, d, { destination: "ALL" });
const tira = (OBR) => mandar(OBR, { txt: "", cena: { t: "tira" } });

// uma fala nova: no modo automático vai direto; no outro, entra na fila do mestre
export async function chegou(OBR, d) {
  const s = lerFalas();
  if (s.modo === "auto") { s.ultima = d; await salvar(OBR, s); return mandar(OBR, { ...d, cena: { ...d.cena, ritmo: s.ritmo } }); }
  s.fila.push(d); await salvar(OBR, s);
}
export async function mexer(OBR, o, valor) {
  const s = lerFalas(), mostra = (d) => { s.noAr = s.ultima = d; return mandar(OBR, { ...d, cena: { ...d.cena, fica: true } }); };
  if (o === "mostrar") { const d = s.fila.shift(); if (!d) return; await mostra(d); }
  else if (o === "repetir") { if (!s.ultima) return; await mostra(s.ultima); }
  else if (o === "tirar") { s.noAr = null; await tira(OBR); }
  else if (o === "pular") s.fila.shift();
  else if (o === "limpar") { if (!s.fila.length && !s.noAr && !s.ultima) return; if (s.noAr) await tira(OBR); s.fila = []; s.noAr = s.ultima = null; }
  else if (o === "modo") {
    s.modo = valor === "eu" ? "eu" : "auto"; if (s.modo === "auto") { s.ritmo = +valor || 1; if (s.noAr) { s.noAr = null; await tira(OBR); } }
  }
  await salvar(OBR, s);
}
