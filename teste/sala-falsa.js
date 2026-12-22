// Uma sala do Owlbear de mentira, com mestre e jogadores de verdade conversando entre si. Usada por teste-cena.html.
export const TAG = "futuropoke/tribunal";
let nid = 0;
const copia = (x) => structuredClone(x);
export function criarSala(pessoas) {
  const cena = { meta: {}, itens: [], ouvM: [], ouvI: [] }, canais = [], fora = new Set(), ouvG = [], S = { cena, clientes: {}, modais: [], avisos: [], erros: [] };
  const lista = (a, ouvir) => ({
    getItems: async (f) => { const r = copia(a()); return Array.isArray(f) ? r.filter((i) => f.includes(i.id)) : r.filter(f ?? (() => true)); },
    addItems: async (n) => { a().push(...copia(n)); ouvir(); },
    deleteItems: async (ids) => { const l = a(); for (let i = l.length - 1; i >= 0; i--) if (ids.includes(l[i].id)) l.splice(i, 1); ouvir(); },
    updateItems: async (ids, f) => { f(a().filter((i) => (Array.isArray(ids) ? ids.includes(i.id) : ids(i)))); ouvir(); },
  });
  S.sair = (id) => { fora.add(id); ouvG.forEach((f) => f([])); }; S.entrar = (id) => { fora.delete(id); ouvG.forEach((f) => f([])); };
  for (const p of pessoas) {
    const c = (S.clientes[p.id] = { ...p, locais: [], sel: [], ouvL: [], ouvP: [], menus: [] });
    const eu = () => ({ id: p.id, name: p.name, role: p.role, connectionId: "c-" + p.id, selection: [...c.sel] });
    c.selecionar = (ids) => { c.sel = ids; c.ouvP.forEach((f) => f(eu())); };
    c.OBR = {
      onReady: (f) => setTimeout(f, 0),
      player: { getId: async () => p.id, getRole: async () => p.role, getConnectionId: async () => "c-" + p.id, getSelection: async () => c.sel, onChange: (f) => { c.ouvP.push(f); return () => {}; }, deselect: async () => c.selecionar([]) },
      party: { getPlayers: async () => pessoas.filter((x) => x.id !== p.id && !fora.has(x.id)).map((x) => ({ ...x, connectionId: "c-" + x.id })), onChange: (f) => { ouvG.push(f); } },
      room: { getPermissions: async () => ["PROP_UPDATE"], onPermissionsChange: () => {} },
      notification: { show: (t) => S.avisos.push(`(comum ${p.id}) ${t}`) },
      contextMenu: { create: async (m) => c.menus.push(m) }, popover: { close: async () => {} },
      viewport: { getWidth: async () => 800, getHeight: async () => 600, inverseTransformPoint: async (x) => x, animateToBounds: async () => {} },
      broadcast: {
        sendMessage: async (canal, data, o = {}) => {
          const d = copia(data), para = o.destination ?? "REMOTE";
          for (const x of [...canais]) if (x.canal === canal && !(para === "LOCAL" && x.id !== p.id) && !(para === "REMOTE" && x.id === p.id)) setTimeout(() => x.f({ data: d, connectionId: "c-" + p.id }), 1);
        },
        onMessage: (canal, f) => { const x = { canal, id: p.id, f }; canais.push(x); return () => canais.splice(canais.indexOf(x), 1); },
      },
      scene: {
        isReady: async () => true, onReadyChange: () => {}, getMetadata: async () => copia(cena.meta), grid: { getDpi: async () => 150 },
        setMetadata: async (m) => { Object.assign(cena.meta, copia(m)); for (const f of [...cena.ouvM]) try { f(copia(cena.meta)); } catch { cena.ouvM.splice(cena.ouvM.indexOf(f), 1); } /* janela já fechada */ },
        onMetadataChange: (f) => { cena.ouvM.push(f); return () => {}; },
        items: { ...lista(() => cena.itens, () => cena.ouvI.forEach((f) => setTimeout(() => f(copia(cena.itens)), 1))), onChange: (f) => { cena.ouvI.push(f); } },
        local: { ...lista(() => c.locais, () => c.ouvL.forEach((f) => setTimeout(() => f(copia(c.locais)), 1))), onChange: (f) => { c.ouvL.push(f); } },
      },
      modal: { open: async (o) => { S.modais.push([p.id, o]); await S.abrir?.(p.id, o); }, close: async (id) => { await S.fechar?.(p.id, id); } },
    };
  }
  return S;
}
const B = (tipo, base = {}) => {
  const o = { id: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + ++nid, visible: true, position: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, ...base, type: tipo };
  const p = new Proxy({}, { get: (_, k) => (k === "build" ? () => (o.plainText != null ? { ...o, text: { plainText: o.plainText } } : { ...o }) : (v) => { o[k] = v; return p; }) });
  return p;
};
export const buildImage = (image, grid) => B("IMAGE", { image: { ...image }, grid });
export const buildText = () => B("TEXT");
export const buildShape = () => B("SHAPE");
