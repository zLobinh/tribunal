// Tribunal: o motor. Roda SÓ no navegador do mestre (fundo.html). Recebe os pedidos de todo mundo,
// mexe no estado (metadata da cena) e mantém os itens do tapete iguais ao estado.
import { CARTAS, carta, idMesa, DONO } from "./cartas.js?v=12";
import { TAG, CANAL, AVISO, urlFrente, urlVerso, urlVersoMonte, nomeDe, NOME_MONTE } from "./comum.js?v=12";
import { ESCALA, CARTA, SALA, TAPETE, MESA_SLOTS, MONTES, naCena, CONTADORES_SALA, donosDoMestre, linhaEm } from "./layout.js?v=12";

let OBR, SDK, fila = Promise.resolve(), ultimaPos = new Map(), sincronizando = false;

const embaralhar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ler = async () => (await OBR.scene.getMetadata())[TAG] ?? null;
const avisar = (txt, tipo = "DEFAULT", para = "ALL") => OBR.broadcast.sendMessage(AVISO, { txt, tipo }, { destination: para });

export function estadoNovo(antigo = {}) {
  const ids = (t) => CARTAS.filter((k) => t.includes(k.tipo)).map((k) => k.id);
  const maos = { escola: [] };
  for (const pid of Object.keys(antigo.vinc ?? {})) maos[pid] = [];
  return {
    v: 1, base: antigo.base ?? null, ancora: antigo.ancora ?? null, vinc: antigo.vinc ?? {}, textos: antigo.textos ?? {},
    ponto: 0,
    montes: { jogadores: embaralhar(ids(["defesa", "ataque"])), arquivo: embaralhar(ids(["arquivo"])), alegacoes: [], escola: embaralhar(ids(["escola"])), truques: ["t2", "t1"], descJ: [], descE: [] },
    maos, mesa: {}, cont: { placar: 0, paciencia: 3, preparo: 0 },
  };
}

// ---------- onde a carta cai quando é jogada
async function posicoesNaMesa() {
  const its = await OBR.scene.items.getItems((i) => i.metadata?.[TAG]?.papel === "carta");
  return its.map((i) => i.position);
}
const livre = (ocup, p) => !ocup.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 80);
async function destino(st, id, slotPedido) {
  const k = carta(id), ocup = await posicoesNaMesa();
  const por = { defesa: ["cob1", "cob2"], arquivo: ["cob1", "cob2"], mesa: ["cob1", "cob2"], ataque: ["ataque"], escola: ["retruca"], alegacao: ["alegacao"], truque: ["retruca"] }[k.tipo] ?? ["cob1"];
  const lista = slotPedido ? [slotPedido] : por;
  for (const s of lista) { const p = naCena(st.ancora, s); if (livre(ocup, p)) return p; }
  const p = naCena(st.ancora, lista[0]);
  for (let n = 1; n < 8; n++) { const q = { x: p.x + 40 * n, y: p.y + 40 * n }; if (livre(ocup, q)) return q; }
  return p;
}

