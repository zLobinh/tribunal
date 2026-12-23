// Tribunal: as 101 cartas, 63 dos jogadores e 38 da escola (fonte: vault, 01 Campanha/Tribunal/Tribunal - Baralhos.md).
// tipo: defesa (jogadores) | ataque | arquivo | alegacao | escola (defesa da escola) | truque | mesa (escrita pelos jogadores)
// icones + modo: "ou" (a carta vale UM dos ícones) ou "e" (a Alegação/Ataque pede todos).

export const ICONES = {
  papel: { nome: "PAPEL", svg: "game-icons:scroll-unfurled" },
  foto: { nome: "FOTO", svg: "game-icons:photo-camera" },
  testemunho: { nome: "RELATO", svg: "game-icons:talk" },
  cristal: { nome: "CRISTAL", svg: "game-icons:crystal-cluster" },
  pokemon: { nome: "POKÉMON", svg: "game-icons:paw-print" },
  coracao: { nome: "CORAÇÃO", svg: "game-icons:hearts" },
  coringa: { nome: "CORINGA", svg: "game-icons:round-star" },
  ultima: { nome: "A ÚLTIMA DA ESCOLA", svg: "game-icons:cycle" },
};

const c = (id, tipo, nome, icones, texto, extra = {}) => ({ id, tipo, nome, icones, texto, modo: tipo === "alegacao" || tipo === "ataque" ? "e" : "ou", ...extra });

