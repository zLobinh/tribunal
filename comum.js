// Tribunal: coisas usadas por todas as janelas.
import { carta } from "./cartas.js?v=20";

export const TAG = "futuropoke/tribunal";        // metadata da cena (estado) e dos itens
export const CANAL = "futuropoke.tribunal/cmd";  // pedidos pro motor (roda no mestre)
export const AVISO = "futuropoke.tribunal/aviso"; // avisos pra todo mundo
export const POPOVER_MAO = "futuropoke.tribunal/mao";

// as artes desta versão da extensão (commit fixo do mapas-e-carros). O motor troca sozinho a base salva na cena.
export const BASE = "https://raw.githubusercontent.com/zLobinh/mapas-e-carros/048dddf8999b7adcb5d3164c709573f601c8ced5/tribunal/v3/";

// figura de meio corpo: um nome pronto ("teca") ou { u, w, h } de uma testemunha criada pelo mestre
export const urlFigura = (f) => (f?.u ?? `${BASE}p-${f}.webp`);

export const NOME_MONTE = { jogadores: "Baralho dos jogadores", arquivo: "Arquivo do Miles", alegacoes: "Alegações do ponto", escola: "Defesas da escola", truques: "Truques do Vulto", descJ: "Descarte dos jogadores", descE: "Descarte da escola" };

// imagem de uma carta (frente) e do verso dela
export function urlFrente(st, id) {
  const k = carta(id); if (!k || !st?.base) return null;
  return k.tipo === "mesa" ? `${st.base}mesa-${k.sub}.webp` : `${st.base}${id}.webp`;
}
const VERSO_DE = { defesa: "rangers", ataque: "rangers", arquivo: "arquivo", mesa: "rangers", alegacao: "alegacoes", escola: "naranja", truque: "truques" };
export const urlVerso = (st, id) => (st?.base ? `${st.base}verso-${VERSO_DE[carta(id)?.tipo] ?? "rangers"}.webp` : null);
export const urlVersoMonte = (st, monte) => (st?.base ? `${st.base}verso-${{ jogadores: "rangers", arquivo: "arquivo", alegacoes: "alegacoes", escola: "naranja", truques: "truques" }[monte]}.webp` : null);

// arte da bandeja da mão de cada dono ("Escola" ou o nome do personagem)
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const bandejaId = (dono) => `bandeja-${slug(dono)}`;
export const urlBandeja = (st, dono) => (st?.base ? `${st.base}${bandejaId(dono)}.webp` : null);

// manda um pedido pro motor (inclusive o do próprio mestre)
export async function pedir(OBR, acao, dados = {}) {
  const quem = await OBR.player.getId();
  await OBR.broadcast.sendMessage(CANAL, { acao, quem, ...dados }, { destination: "ALL" });
}

// o texto que o jogador escreveu ("Ela mudou"), dentro do papel da carta: a letra encolhe até 17 e, se ainda não couber, corta e manda ampliar.
// Devolve o que mostrar, o tamanho da letra e a caixa em relação ao centro da carta (na cena: 300 x 420)
let lapis = null;
export function textoDaCarta(txt) {
  const caixa = { dx: -118, dy: -86, w: 236, h: 240 }, alt = 1.2, fim = "… (amplie pra ler)";
  lapis ??= document.createElement("canvas").getContext("2d");
  const linhas = (t, s) => {
    lapis.font = `500 ${s}px Roboto, Arial, sans-serif`;
    const max = caixa.w * 0.95, larg = (x) => lapis.measureText(x).width; let n = 0;
    for (const par of t.split("\n")) {
      let atual = ""; n++;
      for (const p of par.split(/\s+/)) {
        const junto = atual ? `${atual} ${p}` : p;
        if (larg(junto) <= max) { atual = junto; continue; }
        if (atual) n++;
        n += Math.max(0, Math.ceil(larg(p) / max) - 1); atual = p;   // palavra maior que a linha
      }
    }
    return n;
  };
  const cabe = (t, s) => linhas(t, s) * s * alt <= caixa.h;
  for (let s = 22; s >= 17; s--) if (cabe(txt, s)) return { txt, s, alt, ...caixa };
  let a = 0, b = txt.length;                                          // o maior começo que cabe junto com o aviso
  while (a < b) { const m = Math.ceil((a + b) / 2); if (cabe(txt.slice(0, m).trimEnd() + fim, 17)) a = m; else b = m - 1; }
  return { txt: txt.slice(0, a).replace(/\s+\S*$/, "") + fim, s: 17, alt, ...caixa };
}
// a carta grande na tela. A que tem texto escrito abre do tamanho da tela, e o texto vem inteiro
export async function ampliarCarta(OBR, st, id) {
  let h = 616;
  if (st.textos?.[id]) try { h = Math.max(616, Math.min(920, Math.round(await OBR.viewport.getHeight()) - 60)); } catch {}
  const url = new URL(`ver.html?v=20&id=${encodeURIComponent(id)}&u=${encodeURIComponent(urlFrente(st, id))}`, document.baseURI).href;
  return OBR.modal.open({ id: "futuropoke.tribunal/ver", url, width: Math.round((h * 440) / 616), height: h });
}

// quem é quem: id do jogador -> personagem
// a questão de cada ponto (na cena de abertura e na faixa em cima da sala)
export const QUESTAO = { 1: "Houve negligência?", 2: "Quem matou o Bronzor?", 3: "A licença da Lyra" };
export const nomeDe = (st, pid) => (pid === "escola" ? "Escola" : st?.vinc?.[pid] ?? "Jogador");
