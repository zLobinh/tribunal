// Tribunal: os logos de grito (PROTESTO!, SEM FUNDAMENTO!, ACEITO!...), desenhados em vetor.
// Usado pela cena (cena.html) e pelos botões da mão (arte.js). A fonte precisa estar carregada antes, porque as letras são medidas uma a uma.
export const FONTE_LOGO = "Protest Revolution";

// borda: contorno do estouro | fundo: dentro dele | letra: de cima pra baixo | risco: contorno da letra | fio: contorno de fora
const ESTILOS = {
  miles: { borda: ["#fff3bf", "#d9a53a", "#7c5414"], fundo: ["#3a2a1c", "#120c08"], letra: ["#ffffff", "#fff1c2", "#e2a92f"], risco: "#1a0f05", fio: "#d9a53a", enfeite: "ouro" },
  vulto: { borda: ["#e23a3a", "#8a0f18", "#3a0308"], fundo: ["#17131c", "#000000"], letra: ["#ffffff", "#ffffff", "#e9c9cc"], risco: "#8a0f18", fio: "#000000", enfeite: "penas" },
  rangers: { borda: ["#dff5b0", "#6fa548", "#23440f"], fundo: ["#2f4a1c", "#0f1c07"], letra: ["#ffffff", "#f4ffd9", "#b9e07a"], risco: "#142408", fio: "#c9a24a" },
  juiz: { borda: ["#d8ffb0", "#4fae2c", "#174a0a"], fundo: ["#1d5a10", "#082504"], letra: ["#ffffff", "#f0ffd9", "#a8ee6a"], risco: "#0b2a04", fio: "#f6df96" },
  ruim: { borda: ["#ffc09a", "#e0301c", "#5a0806"], fundo: ["#8a120c", "#2a0303"], letra: ["#ffffff", "#ffe9d6", "#ffb04a"], risco: "#3a0503", fio: "#1a0202" },
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
let lapis = null;
const largura = (t) => { lapis ??= document.createElement("canvas").getContext("2d"); lapis.font = `100px '${FONTE_LOGO}'`; return lapis.measureText(t).width; };

export function linhasDe(txt, max = 11) {
  const r = []; let l = "";
  for (const p of txt.replace("-", "- ").split(" ")) { if (l && `${l} ${p}`.length > max) { r.push(l); l = p; } else l = l ? `${l} ${p}` : p; }
  r.push(l); return r;
}

// estouro: pontas compridas e desiguais, com a borda afundando entre elas
function estouro(W, H, f) {
  const N = 12, sorte = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x); }, P = [];
  for (let i = 0; i < N * 2; i++) {
    const a = (i / (N * 2)) * Math.PI * 2 - 0.12, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.62; // entre elipse e retângulo
    const r = i % 2 ? 0.74 + sorte(i, 2) * 0.05 : 0.9 + sorte(i, 1) * 0.24;
    P.push([W / 2 + c * q * r * f * W * 0.42, H / 2 + s * q * r * f * H * 0.42]);
  }
  let d = `M${P[0].map((v) => v.toFixed(1))}`;
  for (let i = 1; i <= P.length; i++) { const [x, y] = P[i % P.length], [px, py] = P[i - 1], mx = (x + px) / 2, my = (y + py) / 2; d += ` Q${(mx + (W / 2 - mx) * 0.05).toFixed(1)},${(my + (H / 2 - my) * 0.05).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`; }
  return d + "Z";
}
function corrente(x0, y0, x1, y1, cai) {
  let r = ""; const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 21);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * cai, a = (Math.atan2(y1 - y0 + Math.cos(t * Math.PI) * Math.PI * cai, x1 - x0) * 180) / Math.PI;
    r += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="15" ry="${i % 2 ? 4 : 9}" transform="rotate(${a.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return `<g fill="none" stroke="#3a2608" stroke-width="10">${r}</g><g fill="none" stroke="url(#lgB)" stroke-width="5.5">${r}</g>`;
}