// ---------- tirar carta de onde ela estiver
function tirar(st, id) {
  for (const m of Object.values(st.montes)) { const i = m.indexOf(id); if (i >= 0) { m.splice(i, 1); return true; } }
  for (const m of Object.values(st.maos)) { const i = m.indexOf(id); if (i >= 0) { m.splice(i, 1); return true; } }
  if (st.mesa[id]) { delete st.mesa[id]; return true; }
  return false;
}
function descartar(st, id) {
  const k = carta(id); tirar(st, id);
  if (!k || k.tipo === "alegacao" || k.tipo === "mesa") return;          // Alegação derrubada e carta da mesa: saem do jogo
  if (k.tipo === "truque") st.montes.truques.unshift(id);
  else if (k.tipo === "escola") st.montes.descE.push(id);
  else st.montes.descJ.push(id);
}
function comprar(st, monte, para, n = 1) {
  st.maos[para] ??= [];
  let pegou = 0;
  for (let i = 0; i < n && st.montes[monte]?.length; i++) { st.maos[para].push(st.montes[monte].pop()); pegou++; }
  return pegou;
}
function alegacoesDoPonto(n, usadas = []) {
  const ks = CARTAS.filter((k) => k.tipo === "alegacao" && k.ponto === n && !k.inapta && !usadas.includes(k.id));
  // fecho (chefão) fixo no fundo, abertura fixa no topo, o meio embaralhado
  const fim = (k) => k.chefe || k.fecha;
  const fecho = ks.filter(fim).map((k) => k.id), abre = ks.filter((k) => k.abre).map((k) => k.id);
  const meio = embaralhar(ks.filter((k) => !fim(k) && !k.abre).map((k) => k.id));
  return [...fecho, ...meio, ...abre]; // o fim da lista é o topo
}
// entra uma Alegação a mais na pilha: por cima, mas sem tampar a abertura do ponto
function entrarNaPilha(st, id) {
  const p = st.montes.alegacoes;
  if (carta(p.at(-1))?.abre) p.splice(p.length - 1, 0, id); else p.push(id);
}
function recolherMesa(st) {
  for (const id of Object.keys(st.mesa)) {
    const k = carta(id); delete st.mesa[id];
    if (!k) continue;
    if (k.tipo === "arquivo") st.montes.arquivo.unshift(id);
    else if (k.tipo === "truque") st.montes.truques.unshift(id);
    else if (k.tipo === "escola") st.montes.descE.push(id);
    else if (k.tipo === "defesa" || k.tipo === "ataque") st.montes.descJ.push(id);
  }
}
function recesso(st) {
  recolherMesa(st);
  st.montes.jogadores = embaralhar([...st.montes.jogadores, ...st.montes.descJ.filter((id) => ["defesa", "ataque"].includes(carta(id)?.tipo))]);
  st.montes.arquivo = embaralhar([...st.montes.arquivo, ...st.montes.descJ.filter((id) => carta(id)?.tipo === "arquivo")]);
  st.montes.escola = embaralhar([...st.montes.escola, ...st.montes.descE]);
  st.montes.descJ = []; st.montes.descE = [];
}

