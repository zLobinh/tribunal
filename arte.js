// Tribunal: gera as artes (cartas, versos, tapete e sala) como SVG -> webp e envia pro GitHub.
// Roda no navegador do mestre, pela ponte (precisa da chave do GitHub salva no Claude Bridge).
import { CARTAS, ICONES, MESA } from "./cartas.js";
import { MESA_SLOTS, SALA, TAPETE, CONTADORES_SALA } from "./layout.js";

const FONTES_Q = "family=Cinzel:wght@600;800&family=Teko:wght@600&family=Lora:ital,wght@0,500;0,700;1,500&family=Playfair+Display:ital,wght@1,800&family=Caveat:wght@600&family=Bangers";
let CSS_FONTES = null;
async function b64(blob) { const s = new Uint8Array(await blob.arrayBuffer()); let t = ""; for (let i = 0; i < s.length; i += 0x8000) t += String.fromCharCode(...s.subarray(i, i + 0x8000)); return btoa(t); }

export async function fontes() {
  if (CSS_FONTES) return CSS_FONTES;
  const css = await (await fetch(`https://fonts.googleapis.com/css2?${FONTES_Q}&display=block`)).text();
  let out = "";
  for (const b of css.split("@font-face").slice(1)) {
    if (!b.includes("U+0000-00FF")) continue;
    const fam = b.match(/font-family:\s*'([^']+)'/)[1], st = b.match(/font-style:\s*(\w+)/)[1], w = b.match(/font-weight:\s*(\d+)/)[1], url = b.match(/url\(([^)]+)\)/)[1];
    const data = await b64(await (await fetch(url)).blob());
    out += `@font-face{font-family:'${fam}';font-style:${st};font-weight:${w};src:url(data:font/woff2;base64,${data}) format('woff2');}`;
    const ff = new FontFace(fam, `url(data:font/woff2;base64,${data})`, { style: st, weight: w }); await ff.load(); document.fonts.add(ff);
  }
  return (CSS_FONTES = out);
}

const ICO = new Map();
export async function icone(nome, cor) {
  const k = nome + cor; if (ICO.has(k)) return ICO.get(k);
  const [p, n] = nome.split(":");
  const t = await (await fetch(`https://api.iconify.design/${p}/${n}.svg?color=${encodeURIComponent(cor)}`)).text();
  const u = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(t)))}`; ICO.set(k, u); return u;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const medidor = new OffscreenCanvas(4, 4).getContext("2d");
function quebrar(txt, fonte, larg) {
  medidor.font = fonte; const ps = String(txt).split(/\s+/), ls = []; let l = "";
  for (const p of ps) { const t = l ? l + " " + p : p; if (medidor.measureText(t).width > larg && l) { ls.push(l); l = p; } else l = t; }
  if (l) ls.push(l); return ls;
}
// quebra com largura que muda pela altura (pra contornar os medalhões)
function quebrarVar(txt, fonte, largDe, y0, lh) {
  medidor.font = fonte; const ps = String(txt).split(/\s+/), ls = []; let l = "";
  for (const p of ps) { const t = l ? l + " " + p : p; if (medidor.measureText(t).width > largDe(y0 + ls.length * lh) && l) { ls.push(l); l = p; } else l = t; }
  if (l) ls.push(l); return ls;
}

export async function renderizar(svg, w, h, escala = 2, tipo = "image/webp") {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image(); img.src = url; await img.decode();
    const cv = new OffscreenCanvas(Math.round(w * escala), Math.round(h * escala)), g = cv.getContext("2d");
    g.drawImage(img, 0, 0, cv.width, cv.height);
    return await cv.convertToBlob({ type: tipo, quality: 0.92 });
  } finally { URL.revokeObjectURL(url); }
}
const doc = (w, h, corpo, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><style>${CSS_FONTES}</style>${defs}</defs>${corpo}</svg>`;

// ---------- padrões comuns
const OURO = `<linearGradient id="ouro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6df96"/><stop offset=".5" stop-color="#d1a445"/><stop offset="1" stop-color="#8a6420"/></linearGradient>`;
const GUILL = `<pattern id="guil" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="30" r="14" fill="none" stroke="#8a6a3a" stroke-opacity=".16" stroke-width="1.2"/><circle cx="12" cy="-6" r="14" fill="none" stroke="#8a6a3a" stroke-opacity=".16" stroke-width="1.2"/><circle cx="0" cy="12" r="10" fill="none" stroke="#8a6a3a" stroke-opacity=".1" stroke-width="1"/><circle cx="24" cy="12" r="10" fill="none" stroke="#8a6a3a" stroke-opacity=".1" stroke-width="1"/></pattern>`;
const SOMBRA = `<filter id="sb" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".45"/></filter>`;

