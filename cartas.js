// Tribunal: as 60 cartas (fonte: vault, 01 Campanha/Tribunal/Tribunal - Baralhos.md).
// tipo: defesa (jogadores) | ataque | arquivo | alegacao | escola (defesa da escola) | truque | mesa (escrita pelos jogadores)
// icones + modo: "ou" (a carta vale UM dos ícones) ou "e" (a Alegação/Ataque pede todos).

export const ICONES = {
  papel: { nome: "PAPEL", svg: "game-icons:scroll-unfurled" },
  foto: { nome: "FOTO", svg: "game-icons:photo-camera" },
  testemunho: { nome: "TESTEMUNHO", svg: "game-icons:talk" },
  cristal: { nome: "CRISTAL", svg: "game-icons:crystal-cluster" },
  pokemon: { nome: "POKÉMON", svg: "game-icons:paw-print" },
  coracao: { nome: "CORAÇÃO", svg: "game-icons:hearts" },
  coringa: { nome: "CORINGA", svg: "game-icons:round-star" },
  ultima: { nome: "A ÚLTIMA DA ESCOLA", svg: "game-icons:cycle" },
};

const c = (id, tipo, nome, icones, texto, extra = {}) => ({ id, tipo, nome, icones, texto, modo: tipo === "alegacao" || tipo === "ataque" ? "e" : "ou", ...extra });

