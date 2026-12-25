// Generates original Sakuga demo key art + episode covers as SVG.
// Everything here is drawn from scratch for this project: no third-party or
// copyrighted anime characters are used. Run: node scripts/generate-demo-art.mjs
import fs from "node:fs";
import path from "node:path";

const ART_DIR = path.join(process.cwd(), "public", "demo", "art");
const COVER_DIR = path.join(process.cwd(), "public", "demo", "covers");
fs.mkdirSync(ART_DIR, { recursive: true });
fs.mkdirSync(COVER_DIR, { recursive: true });

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function particles(seed, count, { x0 = 0, y0 = 0, x1 = 1600, y1 = 1000, colors, minR = 1.2, maxR = 5, maxOp = 0.85, diamonds = false }) {
  const rand = mulberry32(seed);
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = x0 + rand() * (x1 - x0);
    const y = y0 + rand() * (y1 - y0);
    const r = minR + rand() * (maxR - minR);
    const c = colors[Math.floor(rand() * colors.length)];
    const o = (0.25 + rand() * 0.75) * maxOp;
    if (diamonds && i % 3 === 0) {
      out += `<path d="M ${x} ${y - r * 2.2} L ${x + r} ${y} L ${x} ${y + r * 2.2} L ${x - r} ${y} Z" fill="${c}" opacity="${o.toFixed(2)}"/>`;
    } else {
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" opacity="${o.toFixed(2)}"/>`;
    }
  }
  return out;
}

function halftone({ x0, y0, cols, rows, step, color, minR = 0.6, maxR = 5, dir = "right", opacity = 0.5, seed = 7 }) {
  const rand = mulberry32(seed);
  let out = "";
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const t = dir === "right" ? col / (cols - 1) : dir === "left" ? 1 - col / (cols - 1) : row / (rows - 1);
      const r = (minR + (maxR - minR) * t) * (0.75 + rand() * 0.35);
      if (r < 0.45) continue;
      out += `<circle cx="${(x0 + col * step).toFixed(1)}" cy="${(y0 + row * step).toFixed(1)}" r="${r.toFixed(2)}" fill="${color}" opacity="${opacity}"/>`;
    }
  }
  return out;
}

const GLOW_FILTER = `
<filter id="glow" x="-80%" y="-80%" width="260%" height="260%">
  <feGaussianBlur stdDeviation="10" result="b"/>
  <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="softGlow" x="-80%" y="-80%" width="260%" height="260%">
  <feGaussianBlur stdDeviation="28" result="b"/>
  <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="blur30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>
<filter id="blur8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
`;

/* ------------------------------------------------------------------ */
/* Shared anime face (three-quarter view, looking left)                */
/* ------------------------------------------------------------------ */
function face({ skinId, eyeId, hairShadow, brow = "#352044", irisGlow = "#c084fc", mouth = "#7c3f68", blush = "#f0abfc", mark = "" }) {
  return `
  <g>
    <!-- neck -->
    <path d="M 1062 500 L 1058 620 L 1140 650 L 1182 500 Z" fill="url(#${skinId})"/>
    <path d="M 1066 520 C 1070 560 1100 590 1140 592 L 1120 630 L 1060 612 Z" fill="#3b1c52" opacity=".35"/>
    <!-- face -->
    <path d="M 1058 274 C 1026 300 1008 350 1010 390 C 1006 408 990 428 994 438 C 998 446 1008 448 1010 456 C 1007 462 1003 470 1007 476 C 1012 481 1013 487 1011 497 C 1010 520 1026 546 1064 550 C 1114 554 1166 514 1186 462 C 1198 424 1196 372 1178 326 C 1150 274 1100 256 1058 274 Z" fill="url(#${skinId})"/>
    <!-- ear -->
    <path d="M 1172 394 C 1198 378 1214 406 1202 438 C 1192 460 1170 454 1160 440 Z" fill="url(#${skinId})"/>
    <path d="M 1176 406 C 1190 400 1198 414 1192 430 C 1188 440 1178 438 1174 432" fill="none" stroke="${hairShadow}" stroke-width="3" opacity=".6" stroke-linecap="round"/>
    <!-- soft shading -->
    <path d="M 1011 497 C 1012 524 1032 546 1064 550 C 1100 551 1136 532 1160 502 C 1130 518 1090 524 1050 514 Z" fill="${hairShadow}" opacity=".32"/>
    <path d="M 1060 280 C 1036 300 1020 336 1018 372 C 1034 340 1060 312 1094 296 Z" fill="${hairShadow}" opacity=".28"/>
    <ellipse cx="1026" cy="452" rx="14" ry="7" fill="${blush}" opacity=".35"/>
    <ellipse cx="1140" cy="446" rx="20" ry="8" fill="${blush}" opacity=".22"/>
    <!-- brows -->
    <path d="M 1018 381 C 1034 372 1056 371 1070 377" fill="none" stroke="${brow}" stroke-width="5" stroke-linecap="round"/>
    <path d="M 1100 376 C 1112 369 1126 370 1136 377" fill="none" stroke="${brow}" stroke-width="4.5" stroke-linecap="round"/>
    <!-- near eye -->
    <path d="M 1022 403 C 1034 389 1058 389 1068 402 C 1056 416 1034 416 1022 403 Z" fill="#fbf7ff"/>
    <circle cx="1044" cy="402" r="8.2" fill="url(#${eyeId})"/>
    <circle cx="1044" cy="402" r="3.4" fill="#170a2c"/>
    <circle cx="1040.5" cy="398.5" r="2.4" fill="#ffffff"/>
    <circle cx="1048" cy="406" r="1.2" fill="#ffffff" opacity=".8"/>
    <path d="M 1016 402 C 1032 385 1060 385 1074 398" fill="none" stroke="#160b26" stroke-width="5" stroke-linecap="round"/>
    <path d="M 1022 410 C 1034 418 1052 418 1064 411" fill="none" stroke="#5b2d6e" stroke-width="1.6" opacity=".6"/>
    <!-- far eye -->
    <path d="M 1098 398 C 1108 389 1124 389 1132 397 C 1124 406 1108 407 1098 398 Z" fill="#fbf7ff"/>
    <circle cx="1114" cy="398" r="6.6" fill="url(#${eyeId})"/>
    <circle cx="1114" cy="398" r="2.8" fill="#170a2c"/>
    <circle cx="1111.5" cy="395.5" r="1.8" fill="#ffffff"/>
    <path d="M 1094 398 C 1104 386 1124 385 1136 394" fill="none" stroke="#160b26" stroke-width="4.2" stroke-linecap="round"/>
    <!-- nose + mouth -->
    <path d="M 1008 436 C 1012 441 1018 443 1024 441" fill="none" stroke="#a46a9d" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M 1013 474 C 1022 479 1034 479 1044 475" fill="none" stroke="${mouth}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M 1022 487 C 1028 490 1034 490 1040 487" fill="none" stroke="${blush}" stroke-width="2" opacity=".45" stroke-linecap="round"/>
    ${mark}
    <!-- eye glint -->
    <circle cx="1044" cy="402" r="12" fill="${irisGlow}" opacity=".28" filter="url(#blur8)"/>
  </g>`;
}