export const CARTAS = [
  // ---------- jogadores: 47 cartas. "so: n" ou "so: [n, m]" = só entra nesses pontos (chega quando o ponto começa e sai quando ele acaba).
  // Sem "so" = vale nos 3 pontos. Regra do texto: a carta dá um FATO concreto da campanha; o jogador diz o que ele prova.
  // --- valem nos 3 pontos: Defesa (10)
  c("j01", "defesa", "Pedido com carimbo", ["coringa"], "Em 2018, a Profa. Sada pediu pra fechar a câmara da raid. A escola carimbou \"RECEBIDO\", com a rubrica \"C.\""),
  c("j02", "defesa", "As medições da Teca", ["coringa"], "A Ranger mediu a energia da raid e tirou fotos. Estava muito acima do normal.", { so: [2, 3] }),
  c("j06", "defesa", "Só o Ludger foi expulso", ["papel", "testemunho"], "O grupo inteiro desceu. A escola não puniu a Lyra na época."),
  c("j09", "defesa", "Os braços do Alexandre", ["foto", "testemunho"], "Ele chegou queimado e envenenado. A enfermaria da escola atendeu no mesmo dia.", { so: [2, 3] }),
  c("j11", "defesa", "\"Guardem segredo\"", ["testemunho"], "Foi o próprio Clavell que aconselhou o grupo a não contar pra ninguém."),
  c("j16", "defesa", "Fotos do laboratório", ["foto", "cristal"], "O grupo fotografou tudo: os avisos na parede, os monitores e os cristais.", { so: [1, 2] }),
  c("j17", "defesa", "Fecharam tarde demais", ["papel", "testemunho"], "O Clavell só interditou a escada depois que os alunos acharam o laboratório.", { so: [1, 2] }),
  c("j18", "defesa", "Aquele Houndoom não era normal", ["pokemon", "cristal"], "A caverna é ligada à Área Zero. A energia de lá deixou ele muito mais forte.", { so: [2, 3] }),
  c("j19", "defesa", "O que todo aluno aprende", ["papel", "testemunho"], "Livros e vídeos de Paldea dizem o mesmo: raid é difícil, mas nunca mata.", { so: [2, 3] }),
  c("j20", "defesa", "\"Lacrar o Setor 33\"", ["papel", "cristal"], "Recomendação do laboratório, em 2018. O Setor 33 é a câmara onde o Bronzor morreu.", { so: [1, 2] }),
  // --- valem nos 3 pontos: Ataque (4)
  c("a01", "ataque", "Cadê o papel?", ["papel"], "\"Se a escola fez a parte dela, mostre um documento que prove.\""),
  c("a02", "ataque", "Mostra a foto!", ["foto"], "\"Mostre uma foto do aviso que proibia os alunos de descer.\"", { so: [1, 2] }),
  c("a03", "ataque", "Quem viu?", ["testemunho"], "\"Alguém da escola estava lá embaixo? Ou o senhor está supondo?\""),
  c("a08", "ataque", "Contradição!", ["ultima"], "\"O senhor acabou de dizer o contrário!\"", { nota: "Pede o ícone da última carta da escola. Sem ele, ela perde uma Alegação." }),
  // --- só no ponto 1, Negligência (9)
  c("j04", "defesa", "Cartaz do laboratório", ["papel", "foto"], "Proibia batalha a menos de 30 m dos cristais. À caneta: \"era 10 m até o incidente.\"", { so: 1 }),
  c("j05", "defesa", "Trancaram só o laboratório", ["papel", "testemunho"], "Em 02/2025, a Direção lacrou o laboratório e recolheu as chaves. A escada continuou aberta.", { so: 1 }),
  c("j08", "defesa", "Base da Team Star", ["foto", "testemunho"], "A Team Star usou os dormitórios lá embaixo de base. Ninguém da escola tirou eles de lá.", { so: 1 }),
  c("j21", "defesa", "\"Voltar ao assunto depois\"", ["papel", "testemunho"], "Foi o que a Direção anotou no pedido de lacre da Profa. Sada, em 2018.", { so: [1, 2] }),
  c("j22", "defesa", "Escada de emergência", ["foto", "testemunho"], "Ela passa do térreo e continua descendo. Quando o grupo passou, não tinha grade, placa nem tranca.", { so: [1, 2] }),
  c("j23", "defesa", "Livro de manutenção", ["papel", "foto"], "Trocaram os filtros do laboratório em 01/2025. A pesquisa tinha saído de lá em 2019.", { so: 1 }),
  c("j36", "defesa", "O que falta na planta", ["papel", "foto"], "A planta oficial mostra a escada de emergência. Os andares de baixo não aparecem.", { so: 1 }),
  c("a05", "ataque", "Quem vigiava a escada?", ["pokemon"], "\"Que Pokémon da escola cuidava dali? E quando foi a última ronda lá embaixo?\"", { so: 1 }),
  c("a06", "ataque", "Sete anos!", ["papel"], "\"Pediram o lacre em 2018. O que a Direção fez até 2025?\"", { so: 1 }),
  c("a07", "ataque", "De quem é essa rubrica?", ["papel", "testemunho"], "\"O pedido de lacre tem um 'C.' Quem, nesta sala, assina com 'C.'?\"", { so: 1, pesada: true }),
  // --- só no ponto 2, Quem matou o Bronzor (12)
  c("j03", "defesa", "14 picos em 9 meses", ["papel", "cristal"], "Rajadas de energia reforçavam os cristais da caverna, sem hora pra acontecer.", { so: 2 }),
  c("j07", "defesa", "Dormitórios no caminho", ["foto"], "Antes da caverna tem dormitório. Aquele subsolo já foi usado pela Academia.", { so: [1, 2] }),
  c("j10", "defesa", "O laboratório da Academia", ["foto"], "A câmara da raid tinha número de setor. Ela fazia parte do laboratório.", { so: 2 }),
  c("j12", "defesa", "O incidente de 2018", ["cristal", "pokemon"], "Uma batalha perto dos cristais abriu um domo de 40 m e trocou os Pokémon do lugar.", { so: 2 }),
  c("j13", "defesa", "O cristal puxa energia", ["cristal"], "Relatório da Profa. Sada: ele atrai a energia que os Pokémon soltam em volta.", { so: 2 }),
  c("j14", "defesa", "Cristais fora do comum", ["cristal"], "Numa raid comum, a energia sai sem machucar. Os cristais daquela câmara eram diferentes.", { so: 2 }),
  c("j15", "defesa", "Pokémon forte só piora", ["pokemon", "papel"], "Memorando da Profa. Sada: quanto mais forte o Pokémon, mais perto do limite o lugar chega.", { so: 2 }),
  c("j24", "defesa", "\"Nunca testados em raid\"", ["papel", "cristal"], "O laboratório avisou que, numa batalha, a descarga daqueles cristais podia passar muito do normal.", { so: 2 }),
  c("j25", "defesa", "Uma entrada só", ["foto", "testemunho"], "Só dá pra chegar na caverna por dentro da Academia, por causa da pesquisa da Profa. Sada.", { so: 2 }),
  c("j26", "defesa", "Direto pra enfermaria", ["testemunho"], "O grupo saiu da caverna e procurou a Enfermeira Miriam na mesma hora.", { so: 2 }),
  c("a04", "ataque", "E o cristal?", ["cristal"], "\"Ninguém ali tinha Tera Orb. Então quem deixou aquela raid ativa?\"", { so: 2 }),
  c("a09", "ataque", "Raid não mata!", ["papel"], "\"Nenhuma raid de Paldea mata. O que essa tinha de diferente?\"", { so: 2 }),
  // --- só no ponto 3, A licença da Lyra (11)
  c("j27", "defesa", "O Bagon briga com ela", ["pokemon", "coracao"], "Ele tem rixa com a Lyra, e mesmo assim ela não desistiu dele.", { so: 3 }),
  c("j29", "defesa", "Ela voltou lá", ["coracao", "testemunho"], "Mesmo depois de perder o Bronzor ali, a Lyra desceu de novo com a Teca.", { so: 3 }),
  c("j30", "defesa", "Não deixaram o Alexandre", ["testemunho"], "Ele desmaiou na raid. A Lyra segurou o Houndoom enquanto o Noah e o Ludger tiravam ele de lá.", { so: 3 }),
  c("j31", "defesa", "O Alexandre continua com ela", ["testemunho", "coracao"], "Quem se queimou foi ele. E ele ainda é do time da Lyra.", { so: 3 }),
  c("j32", "defesa", "O Kilowattrel era alfa", ["pokemon", "papel"], "Está no registro dele. Um alfa é difícil até pra treinador experiente.", { so: 3 }),
  c("j33", "defesa", "De fechada a parceira", ["coracao", "testemunho"], "A Lyra chegou fria, ninguém nega. Hoje ela luta em equipe na PALiga.", { so: 3 }),
  c("j34", "defesa", "Nenhuma advertência", ["papel", "testemunho"], "Quem já tinha advertência na escola era o Ludger. A Lyra não tinha.", { so: 3 }),
  c("j35", "defesa", "A equipe continua com ela", ["pokemon", "coracao"], "Os Pokémon da Lyra passaram por tudo isso e seguem do lado dela.", { so: 3 }),
  c("a10", "ataque", "Perguntou pros Pokémon?", ["pokemon"], "\"O senhor diz que ela não liga pros Pokémon. Qual deles reclamou?\"", { so: 3 }),
  c("a11", "ataque", "Por que só agora?", ["papel"], "\"A escola não puniu a Lyra na época. Por que quer a licença dela agora?\"", { so: 3 }),
  c("a12", "ataque", "Fria ou impulsiva?", ["testemunho"], "\"Decida, doutor. Quem é fria pensa antes. Quem é impulsiva não pensa.\"", { so: 3 }),
  // ---------- Arquivo do Miles (16; pelo menos 7 por ponto = Abertura + 2 por Prova do bolso): o que só um advogado conseguiria juntar. Os fatos vêm dos documentos do laboratório e das sessões
  c("m01", "arquivo", "A verba aprovada", ["papel", "testemunho"], "A Direção negou dinheiro pra pesquisa da Profa. Sada. Depois viu os dados e aprovou.", { so: [1, 2] }),
  c("m02", "arquivo", "Gerador até 2027", ["foto", "cristal"], "O laboratório ainda tem energia. Um dos monitores continua ligado, no gráfico de picos.", { so: [1, 2] }),
  c("m03", "arquivo", "Relatório Interno nº 1", ["papel", "cristal"], "Em 09/2017, a Profa. Sada escreveu pra Direção: os cristais atraem a energia dos Pokémon.", { so: [1, 2] }),
  c("m04", "arquivo", "O termo assinado", ["papel", "coracao"], "A Lyra assinou o termo que tirava a licença dela. A Teca desceu lá com ela e abriu este processo.", { so: 3 }),
  c("m06", "arquivo", "A expulsão do Ludger", ["papel", "testemunho"], "O Clavell assinou a carta com um \"C.\" igual ao do pedido de lacre de 2018.", { so: [1, 3] }),
  c("m07", "arquivo", "A caneca sumida", ["coringa"], "Bilhete no laboratório: \"Rodrigo, devolve a minha caneca. N.D.\"", { nota: "Só vale se a mesa rir." }),
  c("m08", "arquivo", "As 3 chaves", ["papel", "foto"], "Só 3 cartões abriam o laboratório. Em 02/2025, a Direção recolheu os três.", { so: 1 }),
  c("m09", "arquivo", "As plantas continuam vivas", ["foto", "papel"], "A irrigação do laboratório tem temporizador, anotado em 01/2025. As plantas já tomaram as mesas.", { so: [1, 2] }),
  c("m10", "arquivo", "Placa, lacre e proibição", ["papel", "testemunho"], "Foi o que a Profa. Sada pediu à Direção: proibir a entrada de alunos. Carimbado em 27/06/2018.", { so: [1, 2] }),
  c("m11", "arquivo", "Professor da casa", ["papel", "testemunho"], "O Jacq dava aula de Biologia na Academia e, nas horas vagas, ajudava na pesquisa da Profa. Sada.", { so: 1 }),
  c("m12", "arquivo", "De onde vêm os picos", ["cristal", "papel"], "Do norte, debaixo da cratera de Paldea. A energia escapa pela mesma rede de cavernas da raid.", { so: 2 }),
  c("m13", "arquivo", "A placa que repele Tera", ["cristal", "papel"], "Em 11/2018, o laboratório da Academia já sabia fabricar uma placa que repele energia Tera.", { so: 2 }),
  c("m14", "arquivo", "Duas fichas, mesma raid", ["papel", "coracao"], "Alexandre: os dois braços queimados, pra vida toda. Lyra: queimaduras leves. Foi ela quem segurou o Houndoom.", { so: 3 }),
  c("m15", "arquivo", "Quem o Bronzor salvou", ["pokemon", "coracao"], "Lyra, Noah, Alexandre e mais 3 Pokémon. Todos saíram vivos da raid.", { so: [2, 3] }),
  c("m16", "arquivo", "O Minccino voltou vivo", ["pokemon", "testemunho"], "Um Pyroar alfa pegou o Minccino do Noah. A Lyra soltou o Kilowattrel, e o Minccino escapou.", { so: 3 }),
  c("m17", "arquivo", "A regra da licença", ["papel", "pokemon"], "Um treinador pode perder 1 Pokémon em combate. Só com 2 ele perde a licença.", { so: 3 }),
  // ---------- escola: Alegações (16). Nos pontos 1 e 2 o Vulto só precisa que a culpa NÃO seja da escola (não aponta culpado).
  // Só no ponto 3 ele acusa a Lyra. Todo texto é fala pronta pro mestre ler. Ele é advogado da LIGA: o Clavell é "meu cliente".
  // Os avisos só do mestre ficam no vault, na ficha "Avisos do mestre" (quadro.js). Nada de segredo aqui: o repositório é público.
  c("p1a", "alegacao", "A descida estava fechada", ["testemunho"], "\"Grade e proteção, Meritíssimo. Meu cliente fechou aquela descida. Negligente é quem deixa aberto.\"", { ponto: 1, abre: true }),
  c("p1b", "alegacao", "Ninguém avisou a Direção", ["papel", "testemunho"], "\"Papéis velhos num laboratório esquecido. Quem prova que meu cliente leu algum deles?\"", { ponto: 1, pesada: true }),
  c("p1c", "alegacao", "Setor desativado", ["foto"], "\"Andares vazios, fechados, fora de uso. Ninguém vigia o que já está fechado, Meritíssimo.\"", { ponto: 1 }),
  c("p1d", "alegacao", "A professora agia sozinha", ["papel"], "\"Laboratório, cristais, caverna: tudo da Profa. Sada. Meu cliente não responde pelo segredo dela.\"", { ponto: 1 }),
  c("p1e", "alegacao", "O Diretor depõe", [], "\"Chamo o Diretor Clavell. Meu cliente não tem nada a esconder, Meritíssimo.\"", { ponto: 1, chefe: true, cena: true, depoe: "clavell" }),
  c("p2a", "alegacao", "A caverna não é a escola", ["foto"], "\"A Academia termina na última parede. Caverna natural não tem diretor.\"", { ponto: 2, abre: true }),
  c("p2b", "alegacao", "Não era área de aluno", ["foto"], "\"Escuro, poeira, dormitório vazio. A escola não chamou ninguém pra aquele lugar: ela fechou.\"", { ponto: 2 }),
  c("p2c", "alegacao", "Cristal é natureza", ["cristal"], "\"Paldea inteira tem cristal Tera. A Academia não plantou nenhum e não acendeu nenhum.\"", { ponto: 2 }),
  c("p2d", "alegacao", "Foi um Pokémon selvagem", ["cristal", "pokemon"], "\"Um Houndoom selvagem, numa raid selvagem. Onde entra a escola nisso?\"", { ponto: 2, pesada: true }),
  c("p2e", "alegacao", "Ninguém mandou entrar", ["testemunho"], "\"Nenhum professor pediu, nenhuma aula exigiu. A escola não pôs ninguém naquela raid.\"", { ponto: 2 }),
  c("p2f", "alegacao", "A escola não sabia", ["testemunho", "papel"], "\"Meu cliente fechou por precaução. Que tinha raid lá embaixo, ninguém contou.\"", { ponto: 2, pesada: true, fecha: true }),
  c("p3a", "alegacao", "O Kilowattrel", ["pokemon", "coracao"], "\"Primeiro o Bronzor. Depois o Kilowattrel. Dois mortos em poucos meses, a mesma treinadora.\"", { ponto: 3, pesada: true, fecha: true }),
  c("p3b", "alegacao", "Testemunha surpresa", [], "\"Chamo alguém que ninguém aqui esperava.\"", { ponto: 3, cena: true, depoe: "surpresa" }),
  c("p3c", "alegacao", "Fria desde o primeiro dia", ["coracao"], "\"Perguntem a quem estudou com ela. Pokémon, pra ela, sempre foi ferramenta.\"", { ponto: 3, abre: true }),
  c("p3d", "alegacao", "Impulsiva", ["coracao", "testemunho"], "\"Ela desceu sem permissão e entrou numa raid sem preparo. Com licença, onde vai entrar da próxima vez?\"", { ponto: 3, pesada: true }),
  c("p3e", "alegacao", "Inapta", ["coracao", "coracao"], "\"A própria acusação repete que ela está abalada. Então ela não pode treinar ninguém.\"", { ponto: 3, pesada: true, inapta: true }),
  // ---------- escola: Retrucas (17). "forte": a nota diz o que muda na nova cobertura; regra: quem a carta aceita (pro mestre e pro motor)
  // --- valem nos 3 pontos (5)
  c("e01", "escola", "Regulamento interno", ["papel", "testemunho"], "\"O regulamento proíbe sair da área de aula. A regra existia. A escola fez a parte dela.\""),
  c("e02", "escola", "Aprovada na inspeção", ["papel", "foto"], "\"A Academia passou em todas as inspeções. Nenhuma apontou problema naquele subsolo.\""),
  c("e04", "escola", "Câmera do corredor", ["foto", "testemunho"], "\"Vejam a gravação: nenhum funcionário levou esses alunos até a escada.\""),
  c("e10", "escola", "Ninguém entende a Área Zero", ["cristal", "papel"], "\"Nem quem estuda aquele lugar até hoje consegue explicar. Uma escola ia conseguir?\""),
  c("e12", "escola", "Anos sem acidente", ["pokemon", "testemunho"], "\"Centenas de alunos, anos de aula. Nenhum Pokémon tinha morrido ali antes.\""),
  // --- só no ponto 1: a escola fez o que podia (4)
  c("e03", "escola", "Quem tirou a grade", ["papel", "testemunho"], "\"Quem arrancou a grade foi a Team Star, às escondidas. Meu cliente agora responde por invasor?\"", { so: 1 }),
  c("e06", "escola", "Planta da Academia", ["foto", "papel"], "\"Está na planta oficial: 'saída de emergência, uso restrito'. A escola avisou.\"", { so: 1 }),
  c("e13", "escola", "Ronda da noite", ["pokemon", "testemunho"], "\"A Academia tem Pokémon de guarda nos corredores. Nenhuma ronda é perfeita.\"", { so: 1 }),
  c("e14", "escola", "O lacre de 2025", ["papel", "testemunho"], "\"Meu cliente trancou o laboratório antes do acidente. Isso é um diretor agindo.\"", { so: 1 }),
  // --- só no ponto 2: não fomos nós (4)
  c("e05", "escola", "Olhem bem a foto", ["foto"], "\"Rocha, escuro, nenhuma carteira. Onde está a Academia nesta imagem?\"", { so: 2, forte: true, regra: "semEstrela", nota: "A nova cobertura não pode ser com estrela." }),
  c("e15", "escola", "Raid abre sozinha", ["cristal", "pokemon"], "\"Toda semana abre uma raid em Paldea. Ninguém processa a montanha.\"", { so: 2 }),
  c("e16", "escola", "A Team Star esteve lá", ["testemunho", "foto"], "\"Eles arrancaram até a grade. Quem garante que não mexeram nos cristais?\"", { so: 2 }),
  c("e17", "escola", "A pesquisa saiu em 2019", ["papel", "cristal"], "\"Os cristais da pesquisa foram levados embora. O que sobrou era da caverna.\"", { so: 2, forte: true, regra: "outro", nota: "Só pode cobrir de novo quem ainda não jogou nesta rodada." }),
  // --- só no ponto 3: a culpa é da Lyra (4)
  c("e08", "escola", "Colegas de turma", ["coracao", "testemunho"], "\"Todos dizem a mesma coisa: ela chegou fria e não se abria com ninguém.\"", { so: 3 }),
  c("e11", "escola", "Duas Pokébolas vazias", ["pokemon", "coracao"], "\"Bronzor. Kilowattrel. Quantas Pokébolas vazias bastam pra esta corte?\"", { so: 3, forte: true, regra: "duas", nota: "A nova cobertura precisa de 2 cartas." }),
  c("e18", "escola", "Alfa não é desculpa", ["pokemon", "papel"], "\"Se um alfa é difícil até pra veterano, por que uma novata andava com um?\"", { so: 3 }),
  c("e19", "escola", "Sofrer não é cuidar", ["coracao", "testemunho"], "\"Eu acredito que ela sofre. Mas sofrer depois não é cuidar antes.\"", { so: 3, forte: true, regra: "semEstrela", nota: "A nova cobertura não pode ser com estrela." }),
  // ---------- Truques do Vulto (5): o mestre usa pelos botões, 1 por Alegação, e valem só nela
  c("t1", "truque", "O Honchkrow", [], "\"Ele é treinado, Meritíssimo. Não sei o que deu nele.\"", { nota: "O Honchkrow rouba 1 carta da mão de cada jogador." }),
  c("t3", "truque", "E tem mais!", [], "\"Ainda não terminei, colega.\"", { nota: "Nesta Alegação, o Vulto pode retrucar 2 vezes." }),
  c("t4", "truque", "O tempo é curto", [], "\"Meritíssimo, a acusação está enrolando.\"", { nota: "Vocês têm 1 minuto pra cobrir esta Alegação. Passou, o juiz perde 1 de paciência." }),
  c("t5", "truque", "Sente-se, Dr. Miles", [], "\"Quem depõe são eles, não o advogado.\"", { nota: "Nesta Alegação, o Miles não pode usar golpes." }),
  c("t6", "truque", "Sem cochicho", [], "\"Estão combinando respostas, Meritíssimo!\"", { nota: "Nesta Alegação, ninguém combina jogada. Cada um decide sozinho." }),
];

