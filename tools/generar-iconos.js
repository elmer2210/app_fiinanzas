// Genera los recursos gráficos de la app: el icono (cuadrado, opaco) y las
// imágenes del splash (recortadas y con transparencia). Rasteriza por
// distancias con signo (SDF) y codifica el PNG a mano, sin dependencias.
//
//   node icono.js salida.png                    -> alcancía verde sobre lila
//   node icono.js salida.png invertido          -> alcancía lila sobre verde
//   node icono.js salida.png transparente #8FCBA3  -> solo la alcancía, con alfa
const zlib = require("zlib");
const fs = require("fs");

const N = 1024;

// Paleta EXACTA de src/theme/colors.ts.
const LILA = [0xf8, 0xf5, 0xfa]; // bg claro
const VERDE = [0x8f, 0xcb, 0xa3]; // green claro

const MODO = process.argv[3] ?? "";
const TRANSPARENTE = MODO === "transparente";
const INVERTIDO = MODO === "invertido";

const hexARgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const TINTE = TRANSPARENTE ? hexARgb(process.argv[4] ?? "#8FCBA3") : null;

const BG = INVERTIDO ? VERDE : LILA;
const TINTA = TRANSPARENTE ? TINTE : INVERTIDO ? LILA : VERDE;

// ---------- primitivas SDF (distancia en píxeles, negativa = dentro) ----------
const rot = (px, py, cx, cy, ang) => {
  const c = Math.cos(-ang), s = Math.sin(-ang);
  const dx = px - cx, dy = py - cy;
  return [dx * c - dy * s, dx * s + dy * c];
};

// Aproximación estándar: exacta en los ejes, suficiente para el antialias.
const elipse = (px, py, cx, cy, rx, ry, ang = 0) => {
  const [x, y] = rot(px, py, cx, cy, ang);
  const k = Math.hypot(x / rx, y / ry);
  return (k - 1) * Math.min(rx, ry);
};

const circulo = (px, py, cx, cy, r) => Math.hypot(px - cx, py - cy) - r;

// Arco abierto: anillo al que se le recorta el lado que mira al cuerpo, para
// que la colita se lea como un rizo y no como una rosca con agujero.
const arco = (px, py, cx, cy, r, grosor, corte) => {
  const d = Math.abs(Math.hypot(px - cx, py - cy) - r) - grosor;
  return Math.max(d, corte - (px - cx)); // intersección con el semiplano derecho
};

const rectRedondo = (px, py, cx, cy, w, h, r, ang = 0) => {
  const [x, y] = rot(px, py, cx, cy, ang);
  const qx = Math.abs(x) - (w / 2 - r);
  const qy = Math.abs(y) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

const union = (...ds) => Math.min(...ds);

// ---------- composición ----------
const CX = 525, CY = 530;

function distanciaCuerpo(x, y) {
  return union(
    elipse(x, y, CX, CY, 250, 198),                    // cuerpo
    elipse(x, y, 300, 566, 96, 78),                    // hocico
    rectRedondo(x, y, 474, 368, 150, 106, 38, -0.44),  // oreja
    rectRedondo(x, y, 430, 742, 84, 118, 34),          // pata delantera
    rectRedondo(x, y, 648, 742, 84, 118, 34),          // pata trasera
    arco(x, y, 760, 452, 46, 16, -30)                  // colita
  );
}

function distanciaHueco(x, y) {
  return union(
    circulo(x, y, 404, 486, 25),                        // ojo
    circulo(x, y, 274, 560, 17),                        // fosa nasal
    circulo(x, y, 324, 566, 17),                        // fosa nasal
    rectRedondo(x, y, 596, 392, 148, 36, 18, -0.12)     // ranura de monedas
  );
}

// Encuadre. El icono deja el margen que pide la retícula de Apple; el splash
// recorta más porque el fondo lo pone el plugin, no la imagen.
const ESCALA = TRANSPARENTE ? 1.32 : 1.14;
const DX = 26, DY = 30;
const muestra = (x, y) => [
  (x - N / 2) / ESCALA + N / 2 + DX,
  (y - N / 2) / ESCALA + N / 2 + DY,
];

const cobertura = (d) => Math.min(Math.max(0.5 - d, 0), 1);
const mezcla = (a, b, t) => a + (b - a) * t;

const CANALES = TRANSPARENTE ? 4 : 3;
const px = Buffer.alloc(N * N * CANALES);

for (let y = 0; y < N; y++) {
  for (let x = 0; x < N; x++) {
    const [fx, fy] = muestra(x + 0.5, y + 0.5);
    const cv = cobertura(distanciaCuerpo(fx, fy) * ESCALA);
    const ch = cobertura(distanciaHueco(fx, fy) * ESCALA);
    const o = (y * N + x) * CANALES;

    if (TRANSPARENTE) {
      // Alfa recta (no premultiplicada, como manda PNG): el color es siempre
      // el tinte y los huecos simplemente dejan pasar el fondo del splash.
      px[o] = TINTA[0];
      px[o + 1] = TINTA[1];
      px[o + 2] = TINTA[2];
      px[o + 3] = Math.round(Math.max(0, cv - ch) * 255);
      continue;
    }

    let rgb = [...BG];
    if (cv > 0) rgb = rgb.map((c, i) => mezcla(c, TINTA[i], cv));
    if (ch > 0) rgb = rgb.map((c, i) => mezcla(c, BG[i], ch));
    px[o] = Math.round(rgb[0]);
    px[o + 1] = Math.round(rgb[1]);
    px[o + 2] = Math.round(rgb[2]);
  }
}

// ---------- codificación PNG ----------
const tablaCrc = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = tablaCrc[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function trozo(tipo, datos) {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, "ascii"), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([largo, cuerpo, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(N, 0);
ihdr.writeUInt32BE(N, 4);
ihdr[8] = 8;                        // bits por canal
ihdr[9] = TRANSPARENTE ? 6 : 2;     // 6 = RGBA, 2 = RGB sin alfa (lo que exige iOS en el icono)

const ancho = N * CANALES + 1;      // +1 por el byte de filtro de cada scanline
const crudo = Buffer.alloc(N * ancho);
for (let y = 0; y < N; y++) {
  crudo[y * ancho] = 0;             // filtro 0 = ninguno
  px.copy(crudo, y * ancho + 1, y * N * CANALES, (y + 1) * N * CANALES);
}

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  trozo("IHDR", ihdr),
  trozo("IDAT", zlib.deflateSync(crudo, { level: 9 })),
  trozo("IEND", Buffer.alloc(0)),
]);

fs.writeFileSync(process.argv[2], png);
console.log(`${process.argv[2]}: ${N}x${N}, ${TRANSPARENTE ? "RGBA" : "RGB"}, ${png.length} bytes`);