// ---------- os pedidos
export const CONTADORES = {
  placar: { max: 3, r: 20, cor: "#ffd34d", nome: "Placar", ...CONTADORES_SALA.placar },
  paciencia: { max: 3, r: 20, cor: "#ff5a3c", nome: "Paciência do juiz", ...CONTADORES_SALA.paciencia },
  preparo: { max: 3, r: 20, cor: "#a6d77a", nome: "Preparo", ...CONTADORES_SALA.preparo },
};
const SO_MESTRE = new Set(["contador", "limparMesa", "porAlegacao", "montar", "desmontar", "preparar", "iniciarPonto", "testemunha", "recesso", "entregarMesa", "vincular", "texto", "inapta", "dar", "base"]);
async function executar(p, deMestre) {
  if (SO_MESTRE.has(p.acao) && !deMestre) return;
  let st = await ler();
  if (!st && p.acao !== "montar" && p.acao !== "base") return;
  const quem = p.quem, eu = nomeDe(st, quem);
  switch (p.acao) {
    case "base": st = st ?? estadoNovo(); st.base = p.base; break;
    case "montar": st = st ?? estadoNovo(); if (!st.montes) st = estadoNovo(st); st.ancora = { x: Math.round(p.x), y: Math.round(p.y) }; break;
    case "desmontar": st.ancora = null; break;
    case "preparar": st = estadoNovo(st); avisar("Tribunal: baralhos embaralhados e mãos vazias."); break;
    case "vincular": {
      if (p.pers) { st.vinc[p.pid] = p.pers; st.maos[p.pid] ??= []; }
      else { delete st.vinc[p.pid]; const m = st.maos[p.pid] ?? []; st.montes.jogadores.unshift(...m); delete st.maos[p.pid]; }
      break;
    }
    case "texto": if (p.txt?.trim()) st.textos[p.id] = p.txt.trim(); else delete st.textos[p.id]; break;
    case "iniciarPonto": {
      const n = p.n; recesso(st);
      // a Testemunha surpresa já gastou uma Alegação deste ponto? Ela não volta (recomeçar um ponto anterior libera)
      st.usadas = (st.usadas ?? []).filter((id) => carta(id)?.ponto <= n);
      st.montes.alegacoes = alegacoesDoPonto(n, st.usadas);
      st.cont = { ...(st.cont ?? { placar: 0 }), paciencia: 3, preparo: 3 };  // os dois são por ponto
      for (const pid of Object.keys(st.vinc)) comprar(st, "jogadores", pid, 3);
      comprar(st, "escola", "escola", Math.max(0, 3 - (st.maos.escola?.length ?? 0)));
      const ab = st.montes.arquivo.pop();
      if (ab) st.mesa[ab] = { face: true, pos: naCena(st.ancora, "abertura") };
      st.ponto = n;
      avisar(`Ponto ${n} começou. Cada um comprou 3 cartas${ab ? `, e o Miles abriu "${carta(ab).nome}"` : ""}.`, "INFO");
      break;
    }
    case "recesso": recesso(st); avisar("Recesso: o descarte voltou pros baralhos."); break;
    case "limparMesa": recolherMesa(st); break;
    case "contador": {
      const c = CONTADORES[p.grupo]; if (!c) return;
      st.cont ??= { placar: 0, paciencia: 3, preparo: 0 };
      const v = p.valor != null ? p.valor : (st.cont[p.grupo] ?? 0) + (p.delta ?? 0);
      st.cont[p.grupo] = Math.max(0, Math.min(c.max, v));
      break;
    }
    case "porAlegacao": {
      if (carta(p.carta)?.tipo !== "alegacao") return;
      tirar(st, p.carta);
      st.mesa[p.carta] = { face: true, pos: await destino(st, p.carta, "alegacao") };
      avisar(`A escola alega: ${carta(p.carta).nome}! ${carta(p.carta).texto}`, "WARNING");
      break;
    }
    case "testemunha": {
      // Truque do Vulto: uma Alegação do meio do próximo ponto (a abertura e o fecho de lá continuam no lugar)
      if (!st.ponto || st.ponto >= 3) return avisar("Testemunha surpresa: não há próximo ponto, o truque não dispara.", "WARNING", "LOCAL");
      if ((st.usadas ?? []).some((id) => carta(id)?.ponto === st.ponto + 1)) return avisar("A Testemunha surpresa já entrou neste ponto.", "WARNING", "LOCAL");
      const meio = CARTAS.filter((k) => k.tipo === "alegacao" && k.ponto === st.ponto + 1 && !k.abre && !k.fecha && !k.chefe && !k.inapta && !st.mesa[k.id]);
      if (!meio.length) return;
      const id = embaralhar(meio)[0].id;
      (st.usadas ??= []).push(id); entrarNaPilha(st, id);
      avisar("Testemunha surpresa! A escola ganhou mais uma Alegação.", "WARNING");
      break;
    }
    case "inapta": if (!st.montes.alegacoes.includes("p3e") && !st.mesa.p3e) { entrarNaPilha(st, "p3e"); avisar("Entrou uma nova Alegação na pilha.", "WARNING"); } break;
    case "entregarMesa": {
      for (const [pid, pers] of Object.entries(st.vinc)) {
        const id = idMesa(p.sub, pers);
        const ja = Object.values(st.maos).some((m) => m.includes(id)) || st.mesa[id];
        if (!ja) (st.maos[pid] ??= []).push(id);
      }
      avisar({ eu: "Cada um recebeu a carta Eu vi.", poke: "Cada um recebeu a carta Meu Pokémon estava lá.", ela: "Cada um recebeu a carta Ela mudou." }[p.sub] ?? "Cartas entregues.", "INFO");
      break;
    }
    case "dar": { const n = comprar(st, p.monte, p.para, p.n ?? 1); if (!n) avisar(`${NOME_MONTE[p.monte]} está vazio.`, "WARNING", "LOCAL"); break; }
    case "comprar": {
      const para = p.para ?? quem;
      if (p.monte === "escola" && !deMestre) return;
      if (p.monte !== "jogadores" && p.monte !== "escola" && !deMestre) return;
      const n = comprar(st, p.monte, para, p.n ?? 1);
      if (!n) avisar(`${NOME_MONTE[p.monte]} está vazio.`, "WARNING");
      break;
    }
    case "embaralhar": if (deMestre || p.monte === "jogadores") { embaralhar(st.montes[p.monte]); avisar(`${eu} embaralhou: ${NOME_MONTE[p.monte]}.`); } break;
    case "revelar": {
      if (!deMestre && p.monte !== "jogadores") return;
      const id = st.montes[p.monte]?.pop(); if (!id) return avisar(`${NOME_MONTE[p.monte]} está vazio.`, "WARNING");
      const slot = p.monte === "arquivo" ? "abertura" : null;
      st.mesa[id] = { face: true, pos: await destino(st, id, slot) };
      if (carta(id).tipo === "alegacao") avisar(`A escola alega: ${carta(id).nome}! ${carta(id).texto}`, "WARNING");
      break;
    }
    case "jogar": {
      const de = p.de ?? quem, mao = st.maos[de] ?? [];
      if (!mao.includes(p.carta)) return;
      if (de !== quem && !deMestre) return;
      // arrastou da mão: encaixa na casa mais perto de onde soltou; no descarte, descarta
      let onde = null;
      if (p.pos) {
        const casa = casaPerto(st, p.pos, 220);
        if (casa === "descJ" || casa === "descE") { descartar(st, p.carta); break; }
        onde = casa ? (livre(await posicoesNaMesa(), naCena(st.ancora, casa)) ? naCena(st.ancora, casa) : p.pos) : p.pos;
      }
      mao.splice(mao.indexOf(p.carta), 1);
      st.mesa[p.carta] = { face: p.face !== false, pos: onde ?? await destino(st, p.carta, p.slot) };
      const k = carta(p.carta);
      avisar(`${nomeDe(st, de)} jogou: ${p.face === false ? "uma carta virada" : k.nome}`, de === "escola" ? "WARNING" : "SUCCESS");
      if (p.comprar !== false) comprar(st, de === "escola" ? "escola" : "jogadores", de, 1);
      break;
    }
    case "passar": {
      const de = p.de ?? quem, mao = st.maos[de] ?? [];
      if (!mao.includes(p.carta) || (de !== quem && !deMestre)) return;
      mao.splice(mao.indexOf(p.carta), 1); (st.maos[p.para] ??= []).push(p.carta);
      avisar(`${nomeDe(st, de)} passou uma carta pra ${nomeDe(st, p.para)}.`);
      break;
    }
    case "descartarMao": {
      const de = p.de ?? quem, mao = st.maos[de] ?? [];
      if (!mao.includes(p.carta) || (de !== quem && !deMestre)) return;
      descartar(st, p.carta); break;
    }
    case "puxar": {
      // arrastou o monte: a carta de cima sai onde ele foi solto e o monte volta pro lugar
      const id = st.montes[p.monte]?.pop(); if (!id) break;
      const aberta = ["alegacoes", "arquivo", "descJ", "descE"].includes(p.monte);
      st.mesa[id] = { face: aberta, pos: p.pos };
      if (carta(id)?.tipo === "alegacao") avisar(`A escola alega: ${carta(id).nome}! ${carta(id).texto}`, "WARNING");
      break;
    }
    case "virar": if (st.mesa[p.carta]) st.mesa[p.carta].face = !st.mesa[p.carta].face; break;
    case "devolver": {
      if (!st.mesa[p.carta]) return;
      const para = deMestre && p.para ? p.para : quem;
      delete st.mesa[p.carta]; (st.maos[para] ??= []).push(p.carta); break;
    }
    case "descartar": if (st.mesa[p.carta]) descartar(st, p.carta); break;
    default: return;
  }
  await OBR.scene.setMetadata({ [TAG]: st });
  await sincronizar(st);
}