// ---------- as provas que batem de frente em cada Alegação (o ícone serve E o fato responde). As outras até cabem, mas pedem mais lábia.
// Só serve de aviso: o botão do mestre mostra quantas estão nas mãos. A compra é sorte pura.
export const BATE = {
  p1a: ["j01", "j05", "j08", "j17", "j21", "j22", "m10"], p1b: ["j01", "j05", "j11", "j17", "j20", "j21", "m03", "m06", "m10"],
  p1c: ["j04", "j07", "j08", "j16", "j22", "j23", "j36", "m02", "m09"], p1d: ["j01", "j05", "j20", "j21", "j23", "j36", "m01", "m06", "m08", "m10", "m11"],
  p2a: ["j01", "j07", "j10", "j16", "j25"], p2b: ["j01", "j07", "j10", "j22", "j25", "m09"],
  p2c: ["j02", "j03", "j12", "j13", "j14", "j16", "j20", "j24", "m02", "m03", "m12", "m13"], p2d: ["j02", "j03", "j12", "j13", "j14", "j15", "j18", "j24", "m03", "m12"],
  p2e: ["j01", "j02", "j17", "j19", "j22", "m10"], p2f: ["j01", "j03", "j15", "j17", "j20", "j21", "j24", "m01", "m03", "m10", "m13"],
  p3a: ["j18", "j27", "j32", "j35", "m15", "m16", "m17"], p3c: ["j27", "j29", "j31", "j33", "j35", "m04", "m14", "m15"], p3d: ["j19", "j29", "j30", "j31", "j33", "j34", "m04", "m16"], p3e: ["j27", "j29", "j31", "j33", "j35", "m04"],
};
export const bate = (al, id) => !!BATE[al]?.includes(id) || (carta(id)?.tipo === "mesa" && !!carta(al)?.icones.includes("coracao"));
export const valeNo = (k, n) => !k?.so || [].concat(k.so).includes(n);