// devolve { W, H, defs, corpo }. id evita que dois logos na mesma página briguem pelos degradês
export function logo(txt, estilo = "miles", { max = 11, inclina = -5, enfeite = true } = {}) {
  const E = ESTILOS[estilo] ?? ESTILOS.miles, ls = linhasDe(txt, max), W = 1000, util = 720;
  const med = ls.map((l) => { const n = [...l].length; return [...l].map((c, i) => { const t = n > 1 ? i / (n - 1) : 0.5, k = 0.9 + 0.22 * t + (i === 0 ? 0.14 : 0); return { c, k, w: (largura(c) + 3) * k }; }); });
  const maior = Math.max(...med.map((m) => m.reduce((a, b) => a + b.w, 0))), s = Math.min(2.3, util / maior), alt = 100 * s * 1.24;
  const H = Math.round(alt * ls.length * 1.04 + 150 + alt * 0.42), y0 = H / 2 - ((ls.length - 1) * alt) / 2 + alt * 0.36;
  let letras = "";
  med.forEach((m, j) => {
    let x = W / 2 - (m.reduce((a, b) => a + b.w, 0) * s) / 2;
    m.forEach((L, i) => {
      if (L.c !== " ") letras += `<text transform="translate(${x.toFixed(1)} ${(y0 + j * alt + (i % 2 ? 5 : -4) * s).toFixed(1)}) rotate(${i % 2 ? 2.5 : -2.5}) scale(${(L.k * s).toFixed(3)} ${(L.k * s * 1.3).toFixed(3)})" font-size="100">${esc(L.c)}</text>`;
      x += L.w * s;
    });
  });
  const G = (id, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x, i) => `<stop offset="${c.length > 1 ? i / (c.length - 1) : 0}" stop-color="${x}"/>`).join("")}</linearGradient>`;
  const ouro = E.enfeite === "ouro", penas = E.enfeite === "penas";
  const defs = G("lgB", E.borda) + G("lgF", E.fundo) + `<linearGradient id="lgL" gradientUnits="userSpaceOnUse" x1="0" y1="-78" x2="0" y2="6">${E.letra.map((x, i) => `<stop offset="${[0, 0.5, 1][i]}" stop-color="${x}"/>`).join("")}</linearGradient>`
    + (ouro ? `<pattern id="lgP" width="76" height="76" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><g fill="none" stroke="#d9a53a" stroke-opacity=".42" stroke-width="3"><path d="M19 5 L33 19 L19 33 L5 19Z"/><circle cx="57" cy="57" r="13"/></g><g fill="#d9a53a" fill-opacity=".42"><path d="M19 12 L22 16 L26 19 L22 22 L19 26 L16 22 L12 19 L16 16Z M57 49 L60 54 L65 57 L60 60 L57 65 L54 60 L49 57 L54 54Z M57 12 L60 16 L64 19 L60 22 L57 26 L54 22 L50 19 L54 16Z M19 50 L22 54 L26 57 L22 60 L19 64 L16 60 L12 57 L16 54Z"/></g></pattern>` : "");
  // penas: farpas soltas em volta do estouro do Vulto
  const farpas = penas && enfeite ? [[70, 0.2, 28], [930, 0.13, -24], [36, 0.72, -12], [968, 0.8, 18], [250, 0.03, 60], [720, 0.98, 70]].map(([x, y, a]) => `<path transform="translate(${x} ${(y * H).toFixed(0)}) rotate(${a})" d="M-34 0 Q0 -10 36 -3 Q4 7 -34 0Z"/>`).join("") : "";
  const corpo = `<g transform="rotate(${inclina} ${W / 2} ${H / 2})"><path d="${estouro(W, H, 1.13)}" fill="url(#lgB)" stroke="${penas ? "#000" : E.risco}" stroke-width="6" stroke-linejoin="miter"/>
    <path d="${estouro(W, H, 1.05)}" fill="url(#lgF)" stroke="${E.risco}" stroke-width="5"/>${ouro ? `<path d="${estouro(W, H, 1.05)}" fill="url(#lgP)"/>` : ""}
    <path d="${estouro(W, H, 0.99)}" fill="none" stroke="url(#lgB)" stroke-opacity=".55" stroke-width="3"/>
    ${ouro && enfeite ? corrente(W * 0.13, H * 0.2, W * 0.42, H * 0.12, 26) + corrente(W * 0.58, H * 0.88, W * 0.88, H * 0.76, 30) : ""}<g fill="#8a0f18" stroke="#000" stroke-width="3">${farpas}</g>
    <g font-family="${FONTE_LOGO}" stroke-linejoin="round"><g transform="translate(9 13)" fill="#000" fill-opacity=".6" stroke="#000" stroke-opacity=".6" stroke-width="13">${letras}</g>
      <g fill="${E.fio}" stroke="${E.fio}" stroke-width="15">${letras}</g><g fill="${E.risco}" stroke="${E.risco}" stroke-width="9.5">${letras}</g><g fill="url(#lgL)">${letras}</g></g></g>`;
  return { W, H, defs, corpo };
}
export const logoSvg = (txt, estilo, op) => { const l = logo(txt, estilo, op); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l.W} ${l.H}"><defs>${l.defs}</defs>${l.corpo}</svg>`; };