// ---------- frentes
const ESTILO = {
  defesa: { borda: "#4f7a33", f1: "#3f6a29", f2: "#5d8a3e", tt: "#f4ead2", med: "#2f4a1c", mi: "#f6df96", pe: "#2f4a1c", pt: "#f4ead2", rot: "PROVA" },
  ataque: { borda: "#4f7a33", f1: "#7a1f12", f2: "#c4461b", tt: "#fff1de", med: "#7a1f12", mi: "#ffe2b8", pe: "#2f4a1c", pt: "#f4ead2", rot: "ATAQUE" },
  arquivo: { borda: "#d9b45a", f1: "#121a3d", f2: "#2a3b80", tt: "#f6df96", med: "#1b2a5c", mi: "#f6df96", pe: "#d9b45a", pt: "#121a3d", rot: "ARQUIVO DO MILES" },
  alegacao: { borda: "#c9601a", f1: "#6b2a7a", f2: "#e2731f", tt: "#ffffff", med: "#b3201d", mi: "#ffffff", pe: "#b3201d", pt: "#ffffff", rot: "ALEGAÇÃO" },
  escola: { borda: "#e2731f", f1: "#4a2361", f2: "#7a3a8f", tt: "#ffe9cf", med: "#4a2361", mi: "#ffb257", pe: "#4a2361", pt: "#ffe9cf", rot: "DEFESA DA ESCOLA" },
  truque: { borda: "#6b5a8a", f1: "#111017", f2: "#2a2440", tt: "#c9b6ee", med: "#111017", mi: "#c9b6ee", pe: "#2a2440", pt: "#c9b6ee", rot: "TRUQUE DO VULTO" },
};

async function frente(k) {
  const W = 300, H = 420, E = ESTILO[k.tipo], escuro = k.tipo === "truque";
  const tFonte = "700 25px Lora", titulo = quebrar(k.nome, tFonte, k.icones.length ? 196 : 250).slice(0, 3);
  const topoH = Math.max(96, 26 + titulo.length * 29);
  const meds = [];
  for (const [i, ic] of k.icones.entries()) {
    const y = 48 + i * 74, url = await icone(ICONES[ic].svg, E.mi);
    meds.push(`<g filter="url(#sb)"><circle cx="252" cy="${y}" r="32" fill="${E.med}" stroke="#ffffffaa" stroke-width="3"/></g><image href="${url}" x="230" y="${y - 22}" width="44" height="44"/>`);
    if (i > 0) meds.push(`<rect x="234" y="${y - 47}" width="36" height="20" rx="10" fill="#fffbef" stroke="${E.borda}" stroke-width="2"/><text x="252" y="${y - 32}" text-anchor="middle" font-family="Teko" font-weight="600" font-size="19" fill="${E.borda}">${k.modo === "ou" ? "OU" : "E"}</text>`);
  }
  const fimMed = k.icones.length ? 48 + (k.icones.length - 1) * 74 + 40 : 0;
  const tx = [], lh = 29, y0 = topoH + 40;
  const larg = (y) => (y - 22 < fimMed ? 192 : 252);
  const linhas = quebrarVar(k.texto, "italic 500 22px Lora", larg, y0, lh);
  linhas.forEach((l, i) => tx.push(`<text x="24" y="${y0 + i * lh}" font-family="Lora" font-style="italic" font-weight="500" font-size="22" fill="${escuro ? "#e6dcf7" : "#2d2210"}">${esc(l)}</text>`));
  let yExtra = y0 + linhas.length * lh + 10;
  const extras = [];
  if (k.pergunta) {
    const ls = quebrar(`Pergunta do Vulto: ${k.pergunta}`, "700 19px Lora", 252);
    ls.forEach((l, i) => extras.push(`<text x="24" y="${yExtra + 8 + i * 24}" font-family="Lora" font-weight="700" font-size="19" fill="#b3201d">${esc(l)}</text>`));
    yExtra += ls.length * 24 + 14;
  }
  if (k.nota) {
    const ls = quebrar(k.nota, "500 18px Lora", 252);
    ls.forEach((l, i) => extras.push(`<text x="24" y="${yExtra + 8 + i * 23}" font-family="Lora" font-weight="500" font-size="18" fill="${escuro ? "#a99bc7" : "#6b5a3a"}">${esc(l)}</text>`));
  }
  const carimbo = k.tipo === "alegacao" ? `<g transform="translate(150 ${Math.min(338, Math.max(318, yExtra + 22))}) rotate(-12)" opacity=".8"><rect x="-96" y="-24" width="192" height="44" rx="6" fill="none" stroke="#c4161c" stroke-width="4"/><text x="0" y="10" text-anchor="middle" font-family="Cinzel" font-weight="800" font-size="27" letter-spacing="3" fill="#c4161c">${k.chefe ? "CHEFÃO" : "ALEGAÇÃO"}</text></g>` : "";
  let rot = E.rot;
  if (k.tipo === "alegacao") rot = `PONTO ${k.ponto}${k.pesada ? " · PESADA" : ""}`;
  else if (k.tipo === "ataque") rot = k.pesada ? "ATAQUE · PESADO" : "ATAQUE";
  const fundo = escuro
    ? `<rect width="${W}" height="${H}" fill="#111017"/><rect width="${W}" height="${H}" fill="url(#penas)"/>`
    : `<rect width="${W}" height="${H}" fill="#f3e9cf"/><rect width="${W}" height="${H}" fill="url(#guil)"/>`;
  const penas = escuro ? `<pattern id="penas" width="70" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><image href="${await icone("game-icons:feather", "#2a2440")}" x="8" y="8" width="54" height="54"/></pattern>` : "";
  const corpo = `<clipPath id="cl"><rect width="${W}" height="${H}" rx="22"/></clipPath><g clip-path="url(#cl)">${fundo}
    <rect width="${W}" height="${topoH}" fill="url(#topo)"/><rect y="${topoH}" width="${W}" height="3" fill="#0003"/>
    ${titulo.map((l, i) => `<text x="20" y="${38 + i * 29}" font-family="Lora" font-weight="700" font-size="25" fill="${E.tt}">${esc(l)}</text>`).join("")}
    ${tx.join("")}${extras.join("")}${carimbo}
    <rect y="${H - 46}" width="${W}" height="46" fill="${E.pe}"/><rect y="${H - 46}" width="${W}" height="46" fill="url(#riscas)"/>
    <text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-family="Teko" font-weight="600" font-size="30" letter-spacing="4" fill="${E.pt}">${rot}</text>
    ${meds.join("")}</g>
    <rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="19" fill="none" stroke="${E.borda}" stroke-width="10"/>`;
  const defs = `${GUILL}${SOMBRA}${penas}<linearGradient id="topo" x1="0" x2="1"><stop offset="0" stop-color="${E.f1}"/><stop offset="1" stop-color="${E.f2}"/></linearGradient>
    <pattern id="riscas" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="16" fill="#ffffff12"/></pattern>`;
  return doc(W, H, corpo, defs);
}