function handGlove(x, y, rot, { fill = "#0d0718", rim = "#c084fc", scale = 1 } = {}) {
  return `
  <g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
    <path d="M -46 10 C -50 -34 -24 -52 8 -50 C 42 -48 62 -24 58 10 L 46 108 C 40 134 -30 136 -38 106 Z" fill="url(#gloveGrad)"/>
    <path d="M -46 10 C -50 -34 -24 -52 8 -50 C 42 -48 62 -24 58 10 L 46 108 C 40 134 -30 136 -38 106 Z" fill="none" stroke="${rim}" stroke-opacity=".5" stroke-width="4"/>
    <g fill="${fill}" stroke="${rim}" stroke-opacity=".42" stroke-width="3.5">
      <rect x="-40" y="-120" width="25" height="104" rx="12.5" transform="rotate(-16 -28 -70)"/>
      <rect x="-12" y="-138" width="26" height="118" rx="13" transform="rotate(-5 -1 -80)"/>
      <rect x="18" y="-132" width="26" height="112" rx="13" transform="rotate(8 31 -75)"/>
      <rect x="44" y="-108" width="24" height="92" rx="12" transform="rotate(21 56 -62)"/>
      <rect x="-72" y="-36" width="26" height="78" rx="13" transform="rotate(-52 -58 0)"/>
    </g>
    <path d="M -30 40 C -6 52 26 52 50 36" fill="none" stroke="${rim}" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>
  </g>`;
}