// ---------- itens da cena = estado
const meta = (o) => ({ [TAG]: o });
async function imagem(url, w, h, escalaDesenho, opts) {
  const dpi = await OBR.scene.grid.getDpi();
  // a imagem tem w x h pixels e deve ocupar (w/2)*ESCALA... na cena: dpi da imagem = w / (tamanho na cena / dpi da grade)
  const naCenaW = escalaDesenho, gdpi = (w / naCenaW) * dpi;
  let b = SDK.buildImage({ width: w, height: h, url, mime: "image/webp" }, { dpi: gdpi, offset: opts.offset ?? { x: w / 2, y: h / 2 } })
    .position(opts.pos).layer(opts.layer ?? "PROP").locked(!!opts.locked).name(opts.nome ?? "Tribunal").metadata(opts.meta).visible(opts.visible !== false).disableHit(!!opts.semClique);
  if (opts.z != null) b = b.zIndex(opts.z);
  return b.build();
}
function texto(txt, pos, opts = {}) {
  return SDK.buildText().textType("PLAIN").plainText(txt).position(pos).width(opts.w ?? 300).height(opts.h ?? 80)
    .fontSize(opts.s ?? 56).fontWeight(opts.peso ?? 700).fontFamily(opts.fonte ?? "Roboto").textAlign(opts.al ?? "CENTER").textAlignVertical(opts.av ?? "TOP")
    .fillColor(opts.cor ?? "#f6df96").strokeColor(opts.borda ?? "#000000").strokeWidth(opts.bw ?? 0).layer(opts.layer ?? "TEXT")
    .locked(true).disableHit(true).metadata(opts.meta).visible(opts.visible !== false).build();
}

