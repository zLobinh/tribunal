// Tribunal: o quadro do mestre, do lado direito do tapete. São itens LOCAIS: só existem no navegador do mestre.
// O repositório é PÚBLICO, então aqui não entra segredo nenhum. O texto vem do vault ("Tribunal - Testemunhas.md"):
// o mestre carrega o arquivo no painel e ele fica guardado só no navegador dele (nunca na cena).
import { TAG } from "./comum.js?v=20";
import { depoente } from "./golpes.js?v=20";
import { lerFalas, SINAL_FALAS } from "./falas.js?v=20";
import { ESCALA, QUADRO } from "./layout.js?v=20";

const CHAVE = "futuropoke.tribunal/fichas", VER = "futuropoke.tribunal/ver", PAPEL = "quadroMestre";
export const SINAL = "futuropoke.tribunal/quadro";
const guardar = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); return true; } catch { return false; } };
const pegar = (k) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } };
export const salvarFichas = (md) => guardar(CHAVE, md);
export const salvarVer = (t) => guardar(VER, t);
export const fichasSalvas = () => lerFichas(pegar(CHAVE));
export const verSalvo = () => pegar(VER);
// as testemunhas que o mestre criou (com as anotações dele): só neste navegador
export const lerMinhas = () => { try { return JSON.parse(pegar("futuropoke.tribunal/minhas") || "[]"); } catch { return []; } };
export const salvarMinhas = (l) => guardar("futuropoke.tribunal/minhas", l.length ? JSON.stringify(l) : "");
// aviso que só o mestre vê quando o Vulto joga essa carta (ficha "Avisos do mestre" do vault)
export const avisoDe = (nome) => (fichasSalvas()["Avisos do mestre"] ?? []).find((b) => b.rot === nome)?.txt ?? "";