// cartas escritas pelos jogadores: papel pautado, letra de mão; o texto entra por cima no Owlbear
async function frenteMesa(sub) {
  const W = 300, H = 420, m = MESA[sub], cor = sub === "ela" ? "#9b2c4a" : sub === "eu" ? "#2f4a1c" : "#1b2a5c";
  const ic = await icone(ICONES[m.icones[0]].svg, "#fffbef");
  const pauta = Array.from({ length: 8 }, (_, i) => `<line x1="20" x2="280" y1="${150 + i * 30}" y2="${150 + i * 30}" stroke="#7aa0c8" stroke-opacity=".45" stroke-width="1.5"/>`).join("");
  const linhas = quebrar(m.titulo, "600 30px Caveat", 200);
  const texto = m.texto ? quebrar(m.texto, "600 27px Caveat", 250).map((l, i) => `<text x="24" y="${176 + i * 30}" font-family="Caveat" font-weight="600" font-size="27" fill="#2d2210">${esc(l)}</text>`).join("") : "";
  const corpo = `<clipPath id="cl"><rect width="${W}" height="${H}" rx="22"/></clipPath><g clip-path="url(#cl)">
    <rect width="${W}" height="${H}" fill="#fbf5e4"/>${pauta}<line x1="44" x2="44" y1="120" y2="${H - 50}" stroke="#d9534f" stroke-opacity=".4" stroke-width="2"/>
    <text x="20" y="46" font-family="Caveat" font-weight="600" font-size="${m.nome.length > 12 ? 26 : 40}" fill="${cor}">${esc(m.nome)}</text>
    ${linhas.map((l, i) => `<text x="20" y="${80 + i * 28}" font-family="Caveat" font-weight="600" font-size="27" fill="#6b5a3a">${esc(l)}</text>`).join("")}
    ${texto}
    <rect y="${H - 46}" width="${W}" height="46" fill="${cor}"/>
    <text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-family="Teko" font-weight="600" font-size="30" letter-spacing="4" fill="#fbf5e4">CARTA DA MESA</text>
    <g filter="url(#sb)"><circle cx="252" cy="48" r="32" fill="${cor}" stroke="#ffffffaa" stroke-width="3"/></g><image href="${ic}" x="230" y="26" width="44" height="44"/></g>
    <rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="19" fill="none" stroke="${cor}" stroke-width="10" stroke-dasharray="${sub === "poke" ? "0" : "18 8"}"/>`;
  return doc(W, H, corpo, SOMBRA);
}