function lightning(paths, strong = "#e9d5ff", glow = "#a855f7") {
  return `
  ${paths
    .map((d) => `<path d="${d}" fill="none" stroke="${glow}" stroke-width="16" stroke-linejoin="round" stroke-linecap="round" opacity=".25" filter="url(#glow)"/>`)
    .join("")}
  ${paths
    .map((d) => `<path d="${d}" fill="none" stroke="${glow}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>`)
    .join("")}
  ${paths
    .map((d) => `<path d="${d}" fill="none" stroke="${strong}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`)
    .join("")}`;
}

/* ------------------------------------------------------------------ */
/* Crimson Static                                                      */
/* ------------------------------------------------------------------ */
function crimsonArt() {
  return `
  <defs>
    <linearGradient id="csBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0d0418"/><stop offset=".46" stop-color="#2b0b4d"/>
      <stop offset=".78" stop-color="#6d28d9"/><stop offset="1" stop-color="#f472b6"/>
    </linearGradient>
    <radialGradient id="csHalo" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#f5d0fe" stop-opacity=".95"/><stop offset=".35" stop-color="#c084fc" stop-opacity=".6"/>
      <stop offset=".72" stop-color="#7c3aed" stop-opacity=".28"/><stop offset="1" stop-color="#7c3aed" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="csHair" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ede9fe"/><stop offset="1" stop-color="#c4b5fd"/>
    </linearGradient>
    <linearGradient id="csHairBack" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ddd6fe"/><stop offset="1" stop-color="#8b5cf6"/>
    </linearGradient>
    <linearGradient id="csSkin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff1fb"/><stop offset=".55" stop-color="#f6d9f2"/><stop offset="1" stop-color="#d5a9dd"/>
    </linearGradient>
    <linearGradient id="csEye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f0abfc"/><stop offset=".55" stop-color="#8b5cf6"/><stop offset="1" stop-color="#3b0764"/>
    </linearGradient>
    <linearGradient id="csCoat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1a102c"/><stop offset=".55" stop-color="#0c0717"/><stop offset="1" stop-color="#05030a"/>
    </linearGradient>
    <linearGradient id="gloveGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#24153f"/><stop offset="1" stop-color="#07040f"/>
    </linearGradient>
    ${GLOW_FILTER}
  </defs>
  <rect width="1600" height="1000" fill="url(#csBg)"/>
  <circle cx="1160" cy="440" r="500" fill="url(#csHalo)"/>
  <circle cx="1160" cy="430" r="372" fill="none" stroke="#f5d0fe" stroke-opacity=".25" stroke-width="3" stroke-dasharray="2 18"/>
  <circle cx="1160" cy="430" r="322" fill="none" stroke="#f0abfc" stroke-opacity=".22" stroke-width="1.5"/>
  <circle cx="1160" cy="430" r="420" fill="none" stroke="#c084fc" stroke-opacity=".12" stroke-width="1.5"/>
  <!-- speed shards -->
  <path d="M 560 1000 L 1600 80 L 1600 250 L 800 1000 Z" fill="#c084fc" opacity=".16"/>
  <path d="M 900 1000 L 1600 300 L 1600 340 L 980 1000 Z" fill="#f0abfc" opacity=".2"/>
  <path d="M 0 760 L 780 0 L 900 0 L 0 900 Z" fill="#7c3aed" opacity=".2"/>
  <path d="M 0 600 L 600 0 L 640 0 L 0 660 Z" fill="#f472b6" opacity=".12"/>
  <!-- circuit traces -->
  <g fill="none" stroke="#f0abfc" stroke-opacity=".3" stroke-width="2">
    <path d="M 60 250 L 300 250 L 360 190 L 560 190"/><circle cx="566" cy="190" r="6" fill="#f0abfc"/>
    <path d="M 50 310 L 240 310 L 300 370 L 300 470"/><circle cx="300" cy="476" r="6" fill="#f0abfc"/>
    <path d="M 620 90 L 620 180 L 690 250 L 690 330"/><circle cx="690" cy="336" r="6" fill="#f0abfc"/>
    <path d="M 120 820 L 280 820 L 340 760 L 500 760"/><circle cx="506" cy="760" r="6" fill="#f0abfc"/>
  </g>
  ${halftone({ x0: 1180, y0: 60, cols: 16, rows: 12, step: 26, color: "#fdf4ff", opacity: 0.16, seed: 12, dir: "left", maxR: 4 })}
  <!-- flowing back hair -->
  <path d="M 1230 172 C 1090 130 940 170 850 250 C 790 304 742 330 668 318 C 748 376 838 380 918 352 C 852 406 788 456 678 452 C 770 500 880 510 968 474 C 900 532 826 590 728 612 C 856 640 988 600 1072 520 L 1210 300 Z" fill="url(#csHairBack)"/>
  <path d="M 900 214 C 830 250 770 300 720 310 C 770 340 840 336 900 310 C 850 360 800 398 730 418 C 800 446 880 440 940 410 C 900 458 850 500 790 540 C 880 540 960 500 1010 440 Z" fill="#f5f3ff" opacity=".55"/>
  <!-- body / coat -->
  <path d="M 880 1000 C 916 810 1004 696 1116 636 L 1228 624 C 1352 684 1474 814 1570 1000 Z" fill="url(#csCoat)"/>
  <path d="M 1228 624 C 1310 664 1392 754 1450 860 C 1470 900 1482 944 1494 1000 L 1570 1000 C 1510 850 1400 720 1260 634 Z" fill="#8b5cf6" opacity=".42"/>
  <path d="M 1186 668 C 1282 704 1360 784 1410 880" fill="none" stroke="#c084fc" stroke-width="7" opacity=".5" stroke-linecap="round"/>
  <!-- collar -->
  <path d="M 1016 690 C 1024 592 1072 532 1128 538 L 1218 604 L 1242 706 C 1182 668 1114 664 1052 698 Z" fill="#160c2a"/>
  <path d="M 1128 540 C 1176 554 1212 594 1230 654" fill="none" stroke="#e9d5ff" stroke-width="5" opacity=".55" stroke-linecap="round"/>
  <path d="M 1024 684 C 1032 604 1072 552 1120 550" fill="none" stroke="#8b5cf6" stroke-width="4" opacity=".6" stroke-linecap="round"/>
  <!-- neck + face -->
  <path d="M 1062 500 L 1058 620 L 1140 650 L 1182 500 Z" fill="url(#csSkin)"/>
  <path d="M 1070 530 C 1084 572 1120 594 1160 588 L 1136 640 L 1076 614 Z" fill="#3b1c52" opacity=".32"/>
  ${face({ skinId: "csSkin", eyeId: "csEye", hairShadow: "#5b21b6", brow: "#2e1650", irisGlow: "#c084fc", blush: "#f0abfc" })}
  <!-- front hair -->
  <path d="M 1004 346 C 986 280 1014 208 1082 180 C 1120 132 1196 110 1268 128 C 1350 112 1442 168 1482 252 C 1512 304 1516 372 1486 432 C 1468 360 1436 308 1372 274 C 1308 232 1236 224 1170 250 C 1120 262 1070 302 1040 364 C 1030 332 1018 322 1004 346 Z" fill="url(#csHair)"/>
  <path d="M 1170 250 C 1110 262 1058 316 1018 372 C 1050 338 1082 322 1112 314 C 1080 348 1062 374 1052 398 C 1088 352 1130 324 1170 312 C 1142 350 1130 382 1128 402 C 1150 350 1192 300 1236 268 Z" fill="#f8f5ff"/>
  <path d="M 1236 268 C 1284 302 1304 382 1284 474 C 1268 526 1238 568 1204 602 C 1246 546 1262 484 1250 422 C 1240 362 1214 322 1188 300 Z" fill="url(#csHair)"/>
  <path d="M 1040 364 C 990 344 950 300 892 286 C 944 332 972 388 962 450 C 936 414 906 398 868 404 C 918 446 956 504 1010 524 C 986 462 1004 406 1040 364 Z" fill="#ede9fe"/>
  <path d="M 1082 190 C 1140 148 1220 136 1290 152" fill="none" stroke="#ffffff" stroke-width="7" opacity=".8" stroke-linecap="round"/>
  <path d="M 1360 196 C 1420 234 1462 292 1480 350" fill="none" stroke="#ffffff" stroke-width="5" opacity=".55" stroke-linecap="round"/>
  <path d="M 1100 226 C 1140 204 1190 200 1232 214" fill="none" stroke="#a78bfa" stroke-width="5" opacity=".55" stroke-linecap="round"/>
  <path d="M 1216 330 C 1244 382 1248 438 1230 490" fill="none" stroke="#a78bfa" stroke-width="4" opacity=".5" stroke-linecap="round"/>
  <!-- lightning behind hand -->
  ${lightning(
    [
      "M 1420 555 L 1362 470 L 1398 462 L 1318 352 L 1356 344 L 1268 220",
      "M 1418 560 L 1484 468 L 1452 452 L 1520 360",
      "M 1362 470 L 1250 438 L 1286 414 L 1190 330",
      "M 1318 352 L 1372 286 L 1340 270 L 1404 190",
      "M 1520 360 L 1560 268 L 1532 252",
    ],
    "#faf5ff",
    "#a855f7",
  )}
  ${handGlove(1440, 676, -16, { rim: "#e9d5ff", scale: 1.08 })}
  <circle cx="1446" cy="672" r="26" fill="#e9d5ff" opacity=".28" filter="url(#blur8)"/>
  <!-- sparks -->
  ${particles(31, 60, { x0: 640, y0: 120, x1: 1600, y1: 960, colors: ["#f5d0fe", "#c084fc", "#ffffff", "#f472b6"], minR: 1.2, maxR: 4.4, diamonds: true })}
  <path d="M 0 1000 L 0 860 C 240 920 480 950 780 1000 Z" fill="#07030f" opacity=".55"/>`;
}

/* ------------------------------------------------------------------ */
/* Ember Requiem                                                       */
/* ------------------------------------------------------------------ */
function emberArt() {
  return `
  <defs>
    <linearGradient id="erBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#100307"/><stop offset=".45" stop-color="#4c0519"/>
      <stop offset=".78" stop-color="#b91c1c"/><stop offset="1" stop-color="#fb923c"/>
    </linearGradient>
    <radialGradient id="erHalo" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fed7aa" stop-opacity=".95"/><stop offset=".34" stop-color="#f97316" stop-opacity=".55"/>
      <stop offset=".72" stop-color="#dc2626" stop-opacity=".25"/><stop offset="1" stop-color="#dc2626" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="erHair" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fb7185"/><stop offset=".5" stop-color="#be123c"/><stop offset="1" stop-color="#7f1d1d"/>
    </linearGradient>
    <linearGradient id="erSkin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff1e6"/><stop offset=".55" stop-color="#f6d5c8"/><stop offset="1" stop-color="#d6a08f"/>
    </linearGradient>
    <linearGradient id="erEye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#f97316"/><stop offset="1" stop-color="#7f1d1d"/>
    </linearGradient>
    <linearGradient id="erCoat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#221014"/><stop offset=".55" stop-color="#0e0709"/><stop offset="1" stop-color="#040203"/>
    </linearGradient>
    <linearGradient id="erBlade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff7ed"/><stop offset=".45" stop-color="#fdba74"/><stop offset="1" stop-color="#9ca3af"/>
    </linearGradient>
    <linearGradient id="gloveGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2b1418"/><stop offset="1" stop-color="#080405"/>
    </linearGradient>
    ${GLOW_FILTER}
  </defs>
  <rect width="1600" height="1000" fill="url(#erBg)"/>
  <circle cx="1160" cy="450" r="500" fill="url(#erHalo)"/>
  <!-- enso brush ring -->
  <path d="M 1180 90 C 1410 70 1560 260 1530 480 C 1500 720 1290 840 1070 790 C 880 746 790 560 840 380 C 870 260 970 150 1130 120" fill="none" stroke="#fdba74" stroke-opacity=".34" stroke-width="34" stroke-linecap="round" stroke-dasharray="520 18 300 26 440 34"/>
  <circle cx="1160" cy="440" r="404" fill="none" stroke="#fecaca" stroke-opacity=".22" stroke-width="2" stroke-dasharray="2 16"/>
  <!-- torii gate silhouette -->
  <g fill="#1b070b" stroke="#fb923c" stroke-opacity=".35" stroke-width="3">
    <path d="M 110 560 C 240 520 420 520 560 560 L 548 594 C 420 560 250 560 122 594 Z"/>
    <path d="M 160 630 L 510 630 L 510 652 L 160 652 Z"/>
    <rect x="206" y="574" width="34" height="360"/>
    <rect x="440" y="574" width="34" height="360"/>
    <rect x="294" y="652" width="22" height="120"/>
    <rect x="356" y="652" width="22" height="120"/>
  </g>
  <!-- speed shards -->
  <path d="M 0 900 L 700 200 L 820 200 L 0 1000 Z" fill="#dc2626" opacity=".2"/>
  <path d="M 520 1000 L 1600 80 L 1600 230 L 760 1000 Z" fill="#fb923c" opacity=".14"/>
  <path d="M 1220 0 L 1600 0 L 1600 240 Z" fill="#111" opacity=".25"/>
  ${halftone({ x0: 60, y0: 70, cols: 15, rows: 10, step: 27, color: "#fed7aa", opacity: 0.15, seed: 4, dir: "right", maxR: 4.4 })}
  <!-- back hair spikes -->
  <path d="M 1000 360 L 950 268 L 1020 292 L 1024 190 L 1088 270 L 1120 142 L 1162 258 L 1240 132 L 1238 262 L 1340 168 L 1300 292 L 1410 250 L 1340 346 L 1440 388 L 1330 420 L 1310 520 L 1200 440 Z" fill="url(#erHair)"/>
  <!-- body / haori -->
  <path d="M 870 1000 C 906 806 1004 690 1114 636 L 1230 626 C 1356 686 1480 818 1576 1000 Z" fill="url(#erCoat)"/>
  <path d="M 1230 628 C 1306 670 1380 750 1440 850 C 1464 894 1480 944 1494 1000 L 1576 1000 C 1514 846 1402 720 1260 638 Z" fill="#dc2626" opacity=".5"/>
  <!-- white inner collar + haori lapels -->
  <path d="M 1056 640 L 1122 708 L 1182 636 L 1216 660 L 1124 770 L 1018 676 Z" fill="#f5f0e6"/>
  <path d="M 1012 690 C 1022 590 1072 534 1128 540 L 1216 604 L 1244 710 L 1190 676 L 1124 772 L 1052 702 Z" fill="#1b0c0f"/>
  <path d="M 1020 684 C 1028 602 1070 550 1122 548" fill="none" stroke="#f97316" stroke-width="5" opacity=".65" stroke-linecap="round"/>
  <path d="M 1128 542 C 1176 556 1210 594 1232 656" fill="none" stroke="#fecaca" stroke-width="4" opacity=".5" stroke-linecap="round"/>
  <path d="M 1238 700 C 1280 760 1296 850 1284 940" fill="none" stroke="#f97316" stroke-width="6" opacity=".5" stroke-linecap="round"/>
  <!-- neck + face -->
  <path d="M 1062 500 L 1058 632 L 1140 656 L 1182 500 Z" fill="url(#erSkin)"/>
  <path d="M 1070 530 C 1084 572 1120 594 1160 588 L 1136 642 L 1076 616 Z" fill="#5b1a1a" opacity=".32"/>
  ${face({
    skinId: "erSkin",
    eyeId: "erEye",
    hairShadow: "#7f1d1d",
    brow: "#3f0d12",
    irisGlow: "#fb923c",
    blush: "#fb7185",
    mouth: "#7c2d2d",
    mark: `<path d="M 1040 436 C 1048 442 1050 452 1044 460 C 1054 454 1058 444 1050 434 Z" fill="#7f1d1d" opacity=".75"/><path d="M 1128 436 C 1136 442 1138 450 1132 458 C 1140 452 1144 444 1138 434 Z" fill="#7f1d1d" opacity=".65"/>`,
  })}
  <!-- front spiky hair -->
  <path d="M 1006 350 C 986 286 1018 210 1082 184 C 1124 136 1198 118 1268 136 C 1350 122 1438 180 1474 262 C 1502 316 1502 374 1474 430 C 1460 360 1428 302 1362 270 C 1300 232 1232 226 1170 250 C 1130 214 1088 232 1070 296 L 1058 250 Z" fill="url(#erHair)"/>
  <path d="M 1170 250 C 1118 258 1072 300 1034 356 C 1066 322 1100 306 1132 300 C 1100 330 1078 356 1064 386 C 1102 342 1148 312 1194 300 C 1166 276 1160 262 1170 250 Z" fill="#fb7185"/>
  <path d="M 1210 276 C 1260 300 1290 360 1284 440 C 1276 500 1250 560 1208 606 C 1246 548 1252 480 1236 420 C 1224 370 1204 330 1180 304 Z" fill="#be123c"/>
  <path d="M 1052 250 C 1038 300 1028 330 1004 352 C 1036 336 1060 304 1080 260 Z" fill="#be123c"/>
  <path d="M 1084 188 C 1140 148 1216 138 1284 152" fill="none" stroke="#fecdd3" stroke-width="7" opacity=".65" stroke-linecap="round"/>
  <path d="M 1348 198 C 1408 234 1450 292 1470 348" fill="none" stroke="#fecdd3" stroke-width="5" opacity=".45" stroke-linecap="round"/>
  <!-- katana -->
  <g transform="translate(760 986) rotate(-37)">
    <rect x="-4" y="-34" width="690" height="42" rx="8" fill="url(#erBlade)"/>
    <path d="M 686 -34 L 780 -13 L 686 8 Z" fill="#fff7ed"/>
    <path d="M 0 -22 L 690 -22" stroke="#ffffff" stroke-width="4" opacity=".75"/>
    <path d="M 0 2 L 672 2" stroke="#dc2626" stroke-width="5" opacity=".45"/>
    <rect x="-170" y="-24" width="190" height="34" rx="9" fill="#1a090c" stroke="#f97316" stroke-opacity=".5" stroke-width="3"/>
    <path d="M -150 -12 L 0 -12 M -150 0 L 0 0 M -150 -24 L -150 10 M -100 -24 L -100 10 M -50 -24 L -50 10" stroke="#f97316" stroke-opacity=".5" stroke-width="3"/>
    <rect x="-12" y="-56" width="22" height="96" rx="8" fill="#fbbf24" stroke="#7c2d12" stroke-width="3"/>
  </g>
  ${handGlove(984, 846, -24, { rim: "#fdba74", scale: 0.86 })}
  <!-- raised flame hand -->
  ${lightning(
    [
      "M 1428 560 L 1388 492 L 1420 478 L 1362 384 L 1398 372 L 1358 276",
      "M 1388 492 L 1280 464 L 1310 438 L 1226 372",
      "M 1362 384 L 1300 318 L 1332 304 L 1284 222",
      "M 1420 478 L 1478 398 L 1446 384 L 1494 300",
    ],
    "#fff7ed",
    "#f97316",
  )}
  ${handGlove(1452, 676, -10, { rim: "#fed7aa", scale: 1.02 })}
  ${particles(19, 100, { x0: 40, y0: 60, x1: 1600, y1: 980, colors: ["#fdba74", "#fb923c", "#f87171", "#fde68a"], minR: 1.5, maxR: 6, diamonds: true })}
  <path d="M 0 0 L 0 1000 L 560 1000 C 330 880 130 560 0 0 Z" fill="#070204" opacity=".4"/>`;
}

/* ------------------------------------------------------------------ */
/* Neon Reverie                                                        */
/* ------------------------------------------------------------------ */
function neonArt() {
  return `
  <defs>
    <linearGradient id="nrBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#030616"/><stop offset=".45" stop-color="#101a52"/>
      <stop offset=".78" stop-color="#0e7490"/><stop offset="1" stop-color="#db2777"/>
    </linearGradient>
    <radialGradient id="nrHalo" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#a5f3fc" stop-opacity=".9"/><stop offset=".35" stop-color="#22d3ee" stop-opacity=".5"/>
      <stop offset=".72" stop-color="#3b82f6" stop-opacity=".24"/><stop offset="1" stop-color="#3b82f6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="nrHair" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ccfbf1"/><stop offset=".45" stop-color="#2dd4bf"/><stop offset="1" stop-color="#0f766e"/>
    </linearGradient>
    <linearGradient id="nrSkin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f4fbff"/><stop offset=".55" stop-color="#d9eef8"/><stop offset="1" stop-color="#a5c9e3"/>
    </linearGradient>
    <linearGradient id="nrEye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a5f3fc"/><stop offset=".55" stop-color="#06b6d4"/><stop offset="1" stop-color="#0e3a5c"/>
    </linearGradient>
    <linearGradient id="nrCoat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#102033"/><stop offset=".55" stop-color="#070d19"/><stop offset="1" stop-color="#03050b"/>
    </linearGradient>
    <linearGradient id="nrVisor" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#67e8f9" stop-opacity=".9"/><stop offset=".5" stop-color="#f472b6" stop-opacity=".6"/><stop offset="1" stop-color="#22d3ee" stop-opacity=".85"/>
    </linearGradient>
    <linearGradient id="gloveGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#12314a"/><stop offset="1" stop-color="#050912"/>
    </linearGradient>
    ${GLOW_FILTER}
  </defs>
  <rect width="1600" height="1000" fill="url(#nrBg)"/>
  <circle cx="1160" cy="440" r="500" fill="url(#nrHalo)"/>
  <!-- grid floor -->
  <g stroke="#22d3ee" stroke-opacity=".4" stroke-width="2" fill="none">
    <path d="M 0 680 L 1600 680"/><path d="M 0 712 L 1600 712"/><path d="M 0 754 L 1600 754"/><path d="M 0 808 L 1600 808"/><path d="M 0 878 L 1600 878"/><path d="M 0 968 L 1600 968"/>
    <path d="M 800 680 L -200 1000"/><path d="M 800 680 L 80 1000"/><path d="M 800 680 L 360 1000"/><path d="M 800 680 L 590 1000"/><path d="M 800 680 L 800 1000"/>
    <path d="M 800 680 L 1010 1000"/><path d="M 800 680 L 1240 1000"/><path d="M 800 680 L 1520 1000"/><path d="M 800 680 L 1800 1000"/>
  </g>
  <!-- neon geometry -->
  <circle cx="1160" cy="420" r="372" fill="none" stroke="#f472b6" stroke-opacity=".4" stroke-width="5"/>
  <circle cx="1160" cy="420" r="322" fill="none" stroke="#67e8f9" stroke-opacity=".35" stroke-width="2" stroke-dasharray="26 14"/>
  <rect x="1010" y="120" width="420" height="560" rx="70" fill="none" stroke="#22d3ee" stroke-opacity=".28" stroke-width="5" transform="rotate(12 1220 400)"/>
  <rect x="1120" y="80" width="86" height="300" fill="#f472b6" opacity=".2" transform="rotate(28 1160 200)"/>
  <rect x="1300" y="130" width="26" height="520" fill="#67e8f9" opacity=".22" transform="rotate(28 1313 380)"/>
  ${halftone({ x0: 40, y0: 80, cols: 17, rows: 12, step: 26, color: "#a5f3fc", opacity: 0.16, seed: 22, dir: "right", maxR: 4.2 })}
  <!-- glitch bars -->
  <rect x="0" y="300" width="340" height="10" fill="#f472b6" opacity=".4"/>
  <rect x="60" y="332" width="190" height="5" fill="#67e8f9" opacity=".55"/>
  <rect x="0" y="560" width="520" height="8" fill="#22d3ee" opacity=".28"/>
  <!-- back hair -->
  <path d="M 1000 360 L 934 288 L 1008 296 L 990 204 L 1072 268 L 1112 150 L 1164 256 L 1248 132 L 1248 262 L 1342 170 L 1306 292 L 1412 246 L 1346 350 L 1432 398 L 1330 430 L 1290 512 L 1196 440 Z" fill="url(#nrHair)"/>
  <!-- body / techwear jacket -->
  <path d="M 872 1000 C 910 806 1006 690 1114 636 L 1230 626 C 1356 686 1480 818 1576 1000 Z" fill="url(#nrCoat)"/>
  <path d="M 1230 628 C 1306 670 1380 750 1440 850 C 1464 894 1480 944 1494 1000 L 1576 1000 C 1514 846 1402 720 1260 638 Z" fill="#22d3ee" opacity=".34"/>
  <path d="M 980 870 C 1040 812 1100 760 1150 700" fill="none" stroke="#f472b6" stroke-width="9" opacity=".6" stroke-linecap="round"/>
  <path d="M 1244 692 C 1300 750 1340 830 1360 920" fill="none" stroke="#67e8f9" stroke-width="8" opacity=".55" stroke-linecap="round"/>
  <!-- tall collar -->
  <path d="M 1020 700 C 1020 590 1068 522 1128 532 L 1226 600 L 1250 720 L 1188 682 L 1124 760 L 1048 706 Z" fill="#0d1b2c"/>
  <path d="M 1028 688 C 1032 602 1072 548 1124 548" fill="none" stroke="#67e8f9" stroke-width="5" opacity=".75" stroke-linecap="round"/>
  <path d="M 1128 538 C 1178 552 1216 596 1236 660" fill="none" stroke="#f472b6" stroke-width="5" opacity=".7" stroke-linecap="round"/>
  <!-- neck + face -->
  <path d="M 1062 500 L 1058 632 L 1140 660 L 1182 500 Z" fill="url(#nrSkin)"/>
  <path d="M 1070 530 C 1084 572 1120 594 1160 588 L 1136 646 L 1076 618 Z" fill="#1e3a5f" opacity=".32"/>
  ${face({ skinId: "nrSkin", eyeId: "nrEye", hairShadow: "#0f766e", brow: "#0f3d4a", irisGlow: "#67e8f9", blush: "#f9a8d4", mouth: "#37607e" })}
  <!-- holographic visor over eyes -->
  <g transform="rotate(-4 1080 400)">
    <rect x="1000" y="376" width="170" height="54" rx="24" fill="url(#nrVisor)" opacity=".82"/>
    <rect x="1000" y="376" width="170" height="54" rx="24" fill="none" stroke="#ecfeff" stroke-width="3.5" opacity=".9"/>
    <path d="M 1016 402 L 1064 402 M 1076 402 L 1124 402 M 1136 402 L 1156 402" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".9"/>
    <path d="M 1012 388 C 1040 382 1068 382 1084 386" fill="none" stroke="#ffffff" stroke-width="5" opacity=".65" stroke-linecap="round"/>
    <rect x="1150" y="386" width="8" height="8" rx="2" fill="#ffffff" opacity=".9"/>
    <rect x="1138" y="412" width="18" height="5" rx="2.5" fill="#0f172a" opacity=".5"/>
    <rect x="1016" y="412" width="26" height="5" rx="2.5" fill="#0f172a" opacity=".45"/>
  </g>
  <!-- front hair (messy teal) -->
  <path d="M 1006 352 C 984 286 1016 210 1082 184 C 1124 134 1200 116 1270 134 C 1352 120 1440 180 1476 262 C 1504 316 1504 376 1474 432 C 1458 360 1424 302 1358 270 C 1298 232 1232 226 1170 250 C 1130 214 1086 236 1070 300 L 1056 248 Z" fill="url(#nrHair)"/>
  <path d="M 1170 250 C 1114 260 1068 304 1030 360 C 1064 326 1100 308 1134 302 C 1100 332 1080 356 1066 384 C 1104 340 1150 312 1196 300 C 1168 276 1160 262 1170 250 Z" fill="#5eead4"/>
  <path d="M 1210 276 C 1262 300 1292 360 1284 444 C 1276 506 1248 562 1208 608 C 1246 550 1252 482 1236 422 C 1224 370 1204 330 1180 304 Z" fill="#14b8a6"/>
  <path d="M 1052 250 C 1038 300 1028 330 1004 354 C 1036 338 1060 304 1080 260 Z" fill="#14b8a6"/>
  <path d="M 1084 188 C 1140 148 1218 138 1286 152" fill="none" stroke="#ccfbf1" stroke-width="7" opacity=".7" stroke-linecap="round"/>
  <path d="M 1350 198 C 1410 236 1452 292 1472 350" fill="none" stroke="#99f6e4" stroke-width="5" opacity=".5" stroke-linecap="round"/>
  <!-- hologram panel -->
  <g transform="translate(760 600) rotate(-8)">
    <rect x="0" y="0" width="236" height="150" rx="18" fill="#062a3d" fill-opacity=".55" stroke="#67e8f9" stroke-width="3" filter="url(#glow)"/>
    <rect x="22" y="24" width="92" height="12" rx="6" fill="#f472b6" opacity=".85"/>
    <rect x="22" y="50" width="170" height="7" rx="3.5" fill="#a5f3fc" opacity=".8"/>
    <rect x="22" y="68" width="130" height="7" rx="3.5" fill="#a5f3fc" opacity=".55"/>
    <rect x="22" y="86" width="184" height="7" rx="3.5" fill="#a5f3fc" opacity=".45"/>
    <g fill="#67e8f9"><rect x="22" y="112" width="30" height="20" rx="4"/><rect x="60" y="118" width="30" height="14" rx="4" opacity=".6"/><rect x="98" y="106" width="30" height="26" rx="4" opacity=".8"/><rect x="136" y="114" width="30" height="18" rx="4" opacity=".5"/></g>
  </g>
  <g transform="translate(166 170) rotate(6)">
    <rect x="0" y="0" width="300" height="64" rx="16" fill="#0b2438" fill-opacity=".5" stroke="#f472b6" stroke-width="2.5"/>
    <circle cx="32" cy="32" r="12" fill="#f472b6" opacity=".85"/>
    <rect x="58" y="21" width="180" height="8" rx="4" fill="#fbcfe8" opacity=".75"/>
    <rect x="58" y="38" width="120" height="7" rx="3.5" fill="#fbcfe8" opacity=".45"/>
  </g>
  <!-- orb + hand -->
  ${lightning(
    [
      "M 1422 552 L 1394 490 M 1394 490 L 1424 446 M 1394 490 L 1338 468",
      "M 1448 548 L 1480 486 L 1452 464 L 1490 420",
    ],
    "#ecfeff",
    "#22d3ee",
  )}
  ${handGlove(1444, 678, -18, { rim: "#a5f3fc", scale: 1.06 })}
  <g filter="url(#glow)">
    <circle cx="1330" cy="474" r="58" fill="none" stroke="#67e8f9" stroke-width="4" opacity=".9"/>
    <circle cx="1330" cy="474" r="58" fill="#22d3ee" opacity=".14"/>
    <ellipse cx="1330" cy="474" rx="88" ry="26" fill="none" stroke="#f472b6" stroke-width="4" opacity=".85" transform="rotate(-24 1330 474)"/>
    <circle cx="1330" cy="474" r="20" fill="#ecfeff" opacity=".8"/>
  </g>
  ${particles(41, 46, { x0: 80, y0: 80, x1: 1600, y1: 960, colors: ["#a5f3fc", "#f9a8d4", "#ffffff", "#67e8f9"], minR: 1.2, maxR: 4, diamonds: true })}
  <path d="M 0 1000 L 0 900 C 260 940 480 970 760 1000 Z" fill="#03050c" opacity=".55"/>`;
}

/* ------------------------------------------------------------------ */
/* Heartbeat Alley                                                     */
/* ------------------------------------------------------------------ */
function heartbeatArt() {
  return `
  <defs>
    <linearGradient id="haBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#160a2c"/><stop offset=".42" stop-color="#5b1b56"/>
      <stop offset=".76" stop-color="#be4b7a"/><stop offset="1" stop-color="#fda4af"/>
    </linearGradient>
    <radialGradient id="haHalo" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff1f2" stop-opacity=".95"/><stop offset=".4" stop-color="#fda4af" stop-opacity=".5"/>
      <stop offset=".75" stop-color="#f472b6" stop-opacity=".2"/><stop offset="1" stop-color="#f472b6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="haHair" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fecdd3"/><stop offset=".5" stop-color="#c08497"/><stop offset="1" stop-color="#7f3b5c"/>
    </linearGradient>
    <linearGradient id="haSkin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff7f2"/><stop offset=".55" stop-color="#fbe0d4"/><stop offset="1" stop-color="#e0b3ad"/>
    </linearGradient>
    <linearGradient id="haEye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#fb7185"/><stop offset="1" stop-color="#6b1d3a"/>
    </linearGradient>
    <linearGradient id="haCoat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3a1c3f"/><stop offset=".6" stop-color="#1b0c24"/><stop offset="1" stop-color="#0a0511"/>
    </linearGradient>
    <linearGradient id="haScarf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fecdd3"/><stop offset=".5" stop-color="#fb7185"/><stop offset="1" stop-color="#9f1239"/>
    </linearGradient>
    <linearGradient id="gloveGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3a1c3f"/><stop offset="1" stop-color="#0a0511"/>
    </linearGradient>
    ${GLOW_FILTER}
  </defs>
  <rect width="1600" height="1000" fill="url(#haBg)"/>
  <circle cx="1200" cy="300" r="380" fill="url(#haHalo)"/>
  <!-- crescent moon -->
  <path d="M 700 108 C 820 148 886 276 844 398 C 804 508 674 548 570 480 C 682 480 760 398 770 298 C 776 220 744 154 700 108 Z" fill="#fff1f2" opacity=".94" filter="url(#softGlow)"/>
  <!-- stars + snow -->
  ${particles(53, 90, { x0: 40, y0: 40, x1: 1600, y1: 640, colors: ["#fff1f2", "#fecdd3", "#ffffff", "#fde68a"], minR: 1.2, maxR: 4.6, diamonds: true })}
  <!-- city silhouette -->
  <g fill="#1c0c2c">
    <rect x="0" y="700" width="170" height="300"/><rect x="150" y="640" width="120" height="360"/><rect x="260" y="720" width="190" height="280"/>
    <rect x="430" y="664" width="110" height="336"/><rect x="530" y="740" width="170" height="260"/><rect x="1400" y="690" width="200" height="310"/>
    <rect x="1470" y="620" width="130" height="380"/><rect x="700" y="760" width="140" height="240"/>
  </g>
  <g fill="#fbbf24" opacity=".75">
    <rect x="178" y="676" width="14" height="18"/><rect x="206" y="676" width="14" height="18"/><rect x="178" y="720" width="14" height="18"/><rect x="232" y="720" width="14" height="18"/>
    <rect x="460" y="700" width="14" height="18"/><rect x="488" y="740" width="14" height="18"/><rect x="310" y="760" width="14" height="18"/><rect x="360" y="800" width="14" height="18"/>
    <rect x="1494" y="660" width="14" height="18"/><rect x="1530" y="700" width="14" height="18"/><rect x="1494" y="756" width="14" height="18"/>
  </g>
  <!-- station wires + lamp posts -->
  <g fill="none" stroke="#1c0c2c" stroke-width="5" opacity=".8">
    <path d="M 60 610 C 320 680 560 690 820 640"/><path d="M 60 626 C 330 706 600 716 900 660"/>
    <path d="M 0 500 C 260 560 560 570 760 510"/>
  </g>
  <g fill="#1c0c2c">
    <rect x="52" y="560" width="14" height="440"/><rect x="20" y="600" width="78" height="10"/>
    <rect x="780" y="610" width="12" height="390"/><rect x="752" y="644" width="68" height="9"/>
    <circle cx="60" cy="590" r="20" fill="#fde68a" opacity=".9" filter="url(#glow)"/>
  </g>
  <!-- falling snow (in front of city) -->
  ${particles(77, 70, { x0: 20, y0: 80, x1: 1600, y1: 980, colors: ["#ffffff", "#ffe4e6"], minR: 2, maxR: 5.5, maxOp: 0.7 })}
  <!-- hair back (bob) -->
  <path d="M 1016 330 C 980 418 972 520 1004 606 C 1040 654 1110 668 1196 648 C 1272 628 1322 562 1328 480 C 1334 392 1310 300 1250 244 C 1160 190 1056 232 1016 330 Z" fill="url(#haHair)"/>
  <!-- body / winter coat -->
  <path d="M 880 1000 C 920 814 1010 700 1120 648 L 1234 640 C 1356 696 1474 824 1566 1000 Z" fill="url(#haCoat)"/>
  <path d="M 1234 642 C 1310 682 1384 760 1444 858 C 1468 900 1482 946 1496 1000 L 1566 1000 C 1506 852 1400 724 1262 650 Z" fill="#f472b6" opacity=".35"/>
  <!-- scarf -->
  <path d="M 1010 624 C 1060 590 1130 584 1190 606 C 1230 620 1256 650 1262 694 C 1220 720 1150 730 1088 714 C 1044 702 1012 676 1004 644 Z" fill="url(#haScarf)"/>
  <path d="M 1080 710 C 1096 752 1100 808 1084 862 L 1160 880 C 1180 816 1172 756 1144 708 Z" fill="url(#haScarf)"/>
  <path d="M 1022 638 C 1080 660 1170 660 1244 686" fill="none" stroke="#fff1f2" stroke-width="7" opacity=".55" stroke-linecap="round"/>
  <path d="M 1092 756 L 1164 768 M 1088 794 L 1164 808 M 1086 832 L 1152 846" fill="none" stroke="#7f1d1d" stroke-width="7" opacity=".35"/>
  <!-- neck + face -->
  <path d="M 1062 500 L 1058 610 L 1140 634 L 1182 500 Z" fill="url(#haSkin)"/>
  <path d="M 1070 530 C 1084 572 1120 594 1160 588 L 1136 626 L 1076 610 Z" fill="#7f3b5c" opacity=".28"/>
  ${face({ skinId: "haSkin", eyeId: "haEye", hairShadow: "#7f3b5c", brow: "#5b2c44", irisGlow: "#fb7185", blush: "#fb7185", mouth: "#a04e62" })}
  <!-- soft bob front + fringe -->
  <path d="M 1004 350 C 984 286 1018 214 1082 186 C 1124 138 1200 120 1270 138 C 1350 126 1432 184 1466 262 C 1494 322 1492 400 1450 470 C 1450 396 1424 326 1362 282 C 1300 240 1234 230 1172 252 C 1120 270 1072 312 1044 380 C 1030 340 1018 328 1004 350 Z" fill="url(#haHair)"/>
  <path d="M 1172 252 C 1112 264 1060 316 1022 386 C 1058 346 1092 326 1124 318 C 1094 350 1078 378 1070 408 C 1104 358 1148 326 1198 310 C 1168 286 1160 268 1172 252 Z" fill="#fecdd3"/>
  <path d="M 1212 278 C 1290 310 1340 396 1318 506 C 1300 584 1256 640 1200 668 C 1248 600 1260 514 1240 436 C 1228 380 1206 334 1180 306 Z" fill="#c08497"/>
  <path d="M 1030 384 C 994 430 980 500 1006 584 C 1030 606 1064 618 1096 612 C 1060 550 1050 458 1078 392 Z" fill="#c08497"/>
  <path d="M 1086 192 C 1140 152 1216 142 1284 156" fill="none" stroke="#ffe4e6" stroke-width="7" opacity=".8" stroke-linecap="round"/>
  <path d="M 1350 204 C 1402 240 1436 298 1450 356" fill="none" stroke="#ffe4e6" stroke-width="5" opacity=".55" stroke-linecap="round"/>
  <!-- little heart sparkle -->
  <g transform="translate(820 410) rotate(-12)" fill="#fecdd3" filter="url(#glow)">
    <path d="M 0 26 C -44 -4 -30 -42 0 -18 C 30 -42 44 -4 0 26 Z" opacity=".9"/>
  </g>
  ${particles(88, 34, { x0: 720, y0: 240, x1: 1500, y1: 820, colors: ["#fff1f2", "#fecdd3", "#fbbf24"], minR: 1.4, maxR: 4.5, diamonds: true })}
  <path d="M 0 1000 L 0 900 C 260 940 480 970 760 1000 Z" fill="#0c0515" opacity=".55"/>`;
}

/* ------------------------------------------------------------------ */
/* Compose files                                                       */
/* ------------------------------------------------------------------ */
function heroSvg(body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000" role="img">${body}</svg>\n`;
}

