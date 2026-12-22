// Tribunal: coisas usadas por todas as janelas.
import { carta } from "./cartas.js?v=16";

export const TAG = "futuropoke/tribunal";        // metadata da cena (estado) e dos itens
export const CANAL = "futuropoke.tribunal/cmd";  // pedidos pro motor (roda no mestre)
export const AVISO = "futuropoke.tribunal/aviso"; // avisos pra todo mundo
export const POPOVER_MAO = "futuropoke.tribunal/mao";

// as artes desta versão da extensão (commit fixo do mapas-e-carros). O motor troca sozinho a base salva na cena.
export const BASE = "https://raw.githubusercontent.com/zLobinh/mapas-e-carros/25007ec7621d915b7d3ec3cf9fbec4436f30b2db/tribunal/v3/";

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

// quem é quem: id do jogador -> personagem
// a questão de cada ponto (na cena de abertura e na faixa em cima da sala)
export const QUESTAO = { 1: "Houve negligência?", 2: "Quem matou o Bronzor?", 3: "A licença da Lyra" };
export const nomeDe = (st, pid) => (pid === "escola" ? "Escola" : st?.vinc?.[pid] ?? "Jogador");