// ---------- versos
async function verso(tipo) {
  const W = 300, H = 420;
  const V = {
    rangers: { borda: "#6b4a24", ic: "game-icons:oak-leaf", icor: "#cfe8a8", sf: "#2f4a1c", anel: "#c9a24a", nome: "RANGERS", nc: "#eaf3d6" },
    arquivo: { borda: "#d9b45a", ic: "game-icons:open-folder", icor: "#f6df96", sf: "#121a3d", anel: "#d9b45a", nome: "ARQUIVO DO MILES", nc: "#f6df96" },
    alegacoes: { borda: "#f2c56b", ic: "game-icons:stamper", icor: "#ffffff", sf: "#b3201d", anel: "#f2c56b", nome: "ALEGAÇÃO", nc: "#f2c56b" },
    naranja: { borda: "#4a2361", ic: "game-icons:orange", icor: "#ffb257", sf: "#4a2361", anel: "#ffd08a", nome: "ACADEMIA NARANJA", nc: "#ffffff" },
    truques: { borda: "#6b5a8a", ic: "game-icons:raven", icor: "#c9b6ee", sf: "#111017", anel: "#6b5a8a", nome: "TRUQUES DO VULTO", nc: "#c9b6ee" },
  }[tipo];
  let fundo = "", defs = SOMBRA;
  if (tipo === "rangers") {
    const bl = [["#2f3d1a", 40, 60, 46, 26, 20], ["#7a6a3a", 160, 40, 34, 52, -30], ["#3b4a22", 220, 160, 60, 28, 15], ["#8b7b4a", 60, 200, 30, 40, 40], ["#2a2416", 250, 300, 40, 22, -10], ["#3b4a22", 100, 330, 56, 30, 25], ["#2a2416", 130, 120, 22, 16, 0], ["#7a6a3a", 30, 400, 40, 26, -20], ["#2f3d1a", 270, 70, 30, 40, 10], ["#8b7b4a", 200, 390, 34, 22, 30], ["#2f3d1a", 170, 250, 26, 40, 60]];
    fundo = `<rect width="${W}" height="${H}" fill="#556b2f"/>${bl.map(([c, x, y, rx, ry, a]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join("")}`;
  } else if (tipo === "arquivo") {
    const raios = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return `<line x1="150" y1="210" x2="${150 + Math.cos(a) * 400}" y2="${210 + Math.sin(a) * 400}" stroke="#d9b45a" stroke-opacity=".28" stroke-width="6"/>`; }).join("");
    fundo = `<rect width="${W}" height="${H}" fill="url(#rg)"/>${raios}<rect x="22" y="22" width="256" height="376" rx="10" fill="none" stroke="#d9b45a" stroke-opacity=".6" stroke-width="2"/>`;
    defs += `<radialGradient id="rg"><stop offset="0" stop-color="#2a3b80"/><stop offset=".75" stop-color="#121a3d"/></radialGradient>`;
  } else if (tipo === "alegacoes") {
    fundo = `<rect width="${W}" height="${H}" fill="#1a0a0a"/><rect width="${W}" height="${H}" fill="url(#perigo)"/>`;
    defs += `<pattern id="perigo" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="23" height="46" fill="#b3201d"/></pattern>`;
  } else if (tipo === "naranja") {
    fundo = `<rect width="${W}" height="${H}" fill="#e2731f"/><rect width="${W}" height="${H}" fill="url(#xv)"/><rect width="${W}" height="${H}" fill="url(#xh)"/>`;
    defs += `<pattern id="xv" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="22" height="56" fill="#6b2a7a" fill-opacity=".35"/><rect x="34" width="4" height="56" fill="#fff1de" fill-opacity=".35"/></pattern><pattern id="xh" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="22" fill="#6b2a7a" fill-opacity=".35"/><rect y="34" width="56" height="4" fill="#fff1de" fill-opacity=".35"/></pattern>`;
  } else if (tipo === "truques") {
    fundo = `<rect width="${W}" height="${H}" fill="#111017"/><rect width="${W}" height="${H}" fill="url(#penas)"/>`;
    defs += `<pattern id="penas" width="70" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><image href="${await icone("game-icons:feather", "#302a44")}" x="8" y="8" width="54" height="54"/></pattern>`;
  }
  const ic = await icone(V.ic, V.icor);
  const corpo = `<clipPath id="cl"><rect width="${W}" height="${H}" rx="22"/></clipPath><g clip-path="url(#cl)">${fundo}
    <circle cx="150" cy="190" r="86" fill="${V.sf}" stroke="${V.anel}" stroke-width="8" filter="url(#sb)"/><circle cx="150" cy="190" r="72" fill="none" stroke="${V.anel}" stroke-opacity=".5" stroke-width="2"/>
    <image href="${ic}" x="100" y="140" width="100" height="100"/>
    <rect x="0" y="330" width="${W}" height="44" fill="#000" fill-opacity=".45"/>
    <text x="150" y="361" text-anchor="middle" font-family="Cinzel" font-weight="800" font-size="${V.nome.length > 12 ? 21 : 26}" letter-spacing="3" fill="${V.nc}">${V.nome}</text></g>
    <rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="18" fill="none" stroke="${V.borda}" stroke-width="12"/>`;
  return doc(W, H, corpo, defs);
}

