// Tribunal: a mão de cada um, como cartas de verdade embaixo do tapete.
// Roda no navegador de TODO MUNDO (fundo.html). As cartas da mão são itens LOCAIS: só quem olha vê.
// O jogador vê a própria mão. O mestre vê a da escola e, abaixo, uma linha por jogador.
// Arrastar uma carta da mão pra mesa = jogar. A volta (mesa -> mão) é tratada no motor, que vê quem arrastou.
import { TAG, urlFrente, urlBandeja, pedir, nomeDe, textoDaCarta } from "./comum.js?v=20";
import { carta } from "./cartas.js?v=20";
import { GOLPES, impede, impedeProtesto } from "./golpes.js?v=20";
import { ESCALA, CARTA, BOTAO, BOTOES, LADO_BOTAO, QUADRO, bandeja, donosDoMestre, linhaEm } from "./layout.js?v=20";

const PAPEL = "maoLocal";
let OBR, SDK, eu = null, gm = false, st = null, pos = new Map(), pedidos = new Set(), fila = Promise.resolve();

const donos = () => (gm ? donosDoMestre(st) : [eu]);
const meta = (o) => ({ [TAG]: { papel: PAPEL, ...o } });
const nomeArte = (d) => (d === "escola" ? "Escola" : st?.vinc?.[d] ?? "Jogador");

// posição de cada carta no leque (centro da carta)
function casas(B, n) {
  const larg = CARTA.w * ESCALA, passo = Math.min(larg + 20, (B.w - 2 * LADO_BOTAO * ESCALA - larg) / Math.max(1, n - 1));
  const total = passo * (n - 1), x0 = B.x + B.w / 2 - total / 2, y = B.y + B.h / 2 + 30;
  return Array.from({ length: n }, (_, i) => ({ x: Math.round(x0 + passo * i), y: Math.round(y) }));
}

async function imagem(url, w, h, larguraNaCena, p, offset, nome, m, travada) {
  const dpi = await OBR.scene.grid.getDpi(), gdpi = (w / larguraNaCena) * dpi;
  return SDK.buildImage({ width: w, height: h, url, mime: "image/webp" }, { dpi: gdpi, offset })
    .position(p).layer(travada ? "MAP" : "PROP").locked(!!travada).disableHit(!!travada).name(nome).metadata(m).build();
}

// ---------- botões da bandeja: PROTESTO! e MILES! na mão do jogador; PROTESTO! e a decisão do juiz na da escola
function botoes() {
  const l = [];
  if (gm) {
    l.push({ b: "protesto", arte: `btn-vulto${impedeProtesto(st, "vulto") ? "-off" : ""}`, nome: "PROTESTO do Vulto" });
    if (st.protesto) l.push({ b: "aceito", arte: "btn-aceito", nome: "Juiz: ACEITO" }, { b: "negado", arte: "btn-negado", nome: "Juiz: NEGADO" });
  } else {
    l.push({ b: "protesto", arte: `btn-protesto${impedeProtesto(st, "rangers") ? "-off" : ""}`, nome: "PROTESTO!" });
    const da = Object.keys(GOLPES).some((g) => !impede(st, g)) || st.bolso?.quem === eu;
    l.push({ b: "miles", arte: `btn-miles${da ? "" : "-off"}`, nome: "MILES!" });
  }
  const B = bandeja(st.ancora, 0);
  return l.map((x) => ({ ...x, w: BOTOES[x.b].w * ESCALA, url: `${st.base}${x.arte}.webp`, p: { x: B.x + BOTOES[x.b].x * ESCALA, y: B.y + BOTOES[x.b].y * ESCALA } }));
}
let ultimoAperto = 0;
export async function apertar(b) {
  if (Date.now() - ultimoAperto < 700) return; ultimoAperto = Date.now();
  if (b === "miles") return abrirMiles(OBR);
  if (b === "protesto") return pedir(OBR, "protestar", { lado: gm ? "vulto" : "rangers" });
  if (gm && (b === "aceito" || b === "negado")) return pedir(OBR, "protesto", { certo: b === "aceito" });
}
export const abrirMiles = (O) => O.modal.open({ id: "futuropoke.tribunal/miles", url: new URL("miles.html?v=20", document.baseURI).href, width: 540, height: 660 });