export const CARTAS = [
  // ---------- jogadores: Defesa (15)
  c("j01", "defesa", "Papel com carimbo vermelho", ["coringa"], "\"RECEBIDO 27/06/2018.\" E uma rubrica: só um \"C.\""),
  c("j02", "defesa", "A palavra da Teca", ["coringa"], "Uma Ranger de alta patente, que estava lá e viu tudo."),
  c("j03", "defesa", "Gráfico cheio de picos", ["papel", "cristal"], "Catorze picos em nove meses. Nenhum padrão."),
  c("j04", "defesa", "Cartaz com um número riscado", ["papel"], "\"Nenhuma batalha a menos de 30 m.\" Embaixo, à caneta: \"era 10 m até o incidente.\""),
  c("j05", "defesa", "Porta lacrada", ["papel"], "Lacre por ordem da Direção, em 2025. As chaves foram recolhidas."),
  c("j06", "defesa", "Um aluno só", ["papel"], "Uma expulsão. Um nome. Nenhum outro."),
  c("j07", "defesa", "Escada sem placa", ["foto"], "Ela desce, desce, desce. Nenhum aviso."),
  c("j08", "defesa", "Dormitório abandonado", ["foto"], "Beliches, poeira e um grafite da Team Star."),
  c("j09", "defesa", "Braços queimados", ["foto"], "O Alexandre, logo depois."),
  c("j10", "defesa", "Lanterna rachada", ["foto"], "Ainda tem areia preta da caverna no vidro."),
  c("j11", "defesa", "Um \"guardem segredo\"", ["testemunho"], "Dito baixinho, de porta fechada."),
  c("j12", "defesa", "Relato de um domo estranho", ["cristal"], "Cores trocadas. Pokémon que sumiram. Pokémon que apareceram."),
  c("j13", "defesa", "Cristal que puxa energia", ["cristal"], "\"Ele não emite. Ele atrai.\""),
  c("j14", "defesa", "Pedra que brilha no escuro", ["cristal"], "Alguém trouxe no bolso. Ela pulsa quando tem briga perto."),
  c("j15", "defesa", "Pegada de Houndoom", ["pokemon"], "Funda, queimada no chão de pedra."),
  // ---------- jogadores: Ataque (8)
  c("a01", "ataque", "Cadê o papel?", ["papel"], "\"Se a escola tinha tudo sob controle, mostre o documento.\""),
  c("a02", "ataque", "Mostra a foto!", ["foto"], "\"Uma imagem. Uma só. Que prove o que o senhor diz.\""),
  c("a03", "ataque", "Quem viu?", ["testemunho"], "\"Alguém da escola estava lá? Alguém?\""),
  c("a04", "ataque", "E o cristal?", ["cristal"], "\"Expliquem o cristal. Por que ele estava ativo?\""),
  c("a05", "ataque", "Pergunta pro Pokémon", ["pokemon"], "\"Que Pokémon da escola cuidava daquela entrada?\""),
  c("a06", "ataque", "Sete anos!", ["papel"], "\"Pediram o lacre em 2018. O que a Direção fez em sete anos?\""),
  c("a07", "ataque", "De quem é essa rubrica?", ["papel", "testemunho"], "\"Um 'C.' Quem, nesta sala, assina com um 'C.'?\"", { pesada: true }),
  c("a08", "ataque", "Contradição!", ["ultima"], "\"O senhor acabou de dizer o contrário!\"", { nota: "Pede o ícone da última carta da escola." }),
  // ---------- Arquivo do Miles (7)
  c("m01", "arquivo", "Livrinho da Liga", ["papel"], "\"Tera Raid: desafio difícil, nunca letal.\""),
  c("m02", "arquivo", "Monitor que nunca desligou", ["cristal", "foto"], "Um pico gravado no dia e na hora da raid."),
  c("m03", "arquivo", "Cristal aceso sozinho", ["cristal"], "Aquela raid não precisava de Tera Orb. Estava aberta pra quem passasse."),
  c("m04", "arquivo", "Ficha da enfermaria", ["papel", "testemunho"], "Mandada para a Direção no mesmo dia."),
  c("m05", "arquivo", "Ex-Team Star", ["testemunho"], "\"A gente descia sempre. Ninguém nunca barrou.\""),
  c("m06", "arquivo", "A outra rubrica", ["papel"], "Uma circular da Direção, assinada com o mesmo \"C.\""),
  c("m07", "arquivo", "A caneca do Rodrigo", ["coringa"], "Nunca apareceu.", { nota: "Só vale se a mesa rir." }),
  // ---------- escola: Alegações (16)
  c("p1a", "alegacao", "Só faltou uma placa", ["papel"], "\"Um descuido administrativo, Meritíssimo. Uma placa!\"", { ponto: 1, abre: true }),
  c("p1b", "alegacao", "Ninguém avisou a Direção", ["papel", "testemunho"], "\"A Direção jamais foi informada de risco algum!\"", { ponto: 1, pesada: true }),
  c("p1c", "alegacao", "Fotos de invasão", ["foto"], "\"Tiradas depois de arrombar uma porta. Inválidas!\"", { ponto: 1 }),
  c("p1d", "alegacao", "A professora agia sozinha", ["testemunho"], "\"Pesquisa pessoal da Profa. Sada. A Academia nem sabia!\"", { ponto: 1 }),
  c("p1e", "alegacao", "O Diretor depõe", ["papel", "foto", "testemunho"], "O Clavell, calmo: \"Nunca recebi pedido algum sobre esse setor.\"", { ponto: 1, pesada: true, chefe: true }),
  c("p2a", "alegacao", "A caverna não é a escola", ["foto"], "\"Saíram da Academia. Dali em diante, problema deles.\"", { ponto: 2, abre: true }),
  c("p2b", "alegacao", "Era óbvio que era fechado", ["foto"], "\"Placa ou não, qualquer criança via que aquilo não era lugar de aluno.\"", { ponto: 2 }),
  c("p2c", "alegacao", "Raid sem Orb", ["cristal"], "\"Sem Tera Orb, sem autorização, sem juízo!\"", { ponto: 2 }),
  c("p2d", "alegacao", "Fracos demais", ["cristal", "pokemon"], "\"Iniciantes contra um Houndoom? Isso é imprudência.\"", { ponto: 2, pesada: true }),
  c("p2e", "alegacao", "Entraram porque quiseram", ["testemunho"], "\"Ninguém os obrigou a entrar.\"", { ponto: 2, pergunta: "Então por que entraram?" }),
  c("p2f", "alegacao", "Esconderam o caso", ["testemunho", "papel"], "\"Se eram inocentes, por que o silêncio?\"", { ponto: 2, pesada: true, fecha: true }),
  c("p3a", "alegacao", "O Kilowattrel", ["pokemon", "coracao"], "\"Um Pokémon alfa, perigoso. Também morto. Dois em poucos meses!\"", { ponto: 3, pesada: true, fecha: true, pergunta: "Como ele morreu?" }),
  c("p3b", "alegacao", "Um colega queimado", ["testemunho"], "A Enfermeira Miriam conta como o Alexandre chegou. O Vulto: \"Ela levou um colega até a beira da morte!\"", { ponto: 3 }),
  c("p3c", "alegacao", "Fria desde o primeiro dia", ["coracao"], "\"Perguntem a qualquer colega de turma.\"", { ponto: 3, abre: true }),
  c("p3d", "alegacao", "Impulsiva", ["coracao", "testemunho"], "\"Entra onde não deve e arrisca quem não pode.\"", { ponto: 3, pesada: true }),
  c("p3e", "alegacao", "Inapta", ["coracao", "coracao"], "\"A própria defesa admite: ela está abalada demais.\"", { ponto: 3, pesada: true, inapta: true }),
  // ---------- escola: Defesas (12)
  c("e01", "escola", "Regulamento interno, artigo 12", ["papel"], "\"É vedado ao aluno deixar as dependências...\""),
  c("e02", "escola", "Lista de presença", ["papel"], "Quatro nomes riscados naquele dia."),
  c("e03", "escola", "Orçamento de 2018", ["papel"], "\"Verba de sinalização: aprovada.\" Ninguém sabe onde foi parar."),
  c("e04", "escola", "Câmera do corredor", ["foto"], "O grupo indo na direção da escada."),
  c("e05", "escola", "Foto ampliada demais", ["foto"], "Uma mancha que o Vulto jura ser uma placa."),
  c("e06", "escola", "Planta da Academia", ["foto"], "A escada aparece como \"saída de emergência, uso restrito\"."),
  c("e07", "escola", "Um zelador que jura que viu", ["testemunho"], "Ele não sabe bem o quê. Mas viu."),
  c("e08", "escola", "Colega de turma ressentido", ["testemunho"], "\"Ela nunca falava com ninguém.\""),
  c("e09", "escola", "Professor de plantão", ["testemunho"], "\"Naquele dia, ninguém me pediu autorização pra nada.\""),
  c("e10", "escola", "Laudo de um cristal \"inofensivo\"", ["cristal"], "Assinado por um técnico da escola."),
  c("e11", "escola", "Pokébola vazia", ["pokemon"], "Sem dono, sem explicação."),
  c("e12", "escola", "Guarda da Academia", ["pokemon"], "Um Pokémon de segurança que \"sempre patrulhou aquela ala\"."),
  // ---------- Truques do Vulto (2)
  c("t1", "truque", "O Honchkrow", [], "Quando a paciência do juiz cai pela primeira vez no ponto, o Honchkrow rouba uma carta da mão de um jogador por uma rodada."),
  c("t2", "truque", "Testemunha surpresa", [], "Quando a paciência do juiz chega a 1, entra mais uma Alegação, do topo da pilha do próximo ponto."),
];