export async function sincronizar(st) {
  if (sincronizando) { sincronizando = "de novo"; return; }
  sincronizando = true;
  try {
    do {
      if (sincronizando === "de novo") { sincronizando = true; st = await ler(); }
      await sincronizarUmaVez(st);
    } while (sincronizando === "de novo");
  } finally { sincronizando = false; }
}
async function sincronizarUmaVez(st) {
  const itens = await OBR.scene.items.getItems((i) => i.metadata?.[TAG]);
  const por = (f) => itens.filter((i) => f(i.metadata[TAG]));
  if (!st?.ancora || !st.base) { if (itens.length) await OBR.scene.items.deleteItems(itens.map((i) => i.id)); ultimaPos.clear(); return; }
  const A = st.ancora, novos = [], apagar = [], muda = new Map();
  const dpiCarta = { w: 600, h: 840, cena: CARTA.w * ESCALA };

  // fundo: sala e tapete
  for (const [id, W, H, dy] of [["sala", SALA.W, SALA.H, 0], ["tapete", TAPETE.W, TAPETE.H, TAPETE.dy]]) {
    const ja = por((m) => m.papel === "fundo" && m.id === id)[0], url = `${st.base}${id}.webp`, pos = { x: A.x, y: A.y + dy * ESCALA };
    if (!ja) novos.push(await imagem(url, W * 2, H * 2, W * ESCALA, { pos, offset: { x: 0, y: 0 }, layer: "MAP", locked: true, nome: id === "sala" ? "Tribunal: sala" : "Tribunal: tapete", meta: meta({ papel: "fundo", id }), z: -1 }));
    else if (ja.image.url !== url || ja.position.x !== pos.x || ja.position.y !== pos.y) muda.set(ja.id, { url, pos });
  }
  // montes
  for (const m of Object.keys(MONTES)) {
    const lista = st.montes[m] ?? [], n = lista.length, pos = naCena(A, m);
    const desc = m === "descJ" || m === "descE";
    const url = desc ? (n ? urlFrente(st, lista.at(-1)) : urlVersoMonte(st, "jogadores")) : urlVersoMonte(st, m);
    const ja = por((x) => x.papel === "monte" && x.monte === m)[0];
    if (!ja) novos.push(await imagem(url, 600, 840, dpiCarta.cena, { pos, nome: `${NOME_MONTE[m]} (arraste pra puxar uma carta)`, meta: meta({ papel: "monte", monte: m }), visible: n > 0, locked: false }));
    else if (ja.image.url !== url || ja.visible !== n > 0 || Math.hypot(ja.position.x - pos.x, ja.position.y - pos.y) > 1) muda.set(ja.id, { url, pos, visible: n > 0 });
    const cont = por((x) => x.papel === "contagem" && x.monte === m)[0], cpos = { x: pos.x - 150, y: pos.y + 214 }, txt = String(n);
    if (!cont) novos.push(texto(txt, cpos, { meta: meta({ papel: "contagem", monte: m }), visible: n > 0, s: 44, bw: 6 }));
    else if (cont.text.plainText !== txt || cont.visible !== n > 0 || cont.position.x !== cpos.x || cont.position.y !== cpos.y) muda.set(cont.id, { texto: txt, visible: n > 0, pos: cpos });
  }
  // contadores: luzes que acendem dentro dos soquetes da sala (apagada = escondida; o mestre ainda vê fraquinha pra clicar)
  const cont = st.cont ?? { placar: 0, paciencia: 3, preparo: 0 };
  const dpiGrade = await OBR.scene.grid.getDpi();
  for (const [g, c] of Object.entries(CONTADORES)) {
    const url = `${st.base}pip-${g}.webp`;
    for (const [i, [x, y]] of c.pos.entries()) {
      const aceso = i < (cont[g] ?? 0), pos = { x: A.x + x * ESCALA, y: A.y + y * ESCALA };
      const ja = por((m) => m.papel === "pip" && m.grupo === g && m.i === i)[0];
      if (ja && ja.type !== "IMAGE") { apagar.push(ja.id); }            // bolinha antiga (círculo chapado)
      else if (ja) { if (ja.visible !== aceso || ja.position.x !== pos.x || ja.position.y !== pos.y || ja.image.url !== url) muda.set(ja.id, { visible: aceso, pos, url }); continue; }
      // o brilho passa um pouco do soquete; o achatamento (ry) acompanha a perspectiva da mesa
      const w = c.rx * 2 * ESCALA * 1.9, h = c.ry * 2 * ESCALA * 1.9;
      novos.push(SDK.buildImage({ width: 128, height: 128, url, mime: "image/webp" }, { dpi: (128 / w) * dpiGrade, offset: { x: 64, y: 64 } })
        .scale({ x: 1, y: h / w }).position(pos).layer("PROP").locked(true).visible(aceso).name(`${c.nome} ${i + 1}`)
        .metadata(meta({ papel: "pip", grupo: g, i })).build());
    }
  }
  // cartas na mesa
  const naMesa = por((x) => x.papel === "carta");
  for (const it of naMesa) {
    const id = it.metadata[TAG].carta, info = st.mesa[id];
    if (!info) { apagar.push(it.id); ultimaPos.delete(it.id); continue; }
    const url = info.face ? urlFrente(st, id) : urlVerso(st, id);
    if (it.image.url !== url) muda.set(it.id, { url, nome: info.face ? carta(id).nome : "Carta virada" });
  }
  const temItem = new Set(naMesa.map((i) => i.metadata[TAG].carta));
  for (const [id, info] of Object.entries(st.mesa)) {
    if (temItem.has(id)) continue;
    const it = await imagem(info.face ? urlFrente(st, id) : urlVerso(st, id), 600, 840, dpiCarta.cena, { pos: info.pos, nome: info.face ? carta(id).nome : "Carta virada", meta: meta({ papel: "carta", carta: id }) });
    novos.push(it); ultimaPos.set(it.id, { ...info.pos });
    if (carta(id)?.tipo === "mesa" && st.textos[id]) {
      novos.push({ ...texto(st.textos[id], { x: info.pos.x - 125, y: info.pos.y - 50 }, { w: 250, h: 220, s: 22, peso: 500, cor: "#2d2210", al: "LEFT", fonte: "Roboto", meta: meta({ papel: "texto", carta: id }) }), attachedTo: it.id, layer: "TEXT" });
    }
  }
  // textos das cartas da mesa: some quando a carta vira
  for (const t of por((x) => x.papel === "texto")) {
    const info = st.mesa[t.metadata[TAG].carta];
    if (!info) apagar.push(t.id); else if (t.visible !== info.face) muda.set(t.id, { visible: info.face });
  }

  if (apagar.length) await OBR.scene.items.deleteItems(apagar);
  if (muda.size) await OBR.scene.items.updateItems([...muda.keys()], (its) => {
    for (const it of its) {
      const m = muda.get(it.id);
      if (m.url) it.image.url = m.url;
      if (m.pos) it.position = m.pos;
      if (m.visible != null) it.visible = m.visible;
      if (m.texto != null) it.text.plainText = m.texto;
      if (m.nome) it.name = m.nome;
      if (m.pip != null) { it.style.fillOpacity = m.pip; it.style.strokeOpacity = m.pip > 0.5 ? 0.9 : 0; }
    }
  });
  if (novos.length) await OBR.scene.items.addItems(novos);
}