// ---------- quem pode depor (a cena: vault, "Tribunal - Testemunhas"). O repositório é PÚBLICO: aqui só vai o nome e a fala inicial.
// O que cada um sabe, esconde ou mente fica no vault. lado: quem costuma chamar.
export const TESTEMUNHAS = [
  { id: "teca", foto: "teca", nome: "Ranger Teca", lado: "rangers", fala: "Eu fui até a Academia pra tirar a licença dessa menina. Saí de lá com medo daquele buraco." },
  { id: "miriam", foto: "miriam", nome: "Enfermeira Miriam", lado: "rangers", fala: "Eu cuido de quem chega, Meritíssimo. E naquela noite chegou gente muito machucada." },
  { id: "jacq", foto: "jacq", nome: "Professor Jacq", lado: "rangers", fala: "Eu dava aula de Biologia e, nas horas vagas, ajudava na pesquisa da Profa. Sada. Pareciam só números." },
  { id: "zavier", foto: "zavier", nome: "Professor Zavier", lado: "rangers", fala: "A Lyra é minha aluna. Tem muito talento. E eu sei bem o que talento sem apoio faz com uma pessoa." },
  { id: "ludger", foto: "ludger", nome: "Ludger", lado: "rangers", fala: "Eu nem queria estar aqui. Da última vez que falei com essa escola, me mandaram embora." },
  { id: "star", nome: "Alguém da Team Star", lado: "rangers", fala: "Tá, a gente morou lá embaixo. Uns meses. Isso é crime também?" },
  { id: "pokemon", foto: "pokemon", nome: "Um Pokémon, com o Lucario intérprete", lado: "rangers" },
  { id: "clavell", foto: "clavell", nome: "Diretor Clavell", lado: "vulto", mentiras: 2, fala: "Dirijo esta Academia há muitos anos, Meritíssimo. Aquela descida foi fechada com grade e proteção. Nunca recebi pedido algum sobre aquele setor. Assim que soube do risco, mandei fechar tudo. Sempre fui transparente com esses alunos. E só soube que um Pokémon tinha morrido quando recebi este processo." },
  { id: "jogador", nome: "Um dos jogadores", lado: "vulto" },
  { id: "surpresa", nome: "Testemunha surpresa", lado: "vulto" },
];
// quem tem figura pronta (p-<id>.webp): serve de retrato na fala e de personagem na sala
export const FOTOS = { teca: "Ranger Teca", miriam: "Miriam", jacq: "Jacq", zavier: "Zavier", ludger: "Ludger", clavell: "Clavell", pokemon: "Lucario", lyra: "Lyra", noah: "Noah", alexandre: "Alexandre", dorazzo: "Dorazzo", miles: "Miles", vulto: "Vulto", juiz: "Juiz" };
export const testemunha = (id) => TESTEMUNHAS.find((t) => t.id === id);

