// Tribunal: a mão de cada um, como cartas de verdade embaixo do tapete.
// Roda no navegador de TODO MUNDO (fundo.html). As cartas da mão são itens LOCAIS: só o dono vê as dele.
// Arrastar uma carta da mão pra mesa = jogar. A volta (mesa -> mão) é tratada no motor, que vê quem arrastou.
import { TAG, urlFrente, pedir, nomeDe } from "./comum.js";
import { carta } from "./cartas.js";
import { ESCALA, CARTA, bandeja } from "./layout.js";

const PAPEL = "maoLocal";
let OBR, SDK, eu = null, gm = false, st = null, pos = new Map(), pedidos = new Set(), fila = Promise.resolve();

const dono = () => (gm ? "escola" : eu);
const minha = () => (st?.maos?.[dono()] ?? []);
const meta = (o) => ({ [TAG]: { papel: PAPEL, ...o } });

// posição de cada carta no leque (centro da carta)
function casas(n) {
  const B = bandeja(st.ancora), larg = CARTA.w * ESCALA, passo = Math.min(larg + 20, (B.w - larg - 80) / Math.max(1, n - 1));
  const total = passo * (n - 1), x0 = B.x + B.w / 2 - total / 2, y = B.y + B.h / 2 + 30;
  return Array.from({ length: n }, (_, i) => ({ x: Math.round(x0 + passo * i), y: Math.round(y) }));
}

async function imagem(url, p, nome, m) {
  const dpi = await OBR.scene.grid.getDpi(), gdpi = (600 / (CARTA.w * ESCALA)) * dpi;
  return SDK.buildImage({ width: 600, height: 840, url, mime: "image/webp" }, { dpi: gdpi, offset: { x: 300, y: 420 } })
    .position(p).layer("PROP").locked(false).name(nome).metadata(m).build();
}

async function sincronizar() {
  const locais = await OBR.scene.local.getItems((i) => i.metadata?.[TAG]?.papel?.startsWith?.(PAPEL));
  const montado = !!(st?.ancora && st?.base);
  if (!montado) { if (locais.length) await OBR.scene.local.deleteItems(locais.map((i) => i.id)); pos.clear(); return; }
  const B = bandeja(st.ancora), ligado = gm || !!st.vinc?.[eu];
  const mao = ligado ? minha() : [], alvo = casas(mao.length), apagar = [], novos = [], mover = new Map();

  // fundo da bandeja e o nome do dono
  const fundo = locais.find((i) => i.metadata[TAG].papel === PAPEL + "Fundo");
  const titulo = gm ? "MÃO DA ESCOLA" : ligado ? `SUA MÃO · ${nomeDe(st, eu).toUpperCase()}` : "O MESTRE AINDA NÃO LIGOU VOCÊ A UM PERSONAGEM";
  const rot = `${titulo}   ·   arraste uma carta pra mesa pra jogar · arraste uma carta da mesa até aqui pra pegar`;
  if (!fundo) {
    const r = SDK.buildShape().shapeType("RECTANGLE").width(B.w).height(B.h).position({ x: B.x, y: B.y })
      .fillColor("#0b1330").fillOpacity(0.78).strokeColor("#d9b45a").strokeOpacity(0.9).strokeWidth(8)
      .layer("MAP").locked(true).disableHit(true).name("Tribunal: sua mão").metadata(meta({ papel: PAPEL + "Fundo" })).build();
    const t = SDK.buildText().textType("PLAIN").plainText(rot).position({ x: B.x, y: B.y + 18 }).width(B.w).height(70)
      .fontSize(40).fontWeight(700).fontFamily("Roboto").textAlign("CENTER").fillColor("#f6df96").layer("TEXT")
      .locked(true).disableHit(true).name("Tribunal: sua mão (título)").metadata(meta({ papel: PAPEL + "Titulo" })).build();
    novos.push(r, t);
  } else {
    if (fundo.position.x !== B.x || fundo.position.y !== B.y) mover.set(fundo.id, { x: B.x, y: B.y });
    const t = locais.find((i) => i.metadata[TAG].papel === PAPEL + "Titulo");
    if (t && (t.text.plainText !== rot || t.position.y !== B.y + 18)) mover.set(t.id, { x: B.x, y: B.y + 18, texto: rot });
  }

  // cartas: uma por carta da mão, no lugar dela no leque
  const cartasLocais = locais.filter((i) => i.metadata[TAG].papel === PAPEL);
  const textos = locais.filter((i) => i.metadata[TAG].papel === PAPEL + "Texto");
  const porCarta = new Map(cartasLocais.map((i) => [i.metadata[TAG].carta, i]));
  for (const it of cartasLocais) if (!mao.includes(it.metadata[TAG].carta)) { apagar.push(it.id); pos.delete(it.id); }
  for (const t of textos) if (!mao.includes(t.metadata[TAG].carta)) apagar.push(t.id);
  for (let i = 0; i < mao.length; i++) {
    const id = mao[i], p = alvo[i], ja = porCarta.get(id);
    if (ja) { pos.set(ja.id, p); if (Math.hypot(ja.position.x - p.x, ja.position.y - p.y) > 1) mover.set(ja.id, p); continue; }
    const k = carta(id), it = await imagem(urlFrente(st, id), p, `${k?.nome ?? id} (arraste pra mesa pra jogar)`, meta({ carta: id }));
    novos.push(it); pos.set(it.id, p);
    if (k?.tipo === "mesa" && st.textos?.[id]) {
      novos.push({ ...SDK.buildText().textType("PLAIN").plainText(st.textos[id]).position({ x: p.x - 125, y: p.y - 50 }).width(250).height(220)
        .fontSize(22).fontWeight(500).fontFamily("Roboto").textAlign("LEFT").fillColor("#2d2210").layer("TEXT").locked(true).disableHit(true)
        .metadata(meta({ papel: PAPEL + "Texto", carta: id })).build(), attachedTo: it.id });
    }
  }
  if (apagar.length) await OBR.scene.local.deleteItems(apagar);
  if (mover.size) await OBR.scene.local.updateItems([...mover.keys()], (its) => {
    for (const it of its) { const m = mover.get(it.id); it.position = { x: m.x, y: m.y }; if (m.texto != null) it.text.plainText = m.texto; }
  });
  if (novos.length) await OBR.scene.local.addItems(novos);
}