async function sincronizar() {
  const locais = await OBR.scene.local.getItems((i) => i.metadata?.[TAG]?.papel?.startsWith?.(PAPEL));
  if (!(st?.ancora && st?.base)) { if (locais.length) await OBR.scene.local.deleteItems(locais.map((i) => i.id)); pos.clear(); return; }
  const ligado = gm || !!st.vinc?.[eu], lista = ligado ? donos() : [], apagar = [], novos = [], mover = new Map();

  // fundos: uma arte de bandeja por dono
  for (const v of locais) if (v.metadata[TAG].papel === PAPEL + "Titulo") apagar.push(v.id); // sobra da versão sem arte
  const fundos = locais.filter((i) => i.metadata[TAG].papel === PAPEL + "Fundo");
  for (const f of fundos) if (!lista.includes(f.metadata[TAG].dono)) apagar.push(f.id);
  for (const [i, d] of lista.entries()) {
    const B = bandeja(st.ancora, i), url = urlBandeja(st, nomeArte(d)), ja = fundos.find((f) => f.metadata[TAG].dono === d);
    if (!ja) novos.push(await imagem(url, B.w, B.h, B.w, { x: B.x, y: B.y }, { x: 0, y: 0 }, `Tribunal: mão (${nomeDe(st, d)})`, meta({ papel: PAPEL + "Fundo", dono: d }), true));
    else if (ja.image.url !== url || ja.position.x !== B.x || ja.position.y !== B.y) mover.set(ja.id, { x: B.x, y: B.y, url });
  }
  // jogador ainda não ligado: só um aviso
  const avisoIt = locais.find((i) => i.metadata[TAG].papel === PAPEL + "Aviso");
  if (!ligado && !avisoIt) {
    const B = bandeja(st.ancora, 0);
    novos.push(SDK.buildText().textType("PLAIN").plainText("O mestre ainda não ligou você a um personagem").position({ x: B.x, y: B.y + 40 }).width(B.w).height(80)
      .fontSize(48).fontWeight(700).fontFamily("Roboto").textAlign("CENTER").fillColor("#f6df96").layer("TEXT").locked(true).disableHit(true).metadata(meta({ papel: PAPEL + "Aviso" })).build());
  } else if (ligado && avisoIt) apagar.push(avisoIt.id);

  // botões
  const bs = ligado ? botoes() : [], botoesJa = locais.filter((i) => i.metadata[TAG].papel === PAPEL + "Botao");
  for (const it of botoesJa) if (!bs.some((x) => x.b === it.metadata[TAG].botao)) { apagar.push(it.id); pos.delete(it.id); }
  for (const x of bs) {
    const ja = botoesJa.find((i) => i.metadata[TAG].botao === x.b);
    if (!ja) { const it = await imagem(x.url, BOTAO.W * 2, BOTAO.H * 2, x.w, x.p, { x: BOTAO.W, y: BOTAO.H }, x.nome, meta({ papel: PAPEL + "Botao", botao: x.b })); novos.push(it); pos.set(it.id, x.p); }
    else { pos.set(ja.id, x.p); if (ja.image.url !== x.url || Math.hypot(ja.position.x - x.p.x, ja.position.y - x.p.y) > 1) mover.set(ja.id, { ...x.p, url: x.url }); }
  }

  // cartas: uma por carta de cada mão, no lugar dela no leque
  const cartasLocais = locais.filter((i) => i.metadata[TAG].papel === PAPEL);
  const textos = locais.filter((i) => i.metadata[TAG].papel === PAPEL + "Texto");
  const querido = new Map(); // id da carta -> { dono, p }
  for (const [i, d] of lista.entries()) {
    const mao = st.maos?.[d] ?? [], alvo = casas(bandeja(st.ancora, i), mao.length);
    mao.forEach((id, j) => querido.set(id, { dono: d, p: alvo[j] }));
  }
  const porCarta = new Map(cartasLocais.map((i) => [i.metadata[TAG].carta, i]));
  for (const it of cartasLocais) {
    const q = querido.get(it.metadata[TAG].carta);
    if (!q || q.dono !== it.metadata[TAG].dono) { apagar.push(it.id); pos.delete(it.id); porCarta.delete(it.metadata[TAG].carta); }
  }
  // o texto escrito é refeito se mudou no painel, se a carta dele foi trocada ou se ela saiu do lugar
  const porTexto = (id, itemId, p) => {
    const txt = carta(id)?.tipo === "mesa" ? st.textos?.[id] : null, c = txt && textoDaCarta(txt); let tem = false;
    for (const t of textos) if (t.metadata[TAG].carta === id) { if (txt && !tem && t.metadata[TAG].txt === txt && t.attachedTo === itemId && Math.hypot(t.position.x - p.x - c.dx, t.position.y - p.y - c.dy) < 2) tem = true; else apagar.push(t.id); }
    if (!txt || tem) return;
    novos.push({ ...SDK.buildText().textType("PLAIN").plainText(c.txt).position({ x: p.x + c.dx, y: p.y + c.dy }).width(c.w).height(c.h)
      .fontSize(c.s).lineHeight(c.alt).fontWeight(500).fontFamily("Roboto").textAlign("LEFT").fillColor("#2d2210").layer("TEXT").locked(true).disableHit(true)
      .metadata(meta({ papel: PAPEL + "Texto", carta: id, txt })).build(), attachedTo: itemId });
  };
  for (const t of textos) if (!querido.has(t.metadata[TAG].carta)) apagar.push(t.id);
  for (const [id, { dono, p }] of querido) {
    const ja = porCarta.get(id);
    if (ja) { porTexto(id, ja.id, p); pos.set(ja.id, p); if (Math.hypot(ja.position.x - p.x, ja.position.y - p.y) > 1) mover.set(ja.id, p); continue; }
    const k = carta(id), larg = CARTA.w * ESCALA;
    const it = await imagem(urlFrente(st, id), 600, 840, larg, p, { x: 300, y: 420 }, `${k?.nome ?? id} (arraste pra mesa pra jogar)`, meta({ carta: id, dono }));
    novos.push(it); pos.set(it.id, p);
    porTexto(id, it.id, p);
  }
  if (apagar.length) await OBR.scene.local.deleteItems([...new Set(apagar)]);
  if (mover.size) await OBR.scene.local.updateItems([...mover.keys()], (its) => {
    for (const it of its) { const m = mover.get(it.id); it.position = { x: m.x, y: m.y }; if (m.url) it.image.url = m.url; }
  });
  if (novos.length) await OBR.scene.local.addItems(novos);
}

