// Tribunal: o motor. Roda SÓ no navegador do mestre (fundo.html). Recebe os pedidos de todo mundo,
// mexe no estado (metadata da cena) e mantém os itens do tapete iguais ao estado.
import { CARTAS, ICONES, PERSONAGENS, carta, idMesa, DONO, testemunha, valeNo } from "./cartas.js?v=20";
import { avisoDe } from "./quadro.js?v=20";
import { TAG, CANAL, AVISO, BASE, urlFrente, urlVerso, urlVersoMonte, nomeDe, NOME_MONTE, QUESTAO, urlFigura, textoDaCarta } from "./comum.js?v=20";
import { GOLPES, impede, impedeProtesto, retrucaNaMesa, pedeAgora, depoente, ultimaCobertura } from "./golpes.js?v=20";
import { chegou, mexer } from "./falas.js?v=20";
import { ESCALA, CARTA, SALA, TAPETE, FAIXA, MESA_SLOTS, MONTES, GUIA, GUIAS, naCena, CONTADORES_SALA, donosDoMestre, ligados, linhaEm, LUGARES, alturaDe } from "./layout.js?v=20";

let OBR, SDK, fila = Promise.resolve(), ultimaPos = new Map(), sincronizando = false;

const embaralhar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ler = async () => (await OBR.scene.getMetadata())[TAG] ?? null;
// cena: como o aviso aparece por cima da tela (cena.html): { t: "grito" | "fala" | "faixa" | "prova", ... }. Sem cena = recado pequeno.
// As falas escritas não saem direto: passam pelo mestre (falas.js), que mostra quando quiser.
const avisar = (txt, tipo = "DEFAULT", para = "ALL", cena = undefined) => (para === "ALL" && cena?.t === "fala") ? chegou(OBR, { txt, tipo, cena }) : OBR.broadcast.sendMessage(AVISO, { txt, tipo, ...(cena ? { cena } : {}) }, { destination: para });
const fala = (st, id, nome, extra = {}) => ({ t: "fala", nome, lado: "vulto", retrato: "vulto", titulo: carta(id).nome, txt: carta(id).texto, img: urlFrente(st, id), ...extra });
const VULTO = "Dr. Vulto";
const rostoDe = (st, pid) => (PERSONAGENS.includes(st.vinc?.[pid]) ? st.vinc[pid].toLowerCase() : undefined);
const juiz = (txt, sub, bom) => ({ t: "grito", txt, sub, rosto: "juiz", lado: bom ? "juiz" : "ruim" });
const alega = (st, id) => avisar(`A escola alega: ${carta(id).nome}! ${carta(id).texto}`, "WARNING", "ALL", fala(st, id, VULTO));