// soltou uma carta da mão: fora da bandeja = jogar onde soltou; dentro = volta pro lugar
async function aoMudar(itens) {
  if (!st?.ancora) return;
  const B = bandeja(st.ancora), voltar = [];
  for (const it of itens) {
    const m = it.metadata?.[TAG];
    if (m?.papel !== PAPEL) continue;
    const casa = pos.get(it.id);
    if (!casa || Math.hypot(casa.x - it.position.x, casa.y - it.position.y) < 1) continue;
    const dentro = it.position.y > B.y - 40;
    if (dentro || pedidos.has(m.carta)) { voltar.push([it.id, casa]); continue; }
    pedidos.add(m.carta); setTimeout(() => pedidos.delete(m.carta), 4000);
    await OBR.scene.local.updateItems([it.id], (its) => { for (const x of its) x.visible = false; }); // some na hora; o motor cria a de verdade
    await pedir(OBR, "jogar", { carta: m.carta, de: dono(), pos: { x: Math.round(it.position.x), y: Math.round(it.position.y) } });
    // se o motor recusar (não era a vez, carta já saiu...), a carta reaparece no leque
    setTimeout(() => enfileirar(async () => {
      const [x] = await OBR.scene.local.getItems([it.id]);
      if (x && minha().includes(m.carta)) await OBR.scene.local.updateItems([it.id], (its) => { for (const y of its) { y.visible = true; y.position = pos.get(it.id) ?? y.position; } });
    }), 2500);
  }
  if (voltar.length) await OBR.scene.local.updateItems(voltar.map((v) => v[0]), (its) => { for (const x of its) x.position = voltar.find((v) => v[0] === x.id)[1]; });
}

const enfileirar = (f) => (fila = fila.then(f).catch((e) => console.error("[tribunal] mão", e)));

export async function iniciarMao(_OBR, _SDK) {
  OBR = _OBR; SDK = _SDK;
  eu = await OBR.player.getId(); gm = (await OBR.player.getRole()) === "GM";
  OBR.player.onChange((p) => { const g = p.role === "GM"; if (g !== gm) { gm = g; enfileirar(sincronizar); } });
  const ler = (m) => { st = m[TAG] ?? null; enfileirar(sincronizar); };
  OBR.scene.onMetadataChange(ler);
  OBR.scene.local.onChange((its) => enfileirar(() => aoMudar(its)));
  OBR.scene.onReadyChange(async (pronta) => { if (pronta) ler(await OBR.scene.getMetadata()); else { st = null; pos.clear(); } });
  if (await OBR.scene.isReady()) ler(await OBR.scene.getMetadata());
}

// centraliza a câmera na própria mão
export async function irPraMao(_OBR) {
  const m = (await _OBR.scene.getMetadata())[TAG]; if (!m?.ancora) return;
  const B = bandeja(m.ancora);
  await _OBR.viewport.animateToBounds({ min: { x: B.x, y: B.y - 400 }, max: { x: B.x + B.w, y: B.y + B.h }, width: B.w, height: B.h + 400, center: { x: B.x + B.w / 2, y: B.y + (B.h - 400) / 2 } });
}
