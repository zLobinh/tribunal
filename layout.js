// Tribunal: geometria. Tudo em "unidades de desenho"; na cena cada unidade vale ESCALA pixels.
export const ESCALA = 2;
export const CARTA = { w: 150, h: 210 };            // tamanho da carta no desenho (na cena: 300 x 420)
export const SALA = {
  W: 1560, H: 900,
  tokens: [
    { nome: "JUIZ", x: 780, y: 110, r: 65, lado: "neu" }, { nome: "POKÉMON DO JUIZ", x: 965, y: 98, r: 42, lado: "neu" },
    { nome: "MILES", x: 250, y: 400, r: 60, lado: "neu" },
    { nome: "LYRA", x: 110, y: 320, r: 48, lado: "def" }, { nome: "NOAH", x: 110, y: 470, r: 48, lado: "def" },
    { nome: "ALEXANDRE", x: 110, y: 620, r: 48, lado: "def" }, { nome: "DORAZZO", x: 250, y: 580, r: 48, lado: "def" },
    { nome: "VULTO", x: 1310, y: 400, r: 60, lado: "esc" }, { nome: "HONCHKROW", x: 1450, y: 300, r: 42, lado: "esc" },
    { nome: "CLAVELL", x: 1310, y: 590, r: 48, lado: "esc" }, { nome: "MIRIAM", x: 1450, y: 590, r: 48, lado: "esc" },
    { nome: "TESTEMUNHA", x: 780, y: 480, r: 58, lado: "neu" },
    { nome: "LUCARIO", x: 630, y: 400, r: 42, lado: "neu" }, { nome: "DEPOENTE", x: 930, y: 400, r: 42, lado: "neu" },
    { nome: "PLATEIA", x: 340, y: 800, r: 34, lado: "neu", fant: true }, { nome: "PLATEIA", x: 1220, y: 800, r: 34, lado: "neu", fant: true },
  ],
};
export const TAPETE = { W: 1560, H: 650, dy: 940 }; // o tapete fica logo abaixo da sala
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

// posição na cena de uma casa do tapete
export const naCena = (ancora, slot) => ({ x: ancora.x + MESA_SLOTS[slot].x * ESCALA, y: ancora.y + (TAPETE.dy + MESA_SLOTS[slot].y) * ESCALA });