// ---------- faixa no estilo dos títulos de depoimento
function faixa(x, y, txt, cor = "laranja", tam = 30) {
  const C = { laranja: ["#ff8a1f", "#d2461b", "#7a1a08"], azul: ["#3d63c9", "#1b2a5c", "#0b1330"], verde: ["#6fa548", "#2f4a1c", "#142408"], roxa: ["#e2731f", "#6b2a7a", "#2c0d33"] }[cor];
  medidor.font = `italic 800 ${tam}px 'Playfair Display'`; const w = medidor.measureText(`~ ${txt} ~`).width + 90, h = tam * 1.55, id = `fx${Math.round(x)}${Math.round(y)}`;
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C[0]}"/><stop offset="1" stop-color="${C[1]}"/></linearGradient>
  <polygon points="${x - w / 2},${y} ${x - w / 2 + 24},${y - h / 2} ${x + w / 2 - 24},${y - h / 2} ${x + w / 2},${y} ${x + w / 2 - 24},${y + h / 2} ${x - w / 2 + 24},${y + h / 2}" fill="url(#${id})" filter="url(#sb)"/>
  <text x="${x + 2}" y="${y + tam * 0.36 + 2}" text-anchor="middle" font-family="Playfair Display" font-style="italic" font-weight="800" font-size="${tam}" fill="${C[2]}">~ ${esc(txt)} ~</text>
  <text x="${x}" y="${y + tam * 0.36}" text-anchor="middle" font-family="Playfair Display" font-style="italic" font-weight="800" font-size="${tam}" fill="#fff">~ ${esc(txt)} ~</text>`;
}
const rotulo = (x, y, t, cor = "#f6df96", s = 22) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Teko" font-weight="600" font-size="${s}" letter-spacing="3" fill="#000" fill-opacity=".6">${esc(t)}</text><text x="${x}" y="${y - 2}" text-anchor="middle" font-family="Teko" font-weight="600" font-size="${s}" letter-spacing="3" fill="${cor}">${esc(t)}</text>`;

// casa com cantoneiras
async function casa(cx, cy, cor, ic, txt, w = 150, h = 210) {
  const x = cx - w / 2, y = cy - h / 2, L = 26, i = 8, url = await icone(ic, cor);
  const c = (px, py, dx, dy) => `<path d="M${px} ${py + dy * L} V${py} H${px + dx * L}" fill="none" stroke="${cor}" stroke-width="3.5"/>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#0b1330" fill-opacity=".35" stroke="${cor}" stroke-opacity=".22" stroke-width="2"/>
    ${c(x + i, y + i, 1, 1)}${c(x + w - i, y + i, -1, 1)}${c(x + i, y + h - i, 1, -1)}${c(x + w - i, y + h - i, -1, -1)}
    <image href="${url}" x="${cx - 19}" y="${cy - 34}" width="38" height="38" opacity=".75"/>
    <text x="${cx}" y="${cy + 30}" text-anchor="middle" font-family="Teko" font-weight="600" font-size="22" letter-spacing="3" fill="${cor}" fill-opacity=".9">${esc(txt)}</text>`;
}

