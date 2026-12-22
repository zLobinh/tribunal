// Tribunal: geometria. Tudo em "unidades de desenho"; na cena cada unidade vale ESCALA pixels.
export const ESCALA = 2;
export const CARTA = { w: 150, h: 210 };            // tamanho da carta no desenho (na cena: 300 x 420)
export const SALA = { W: 1560, H: 650 }; // vista de frente (render do 3D); os tokens de corpo inteiro ficam em cima
// encaixes dos contadores na sala (bolinhas que acendem). rx/ry: tamanho da bolinha no desenho
export const CONTADORES_SALA = {  // posições medidas projetando os soquetes 3D (teste/cena3d.html) na imagem
  placar: { rx: 8, ry: 8, pos: [[524.5, 189.8], [524.5, 217.8], [524.5, 245.9]] },
  paciencia: { rx: 8, ry: 8, pos: [[1029.8, 189.8], [1029.8, 217.8], [1029.8, 245.9]] },
  preparo: { rx: 10, ry: 2.6, pos: [[467.3, 416.8], [511.1, 416.8], [554.8, 416.8]] },
};
// onde cada um fica na sala: [centro, base], medido na imagem. A base é a beirada de trás do móvel, então a pessoa parece estar atrás dele
// (mesa dos Rangers: x 427 a 779; mesa da escola: 920 a 1314; bancada do juiz: y 351; banco da testemunha: x 1075 a 1115)
const FILA = [482, 542, 599, 657, 713];
export const LUGARES = { juiz: [787, 351], vulto: [1190, 403], cliente: [1268, 403], testemunha: [1094, 359],
  rangers: (i, n) => [n > 4 ? FILA[Math.min(i, 4)] : 482 + i * 72, 403] };
// altura da figura na mesa, por pessoa: os desenhos têm cabeças de tamanhos diferentes, e isto iguala. Quem está no fundo da sala encolhe
const ALTURA = { miles: 138, lyra: 134, noah: 130, alexandre: 104, dorazzo: 124, vulto: 134, clavell: 108, teca: 138, miriam: 114, jacq: 122, zavier: 122, ludger: 118, pokemon: 178, juiz: 138 };
export const alturaDe = (foto, noFundo) => (ALTURA[foto] ?? 118) * (noFundo ? 0.61 : 1);
export const TAPETE = { W: 1560, H: 650, dy: 690 }; // o tapete fica logo abaixo da sala
export const FAIXA = { W: 1560, H: 120, dy: -135 };  // a questão do ponto, em cima da sala
// centro de cada casa do tapete (relativo ao canto do tapete)
export const MESA_SLOTS = {
  arquivo: { x: 125, y: 230 }, abertura: { x: 305, y: 230 },
  jogadores: { x: 125, y: 480 }, descJ: { x: 305, y: 480 },
  ataque: { x: 533, y: 230 }, alegacao: { x: 780, y: 236 }, retruca: { x: 1027, y: 230 },
  truqueNaMesa: { x: 1070, y: 480 },   // o Truque que o mestre usou nesta Alegação
  cob3: { x: 520, y: 480 }, cob1: { x: 690, y: 480 }, cob2: { x: 860, y: 480 }, // cob3: a cobertura nova, depois da Retruca
  alegacoes: { x: 1241, y: 230 }, truques: { x: 1431, y: 230 },
  escola: { x: 1241, y: 480 }, descE: { x: 1431, y: 480 },
};
// casas que guardam montes (o resto recebe cartas jogadas)
export const MONTES = { jogadores: "jogadores", arquivo: "arquivo", alegacoes: "alegacoes", escola: "escola", truques: "truques", descJ: "descJ", descE: "descE" };

// a mão de cada um: bandeja logo abaixo do tapete (na cena, em pixels). Cada jogador só vê as próprias cartas ali.
export const BANDEJA = { dy: 40, h: 300 }; // em unidades de desenho: distância do tapete e altura
// linha i: 0 é a mão de quem olha (o mestre vê a da escola e, abaixo, uma linha por jogador)
export const bandeja = (ancora, i = 0) => ({ x: ancora.x, y: ancora.y + (TAPETE.dy + TAPETE.H + BANDEJA.dy + i * (BANDEJA.h + 20)) * ESCALA, w: TAPETE.W * ESCALA, h: BANDEJA.h * ESCALA });
// os botões da bandeja (centro e largura, em unidades de desenho, a partir do canto dela). As cartas ficam no meio.
export const BOTAO = { W: 300, H: 120 };
export const BOTOES = { protesto: { x: 225, y: 178, w: 380 }, miles: { x: 1335, y: 178, w: 380 }, aceito: { x: 1340, y: 124, w: 250 }, negado: { x: 1340, y: 222, w: 250 } };
export const LADO_BOTAO = 430;
// quem está ligado a um personagem e na sala agora (st.fora: ligados que saíram; a mão deles fica guardada, fora do mapa)
export const ligados = (st) => Object.keys(st?.vinc ?? {}).filter((pid) => !st.fora?.includes(pid));
// as mãos que o mestre vê, na ordem das linhas
export const donosDoMestre = (st) => ["escola", ...ligados(st)];
// em que linha da bandeja caiu um ponto (ou -1)
export function linhaEm(ancora, p, n) {
  const B0 = bandeja(ancora, 0);
  if (p.x < B0.x - 200 || p.x > B0.x + B0.w + 200 || p.y < B0.y - 40) return -1;
  for (let i = 0; i < n; i++) { const B = bandeja(ancora, i); if (p.y < B.y + B.h + 20) return i; }
  return n - 1;
}

// os quadros de regras, todos à esquerda (dx: distância do canto esquerdo do tapete; dy: do topo da sala)
export const GUIA = { W: 520, H: 650 };
export const GUIAS = {
  "guia-rodada": { dx: -(GUIA.W + 20), dy: TAPETE.dy }, "guia-casas": { dx: -2 * (GUIA.W + 20), dy: TAPETE.dy },
  "guia-depoimento": { dx: -(GUIA.W + 20), dy: 0 }, "guia-protesto": { dx: -2 * (GUIA.W + 20), dy: 0 },
  "guia-miles": { dx: -3 * (GUIA.W + 20), dy: TAPETE.dy }, "guia-pokemon": { dx: -3 * (GUIA.W + 20), dy: 0 },
};
// o quadro do mestre, à direita (quadro.js): só ele vê
export const QUADRO = { W: 1000, H: TAPETE.dy + TAPETE.H, dx: TAPETE.W + 20 };

// posição na cena de uma casa do tapete
export const naCena = (ancora, slot) => ({ x: ancora.x + MESA_SLOTS[slot].x * ESCALA, y: ancora.y + (TAPETE.dy + MESA_SLOTS[slot].y) * ESCALA });
