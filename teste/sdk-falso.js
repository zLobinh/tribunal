// Troca o SDK do Owlbear nas janelas de teste: cada iframe é um cliente da sala falsa (data-cli)
export * from "./sala-falsa.js";
export default window.parent.__sala.clientes[window.frameElement.dataset.cli].OBR;