export function estadoNovo(antigo = {}) {
  const ids = (t) => CARTAS.filter((k) => t.includes(k.tipo)).map((k) => k.id);
  const maos = { escola: [] };
  for (const pid of Object.keys(antigo.vinc ?? {})) maos[pid] = [];
  return {
    v: 1, base: antigo.base ?? BASE, ancora: antigo.ancora ?? null, vinc: antigo.vinc ?? {}, textos: antigo.textos ?? {},
    ponto: 0,
    montes: { jogadores: embaralhar(ids(["defesa", "ataque"]).filter((id) => !carta(id).so)), arquivo: embaralhar(ids(["arquivo"]).filter((id) => valeNo(carta(id), 1))), alegacoes: [], escola: embaralhar(ids(["escola"]).filter((id) => !carta(id).so)), truques: embaralhar(ids(["truque"])), descJ: [], descE: [] },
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
  // depois da Retruca, a cobertura nova tem casa própria
  const cob = st.retrucas && retrucaNaMesa(st) ? ["cob3", "cob2", "cob1"] : ["cob1", "cob2", "cob3"];
  const por = { defesa: cob, arquivo: cob, mesa: cob, ataque: ["ataque"], escola: ["retruca"], alegacao: ["alegacao"], truque: ["retruca"] }[k.tipo] ?? ["cob1"];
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
  if (k.tipo === "truque") st.montes.truques.unshift(id);           // vai pro fundo: só repete depois de sair os 5
  else if (k.tipo === "escola") st.montes.descE.push(id);
  else st.montes.descJ.push(id);
}
// tamanho da mão, igual pra todos. O jogador repõe quando a jogada é resolvida; o Vulto só quando faz uma Alegação nova:
// retrucar gasta o que ele teria pra responder ao Ataque
const MAO = 3;
const doBaralho = (id) => ["defesa", "ataque"].includes(carta(id)?.tipo);
// carta usada só volta quando o baralho acaba
function reporBaralho(st, monte) {
  if (st.montes[monte]?.length) return;
  const [desc, serve] = monte === "jogadores" ? ["descJ", doBaralho] : monte === "escola" ? ["descE", (id) => carta(id)?.tipo === "escola"] : [];
  if (!desc) return;
  st.montes[monte] = embaralhar(st.montes[desc].filter(serve));
  st.montes[desc] = st.montes[desc].filter((id) => !serve(id));
}
// quem jogou só compra quando a prova vale: até o mestre julgar, a compra fica pendente em st.cobs
const devendo = (st, para) => (st.cobs ?? []).filter((c) => c.de === para && !c.abertura).length;
const completar = (st, monte, para) => comprar(st, monte, para, Math.max(0, MAO - (st.maos[para]?.length ?? 0) - devendo(st, para)));
function acertarCompras(st) {
  for (const c of st.cobs ?? []) if (!c.abertura && st.vinc[c.de] && (st.maos[c.de]?.length ?? 0) < MAO) comprar(st, "jogadores", c.de, 1);
  delete st.cobs;
}
// começo do ponto n: saem as provas exclusivas dos outros pontos (inclusive das mãos) e entram as deste
function trocarProvas(st, n) {
  const arq = (id) => carta(id)?.tipo === "arquivo", fica = (id) => !(doBaralho(id) || arq(id)) || valeNo(carta(id), n);
  for (const dono of Object.keys(st.maos)) st.maos[dono] = st.maos[dono].filter(fica);
  st.montes.jogadores = st.montes.jogadores.filter(fica);
  // recomeçou o ponto: as que estreiam nele voltam pro baralho. A que já foi usada num ponto anterior continua gasta
  st.montes.descJ = st.montes.descJ.filter((id) => !doBaralho(id) || !carta(id).so || (valeNo(carta(id), n) && [].concat(carta(id).so)[0] !== n));
  const onde = new Set([...Object.values(st.montes).flat(), ...Object.values(st.maos).flat(), ...Object.keys(st.mesa)]);
  const entram = CARTAS.filter((k) => doBaralho(k.id) && valeNo(k, n) && !onde.has(k.id)).map((k) => k.id);
  st.montes.jogadores = embaralhar([...st.montes.jogadores, ...entram]);
  // o Arquivo do Miles se refaz a cada ponto (o recesso já devolveu o que foi usado). Só falta o que alguém guardou na mão
  const guardadas = new Set(Object.values(st.maos).flat());
  st.montes.arquivo = embaralhar(CARTAS.filter((k) => k.tipo === "arquivo" && valeNo(k, n) && !guardadas.has(k.id)).map((k) => k.id));
  // o baralho do Vulto troca do mesmo jeito (o recesso já devolveu o descarte dele)
  const serve = (id) => carta(id)?.tipo === "escola" && valeNo(carta(id), n);
  st.maos.escola = (st.maos.escola ?? []).filter(serve);
  st.montes.escola = embaralhar(CARTAS.map((k) => k.id).filter((id) => serve(id) && !st.maos.escola.includes(id)));
}
// ---------- a mão é do personagem, não da conexão: quem sai e volta pode chegar com outro código
const donosDe = (st, pers, menos) => Object.keys(st.vinc).filter((x) => x !== menos && st.vinc[x] === pers).sort((a, b) => (st.maos[b]?.length ?? 0) - (st.maos[a]?.length ?? 0));
// desliga o jogador e devolve as cartas pros montes (a carta escrita por ele sai: ENTREGAR "ELA MUDOU" dá de novo)
function soltarMao(st, pid) {
  const m = st.maos[pid] ?? [];
  st.montes.jogadores.unshift(...m.filter(doBaralho)); st.montes.arquivo.unshift(...m.filter((id) => carta(id)?.tipo === "arquivo"));
  if (st.bolso?.quem === pid) { st.montes.arquivo.unshift(...st.bolso.ids); delete st.bolso; }
  if (st.protesto?.lado === "rangers" && st.protesto.quem === pid) delete st.protesto;
  if (st.depo?.perguntou) st.depo.perguntou = st.depo.perguntou.filter((x) => x !== pid);
  delete st.maos[pid]; delete st.vinc[pid];
}
// o personagem de "de" vai pra "para", com a mão. Se "para" já tinha um personagem, os dois trocam
function passarMao(st, de, para) {
  const pers = st.vinc[para], mao = st.maos[de] ?? [], outra = st.maos[para] ?? [], vira = (x) => (x === de ? para : x === para ? de : x);
  st.vinc[para] = st.vinc[de];
  if (pers) { st.maos[para] = mao; st.vinc[de] = pers; st.maos[de] = outra; }
  else { st.maos[para] = [...mao, ...outra]; delete st.vinc[de]; delete st.maos[de]; }
  for (const c of st.cobs ?? []) c.de = vira(c.de);
  if (st.bolso) st.bolso.quem = vira(st.bolso.quem);
  if (st.protesto?.lado === "rangers") st.protesto.quem = vira(st.protesto.quem);
  if (st.depo?.perguntou) st.depo.perguntou = st.depo.perguntou.map(vira);
}
// quem está ligado mas saiu da sala. Devolve se mudou alguma coisa
async function verPresenca(st, avisa = false) {
  const antes = JSON.stringify([st.fora ?? [], st.vinc]), jaFora = st.fora ?? [];
  const na = new Set([meuId, ...(await OBR.party.getPlayers()).map((x) => x.id)]);
  // dois ligados ao mesmo personagem (sobra das versões antigas): fica quem está na sala
  for (const pid of Object.keys(st.vinc)) if (!na.has(pid) && donosDe(st, st.vinc[pid], pid).some((x) => na.has(x))) soltarMao(st, pid);
  st.fora = Object.keys(st.vinc).filter((pid) => !na.has(pid));
  if (st.ponto) for (const pid of jaFora) if (na.has(pid) && st.vinc[pid]) completar(st, "jogadores", pid); // voltou: completa a mão
  if (avisa) for (const pid of st.fora) if (!jaFora.includes(pid)) avisar(`${nomeDe(st, pid)} saiu da sala. A mão ficou guardada: em QUEM É QUEM, dá pra passar pra outra pessoa.`, "INFO", "LOCAL");
  return JSON.stringify([st.fora, st.vinc]) !== antes;
}
// ---------- o Vulto joga sozinho
const verAviso = (id) => { const b = avisoDe(carta(id)?.nome); if (b) avisar(`Só você vê: ${b}`, "INFO", "LOCAL"); };
const temAlgum = (a, b) => a.some((x) => b.includes(x));
function perderAlegacao(st) {
  // o Ataque derruba uma da pilha, nunca o fecho; se só sobrou o fecho, o Vulto não retruca nele
  const p = st.montes.alegacoes, soltas = p.filter((id) => !carta(id).fecha && !carta(id).chefe);
  if (soltas.length) { const id = soltas.at(-1); tirar(st, id); return `A escola retira uma Alegação: ${carta(id).nome}.`; }
  if (p.length) { st.semRetruca = true; return "Só sobrou a última Alegação da escola: nela, o Vulto não vai poder retrucar."; }
  return "A escola não tem mais Alegações na pilha.";
}
// o aviso da Alegação vem antes da testemunha que entra com ela
function comecarAlegacao(st, id) {
  st.nAleg = (st.nAleg ?? 0) + 1; st.retrucas = 0; delete st.contra;
  // se algum ícone do Vulto só existe no descarte dele, o descarte volta pro baralho antes da compra: perder um Ataque é azar, nunca falta de carta
  const tem = (ids) => new Set(ids.flatMap((x) => carta(x)?.icones ?? [])), vivos = tem([...(st.maos.escola ?? []), ...st.montes.escola]), gasta = st.montes.descE.filter((x) => carta(x)?.tipo === "escola");
  if ([...tem(gasta)].some((i) => !vivos.has(i))) { st.montes.escola = embaralhar([...st.montes.escola, ...gasta]); st.montes.descE = st.montes.descE.filter((x) => !gasta.includes(x)); }
  completar(st, "escola", "escola");
  alega(st, id); verAviso(id);
  if (carta(id).cena) { chamar(st, carta(id).depoe, "vulto"); return; }   // depoimento: quem fala é a testemunha, sem ícone
  st.ultimaE = carta(id).icones;
}
// um Truque por Alegação, e só quando o mestre quer: nenhum entra sozinho
function usarTruque(st, t) {
  if (!st.montes.truques.includes(t)) return false;
  tirar(st, t);
  st.mesa[t] = { face: true, pos: naCena(st.ancora, "truqueNaMesa") };
  if (t === "t1") for (const pid of ligados(st)) {
    const m = st.maos[pid] ?? [], leva = m.filter(doBaralho);       // as cartas escritas pelos jogadores ficam
    if (leva.length) { const c = embaralhar(leva)[0]; m.splice(m.indexOf(c), 1); st.montes.descJ.push(c); }
  }
  avisar(`Truque do Vulto: ${carta(t).nome}! ${carta(t).nota}`, "WARNING", "ALL", fala(st, t, "Truque do Vulto", { nota: carta(t).nota }));
  return true;
}
// ---------- depoimento: a cena é RP; aqui só ficam a chamada, as contas e o resultado
const alegacaoNaMesa = (st) => Object.keys(st.mesa).find((id) => carta(id)?.tipo === "alegacao");
function chamar(st, id, lado, nova) {
  const t = testemunha(id) ?? (nova?.nome ? nova : null); if (!t) return false;
  st.depo = { id, lado: lado ?? t.lado, perguntou: [], mentiras: 0 };
  if (t === nova) st.depo.t = { nome: t.nome, titulo: t.titulo, lado: t.lado, foto: t.foto, mentiras: t.mentiras }; // criada pelo mestre: só o que é público
  (st.depos ??= {})[st.depo.lado] = (st.depos[st.depo.lado] ?? 0) + 1;
  const vulto = st.depo.lado === "vulto", quem = vulto ? "O Vulto chama" : "Os Rangers chamam", tipo = vulto ? "WARNING" : "INFO";
  avisar(`${quem}: ${t.nome}!`, tipo, "ALL", { t: "faixa", titulo: t.nome, lado: st.depo.lado, txt: `${quem} pra depor.` });
  if (t.fala) avisar(`${t.nome}: "${t.fala}"`, tipo, "ALL", { t: "fala", nome: t.nome, lado: st.depo.lado, titulo: t.titulo || (vulto ? "Testemunha da escola" : "Testemunha dos Rangers"), txt: `"${t.fala}"`, foto: t.foto ?? undefined });
  return true;
}
// fim da rodada: recolhe a mesa; a prova que ainda está na Abertura fica
async function limpar(st) {
  acertarCompras(st);
  // a posição que vale é a do item na cena: a Abertura arrastada pra Cobertura foi usada
  const ab = naCena(st.ancora, "abertura"), its = await OBR.scene.items.getItems((i) => i.metadata?.[TAG]?.papel === "carta");
  recolherMesa(st, new Set(its.filter((i) => carta(i.metadata[TAG].carta)?.tipo === "arquivo" && Math.hypot(i.position.x - ab.x, i.position.y - ab.y) < 80).map((i) => i.metadata[TAG].carta)));
}
function fecharPonto(st, quem, txt) {
  st.fim = quem; delete st.protesto; delete st.depo;
  if (quem === "rangers") { st.cont.placar = Math.min(3, (st.cont.placar ?? 0) + 1); (st.ganhos ??= {})[st.ponto] = true; }
  avisar(`${txt} ${quem === "rangers" ? "Ponto dos Rangers!" : "Ponto da escola!"}`, quem === "rangers" ? "SUCCESS" : "WARNING", "ALL", { t: "faixa", titulo: quem === "rangers" ? "Ponto dos Rangers!" : "Ponto da escola!", lado: quem === "rangers" ? "rangers" : "vulto", txt: `${txt} Placar: ${st.cont.placar ?? 0} de 3.` });
}
const perderPaciencia = (st) => { st.cont.paciencia = Math.max(0, (st.cont.paciencia ?? 3) - 1); return sobrouPaciencia(st); };
const sobrouPaciencia = (st) => (st.cont.paciencia ? `Paciência do juiz: ${st.cont.paciencia}.` : "A paciência do juiz acabou!");
const avisarFim = (txt, tipo, nome) => avisar(txt, tipo, "ALL", { t: "faixa", titulo: nome, txt: txt.replace(nome, "").trim().replace(/^./, (c) => c.toUpperCase()), lado: tipo === "SUCCESS" ? "rangers" : tipo === "WARNING" ? "vulto" : "juiz" });
// res: "ajudou" quem chamou | "empate" | "virou" contra quem chamou
function fecharDepo(st, res) {
  const d = st.depo; if (!d) return false;
  const nome = depoente(d)?.nome ?? "A testemunha", al = alegacaoNaMesa(st), cena = al && carta(al).cena && d.lado === "vulto";
  st.autos ??= {}; delete st.depo; delete st.protesto;
  const avisar = (txt, tipo) => avisarFim(txt, tipo, nome);
  const cai = () => { if (!al) return ""; delete st.mesa[al]; return ` Cai a Alegação: ${carta(al).nome}.`; };
  if (d.lado === "rangers") {
    if (res === "ajudou") avisar(`${nome} ajudou os Rangers!${cai()}`, "SUCCESS");
    else if (res === "virou") { st.autos.vulto = (st.autos.vulto ?? 0) + 1; avisar(`${nome} virou contra os Rangers. O Vulto guarda essa frase nos autos.`, "WARNING"); }
    else avisar(`${nome} foi dispensado(a). Nada mudou.`);
  } else if (res === "virou") {
    if (cena) avisar(`${nome} se enrolou!${cai()}`, "SUCCESS");
    else { st.autos.rangers = (st.autos.rangers ?? 0) + 1; avisar(`${nome} virou contra o Vulto! Os Rangers guardam essa frase nos autos.`, "SUCCESS"); }
  } else if (res === "ajudou") {
    if (cena) { perderPaciencia(st); cai(); avisar(`${nome} convenceu o juiz. Ele perde 1 de paciência.`, "WARNING"); }
    else avisar(`${nome} ajudou o Vulto. Esta Alegação não pode mais ser coberta com estrela.`, "WARNING");
  } else { if (cena) cai(); avisar(`${nome} foi dispensado(a). Nada mudou.`); }
  return true;
}
// as provas que já passaram pela mesa: o PROTESTO pode mostrar qualquer uma delas
const anexar = (st, id) => { if (["defesa", "arquivo"].includes(carta(id)?.tipo)) { st.provas ??= []; if (!st.provas.includes(id)) st.provas.push(id); } };
// a cena pode ter sido salva por uma versão antiga: cartas que não existem mais somem
function tirarVelhas(st) {
  if (!st?.montes) return;
  for (const o of [st.montes, st.maos]) for (const k of Object.keys(o)) o[k] = o[k].filter((id) => carta(id));
  for (const id of Object.keys(st.mesa)) if (!carta(id)) delete st.mesa[id];
}
// mestre clica em "O VULTO RESPONDE": Ataque na mesa sem resposta primeiro; senão, retruca a Alegação
async function vultoResponde(st) {
  const mao = st.maos.escola ?? [], naMesa = Object.keys(st.mesa), nomes = (ics) => ics.map((i) => ICONES[i].nome).join(" ou ");
  const melhor = (ics, guardar) => mao.filter((id) => temAlgum(carta(id).icones, ics))
    .sort((a, b) => (guardar ? 1 : -1) * ((carta(a).forte ? 1 : 0) - (carta(b).forte ? 1 : 0)) || carta(a).icones.length - carta(b).icones.length)[0];
  const jogar = async (id, alvo) => {
    mao.splice(mao.indexOf(id), 1);
    st.mesa[id] = { face: true, alvo, pos: await destino(st, id) };
    st.ultimaE = carta(id).icones; verAviso(id);
  };
  const ataque = naMesa.find((id) => carta(id)?.tipo === "ataque" && !st.mesa[id].respondido);
  if (ataque) {
    // Contradição! pede a última carta da escola: se ela ainda não jogou nenhuma neste ponto, não tem o que contradizer
    if (carta(ataque).icones.includes("ultima") && !st.ultimaE) { avisar("A escola ainda não jogou nenhuma carta neste ponto. \"Contradição!\" não vale: devolva pra mão de quem jogou.", "WARNING", "LOCAL"); return false; }
    st.mesa[ataque].respondido = true;
    const pede = carta(ataque).icones, grupos = pede.includes("ultima") ? [st.ultimaE ?? []] : pede.map((i) => [i]);
    // o Ataque pesado pede 2 cartas: com menos que isso na mão, ele compra até ter 2 (senão seria impossível defender)
    if (mao.length < grupos.length) comprar(st, "escola", "escola", grupos.length - mao.length);
    const ordem = [...mao].sort((a, b) => (carta(a).forte ? 1 : 0) - (carta(b).forte ? 1 : 0) || carta(a).icones.length - carta(b).icones.length);
    // tenta todas as combinações: uma carta de dois ícones não pode ser gasta no ícone errado
    const achar = (gs, ja) => { if (!gs.length) return ja; for (const x of ordem) if (!ja.includes(x) && temAlgum(carta(x).icones, gs[0])) { const r = achar(gs.slice(1), [...ja, x]); if (r) return r; } return null; };
    const usa = achar(grupos, []);
    if (!usa) { const r = perderAlegacao(st); avisar(`O Vulto não tem resposta! ${r}`, "SUCCESS", "ALL", { t: "faixa", titulo: "O Vulto não tem resposta!", txt: r, lado: "rangers" }); return true; }
    for (const id of usa) await jogar(id, ataque);
    for (const id of usa) avisar(`O Vulto responde ao Ataque: ${carta(id).nome}. ${carta(id).texto}`, "WARNING", "ALL", fala(st, id, VULTO, { nota: "Ele respondeu ao Ataque." }));
    return true;
  }
  const al = naMesa.find((id) => carta(id)?.tipo === "alegacao");
  if (!al) { avisar("Não tem Alegação nem Ataque na mesa pro Vulto responder.", "WARNING", "LOCAL"); return false; }
  if (carta(al).cena) { avisar("Aqui quem fala é a testemunha. Use a parte DEPOIMENTO.", "WARNING", "LOCAL"); return false; }
  const max = st.semRetruca ? 0 : st.mesa.t3 ? 2 : 1;
  if ((st.retrucas ?? 0) >= max) { avisar(max ? "O Vulto já retrucou nesta Alegação." : "O Vulto não pode retrucar nesta Alegação.", "WARNING", "LOCAL"); return false; }
  const resta = pedeAgora(st, al), pedidos = resta.length ? resta : carta(al).icones, id = melhor(pedidos, false);
  if (!id) { avisar("O Vulto não tem como retrucar.", "SUCCESS", "ALL", { t: "faixa", titulo: "O Vulto não tem como retrucar!", lado: "rangers" }); st.retrucas = max; return true; }
  const comum = carta(id).icones.filter((i) => pedidos.includes(i)), cubram = `Cubram de novo com ${resta.length ? nomes(comum) : "qualquer Prova"}.${carta(id).nota ? ` ${carta(id).nota}` : ""}`;
  await jogar(id, al); st.retrucas = (st.retrucas ?? 0) + 1;
  avisar(`O Vulto retruca: ${carta(id).nome}! ${carta(id).texto} ${cubram}`, "WARNING", "ALL", fala(st, id, VULTO, { nota: cubram }));
  return true;
}
function comprar(st, monte, para, n = 1) {
  st.maos[para] ??= [];
  let pegou = 0;
  for (let i = 0; i < n; i++) {
    reporBaralho(st, monte);
    if (!st.montes[monte]?.length) break;
    st.maos[para].push(st.montes[monte].pop()); pegou++; }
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
// (só a Inapta usa) entra uma Alegação a mais na pilha: por cima, mas sem tampar a abertura do ponto
function entrarNaPilha(st, id) {
  const p = st.montes.alegacoes;
  if (carta(p.at(-1))?.abre) p.splice(p.length - 1, 0, id); else p.push(id);
}
// ficam: cartas do Arquivo que continuam na Abertura (null = recolhe tudo, até elas)
function recolherMesa(st, ficam = null) {
  for (const id of Object.keys(st.mesa)) {
    const k = carta(id);
    if (ficam?.has(id)) continue;                                   // ninguém usou ainda
    delete st.mesa[id];
    if (ficam && k?.tipo === "arquivo") { anexar(st, id); st.montes.descJ.push(id); continue; }
    if (!k) continue;
    if (k.tipo === "arquivo") st.montes.arquivo.unshift(id);
    else if (k.tipo === "truque") st.montes.truques.unshift(id);
    else if (k.tipo === "escola") st.montes.descE.push(id);
    else if (k.tipo === "defesa" || k.tipo === "ataque") st.montes.descJ.push(id);
  }
}
function recesso(st) {
  acertarCompras(st); recolherMesa(st); delete st.protesto; delete st.contra;
  if (st.bolso) { st.montes.arquivo.unshift(...st.bolso.ids); delete st.bolso; }
  // as provas usadas pelos jogadores ficam no descarte: só voltam se o baralho acabar
  st.montes.arquivo = embaralhar([...st.montes.arquivo, ...st.montes.descJ.filter((id) => carta(id)?.tipo === "arquivo")]);
  st.montes.escola = embaralhar([...st.montes.escola, ...st.montes.descE]);
  st.montes.descJ = st.montes.descJ.filter((id) => carta(id)?.tipo !== "arquivo"); st.montes.descE = [];
}

// ---------- os pedidos
export const CONTADORES = {
  placar: { max: 3, r: 20, cor: "#ffd34d", nome: "Placar", ...CONTADORES_SALA.placar },
  paciencia: { max: 3, r: 20, cor: "#ff5a3c", nome: "Paciência do juiz", ...CONTADORES_SALA.paciencia },
  preparo: { max: 3, r: 20, cor: "#a6d77a", nome: "Preparo", ...CONTADORES_SALA.preparo },
};
const SO_MESTRE = new Set(["contador", "limparMesa", "porAlegacao", "montar", "desmontar", "preparar", "iniciarPonto", "vulto", "perdeAlegacao", "recesso", "entregarMesa", "vincular", "presenca", "faixa", "texto", "inapta", "dar", "base", "depor", "perguntou", "protesto", "largarProtesto", "fecharDepo", "usarAutos", "derrubada", "ficouDePe", "naoConvenceu", "usouAbertura", "figuras", "truque"]);
async function executar(p, deMestre) {
  if (SO_MESTRE.has(p.acao) && !deMestre) return;
  let st = await ler();
  if (!st && p.acao !== "montar" && p.acao !== "base") return;
  tirarVelhas(st);
  const quem = p.quem, eu = nomeDe(st, quem);
  switch (p.acao) {
    case "base": st = st ?? estadoNovo(); st.base = p.base; break;
    case "montar": st = st ?? estadoNovo(); if (!st.montes) st = estadoNovo(st); st.ancora = { x: Math.round(p.x), y: Math.round(p.y) }; break;
    case "desmontar": st.ancora = null; break;
    case "preparar": st = { ...estadoNovo(st), semFiguras: st.semFiguras }; await mexer(OBR, "limpar"); avisar("Tribunal: baralhos embaralhados e mãos vazias."); break;
    case "vincular": {
      if (!p.pers) soltarMao(st, p.pid);
      else if (st.vinc[p.pid] !== p.pers) {
        // a mão é do personagem: se ele já era de alguém, a mão vem junto
        const outros = donosDe(st, p.pers, p.pid);
        if (outros.length) { passarMao(st, outros[0], p.pid); outros.slice(1).forEach((x) => soltarMao(st, x)); }
        else { st.vinc[p.pid] = p.pers; st.maos[p.pid] ??= []; }
      }
      await verPresenca(st);
      break;
    }
    case "faixa": if (!st.ponto || st.faixa === st.ponto) return; st.faixa = st.ponto; break;
    case "presenca": if (!(await verPresenca(st, p.avisa))) return; break;
    case "texto": if (p.txt?.trim()) st.textos[p.id] = p.txt.trim(); else delete st.textos[p.id]; break;
    case "iniciarPonto": {
      const n = p.n; recesso(st); delete st.fim; await mexer(OBR, "limpar");
      delete st.faixa; setTimeout(() => enfileirar({ acao: "faixa" }, true), 6000); // a faixa passa na tela de todos e depois fica em cima da sala
      st.montes.alegacoes = alegacoesDoPonto(n);
      st.ponto = n; st.nAleg = 0; st.retrucas = 0; st.semRetruca = false; st.ultimaE = null; delete st.usadas; delete st.depo; st.depos = {};
      st.cont = { ...(st.cont ?? { placar: 0 }), paciencia: 3, preparo: 3 };  // os dois são por ponto
      if (st.ganhos?.[n]) { st.cont.placar = Math.max(0, (st.cont.placar ?? 0) - 1); delete st.ganhos[n]; } // refazendo um ponto já ganho: a vitória antiga sai do placar
      trocarProvas(st, n);
      for (const pid of ligados(st)) completar(st, "jogadores", pid);
      completar(st, "escola", "escola");
      const ab = st.montes.arquivo.pop();
      if (ab) st.mesa[ab] = { face: true, pos: naCena(st.ancora, "abertura") };
      avisar(`Ponto ${n} começou. ${n > 1 ? "Entraram provas novas, e cada" : "Cada"} um completou 3 cartas${ab ? `, e o Miles abriu "${carta(ab).nome}"` : ""}.`, "INFO", "ALL", { t: "faixa", titulo: `Questão ${n}: ${QUESTAO[n]}`, lado: "miles", txt: `${n > 1 ? "Entraram provas novas, e cada" : "Cada"} um completou 3 cartas.${ab ? ` O Miles abriu "${carta(ab).nome}".` : ""}` });
      break;
    }
    case "recesso": recesso(st); avisar("Recesso: a mesa foi recolhida.", "DEFAULT", "ALL", { t: "faixa", titulo: "Recesso", txt: "A mesa foi recolhida.", lado: "juiz" }); break;
    case "limparMesa": {
      await limpar(st);
      break;
    }
    // ---------- o fim de cada Alegação, na mão do mestre
    case "derrubada": case "ficouDePe": {
      const al = alegacaoNaMesa(st), caiu = p.acao === "derrubada";
      if (!al) { avisar("Não tem Alegação na mesa.", "WARNING", "LOCAL"); return; }
      if (st.depo) { avisar("Tem alguém depondo. Feche o depoimento primeiro.", "WARNING", "LOCAL"); return; }
      const nome = carta(al).nome; await limpar(st); delete st.mesa[al]; delete st.contra; delete st.protesto;
      const r = caiu ? "" : perderPaciencia(st), resta = st.montes.alegacoes.length;
      if (!st.cont.paciencia || !resta) { if (st.cont.paciencia && caiu) fecharPonto(st, "rangers", `Caiu a última Alegação: ${nome}.`); } // o resto fecha no fim de executar
      else if (caiu) avisar(`Alegação derrubada: ${nome}!`, "SUCCESS", "ALL", { t: "faixa", titulo: "Alegação derrubada!", txt: `Cai "${nome}". ${resta === 1 ? "Falta 1" : `Faltam ${resta}`} na pilha da escola.`, lado: "rangers" });
      else avisar(`"${nome}" ficou de pé. ${r}`, "WARNING", "ALL", juiz("ORDEM!", `A alegação ficou de pé. ${r}`, false));
      break;
    }
    // o ícone bate, mas a explicação não ligou a prova à Alegação: a carta volta e o jogador passa a vez
    case "naoConvenceu": {
      const c = ultimaCobertura(st); if (!c) { avisar("Nenhuma carta dos jogadores pra devolver.", "WARNING", "LOCAL"); return; }
      st.cobs = st.cobs.filter((x) => x !== c);
      if (c.abertura) {
        const pos = naCena(st.ancora, "abertura"), its = await OBR.scene.items.getItems((i) => i.metadata?.[TAG]?.papel === "carta" && i.metadata[TAG].carta === c.carta);
        st.mesa[c.carta].pos = pos; for (const i of its) ultimaPos.set(i.id, { ...pos });
        if (its.length) await OBR.scene.items.updateItems(its.map((i) => i.id), (xs) => { for (const x of xs) x.position = pos; });
      } else {
        if (c.nova) st.provas = (st.provas ?? []).filter((x) => x !== c.carta);
        if (st.vinc[c.de]) { delete st.mesa[c.carta]; (st.maos[c.de] ??= []).push(c.carta); } else descartar(st, c.carta); // quem jogou já saiu
      }
      const n = st.vinc[c.de] ?? "Jogador", txt = c.abertura ? `"${carta(c.carta).nome}" volta pra Abertura. ${n} passa a vez.` : `"${carta(c.carta).nome}" volta pra mão de ${n}, que passa a vez.`;
      avisar(`Não convenceu! ${txt}`, "WARNING", "ALL", { t: "faixa", titulo: "Não convenceu!", txt, lado: "juiz" });
      break;
    }
    case "truque": {
      const al = alegacaoNaMesa(st), t = p.carta ?? st.montes.truques.at(-1);
      const nao = !al ? "O Truque precisa de uma Alegação na mesa." : carta(al).cena ? "No depoimento não entra Truque." : Object.keys(st.mesa).some((id) => carta(id)?.tipo === "truque") ? "Já tem um Truque nesta Alegação." : "";
      if (nao) { avisar(nao, "WARNING", "LOCAL"); return; }
      if (!usarTruque(st, t)) return;
      break;
    }
    case "usouAbertura": if (!st.mesa[p.carta]) return; (st.cobs ??= []).push({ carta: p.carta, de: p.por, abertura: true }); break;
    case "figuras": st.semFiguras = !p.mostra; break;
    case "vulto": if (!(await vultoResponde(st))) return; acertarCompras(st); break; // se ele respondeu, a carta dos jogadores valeu
    case "perdeAlegacao": { const r = perderAlegacao(st); avisar(r, "SUCCESS", "ALL", { t: "faixa", titulo: "A escola recua!", txt: r, lado: "rangers" }); break; }
    case "depor": if (!chamar(st, p.id, p.lado, p.t)) return; break;
    case "perguntou": { const l = st.depo?.perguntou; if (!l) return; const i = l.indexOf(p.pid); if (i >= 0) l.splice(i, 1); else l.push(p.pid); break; }
    // ---------- PROTESTO: alguém aperta o botão na mão, mostra a prova e o mestre decide como juiz
    case "protestar": {
      const lado = p.lado === "vulto" && deMestre ? "vulto" : "rangers", nao = impedeProtesto(st, lado);
      if (nao) { avisar(nao, "WARNING", "ALL", { so: quem }); return; }
      st.protesto = { lado, quem };
      if (lado === "vulto") {
        if (st.depo.vulto) avisar("Ele já protestou nesta testemunha. Repita só se a sua cola mandar.", "INFO", "LOCAL");
        st.depo.vulto = (st.depo.vulto ?? 0) + 1;
        avisar("O Vulto: PROTESTO! Vocês têm uma frase pra ligar a pergunta ao caso.", "WARNING", "ALL", { t: "grito", txt: "PROTESTO!!", lado, rosto: "vulto", sub: "Vocês têm uma frase pra ligar a pergunta ao caso" });
      } else avisar(`${eu}: PROTESTO! Aponte a frase e mostre a prova.`, "SUCCESS", "ALL", { t: "grito", txt: "PROTESTO!!", lado: "miles", rosto: "miles", quem: rostoDe(st, quem), sub: `${eu}, aponte a frase e mostre a prova` });
      break;
    }
    // a prova do PROTESTO: da mão, da mesa ou dos autos. Só mostra; quem gasta (ou não) é a decisão do juiz
    case "mostrar": {
      if (st.protesto?.lado !== "rangers" || (quem !== st.protesto.quem && !deMestre)) { avisar("Só quem protestou mostra a prova.", "WARNING", "ALL", { so: quem }); return; }
      const dono = st.protesto.quem, tem = (st.maos[dono] ?? []).includes(p.carta) || st.mesa[p.carta]?.face || (st.provas ?? []).includes(p.carta);
      if (!tem) return;
      st.protesto.prova = p.carta;
      avisar(`${nomeDe(st, dono)} mostra: ${carta(p.carta).nome}`, "SUCCESS", "ALL", { t: "prova", img: urlFrente(st, p.carta), txt: `${nomeDe(st, dono)} mostra a prova`, lado: "rangers" });
      break;
    }
    case "largarProtesto": if (!st.protesto) return; delete st.protesto; avisar("O protesto foi retirado."); break;
    case "protesto": {
      const pr = st.protesto; delete st.protesto;
      if (pr?.lado === "vulto") {
        avisar(p.certo ? "Protesto do Vulto aceito: a pergunta não vale." : "Protesto do Vulto negado: a testemunha tem que responder.", p.certo ? "WARNING" : "SUCCESS", "ALL", p.certo ? juiz("ACEITO!", "A pergunta não vale", false) : juiz("NEGADO!", "A testemunha tem que responder", true));
        break;
      }
      if (st.depo?.lado !== "vulto") return;
      if (!p.certo) { const r = perderPaciencia(st); avisar("PROTESTO negado! A prova não contradiz a frase. O juiz perde 1 de paciência.", "WARNING", "ALL", juiz("NEGADO!", `A prova não contradiz a frase. ${r}`, false)); break; }
      // contradisse: a carta da mão é gasta e fica nos autos
      const mao = st.maos[pr?.quem];
      if (pr?.prova && mao?.includes(pr.prova)) { anexar(st, pr.prova); descartar(st, pr.prova); if (mao.length < MAO) comprar(st, "jogadores", pr.quem, 1); }
      const pede = depoente(st.depo)?.mentiras ?? 1; st.depo.mentiras++;
      const falta = st.depo.mentiras < pede ? " Mas a testemunha ainda se segura." : "";
      avisar(`PROTESTO aceito! A mentira caiu.${falta}`, "SUCCESS", "ALL", juiz("ACEITO!", `A mentira caiu.${falta}`, true));
      if (!falta) fecharDepo(st, "virou");
      break;
    }
    // ---------- os golpes do Miles: qualquer jogador chama, o Preparo é de todos
    case "golpe": {
      const G = GOLPES[p.g], gratis = !!p.gratis && deMestre; if (!G) return;
      const nao = impede(st, p.g, gratis); if (nao) { avisar(nao, "WARNING", "ALL", { so: quem }); return; }
      if (!gratis) st.cont.preparo -= G.custo;
      const al = alegacaoNaMesa(st); let sub = "";
      if (p.g === "semFundamento") {
        if (st.depo) sub = "A pergunta do Vulto cai"; else { const r = retrucaNaMesa(st); sub = `Cai a retruca: ${carta(r).nome}`; descartar(st, r); }
      } else if (p.g === "bolso") { st.bolso = { quem, ids: [st.montes.arquivo.pop(), st.montes.arquivo.pop()].filter(Boolean) }; sub = st.vinc[quem] ? `${eu} escolhe a prova` : "Escolham a prova"; }
      else if (p.g === "quisDizer") sub = "O ícone errado conta como o certo";
      else if (p.g === "contra") { st.contra = al; const r = pedeAgora(st, al); sub = r.length ? `Agora só pede ${r.map((i) => ICONES[i].nome).join(" e ")}` : "Perdeu o RELATO: qualquer Prova serve"; }
      avisar(`Miles: ${G.grito} ${sub}.`, "SUCCESS", "ALL", { t: "grito", txt: G.grito, lado: "miles", rosto: "miles", sub });
      break;
    }
    case "bolsoFica": {
      const B = st.bolso; if (!B?.ids.includes(p.carta) || (quem !== B.quem && !deMestre)) return;
      const para = st.vinc[p.para] ? p.para : st.vinc[B.quem] ? B.quem : null; if (!para) return;
      (st.maos[para] ??= []).push(p.carta); st.montes.arquivo.unshift(...B.ids.filter((id) => id !== p.carta)); delete st.bolso;
      avisar(`O Miles entregou uma prova do bolso pra ${nomeDe(st, para)}.`, "SUCCESS"); break;
    }
    case "fecharDepo": if (!fecharDepo(st, p.res)) return; break;
    case "usarAutos": {
      if (!st.autos?.[p.lado]) return;
      st.autos[p.lado]--; avisar(`${p.lado === "vulto" ? "O Vulto usa" : "Os Rangers usam"} a frase que estava nos autos.`, p.lado === "vulto" ? "WARNING" : "SUCCESS"); break;
    }
    case "contador": {
      const c = CONTADORES[p.grupo]; if (!c) return;
      st.cont ??= { placar: 0, paciencia: 3, preparo: 0 };
      const v = p.valor != null ? p.valor : (st.cont[p.grupo] ?? 0) + (p.delta ?? 0), antes = st.cont[p.grupo] ?? 0;
      st.cont[p.grupo] = Math.max(0, Math.min(c.max, v));
      if (p.grupo === "paciencia" && st.cont.paciencia < antes) avisar(`O juiz bate o martelo! ${sobrouPaciencia(st)}`, "WARNING", "ALL", juiz("ORDEM!", sobrouPaciencia(st), false));
      if (p.grupo === "placar" && st.cont.placar > antes) avisar(`Ponto dos Rangers! Placar: ${st.cont.placar}.`, "SUCCESS", "ALL", { t: "faixa", titulo: "Ponto dos Rangers!", txt: `Placar: ${st.cont.placar} de 3`, lado: "rangers" });
      break;
    }
    case "porAlegacao": {
      if (carta(p.carta)?.tipo !== "alegacao") return;
      if (!alegacaoNaMesa(st)) await limpar(st);                    // sobrou o Ataque da rodada passada
      tirar(st, p.carta);
      const vaga = Object.keys(st.mesa).some((id) => carta(id)?.tipo === "alegacao") ? await destino(st, p.carta, "alegacao") : naCena(st.ancora, "alegacao");
      st.mesa[p.carta] = { face: true, pos: vaga };
      comecarAlegacao(st, p.carta);
      break;
    }
    case "inapta": if (!st.montes.alegacoes.includes("p3e") && !st.mesa.p3e) { entrarNaPilha(st, "p3e"); avisar("Entrou uma nova Alegação na pilha.", "WARNING"); } break;
    case "entregarMesa": {
      for (const [pid, pers] of Object.entries(st.vinc)) {
        const id = idMesa(p.sub, pers);
        const ja = Object.values(st.maos).some((m) => m.includes(id)) || st.mesa[id];
        if (!ja) (st.maos[pid] ??= []).push(id);
      }
      avisar({ ela: "Cada um recebeu a carta Ela mudou." }[p.sub] ?? "Cartas entregues.", "INFO");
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
      if (carta(id).tipo === "alegacao") comecarAlegacao(st, id);
      break;
    }
    case "jogar": {
      const de = p.de ?? quem, mao = st.maos[de] ?? [];
      if (!mao.includes(p.carta)) return;
      if (de !== quem && !deMestre) return;
      if (st.protesto?.lado === "rangers" && st.protesto.quem === de) return executar({ acao: "mostrar", quem, carta: p.carta }, deMestre); // no PROTESTO, arrastar pra mesa mostra a prova
      // arrastou da mão: encaixa na casa mais perto de onde soltou; no descarte, descarta
      let onde = null;
      if (p.pos) {
        const casa = casaPerto(st, p.pos, 220);
        if (casa === "descJ" || casa === "descE") { descartar(st, p.carta); break; }
        onde = casa ? (livre(await posicoesNaMesa(), naCena(st.ancora, casa)) ? naCena(st.ancora, casa) : p.pos) : p.pos;
      }
      mao.splice(mao.indexOf(p.carta), 1);
      st.mesa[p.carta] = { face: p.face !== false, pos: onde ?? await destino(st, p.carta, p.slot) };
      const k = carta(p.carta), nova = !(st.provas ?? []).includes(p.carta); if (p.face !== false) anexar(st, p.carta);
      if (k.tipo === "escola") {
        // arrastada na mão, a carta do Vulto responde ao Ataque que está na mesa ou retruca a Alegação, igual ao botão
        const at = Object.keys(st.mesa).find((id) => carta(id)?.tipo === "ataque"), alvo = at ?? alegacaoNaMesa(st);
        st.ultimaE = k.icones; if (alvo) st.mesa[p.carta].alvo = alvo;
        if (at) st.mesa[at].respondido = true; else if (alvo) st.retrucas = (st.retrucas ?? 0) + 1;
        acertarCompras(st);
      } else if (de !== "escola") (st.cobs ??= []).push({ carta: p.carta, de, nova });
      avisar(`${nomeDe(st, de)} jogou: ${p.face === false ? "uma carta virada" : k.nome}`, de === "escola" ? "WARNING" : "SUCCESS");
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
      if (carta(id)?.tipo === "alegacao") comecarAlegacao(st, id);
      break;
    }
    case "virar": if (st.mesa[p.carta]) st.mesa[p.carta].face = !st.mesa[p.carta].face; break;
    case "devolver": {
      if (!st.mesa[p.carta]) return;
      const para = deMestre && p.para ? p.para : quem;
      delete st.mesa[p.carta]; (st.maos[para] ??= []).push(p.carta);
      if (st.cobs) st.cobs = st.cobs.filter((c) => c.carta !== p.carta);   // voltou pra mão: não compra por ela
      break;
    }
    case "descartar": if (st.mesa[p.carta]) descartar(st, p.carta); break;
    default: return;
  }
  // o ponto acaba por qualquer caminho: botão, depoimento, protesto negado ou bolinha marcada na sala
  if (st.fim === "escola" && st.cont.paciencia) delete st.fim;       // o mestre devolveu a paciência
  if (st.ponto && !st.fim && !st.cont.paciencia) fecharPonto(st, "escola", "A paciência do juiz acabou.");
  else if (st.ponto && !st.fim && st.nAleg && !st.depo && !st.montes.alegacoes.length && !alegacaoNaMesa(st)) fecharPonto(st, "rangers", "A escola não tem mais Alegações.");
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
    .fontSize(opts.s ?? 56).lineHeight(opts.lh ?? 1.5).fontWeight(opts.peso ?? 700).fontFamily(opts.fonte ?? "Roboto").textAlign(opts.al ?? "CENTER").textAlignVertical(opts.av ?? "TOP")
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
function figurasDaSala(st) {
  const r = new Map(); if (st.semFiguras) return r;
  const por = (q, foto, [x, y], nome, z, alt = alturaDe(foto, z < 2)) => r.set(q, { url: urlFigura(foto), w: foto.w ?? 360, h: foto.h ?? 440, alt: foto.w ? Math.min(alt, (alt * 1.1 * foto.h) / foto.w) : alt, pos: { x: st.ancora.x + x * ESCALA, y: st.ancora.y + y * ESCALA }, nome, z });
  const d = st.depo, t = depoente(d);
  por("juiz", "juiz", LUGARES.juiz, "o juiz", 1); por("vulto", "vulto", LUGARES.vulto, "Dr. Vulto", 3);
  if (d?.id !== "clavell") por("clavell", "clavell", LUGARES.cliente, "Diretor Clavell", 2);
  if (t?.foto) por("testemunha", t.foto, LUGARES.testemunha, t.nome, 1);
  const time = ["Miles", ...PERSONAGENS.filter((n) => ligados(st).some((pid) => st.vinc[pid] === n))];
  time.forEach((n, i) => por(n, n.toLowerCase(), LUGARES.rangers(i, time.length), n, 10 - i)); // o Miles na frente
  return r;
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
  // a questão do ponto, em cima da sala
  const fx = por((m) => m.papel === "faixa"), urlFx = `${st.base}faixa-${st.faixa}.webp`, posFx = { x: A.x, y: A.y + FAIXA.dy * ESCALA };
  if (!st.faixa) apagar.push(...fx.map((i) => i.id));
  else if (!fx[0]) novos.push(await imagem(urlFx, FAIXA.W * 2, FAIXA.H * 2, FAIXA.W * ESCALA, { pos: posFx, offset: { x: 0, y: 0 }, layer: "MAP", locked: true, nome: "Tribunal: questão do ponto", meta: meta({ papel: "faixa" }), z: -1 }));
  else if (fx[0].image.url !== urlFx || fx[0].position.x !== posFx.x || fx[0].position.y !== posFx.y) muda.set(fx[0].id, { url: urlFx, pos: posFx });
  // quadros de regras, à esquerda
  for (const [id, { dx, dy }] of Object.entries(GUIAS)) {
    const ja = por((m) => m.papel === "fundo" && m.id === id)[0], url = `${st.base}${id}.webp`, pos = { x: A.x + dx * ESCALA, y: A.y + dy * ESCALA };
    if (!ja) novos.push(await imagem(url, GUIA.W * 2, GUIA.H * 2, GUIA.W * ESCALA, { pos, offset: { x: 0, y: 0 }, layer: "MAP", locked: true, nome: "Tribunal: regras", meta: meta({ papel: "fundo", id }), z: -1 }));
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
  // os personagens na sala: juiz, Miles, Vulto e o cliente dele, quem está ligado agora e quem está depondo
  const quer = figurasDaSala(st), figs = por((x) => x.papel === "figura");
  for (const it of figs) { const f = quer.get(it.metadata[TAG].q); if (!f || it.image.url !== f.url || it.metadata[TAG].alt !== f.alt || Math.hypot(it.position.x - f.pos.x, it.position.y - f.pos.y) > 1) apagar.push(it.id); else quer.delete(it.metadata[TAG].q); }
  for (const [q, f] of quer) novos.push(await imagem(f.url, f.w, f.h, (f.alt * f.w) / f.h * ESCALA, { pos: f.pos, offset: { x: f.w / 2, y: f.h }, locked: true, semClique: true, nome: `Tribunal: ${f.nome}`, meta: meta({ papel: "figura", q, alt: f.alt }), z: f.z }));
  // cartas na mesa
  const naMesa = por((x) => x.papel === "carta");
  for (const it of naMesa) {
    const id = it.metadata[TAG].carta, info = st.mesa[id];
    if (!info) { apagar.push(it.id); ultimaPos.delete(it.id); continue; }
    const url = info.face ? urlFrente(st, id) : urlVerso(st, id);
    if (it.image.url !== url) muda.set(it.id, { url, nome: info.face ? carta(id).nome : "Carta virada" });
  }
  const temItem = new Set(naMesa.map((i) => i.metadata[TAG].carta));
  const foraDoLugar = (t, dela, txt) => { const c = textoDaCarta(txt); return Math.hypot(t.position.x - dela.position.x - c.dx, t.position.y - dela.position.y - c.dy) > 2; };
  const escrever = (id, itemId, p) => {
    const txt = carta(id)?.tipo === "mesa" ? st.textos[id] : null; if (!txt) return;
    const c = textoDaCarta(txt);
    novos.push({ ...texto(c.txt, { x: p.x + c.dx, y: p.y + c.dy }, { w: c.w, h: c.h, s: c.s, lh: c.alt, peso: 500, cor: "#2d2210", al: "LEFT", visible: st.mesa[id].face, meta: meta({ papel: "texto", carta: id, txt }) }), attachedTo: itemId, layer: "TEXT" });
  };
  for (const [id, info] of Object.entries(st.mesa)) {
    if (temItem.has(id)) continue;
    const it = await imagem(info.face ? urlFrente(st, id) : urlVerso(st, id), 600, 840, dpiCarta.cena, { pos: info.pos, nome: info.face ? carta(id).nome : "Carta virada", meta: meta({ papel: "carta", carta: id }) });
    novos.push(it); ultimaPos.set(it.id, { ...info.pos });
    escrever(id, it.id, info.pos);
  }
  // textos das cartas da mesa: some quando a carta vira
  for (const t of por((x) => x.papel === "texto")) {
    const info = st.mesa[t.metadata[TAG].carta];
    const novo = st.textos[t.metadata[TAG].carta], dela = naMesa.find((i) => i.metadata[TAG].carta === t.metadata[TAG].carta);
    if (!info) apagar.push(t.id);
    else if (t.metadata[TAG].txt !== novo || (dela && foraDoLugar(t, dela, novo))) { apagar.push(t.id); if (dela) escrever(t.metadata[TAG].carta, dela.id, dela.position); } // corrigiram o texto no painel, ou a carta andou sem ele
    else if (t.visible !== info.face) muda.set(t.id, { visible: info.face });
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
const ENCAIXES = ["abertura", "ataque", "alegacao", "retruca", "cob1", "cob2", "cob3", "descJ", "descE"];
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
    const ab = naCena(st.ancora, "abertura");
    if (melhor?.startsWith("cob") && antes && carta(m.carta)?.tipo === "arquivo" && Math.hypot(antes.x - ab.x, antes.y - ab.y) < 90) enfileirar({ acao: "usouAbertura", carta: m.carta, por }, true);
  }
  if (ajustes.length) await OBR.scene.items.updateItems(ajustes.map((a) => a[0]), (its) => { for (const it of its) { const a = ajustes.find((x) => x[0] === it.id); it.position = a[1]; } });
  if (itens.some((i) => ajustes.some((a) => a[0] === i.id) && carta(i.metadata[TAG].carta)?.tipo === "mesa")) await sincronizar(st); // o texto escrito encaixa junto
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
  // entrou ou saiu alguém: espera 4 s, porque uma queda rápida de internet também parece saída
  let relogio = 0; const presenca = (avisa) => { clearTimeout(relogio); relogio = setTimeout(() => enfileirar({ acao: "presenca", avisa }, true), 4000); };
  OBR.party.onChange(() => presenca(true));
  // a sala pode abrir sem cena, ou a cena pode demorar: só lê quando ela estiver pronta
  const comecar = () => { fila = fila.then(async () => { if (!(await OBR.scene.isReady())) return; const st = await ler(); if (!st) return; if (st.base !== BASE || (st.ponto && st.faixa !== st.ponto)) { st.base = BASE; if (st.ponto) st.faixa = st.ponto; tirarVelhas(st); await OBR.scene.setMetadata({ [TAG]: st }); } await sincronizar(st); }).catch((e) => console.error("[tribunal] início", e)); };
  OBR.scene.onReadyChange((pronta) => { ultimaPos.clear(); if (pronta) { comecar(); presenca(false); } });
  comecar(); presenca(false);
}