// ---------- tapete (registro do tribunal)
async function tapete() {
  const { W, H } = TAPETE, S = MESA_SLOTS;
  const verde = "#bfe3a3", laranja = "#ffc58a", ouro = "#f6df96";
  const casas = [
    await casa(S.arquivo.x, S.arquivo.y, ouro, "game-icons:open-folder", "ARQUIVO"),
    await casa(S.abertura.x, S.abertura.y, ouro, "game-icons:magnifying-glass", "ABERTURA"),
    await casa(S.jogadores.x, S.jogadores.y, verde, "game-icons:oak-leaf", "BARALHO"),
    await casa(S.descJ.x, S.descJ.y, verde, "game-icons:stamper", "DESCARTE"),
    await casa(S.ataque.x, S.ataque.y, verde, "game-icons:magnifying-glass", "ATAQUE"),
    await casa(S.alegacao.x, S.alegacao.y, "#ff9a8a", "game-icons:stamper", "ALEGAÇÃO", 166, 232),
    await casa(S.retruca.x, S.retruca.y, laranja, "game-icons:raven", "RETRUCA"),
    await casa(S.cob1.x, S.cob1.y, verde, "game-icons:scroll-unfurled", "COBERTURA"),
    await casa(S.cob2.x, S.cob2.y, verde, "game-icons:scroll-unfurled", "COBERTURA"),
    await casa(S.alegacoes.x, S.alegacoes.y, "#ff9a8a", "game-icons:stamper", "PILHA"),
    await casa(S.truques.x, S.truques.y, "#c9b6ee", "game-icons:raven", "TRUQUES"),
    await casa(S.escola.x, S.escola.y, laranja, "game-icons:orange", "BARALHO"),
    await casa(S.descE.x, S.descE.y, laranja, "game-icons:stamper", "DESCARTE"),
  ].join("");
  const rot = [
    rotulo(S.arquivo.x, S.arquivo.y + 140, "ARQUIVO DO MILES"), rotulo(S.abertura.x, S.abertura.y + 140, "ABERTURA"),
    rotulo(S.jogadores.x, S.jogadores.y + 140, "BARALHO", verde), rotulo(S.descJ.x, S.descJ.y + 140, "DESCARTE", verde),
    rotulo(S.alegacao.x, S.alegacao.y + 150, "EM JULGAMENTO", "#ffb0a0"),
    rotulo((S.cob1.x + S.cob2.x) / 2, S.cob1.y + 140, "COBERTURAS · CARTA PESADA PEDE AS DUAS", verde),
    rotulo(S.alegacoes.x, S.alegacoes.y + 140, "PILHA DO PONTO", "#ffb0a0"), rotulo(S.truques.x, S.truques.y + 140, "TRUQUES", "#c9b6ee"),
    rotulo(S.escola.x, S.escola.y + 140, "DEFESAS DA ESCOLA", laranja), rotulo(S.descE.x, S.descE.y + 140, "DESCARTE", laranja),
  ].join("");
  const bal = `<g transform="translate(780 400) scale(2.4)" opacity=".1" fill="none" stroke="#f6df96" stroke-width="6" stroke-linecap="round"><path d="M0 -60 v110 M-50 -40 h100 M-30 60 h60"/><path d="M-50 -40 l-24 46 h48z M50 -40 l-24 46 h48z" stroke-linejoin="round"/></g>`;
  const corpo = `<rect width="${W}" height="${H}" rx="24" fill="#0b1330"/>
    <rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="16" fill="url(#reg)"/>
    <rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="16" fill="url(#vin)"/>
    <rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="16" fill="none" stroke="url(#ouro)" stroke-width="6"/>
    <rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="10" fill="none" stroke="#f6df96" stroke-opacity=".5" stroke-width="2"/>
    <rect x="428" y="66" width="704" height="${H - 96}" rx="12" fill="#0b1330" fill-opacity=".45" stroke="#f6df96" stroke-opacity=".3" stroke-width="2"/>
    ${bal}${casas}${rot}
    ${faixa(S.arquivo.x + 90, 48, "Rangers", "verde", 24)}${faixa(780, 48, "Depoimento", "laranja", 30)}${faixa(S.alegacoes.x + 95, 48, "Escola", "roxa", 24)}`;
  const defs = `${OURO}${SOMBRA}<pattern id="reg" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="28" height="28" fill="#16245a"/><rect width="13" height="28" fill="#1b2c6b"/></pattern>
    <radialGradient id="vin" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>`;
  return doc(W, H, corpo, defs);
}