// ---------- arrastar: encaixa nas casas e descarta quando solta no descarte
const ENCAIXES = ["abertura", "ataque", "alegacao", "retruca", "cob1", "cob2", "descJ", "descE"];
function casaPerto(st, p, raio) {
  let melhor = null, dist = raio;
  for (const s of ENCAIXES) { const q = naCena(st.ancora, s), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < dist) { dist = d; melhor = s; } }
  return melhor;
}
let meuId = null;
async function aoMudarItens(itens) {
  const st = await ler(); if (!st?.ancora) return;
  const ajustes = [], descartes = [];
  for (const it of itens) {
    const m = it.metadata?.[TAG];
    if (m?.papel === "monte") {
      const casa = naCena(st.ancora, m.monte), d = Math.hypot(casa.x - it.position.x, casa.y - it.position.y);
      if (d < 1) continue;
      if (d > 90 && (st.montes[m.monte]?.length ?? 0) > 0) {
        let alvo = { x: Math.round(it.position.x), y: Math.round(it.position.y) }, dist = 170;
        for (const s of ENCAIXES.slice(0, 6)) { const p = naCena(st.ancora, s), dd = Math.hypot(p.x - alvo.x, p.y - alvo.y); if (dd < dist) { dist = dd; alvo = p; } }
        enfileirar({ acao: "puxar", monte: m.monte, pos: alvo }, true);
      }
      ajustes.push([it.id, casa]);
      continue;
    }
    if (m?.papel !== "carta") continue;
    const antes = ultimaPos.get(it.id);
    if (antes && Math.hypot(antes.x - it.position.x, antes.y - it.position.y) < 1) continue;
    // soltou a carta da mesa na bandeja da mão: vai pra mão de quem arrastou
    // (o mestre vê várias linhas: a linha onde soltou diz de quem é a mão)
    const por = it.lastModifiedUserId, ehMestre = por === meuId;
    const linha = linhaEm(st.ancora, it.position, ehMestre ? donosDoMestre(st).length : 1);
    if (linha >= 0) {
      const para = ehMestre ? donosDoMestre(st)[linha] : st.vinc?.[por] ? por : null;
      if (para) { enfileirar({ acao: "devolver", carta: m.carta, para }, true); continue; }
    }
    let melhor = null, dist = 170;
    for (const s of ENCAIXES) { const p = naCena(st.ancora, s), d = Math.hypot(p.x - it.position.x, p.y - it.position.y); if (d < dist) { dist = d; melhor = s; } }
    if (melhor === "descJ" || melhor === "descE") { descartes.push(m.carta); continue; }
    const alvo = melhor ? naCena(st.ancora, melhor) : it.position;
    ultimaPos.set(it.id, { ...alvo });
    if (melhor && dist > 1) ajustes.push([it.id, alvo]);
  }
  if (ajustes.length) await OBR.scene.items.updateItems(ajustes.map((a) => a[0]), (its) => { for (const it of its) { const a = ajustes.find((x) => x[0] === it.id); it.position = a[1]; } });
  for (const id of descartes) enfileirar({ acao: "descartar", carta: id }, true);
}