// ---------- markdown do vault -> { título: [{ rot, txt }] }
const limpo = (s) => s.replace(/\[\[(?:[^\]|]*\|)?#?([^\]]*)\]\]/g, "$1").replace(/\*\*|`/g, "").replace(/(^|[^*])\*([^*]+)\*/g, "$1$2").trim();
export function lerFichas(md) {
  const r = {}; let b = null, colunas = null;
  const por = (rot, txt) => { const t = limpo(txt); b.push({ rot: limpo(rot), txt: t.charAt(0).toUpperCase() + t.slice(1) }); };
  for (const cru of (md ?? "").replace(/\r/g, "").split("\n")) {
    const l = cru.trimEnd();
    if (/^### /.test(l)) { b = r[limpo(l.slice(4))] = []; colunas = null; continue; }
    if (/^#{1,2} /.test(l) || /^---/.test(l)) { b = null; continue; }
    if (!b) continue;
    if (!l.trim()) { colunas = null; continue; }
    let m;
    if ((m = l.match(/^> \[!\w+\]\s*(.*)$/))) { por(m[1], ""); continue; }
    if (/^> ?/.test(l) && b.length) { const u = b.at(-1), t = limpo(l.replace(/^> ?/, "")); u.txt += (u.txt ? "\n" : "") + t; continue; }
    if (/^\|/.test(l)) {
      const c = l.split("|").slice(1, -1).map((x) => x.trim());
      if (!colunas) colunas = c; else if (!/^[-: ]+$/.test(c[0])) por(c[0], c.slice(1).map((x, i) => (i ? `${colunas[i + 1]}: ${x}` : x)).join("\n"));
      continue;
    }
    if ((m = l.match(/^(?:- )?\*\*([^*]+?)(?::\*\*|\*\*:)\s*(.*)$/))) { por(m[1], m[2]); continue; }
    por("", l.replace(/^- /, "• "));
  }
  return r;
}

// ---------- o que mostrar: quem está depondo > o que o mestre escolheu no painel > a cola do ponto
const FICHA = { pokemon: "Os Pokémon", jogador: "Os próprios jogadores" };
// em cima de tudo: a fala que está esperando (ou que está na tela)
export function pagina(st, fichas, ver) {
  const s = lerFalas(), f = s.fila[0] ?? s.noAr, pg = ficha(st, fichas, ver);
  return f ? { ...pg, blocos: [{ rot: `${s.fila[0] ? "Esperando você mostrar" : "Na tela agora"} · ${f.cena.nome}: ${f.cena.titulo ?? ""}`, txt: [f.cena.txt, f.cena.nota].filter(Boolean).join("\n") }, ...pg.blocos] } : pg;
}
function ficha(st, fichas, ver) {
  const minha = st?.depo && lerMinhas().find((t) => t.id === st.depo.id);
  if (minha) return { titulo: minha.nome, blocos: [["Quem é", minha.titulo], ["Jeito", minha.jeito], ["Fala inicial", minha.fala], ["Sabe", minha.sabe], ["Esconde ou mente", minha.esconde]].filter((x) => x[1]).map(([rot, txt]) => ({ rot, txt })) };
  const acha = (t) => Object.keys(fichas).find((k) => k.startsWith(t));
  if (!Object.keys(fichas).length) return { titulo: "Quadro do Mestre", blocos: [{ rot: "Falta carregar as fichas", txt: "No painel do Tribunal, abra QUADRO DO MESTRE e escolha o arquivo \"Tribunal - Testemunhas.md\" do seu vault.\nO texto fica só no seu navegador. Os jogadores não veem este quadro." }] };
  const d = st?.depo && acha(FICHA[st.depo.id] ?? depoente(st.depo)?.nome ?? "?");
  const t = d || (fichas[ver] ? ver : null);
  if (t) return { titulo: t, blocos: fichas[t] };
  const p = acha(`Ponto ${st?.ponto || 1}`), s = acha("Sempre");
  return { titulo: p ?? "Quadro do Mestre", blocos: [...(fichas[p] ?? []), ...(fichas[s] ?? [])] };
}

// ---------- encaixa em 2 colunas: diminui a letra até caber
let lapis = null;
const largura = (t, s, peso) => { lapis ??= document.createElement("canvas").getContext("2d"); lapis.font = `${peso} ${s}px Arial`; return lapis.measureText(t).width; };
function quebrar(txt, s, peso, max) {
  const r = [];
  for (const par of txt.split("\n")) {
    let l = "";
    for (const p of par.split(/\s+/)) { const n = l ? `${l} ${p}` : p; if (l && largura(n, s, peso) > max) { r.push(l); l = p; } else l = n; }
    r.push(l);
  }
  return r;
}
export function compor(blocos) {
  const { W, H } = QUADRO, M = 40, topo = 110, base = H - 40, col = (W - M * 3) / 2;
  let r;
  for (let s = 30; s >= 12; s--) {
    const lh = s * 1.3; let c = 0, y = topo; r = [];
    let cabe = true;
    for (const b of blocos) {
      const rot = b.rot ? quebrar(b.rot, s, 700, col * 0.96) : [], txt = b.txt ? quebrar(b.txt, s, 400, col * 0.96) : [];
      const h = (rot.length + txt.length) * lh;
      if (y + h > base && y > topo) { c++; y = topo; }
      if (c > 1 || y + h > base) { cabe = false; break; }
      const x = M + c * (col + M);
      if (rot.length) r.push({ x, y, s, w: col, linhas: rot, rot: true, cor: corDe(b.rot, b.txt) });
      if (txt.length) r.push({ x, y: y + rot.length * lh, s, w: col, linhas: txt, cor: "#f4ead2" });
      y += h + s * 0.7;
    }
    if (cabe) return r;
  }
  return r;
}
function corDe(rot, txt = "") {
  if (/^mentira/i.test(txt)) return "#ff8a7a";
  if (/^é verdade/i.test(txt)) return "#a6d77a";
  if (/^esperando você/i.test(rot)) return "#ffffff";
  if (/liga|brecha/i.test(rot)) return "#8fd0ff";
  if (/ajuda os jogadores|^sabe|tem prova|onde ele cai|a verdade/i.test(rot)) return "#a6d77a";
  if (/ajuda o vulto|vulto (pergunta|quer)|mente/i.test(rot)) return "#ffb257";
  if (/preferia|protege|segredo|cuidado|implac/i.test(rot)) return "#ff8a7a";
  if (/não sabe/i.test(rot)) return "#b9b3a5";
  return "#f6df96";
}

// ---------- itens locais
let OBR, SDK, st = null, gm = false, chave = null, fila = Promise.resolve();
const meta = { [TAG]: { papel: PAPEL } };
const forma = (x, y, w, h, cor, z) => SDK.buildShape().shapeType("RECTANGLE").width(w).height(h).position({ x, y }).fillColor(cor).fillOpacity(1).strokeWidth(0).strokeOpacity(0).strokeColor(cor).layer("MAP").zIndex(z).locked(true).disableHit(true).name("Tribunal: quadro do mestre").metadata(meta).build();
const escrita = (l, x, y, w, s, cor, peso, al = "LEFT") => SDK.buildText().textType("PLAIN").plainText(l.join("\n")).position({ x, y }).width(w).height(l.length * s * 1.3 + s).fontSize(s).lineHeight(1.3).fontWeight(peso).fontFamily("Roboto").textAlign(al).textAlignVertical("TOP").fillColor(cor).strokeWidth(0).layer("TEXT").locked(true).disableHit(true).name("Tribunal: quadro do mestre").metadata(meta).build();
async function redesenhar(forcar) {
  const mostra = gm && st?.ancora && st?.base, fichas = mostra ? fichasSalvas() : null, pg = mostra ? pagina(st, fichas, verSalvo()) : null;
  const nova = mostra ? JSON.stringify([st.ancora, pg]) : "";
  if (nova === chave && !forcar) return;
  const velhos = await OBR.scene.local.getItems((i) => i.metadata?.[TAG]?.papel === PAPEL);
  if (velhos.length) await OBR.scene.local.deleteItems(velhos.map((i) => i.id));
  chave = nova; if (!mostra) return;
  const E = ESCALA, X = st.ancora.x + QUADRO.dx * E, Y = st.ancora.y, { W, H } = QUADRO;
  const its = [forma(X, Y, W * E, H * E, "#d9b45a", 1), forma(X + 6 * E, Y + 6 * E, (W - 12) * E, (H - 12) * E, "#0b1330", 2), forma(X + 6 * E, Y + 6 * E, (W - 12) * E, 80 * E, "#4a1420", 3),
    escrita([pg.titulo], X + 40 * E, Y + 26 * E, (W - 300) * E, 34 * E, "#ffffff", 700), escrita(["SÓ VOCÊ VÊ"], X + (W - 240) * E, Y + 34 * E, 200 * E, 20 * E, "#ff8a7a", 700, "RIGHT")];
  for (const t of compor(pg.blocos)) its.push(escrita(t.linhas, X + t.x * E, Y + t.y * E, (t.w + 20) * E, t.s * E, t.cor, t.rot ? 700 : 400));
  await OBR.scene.local.addItems(its);
}
const enfileirar = (forcar) => (fila = fila.then(() => redesenhar(forcar)).catch((e) => console.error("[tribunal] quadro", e)));

export async function iniciarQuadro(_OBR, _SDK) {
  OBR = _OBR; SDK = _SDK; chave = null; gm = (await OBR.player.getRole()) === "GM";
  OBR.player.onChange((p) => { const g = p.role === "GM"; if (g !== gm) { gm = g; enfileirar(); } });
  const ler = (m) => { st = m[TAG] ?? null; enfileirar(); };
  OBR.scene.onMetadataChange(ler);
  OBR.broadcast.onMessage(SINAL, () => enfileirar()); OBR.broadcast.onMessage(SINAL_FALAS, () => enfileirar());
  OBR.scene.onReadyChange(async (pronta) => { chave = null; if (pronta) ler(await OBR.scene.getMetadata()); else st = null; });
  if (await OBR.scene.isReady()) { st = (await OBR.scene.getMetadata())[TAG] ?? null; await enfileirar(true); }
}