// Cartas da mesa: uma de cada por personagem. O texto vem do estado (escrito antes da sessão).
export const PERSONAGENS = ["Lyra", "Noah", "Alexandre", "Dorazzo"];
export const MESA = {
  eu: { nome: "Eu vi", icones: ["testemunho"], titulo: "Uma lembrança da descida" },
  ela: { nome: "Ela mudou", icones: ["coracao"], titulo: "A Lyra cuidando de um Pokémon" },
  poke: { nome: "Meu Pokémon estava lá", icones: ["pokemon"], titulo: "Chame o seu Pokémon pra depor", texto: "O Lucario intérprete traduz. O Pokémon só diz a verdade." },
};
export const idMesa = (tipo, pers) => `x-${tipo}-${pers.toLowerCase()}`;
export const cartaMesa = (id) => {
  const [, tipo, p] = id.split("-"); const m = MESA[tipo]; if (!m) return null;
  const pers = PERSONAGENS.find((x) => x.toLowerCase() === p) ?? p;
  return { id, tipo: "mesa", sub: tipo, pers, nome: m.nome, icones: m.icones, modo: "ou", texto: m.texto ?? "", titulo: m.titulo };
};
export const POR_ID = Object.fromEntries(CARTAS.map((k) => [k.id, k]));
export const carta = (id) => POR_ID[id] ?? cartaMesa(id);

// de qual monte é cada tipo e para onde a carta descartada volta
export const DONO = { defesa: "jogadores", ataque: "jogadores", arquivo: "arquivo", mesa: "mesa", alegacao: "alegacoes", escola: "escola", truque: "truques" };
export const VERSO = { defesa: "rangers", ataque: "rangers", arquivo: "arquivo", mesa: "mesa", alegacao: "alegacoes", escola: "naranja", truque: "truques" };
