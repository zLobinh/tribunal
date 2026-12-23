// Tribunal: os botões do mestre. Mudam com o momento do julgamento, e são os mesmos no mapa (embaixo do quadro) e no painel.
// No mapa são itens LOCAIS: só o mestre vê. Clicar = selecionar só aquele item.
import { TAG, pedir } from "./comum.js?v=19";
import { carta, bate, BATE } from "./cartas.js?v=19";
import { depoente, impedeProtesto, opcoesAlegacao, naMesa, ultimaCobertura } from "./golpes.js?v=19";
import { ESCALA, QUADRO, bandeja, ligados } from "./layout.js?v=19";
import { lerFalas, mexer, SINAL_FALAS } from "./falas.js?v=19";

const PAPEL = "botaoMestre";
const CORES = { verde: ["#2f4a1c", "#a6d77a"], forte: ["#d2461b", "#ffb08a"], azul: ["#1b2a5c", "#d9b45a"], roxo: ["#4a2361", "#c79af0"] };

export const abrirTestemunhas = (O) => O.modal.open({ id: "futuropoke.tribunal/testemunhas", url: new URL("testemunhas.html?v=19", document.baseURI).href, width: 860, height: 760 });
export const abrirMiles = (O) => O.modal.open({ id: "futuropoke.tribunal/miles", url: new URL("miles.html?v=19", document.baseURI).href, width: 540, height: 660 });

// o nome no botão é o efeito, pra não precisar lembrar
const TRUQUES = [["t1", "ROUBA 1 DE CADA"], ["t3", "RETRUCA 2 VEZES"], ["t4", "1 MINUTO"], ["t5", "SEM O MILES"], ["t6", "SEM COCHICHO"]];

