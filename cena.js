// Tribunal: mostra os avisos do motor como cena por cima da tela (cena.html), no lugar do aviso do Owlbear.
// Roda no fundo de TODO MUNDO. A tela só existe enquanto tem algo pra mostrar, e os cliques passam por ela.
// Se ela não abrir ou alguém fechar com Esc, nada se perde: reabre e, se continuar falhando, usa o aviso comum.
import { AVISO } from "./comum.js?v=20";

const ID = "futuropoke.tribunal/cena";
export const PALCO = "futuropoke.tribunal/palco", RESPOSTA = "futuropoke.tribunal/palco-r";

export async function iniciarCena(OBR, V) {
  const eu = await OBR.player.getId();
  let estado = "fechada", fila = [], semResposta = [], mandadas = 0, relogio = 0, falhas = 0;
  const comum = (ds) => ds.filter((d) => d.txt).forEach((d) => OBR.notification.show(d.txt, d.tipo ?? "DEFAULT"));
  const fechar = async () => { try { await OBR.modal.close(ID); } catch {} };
  const falhou = async () => {
    clearTimeout(relogio); falhas++;
    fila = [...semResposta, ...fila]; semResposta = []; estado = "fechando";
    await fechar(); estado = "fechada";
    if (falhas >= 3) { comum(fila); fila = []; } else if (fila.length) abrir();
  };
  const abrir = async () => {
    estado = "abrindo"; mandadas = 0; clearTimeout(relogio); relogio = setTimeout(falhou, 8000);
    try { await OBR.modal.open({ id: ID, url: new URL(`cena.html?v=${V}`, document.baseURI).href, fullScreen: true, hideBackdrop: true, hidePaper: true, disablePointerEvents: true }); }
    catch (e) { console.warn("[tribunal] cena", e); falhou(); }
  };
  const mandar = () => {
    if (!fila.length) return;
    const ds = fila; fila = []; semResposta.push(...ds); mandadas += ds.length;
    clearTimeout(relogio); relogio = setTimeout(falhou, 4000);
    OBR.broadcast.sendMessage(PALCO, { ds }, { destination: "LOCAL" });
  };
  OBR.broadcast.onMessage(RESPOSTA, async ({ data }) => {
    if (data.pronto) { if (estado !== "abrindo") return; estado = "aberta"; clearTimeout(relogio); mandar(); return; }
    if (estado !== "aberta") return;
    if (data.recebi != null && data.recebi >= mandadas) { clearTimeout(relogio); semResposta = []; falhas = 0; }
    if (data.fim === mandadas && !fila.length) { estado = "fechando"; await fechar(); estado = "fechada"; if (fila.length) abrir(); }
  });
  OBR.broadcast.onMessage(AVISO, ({ data }) => {
    if (data.cena?.so && data.cena.so !== eu) return;      // recado só pra quem apertou
    if (data.cena?.t === "tira" && (falhas >= 3 || (estado !== "aberta" && !fila.length))) return; // nada na tela pra tirar
    if (falhas >= 3) return comum([data]);
    fila.push(data);
    if (estado === "aberta") mandar(); else if (estado === "fechada") abrir();
  });
}