// Cartas da mesa: uma de cada por personagem. O texto vem do estado (escrito antes da sessão).
export const PERSONAGENS = ["Lyra", "Noah", "Alexandre", "Dorazzo"];
export const MESA = {
  ela: { nome: "Ela mudou", icones: ["coracao"], titulo: "A Lyra cuidando de um Pokémon" },
};
export const idMesa = (tipo, pers) => `x-${tipo}-${pers.toLowerCase()}`;
export const cartaMesa = (id) => {
  if (!id) return null; // carta que ninguém apontou (ex.: Retruca arrastada na mão, sem alvo)
  const [, tipo, p] = id.split("-"); const m = MESA[tipo]; if (!m) return null;
  const pers = PERSONAGENS.find((x) => x.toLowerCase() === p) ?? p;
  return { id, tipo: "mesa", sub: tipo, pers, nome: m.nome, icones: m.icones, modo: "ou", texto: m.texto ?? "", titulo: m.titulo };
};
export const POR_ID = Object.fromEntries(CARTAS.map((k) => [k.id, k]));
export const carta = (id) => POR_ID[id] ?? cartaMesa(id);

// de qual monte é cada tipo e para onde a carta descartada volta
export const DONO = { defesa: "jogadores", ataque: "jogadores", arquivo: "arquivo", mesa: "mesa", alegacao: "alegacoes", escola: "escola", truque: "truques" };
export const VERSO = { defesa: "rangers", ataque: "rangers", arquivo: "arquivo", mesa: "mesa", alegacao: "alegacoes", escola: "naranja", truque: "truques" };