function enfileirar(p, deMestre) {
  fila = fila.then(() => executar(p, deMestre)).catch((e) => { console.error("[tribunal]", e); OBR.notification.show(`Tribunal: ${e.message}`, "ERROR"); });
  return fila;
}

export async function iniciar(_OBR, _SDK) {
  OBR = _OBR; SDK = _SDK; meuId = await OBR.player.getId();
  const mestres = async () => new Set((await OBR.party.getPlayers()).filter((x) => x.role === "GM").map((x) => x.connectionId));
  const eu = await OBR.player.getConnectionId();
  OBR.broadcast.onMessage(CANAL, async (ev) => {
    const deMestre = ev.connectionId === eu || (await mestres()).has(ev.connectionId);
    enfileirar(ev.data, deMestre);
  });
  OBR.scene.items.onChange((its) => { fila = fila.then(() => aoMudarItens(its)).catch((e) => console.error("[tribunal] encaixe", e)); });
  // a sala pode abrir sem cena, ou a cena pode demorar: só lê quando ela estiver pronta
  const comecar = () => { fila = fila.then(async () => { if (!(await OBR.scene.isReady())) return; const st = await ler(); if (st) await sincronizar(st); }).catch((e) => console.error("[tribunal] início", e)); };
  OBR.scene.onReadyChange((pronta) => { ultimaPos.clear(); if (pronta) comecar(); });
  comecar();
}