// soltou uma carta da mão: fora da bandeja = jogar onde soltou; dentro = volta pro lugar
async function aoMudar(itens) {
  if (!st?.ancora) return;
  const voltar = [];
  for (const it of itens) {
    const m = it.metadata?.[TAG];
    if (m?.papel === PAPEL + "Botao") { const c = pos.get(it.id); if (c && Math.hypot(c.x - it.position.x, c.y - it.position.y) > 1) voltar.push([it.id, c]); continue; } // botão não sai do lugar
    if (m?.papel !== PAPEL) continue;
    const casa = pos.get(it.id);
    if (!casa || Math.hypot(casa.x - it.position.x, casa.y - it.position.y) < 1) continue;
    const dentro = linhaEm(st.ancora, it.position, donos().length) >= 0;
    if (dentro || pedidos.has(m.carta)) { voltar.push([it.id, casa]); continue; }
    pedidos.add(m.carta); setTimeout(() => pedidos.delete(m.carta), 4000);
    await OBR.scene.local.updateItems([it.id], (its) => { for (const x of its) x.visible = false; }); // some na hora; o motor cria a de verdade
    await pedir(OBR, "jogar", { carta: m.carta, de: m.dono, pos: { x: Math.round(it.position.x), y: Math.round(it.position.y) } });
    // se o motor recusar, a carta reaparece no leque
    setTimeout(() => enfileirar(async () => {
      const [x] = await OBR.scene.local.getItems([it.id]);
      if (x && (st?.maos?.[m.dono] ?? []).includes(m.carta)) await OBR.scene.local.updateItems([it.id], (its) => { for (const y of its) { y.visible = true; y.position = pos.get(it.id) ?? y.position; } });
    }), 2500);
  }
  if (voltar.length) await OBR.scene.local.updateItems(voltar.map((v) => v[0]), (its) => { for (const x of its) x.position = voltar.find((v) => v[0] === x.id)[1]; });
  if (itens.some((i) => voltar.some((v) => v[0] === i.id) && carta(i.metadata[TAG].carta)?.tipo === "mesa")) await sincronizar(); // o texto volta junto
}

const enfileirar = (f) => (fila = fila.then(f).catch((e) => console.error("[tribunal] mão", e)));

export async function iniciarMao(_OBR, _SDK) {
  OBR = _OBR; SDK = _SDK;
  eu = await OBR.player.getId(); gm = (await OBR.player.getRole()) === "GM";
  OBR.player.onChange(async (p) => {
    const g = p.role === "GM"; if (g !== gm) { gm = g; enfileirar(sincronizar); }
    // clicar num botão = selecionar só ele. Solta a seleção pra dar pra clicar de novo
    if (p.selection?.length !== 1) return;
    try {
      const [it] = await OBR.scene.local.getItems([p.selection[0]]), m = it?.metadata?.[TAG];
      if (m?.papel !== PAPEL + "Botao") return;
      await OBR.player.deselect([it.id]); await apertar(m.botao);
    } catch (e) { console.error("[tribunal] botão", e); }
  });
  const ler = (m) => { st = m[TAG] ?? null; enfileirar(sincronizar); };
  OBR.scene.onMetadataChange(ler);
  OBR.scene.local.onChange((its) => enfileirar(() => aoMudar(its)));
  OBR.scene.onReadyChange(async (pronta) => { if (pronta) ler(await OBR.scene.getMetadata()); else { st = null; pos.clear(); } });
  if (await OBR.scene.isReady()) ler(await OBR.scene.getMetadata());
}

// centraliza a câmera na própria mão (o mestre vê todas as linhas)
export async function irPraMao(_OBR) {
  const m = (await _OBR.scene.getMetadata())[TAG]; if (!m?.ancora) return;
  const mestre = (await _OBR.player.getRole()) === "GM", n = mestre ? donosDoMestre(m).length : 1, L = mestre ? (QUADRO.dx + QUADRO.W) * ESCALA : 0; // o mestre vê também os botões dele, à direita
  const A = bandeja(m.ancora, 0), Z = bandeja(m.ancora, n - 1), top = A.y - 400, bot = Z.y + Z.h;
  await _OBR.viewport.animateToBounds({ min: { x: A.x, y: top }, max: { x: A.x + (L || A.w), y: bot }, width: L || A.w, height: bot - top, center: { x: A.x + (L || A.w) / 2, y: (top + bot) / 2 } });
}