// ---------- sala (vista de frente, render do 3D com enfeites por cima)
async function fotoBase64(url) {
  const b = await (await fetch(url)).blob();
  return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
}
async function sala() {
  const { W, H } = SALA;
  const foto = await fotoBase64(new URL("./fundo-sala.jpg", import.meta.url).href);
  const C = CONTADORES_SALA;
  // ---- peças "físicas" da sala
  const parafuso = (x, y, r = 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#latao)" stroke="#5a3d10" stroke-width=".8"/><path d="M${x - r * .6} ${y} h${r * 1.2}" stroke="#5a3d10" stroke-width=".8"/>`;
  // plaqueta de latão gravada: texto escuro com reflexo claro embaixo
  const plaqueta = (cx, cy, txt, { tam = 15, larg = null, alt = null, sub = null } = {}) => {
    medidor.font = `700 ${tam}px Cinzel`; const tw = larg ?? medidor.measureText(txt).width * 1.12 + tam * 2.6, th = alt ?? tam * (sub ? 2.5 : 1.8);
    const x = cx - tw / 2, y = cy - th / 2, ty = sub ? cy - tam * .15 : cy + tam * .36;
    return `<g><rect x="${x + 1.5}" y="${y + 2.5}" width="${tw}" height="${th}" rx="2.5" fill="#000" opacity=".45" filter="url(#borra)"/>
      <rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="2.5" fill="url(#latao)" stroke="#6b4a12" stroke-width="1"/>
      <rect x="${x + 2.5}" y="${y + 2.5}" width="${tw - 5}" height="${th - 5}" rx="1.5" fill="none" stroke="#fff3c4" stroke-opacity=".5" stroke-width=".8"/>
      <rect x="${x}" y="${y}" width="${tw}" height="${th * .45}" rx="2.5" fill="#fff" opacity=".16"/>
      ${parafuso(x + 6, cy)}${parafuso(x + tw - 6, cy)}
      <text x="${cx}" y="${ty + .9}" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="${tam}" letter-spacing="${tam * .12}" fill="#fff6d0" opacity=".55">${esc(txt)}</text>
      <text x="${cx}" y="${ty}" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="${tam}" letter-spacing="${tam * .12}" fill="#3a2608">${esc(txt)}</text>
      ${sub ? `<text x="${cx}" y="${cy + tam * .95}" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="${tam * .55}" letter-spacing="${tam * .2}" fill="#4a3210">${esc(sub)}</text>` : ""}</g>`;
  };
  // quadro de madeira pendurado na parede, com 3 encaixes de latão e plaqueta embaixo
  const quadro = (cx, pos, titulo, icone) => {
    const y0 = pos[0][1] - 40, y1 = pos.at(-1)[1] + 30, w = 62;
    return `<g><rect x="${cx - w / 2 + 3}" y="${y0 + 5}" width="${w}" height="${y1 - y0}" rx="5" fill="#000" opacity=".55" filter="url(#borra)"/>
      <rect x="${cx - w / 2}" y="${y0}" width="${w}" height="${y1 - y0}" rx="5" fill="url(#mognoV)" stroke="#2a1206" stroke-width="1.5"/>
      <rect x="${cx - w / 2 + 5}" y="${y0 + 5}" width="${w - 10}" height="${y1 - y0 - 10}" rx="3" fill="url(#feltro)" stroke="url(#latao)" stroke-width="1.6"/>
      <rect x="${cx - w / 2}" y="${y0}" width="${w}" height="3" rx="1.5" fill="#fff" opacity=".18"/>
      <image href="${icone}" x="${cx - 9}" y="${y0 + 9}" width="18" height="18" opacity=".85"/>
      ${pos.map(([x, y]) => `<circle cx="${x}" cy="${y + 1.5}" r="17" fill="#000" opacity=".5"/><circle cx="${x}" cy="${y}" r="16.5" fill="url(#latao)" stroke="#5a3d10" stroke-width="1"/><circle cx="${x}" cy="${y}" r="12.5" fill="url(#buraco)"/>`).join("")}
      <path d="M${cx - 14} ${y0} L${cx} ${y0 - 26} L${cx + 14} ${y0}" fill="none" stroke="#8a6a2a" stroke-width="1.4"/><circle cx="${cx}" cy="${y0 - 26}" r="2.6" fill="url(#latao)"/>
      ${plaqueta(cx, y1 + 16, titulo, { tam: 9.5, larg: 96 })}</g>`;
  };
  // fichas do Miles: 3 bases de latão deitadas na mesa (vistas de frente, viram elipses)
  const fichas = C.preparo.pos.map(([x, y]) => `<ellipse cx="${x}" cy="${y + 3}" rx="${C.preparo.rx + 2}" ry="${C.preparo.ry + 2}" fill="#000" opacity=".55" filter="url(#borra)"/>
    <ellipse cx="${x}" cy="${y + 2}" rx="${C.preparo.rx + 1}" ry="${C.preparo.ry + 1}" fill="#6b4a12"/><ellipse cx="${x}" cy="${y}" rx="${C.preparo.rx + 1}" ry="${C.preparo.ry + 1}" fill="url(#latao)"/>
    <ellipse cx="${x}" cy="${y}" rx="${C.preparo.rx - 3}" ry="${C.preparo.ry - 1.5}" fill="url(#buraco)"/>`).join("");
  // brasão da parede: balança de latão em relevo, com louros e faixa gravada
  const balanca = `<g transform="translate(781 200)">
    <ellipse cx="0" cy="10" rx="128" ry="112" fill="#000" opacity=".22" filter="url(#borraG)"/>
    <circle r="86" fill="url(#mognoV)" stroke="url(#latao)" stroke-width="5"/><circle r="76" fill="none" stroke="#e8c877" stroke-opacity=".35" stroke-width="1.5"/>
    <g fill="none" stroke="#2a1206" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" transform="translate(2 3)" opacity=".6"><path d="M0 -50 v92 M-44 -30 h88 M-24 48 h48 M-44 -30 l-20 40 h40z M44 -30 l-20 40 h40z"/></g>
    <g fill="none" stroke="url(#latao)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M0 -50 v92 M-44 -30 h88 M-24 48 h48"/><path d="M-44 -30 l-20 40 h40z M44 -30 l-20 40 h40z"/></g>
    <circle cy="-54" r="7" fill="url(#latao)" stroke="#5a3d10"/>
    ${[...Array(11)].map((_, i) => { const a = (196 + i * 10) * Math.PI / 180; return `<ellipse cx="${Math.cos(a) * 98}" cy="${Math.sin(a) * -98 + 4}" rx="11" ry="5" transform="rotate(${-(196 + i * 10) + 90} ${Math.cos(a) * 98} ${Math.sin(a) * -98 + 4})" fill="url(#latao)" opacity=".9"/>`; }).join("")}
    ${[...Array(11)].map((_, i) => { const a = (344 - i * 10) * Math.PI / 180; return `<ellipse cx="${Math.cos(a) * 98}" cy="${Math.sin(a) * -98 + 4}" rx="11" ry="5" transform="rotate(${-(344 - i * 10) + 90} ${Math.cos(a) * 98} ${Math.sin(a) * -98 + 4})" fill="url(#latao)" opacity=".9"/>`; }).join("")}
  </g>${plaqueta(781, 318, "TRIBUNAL DE PALDEA", { tam: 15, sub: "· JUSTITIA ET VERITAS ·" })}`;
  const icPlacar = await icone("game-icons:laurel-crown", "#f3d27a"), icPac = await icone("game-icons:gavel", "#f3d27a");
  const corpo = `<image href="${foto}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>
  <rect width="${W}" height="${H}" fill="url(#grade)" opacity=".35" style="mix-blend-mode:soft-light"/>
  <ellipse cx="781" cy="215" rx="260" ry="170" fill="url(#poça)" style="mix-blend-mode:screen"/>
  ${balanca}
  ${quadro(C.placar.pos[0][0], C.placar.pos, "PONTOS", icPlacar)}${quadro(C.paciencia.pos[0][0], C.paciencia.pos, "PACIÊNCIA", icPac)}
  ${fichas}${plaqueta(514, 403, "PREPARO DO MILES", { tam: 6.5 })}
  ${plaqueta(787, 370, "MERITÍSSIMO", { tam: 11 })}${plaqueta(1096, 360, "TESTEMUNHA", { tam: 7.5, larg: 84 })}
  ${plaqueta(557, 444, "PROMOTORIA", { tam: 9.5, larg: 150, alt: 19 })}${plaqueta(1166, 444, "ACADEMIA NARANJA", { tam: 9.5, larg: 170, alt: 19 })}
  <rect width="${W}" height="${H}" fill="url(#vin)"/>
  <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="6" fill="none" stroke="#1a0d05" stroke-width="6"/><rect x="7" y="7" width="${W - 14}" height="${H - 14}" rx="4" fill="none" stroke="url(#latao)" stroke-width="2.5"/>`;
  const defs = `<linearGradient id="latao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe7a6"/><stop offset=".35" stop-color="#d8ad4f"/><stop offset=".65" stop-color="#a9782a"/><stop offset="1" stop-color="#e0b95c"/></linearGradient>
  <linearGradient id="mognoV" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b2a14"/><stop offset=".5" stop-color="#3b170a"/><stop offset="1" stop-color="#26100a"/></linearGradient>
  <radialGradient id="feltro"><stop offset="0" stop-color="#1d3a2d"/><stop offset="1" stop-color="#0d1f17"/></radialGradient>
  <radialGradient id="buraco" cx=".5" cy=".38"><stop offset="0" stop-color="#050302"/><stop offset=".75" stop-color="#1a0f06"/><stop offset="1" stop-color="#3a2810"/></radialGradient>
  <radialGradient id="poça"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".22"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>
  <linearGradient id="grade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a44"/><stop offset=".55" stop-color="#7a5a3a"/><stop offset="1" stop-color="#2a0d08"/></linearGradient>
  <radialGradient id="vin" cx=".5" cy=".48" r=".72"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#050203" stop-opacity=".6"/></radialGradient>
  <filter id="borra" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
  <filter id="borraG" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>`;
  return doc(W, H, corpo, defs);
}
// ---------- tudo: monta a lista, renderiza e envia (num commit só)
export async function gerarTudo({ enviar = true, pasta = "tribunal/v1", soIds = null } = {}) {
  await fontes();
  const lista = [];
  for (const k of CARTAS) lista.push({ id: k.id, svg: () => frente(k), w: 300, h: 420 });
  for (const s of Object.keys(MESA)) lista.push({ id: `mesa-${s}`, svg: () => frenteMesa(s), w: 300, h: 420 });
  for (const v of ["rangers", "arquivo", "alegacoes", "naranja", "truques"]) lista.push({ id: `verso-${v}`, svg: () => verso(v), w: 300, h: 420 });
  lista.push({ id: "tapete", svg: tapete, w: TAPETE.W, h: TAPETE.H });
  lista.push({ id: "sala", svg: sala, w: SALA.W, h: SALA.H });
  const arquivos = [];
  for (const it of lista) {
    if (soIds && !soIds.includes(it.id)) continue;
    const blob = await renderizar(await it.svg(), it.w, it.h, 2);
    arquivos.push({ path: `${pasta}/${it.id}.webp`, blob, id: it.id });
  }
  if (!enviar) return arquivos;
  const { enviarParalelo } = await import("/rali/gerar-pecas.js");
  const up = await enviarParalelo(arquivos, "Tribunal: artes");
  return { commit: up.commit, base: up.files[0].url.replace(/[^/]+$/, ""), n: arquivos.length };
}
export { frente, frenteMesa, verso, tapete, sala };