// o que dá pra fazer agora: [{ tit, bs: [{ id, txt, cor, faz(OBR) }] }]
export function linhas(st) {
  if (!st?.ancora) return [];
  const s = lerFalas(), r = [], P = (acao, d) => (O) => pedir(O, acao, d), b = (id, txt, cor, faz) => ({ id, txt, cor, faz });
  const d = st.depo, al = naMesa(st, "alegacao"), ataque = naMesa(st, "ataque"), pr = st.protesto;

  const f = [], prox = s.fila[0];
  if (prox) f.push(b("m-mostrar", "MOSTRAR A FALA", "verde", (O) => mexer(O, "mostrar")), b("m-pular", "PULAR", "azul", (O) => mexer(O, "pular")));
  if (s.noAr) f.push(b("m-tirar", "TIRAR DA TELA", "forte", (O) => mexer(O, "tirar")));
  else if (!prox && s.ultima) f.push(b("m-repetir", "MOSTRAR DE NOVO", "azul", (O) => mexer(O, "repetir")));
  if (f.length) r.push({ tit: prox ? `FALA ESPERANDO VOCÊ: ${prox.cena.nome}${s.fila.length > 1 ? ` (mais ${s.fila.length - 1} na fila)` : ""}` : s.noAr ? `NA TELA: ${s.noAr.cena.nome}` : "FALAS", bs: f });

  const convence = ultimaCobertura(st) ? [b("m-nao", "NÃO CONVENCEU", "azul", P("naoConvenceu"))] : [];
  if (pr) r.push({ tit: pr.lado === "vulto" ? "PROTESTO DO VULTO: ligaram a pergunta ao caso?" : `PROTESTO: ${pr.prova ? `"${carta(pr.prova)?.nome}" contradiz a frase?` : "esperando a prova"}`, bs: pr.lado === "vulto"
    ? [b("m-aceito", "LIGOU: RESPONDE", "verde", P("protesto", { certo: false })), b("m-negado", "NÃO LIGOU: CAI", "forte", P("protesto", { certo: true })), b("m-larga", "ESQUECE", "azul", P("largarProtesto"))]
    : [b("m-aceito", "CONTRADIZ: ACEITO", "verde", P("protesto", { certo: true })), b("m-negado", "NÃO: NEGADO", "forte", P("protesto", { certo: false })), b("m-larga", "DESISTIU", "azul", P("largarProtesto"))] });
  if (d) {
    const t = depoente(d), doVulto = d.lado === "vulto", fim = (res) => P("fecharDepo", { res });
    r.push({ tit: `DEPOIMENTO: ${t?.nome ?? "?"}. No fim, a testemunha...`, bs: (t?.mentiras ?? 1) > 1
      ? [b("m-desistem", "JOGADORES DESISTIRAM", "forte", fim("ajudou"))]
      : [b("m-ajudouJ", "AJUDOU OS JOGADORES", "verde", fim(doVulto ? "virou" : "ajudou")), b("m-empate", "EMPATE", "azul", fim("empate")), b("m-ajudouV", "AJUDOU O VULTO", "forte", fim(doVulto ? "ajudou" : "virou"))] });
    if (!impedeProtesto(st, "vulto")) r.at(-1).bs.push(b("m-protesta", "O VULTO PROTESTA", "roxo", P("protestar", { lado: "vulto" })));
  } else if (al) r.push({ tit: `ALEGAÇÃO NA MESA: ${carta(al).nome}`, bs: [
    b("m-derrubada", "DERRUBADA", "verde", P("derrubada")), b("m-dePe", "FICOU DE PÉ", "forte", P("ficouDePe")), ...convence, b("m-vulto", ataque ? "O VULTO RESPONDE" : "O VULTO RETRUCA", "roxo", P("vulto"))] });
  if (!d && al && !carta(al).cena) {
    const tq = naMesa(st, "truque"), tem = TRUQUES.filter(([id]) => st.montes.truques.includes(id));
    if (tq) r.push({ tit: `TRUQUE NA MESA: ${carta(tq).nome}`, bs: [b("m-semTruque", "TIRAR O TRUQUE", "azul", P("descartar", { carta: tq }))] });
    else if (tem.length) r.push({ tit: "TRUQUES DO VULTO (1 por Alegação)", bs: tem.map(([id, txt]) => b(`m-truque-${id}`, txt, "roxo", P("truque", { carta: id }))) });
  }
  if (!d && !al && st.ponto && !st.fim) {
    if (ataque) r.push({ tit: `ATAQUE NA MESA: ${carta(ataque).nome}`, bs: [b("m-vulto", "O VULTO RESPONDE", "roxo", P("vulto")), ...convence, b("m-perde", "ELE PERDE UMA ALEGAÇÃO", "verde", P("perdeAlegacao"))] });
    const ops = opcoesAlegacao(st);
    if (ops.length) r.push({ tit: "PRÓXIMA ALEGAÇÃO (nº: provas nas mãos que batem de frente)", bs: ops.map((id, i) => b(`m-alega${i}`, carta(id).nome.toUpperCase() + (BATE[id] ? ` (${ligados(st).flatMap((p) => st.maos[p] ?? []).filter((c) => bate(id, c)).length})` : ""), "roxo", P("porAlegacao", { carta: id }))) });
  }
  const prox2 = !st.ponto ? 1 : st.fim && st.ponto < 3 ? st.ponto + 1 : 0;
  if (prox2) r.push({ tit: st.fim ? `O PONTO ${st.ponto} FOI ${st.fim === "rangers" ? "DOS RANGERS" : "DA ESCOLA"}` : "O JULGAMENTO", bs: [b("m-ponto", `INICIAR PONTO ${prox2}`, "verde", P("iniciarPonto", { n: prox2 }))] });
  if (st.ponto) r.push({ tit: "QUANDO PRECISAR", bs: [...(d ? [] : [b("m-chamar", "CHAMAR TESTEMUNHA", "azul", abrirTestemunhas)]), b("m-golpes", "GOLPES DO MILES", "azul", abrirMiles), b("m-limpar", "LIMPAR A MESA", "azul", P("limparMesa"))] });
  return r;
}

// ---------- no mapa
let OBR, SDK, st = null, gm = false, chave = null, fila = Promise.resolve(), pos = new Map(), acoes = new Map(), ultimo = [null, 0];
let lapis = null;
const largura = (t, s) => { lapis ??= document.createElement("canvas").getContext("2d"); lapis.font = `700 ${s}px Arial`; return lapis.measureText(t).width; };
const meta = (o = {}) => ({ [TAG]: { papel: PAPEL, ...o } });
const letra = (t, x, y, w, h, s, cor, al) => SDK.buildText().textType("PLAIN").plainText(t).position({ x, y }).width(w).height(h).fontSize(s).fontWeight(700).fontFamily("Roboto").textAlign(al).textAlignVertical("MIDDLE")
  .fillColor(cor).strokeWidth(0).layer("TEXT").locked(true).disableHit(true).name("Tribunal: botões do mestre").metadata(meta()).build();
