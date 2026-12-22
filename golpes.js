// Tribunal: os golpes do Miles e quando dá pra protestar. Usado pelo motor (que manda), pela mão (botões) e pelo menu do Miles.
import { carta, testemunha } from "./cartas.js?v=17";

export const GOLPES = {
  semFundamento: { nome: "Sem fundamento!", grito: "SEM FUNDAMENTO!", custo: 1, faz: "Cancela a retruca do Vulto, ou corta uma pergunta dele a uma testemunha." },
  bolso: { nome: "Prova do bolso", grito: "PROVA DO BOLSO!", custo: 1, faz: "Ele tira 2 cartas do Arquivo. Você escolhe 1 e diz pra quem ela vai." },
  quisDizer: { nome: "O que meu cliente quis dizer...", grito: "O QUE MEU CLIENTE QUIS DIZER...", custo: 1, faz: "Uma carta com o ícone errado conta como o certo. Não vale pra CORAÇÃO." },
  contra: { nome: "Contra-interrogatório", grito: "CONTRA-INTERROGATÓRIO!", custo: 2, faz: "A Alegação perde o ícone RELATO. Se era o único, qualquer Prova serve." },
};

export const naMesa = (st, tipo) => Object.keys(st?.mesa ?? {}).find((id) => carta(id)?.tipo === tipo);
// a última Retruca em cima da Alegação (a resposta do Vulto a um Ataque não conta)
export const retrucaNaMesa = (st) => Object.keys(st?.mesa ?? {}).filter((id) => carta(id)?.tipo === "escola" && carta(st.mesa[id].alvo)?.tipo !== "ataque").at(-1);
// os ícones que a Alegação ainda pede, depois do Contra-interrogatório
export const pedeAgora = (st, al) => (st?.contra === al ? carta(al).icones.filter((i) => i !== "testemunho") : carta(al)?.icones ?? []);

// quem está depondo: uma das prontas ou uma que o mestre criou (st.depo.t só tem o que é público)
export const depoente = (d) => (d ? testemunha(d.id) ?? d.t ?? null : null);
// a última carta que um jogador jogou e que ainda está na mesa (NÃO CONVENCEU devolve ela)
export const ultimaCobertura = (st) => (st?.cobs ?? []).filter((c) => st.mesa?.[c.carta]).at(-1) ?? null;
// as Alegações que o mestre pode escolher agora: a abertura sai sozinha, e o fecho só quando for a última
export function opcoesAlegacao(st) {
  const p = st?.montes?.alegacoes ?? [], fim = (id) => carta(id)?.chefe || carta(id)?.fecha;
  return carta(p.at(-1))?.abre ? [p.at(-1)] : p.length === 1 ? [...p] : p.filter((id) => !fim(id)).slice(-3).reverse();
}

// por que esse golpe não dá agora ("" = dá)
export function impede(st, g, gratis = false) {
  const al = naMesa(st, "alegacao"), k = al && carta(al);
  if (!st?.ponto) return "O julgamento ainda não começou.";
  if (st.mesa?.t5) return "O juiz mandou o Miles sentar. Sem golpes nesta Alegação.";
  if (!gratis && (st.cont?.preparo ?? 0) < GOLPES[g].custo) return "O Miles não tem Preparo pra isso.";
  if (g === "semFundamento") return st.depo || retrucaNaMesa(st) ? "" : "Não tem retruca nem pergunta do Vulto pra cancelar.";
  if (g === "bolso") return st.bolso ? "Falta escolher a prova que já saiu do bolso." : st.montes?.arquivo?.length ? "" : "O Arquivo do Miles está vazio.";
  if (!k || k.cena) return "Precisa de uma Alegação com ícone na mesa.";
  if (g === "quisDizer") return k.icones.every((i) => i === "coracao") ? "O Miles não fala pelo CORAÇÃO." : "";
  if (g === "contra") return st.contra === al ? "Esta Alegação já perdeu o RELATO." : k.icones.includes("testemunho") ? "" : "Esta Alegação não tem RELATO.";
  return "";
}

// por que esse lado não pode protestar agora ("" = pode)
export function impedeProtesto(st, lado) {
  if (st?.protesto) return "O juiz ainda está decidindo o último protesto.";
  if (lado === "vulto") return st?.depo ? "" : "O Vulto só protesta quando alguém está depondo.";
  if (st?.depo?.lado !== "vulto") return "Guarde o PROTESTO pra quando uma testemunha da escola estiver falando.";
  if (st.depo.id === "jogador") return "Pra cortar uma pergunta do Vulto, chamem o Miles: Sem fundamento!";
  return "";
}
