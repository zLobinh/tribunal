// Tribunal: geometria. Tudo em "unidades de desenho"; na cena cada unidade vale ESCALA pixels.
export const ESCALA = 2;
export const CARTA = { w: 150, h: 210 };            // tamanho da carta no desenho (na cena: 300 x 420)
export const SALA = { W: 1560, H: 650 }; // vista de frente (render do 3D); os tokens de corpo inteiro ficam em cima
// encaixes dos contadores na sala (bolinhas que acendem). rx/ry: tamanho da bolinha no desenho
export const CONTADORES_SALA = {
  placar: { rx: 15, ry: 15, pos: [[531, 176], [531, 216], [531, 256]] },     // quadro na parede, à esquerda do juiz
  paciencia: { rx: 15, ry: 15, pos: [[1022, 176], [1022, 216], [1022, 256]] }, // quadro na parede, à direita do juiz
  preparo: { rx: 17, ry: 6.5, pos: [[468, 424], [514, 424], [560, 424]] },     // fichas em cima da mesa dos Rangers
};export const TAPETE = { W: 1560, H: 650, dy: 690 }; // o tapete fica logo abaixo da sala
// centro de cada casa do tapete (relativo ao canto do tapete)
export const MESA_SLOTS = {
  arquivo: { x: 125, y: 230 }, abertura: { x: 305, y: 230 },
  jogadores: { x: 125, y: 480 }, descJ: { x: 305, y: 480 },
  ataque: { x: 533, y: 230 }, alegacao: { x: 780, y: 236 }, retruca: { x: 1027, y: 230 },
  cob1: { x: 680, y: 480 }, cob2: { x: 880, y: 480 },
  alegacoes: { x: 1241, y: 230 }, truques: { x: 1431, y: 230 },
  escola: { x: 1241, y: 480 }, descE: { x: 1431, y: 480 },
};
// casas que guardam montes (o resto recebe cartas jogadas)
export const MONTES = { jogadores: "jogadores", arquivo: "arquivo", alegacoes: "alegacoes", escola: "escola", truques: "truques", descJ: "descJ", descE: "descE" };

// a mão de cada um: bandeja logo abaixo do tapete (na cena, em pixels). Cada jogador só vê as próprias cartas ali.
export const BANDEJA = { dy: 40, h: 300 }; // em unidades de desenho: distância do tapete e altura
export const bandeja = (ancora) => ({ x: ancora.x, y: ancora.y + (TAPETE.dy + TAPETE.H + BANDEJA.dy) * ESCALA, w: TAPETE.W * ESCALA, h: BANDEJA.h * ESCALA });

// posição na cena de uma casa do tapete
export const naCena = (ancora, slot) => ({ x: ancora.x + MESA_SLOTS[slot].x * ESCALA, y: ancora.y + (TAPETE.dy + MESA_SLOTS[slot].y) * ESCALA });
