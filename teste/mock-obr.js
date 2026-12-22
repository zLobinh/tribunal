// OBR de mentira pra testar as janelas fora do Owlbear.
const st = window.parent.__estado;
const OBR = {
  onReady: (f) => setTimeout(f, 0),
  player: { getId: async () => window.parent.__eu ?? "teste-lyra", getRole: async () => window.parent.__papel ?? "PLAYER" },
  scene: { isReady: async () => true, getMetadata: async () => ({ "futuropoke/tribunal": st }), onMetadataChange: () => {} },
  room: { getPermissions: async () => ["PROP_UPDATE"], onPermissionsChange: () => {} },
  broadcast: { sendMessage: async (c, d) => window.parent.__log?.(JSON.stringify(d)), onMessage: () => {} },
  popover: { setHeight: async () => {} },
  party: { getPlayers: async () => [{ id: "teste-lyra", name: "Lyra (jogador)", role: "PLAYER" }], onChange: () => {} },
  viewport: { getWidth: async () => 800, getHeight: async () => 600, inverseTransformPoint: async (p) => p },
  modal: { open: async (o) => window.parent.__log?.("modal " + o.url) },
};
export default OBR;