const ROMAN = ["I", "II", "III", "IV", "V"];

function coverSvg(body, episode) {
  const zoom = 1.07 + episode * 0.022;
  const fx = 776 - episode * 3;
  const fy = 470 - episode * 4;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" role="img">
  <defs>
    <linearGradient id="coverTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#05020a" stop-opacity=".72"/><stop offset=".28" stop-color="#05020a" stop-opacity="0"/>
      <stop offset=".7" stop-color="#05020a" stop-opacity="0"/><stop offset="1" stop-color="#05020a" stop-opacity=".9"/>
    </linearGradient>
    <linearGradient id="coverLeft" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#05020a" stop-opacity=".7"/><stop offset=".45" stop-color="#05020a" stop-opacity=".08"/><stop offset="1" stop-color="#05020a" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="900" fill="#07030d"/>
  <g filter="url(#hueShift)" transform="translate(800 450) scale(${zoom.toFixed(3)}) translate(${-fx} ${-fy})">${body}</g>
  <rect width="1600" height="900" fill="url(#coverLeft)"/>
  <rect width="1600" height="900" fill="url(#coverTop)"/>
  <g opacity=".9">
    <text x="1536" y="104" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" letter-spacing="9" fill="#ffffff" opacity=".82" text-anchor="end">SAKUGA ORIGINAL</text>
    <rect x="1440" y="126" width="96" height="5" rx="2.5" fill="#ffffff" opacity=".55"/>
    <text x="60" y="842" font-family="Impact, Arial Black, sans-serif" font-size="190" font-weight="900" letter-spacing="4" fill="none" stroke="#ffffff" stroke-opacity=".72" stroke-width="3">${ROMAN[episode - 1] ?? episode}</text>
    <text x="1432" y="838" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" letter-spacing="5" fill="#ffffff" opacity=".7" text-anchor="end">EPISODE ${String(episode).padStart(2, "0")}</text>
  </g>
</svg>\n`.replace(' filter="url(#hueShift)"', episode % 2 === 0 ? ` filter="url(#none)"` : "");
}

const SHOWS = [
  { slug: "crimson-static", body: crimsonArt(), episodes: 4 },
  { slug: "ember-requiem", body: emberArt(), episodes: 4 },
  { slug: "neon-reverie", body: neonArt(), episodes: 4 },
  { slug: "heartbeat-alley", body: heartbeatArt(), episodes: 3 },
];

for (const show of SHOWS) {
  fs.writeFileSync(path.join(ART_DIR, `${show.slug}.svg`), heroSvg(show.body));
  for (let ep = 1; ep <= show.episodes; ep++) {
    fs.writeFileSync(path.join(COVER_DIR, `${show.slug}-${ep}.svg`), coverSvg(show.body, ep));
  }
}

console.log(`Wrote ${SHOWS.length} hero posters and ${SHOWS.reduce((n, s) => n + s.episodes, 0)} covers.`);