async function redesenhar() {
  const ls = gm ? linhas(st) : [], nova = ls.length ? JSON.stringify([st.ancora, ls.map((l) => [l.tit, l.bs.map((b) => [b.id, b.txt, b.cor])])]) : "";
  acoes = new Map(ls.flatMap((l) => l.bs.map((b) => [b.id, b.faz])));
  if (nova === chave) return;
  const velhos = await OBR.scene.local.getItems((i) => i.metadata?.[TAG]?.papel === PAPEL);
  if (velhos.length) await OBR.scene.local.deleteItems(velhos.map((i) => i.id));
  chave = nova; pos.clear(); if (!ls.length) return;
  const E = ESCALA, X = st.ancora.x + QUADRO.dx * E, W = QUADRO.W * E, vao = 14 * E, its = [];
  let y = bandeja(st.ancora, 0).y;
  for (const l of ls) {
    its.push(letra(l.tit, X, y, W, 34 * E, 24 * E, "#f6df96", "LEFT")); y += 38 * E;
    const n = Math.max(3, l.bs.length), w = (W - vao * (n - 1)) / n, h = 74 * E;
    l.bs.forEach((b, i) => {
      const [fundo, borda] = CORES[b.cor], x = X + i * (w + vao);
      const f = SDK.buildShape().shapeType("RECTANGLE").width(w).height(h).position({ x, y }).fillColor(fundo).fillOpacity(1).strokeWidth(4 * E).strokeOpacity(1).strokeColor(borda)
        .layer("PROP").locked(false).name(b.txt).metadata(meta({ botao: b.id })).build();
      pos.set(f.id, { x, y });
      const s = Math.min(27 * E, (27 * E * (w - 24 * E)) / Math.max(1, largura(b.txt, 27 * E)));
      its.push(f, letra(b.txt, x, y, w, h, Math.floor(s), "#ffffff", "CENTER"));
    });
    y += 74 * E + 16 * E;
  }
  await OBR.scene.local.addItems(its);
}
const enfileirar = (f = redesenhar) => (fila = fila.then(f).catch((e) => console.error("[tribunal] botões do mestre", e)));

export async function iniciarBotoes(_OBR, _SDK) {
  OBR = _OBR; SDK = _SDK; gm = (await OBR.player.getRole()) === "GM";
  OBR.player.onChange(async (p) => {
    const g = p.role === "GM"; if (g !== gm) { gm = g; enfileirar(); }
    if (p.selection?.length !== 1 || !pos.has(p.selection[0])) return;
    try {
      const [it] = await OBR.scene.local.getItems([p.selection[0]]), id = it?.metadata?.[TAG]?.botao; if (!id) return;
      await OBR.player.deselect([it.id]);
      if (ultimo[0] === id && Date.now() - ultimo[1] < 900) return; ultimo = [id, Date.now()]; // clique duplo não vale por dois
      await acoes.get(id)?.(OBR);
    } catch (e) { console.error("[tribunal] botão do mestre", e); }
  });
  // botão não sai do lugar
  OBR.scene.local.onChange((its) => {
    const v = its.filter((i) => { const c = pos.get(i.id); return c && Math.hypot(c.x - i.position.x, c.y - i.position.y) > 1; });
    if (v.length) enfileirar(() => OBR.scene.local.updateItems(v.map((i) => i.id), (xs) => { for (const x of xs) if (pos.has(x.id)) x.position = pos.get(x.id); }));
  });
  const ler = (m) => { st = m[TAG] ?? null; enfileirar(); };
  OBR.scene.onMetadataChange(ler); OBR.broadcast.onMessage(SINAL_FALAS, () => enfileirar());
  OBR.scene.onReadyChange(async (ok) => { chave = null; if (ok) ler(await OBR.scene.getMetadata()); else { st = null; pos.clear(); } });
  if (await OBR.scene.isReady()) ler(await OBR.scene.getMetadata());
}
