import { OL } from "./config.js?v=65";

const st3 = (w = 3.6) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export const mix = (h, m, t) => {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(h), B = p(m);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

export function mouth(e, st = 2) {
  const R = "#7a1622", T = "#ff7a8a";
  const fg = (x, y, s = 1) => st < 1 ? "" : `<path d="M${x} ${y}l${9 * s} 0l${-4.5 * s} ${10 * s}z" fill="#fff" ${st3(1.5)}/>`;
  if (["Excited", "Celebrating", "Dancing"].includes(e)) {
    return `<path d="M114 256Q150 248 186 256Q181 300 150 300Q119 300 114 256Z" fill="${R}" ${st3(3.4)}/><ellipse cx="150" cy="289" rx="15" ry="7.5" fill="${T}"/>${fg(122, 257)}${fg(169, 257, .85)}`;
  }
  if (e === "Surprised") {
    return `<ellipse cx="150" cy="281" rx="13" ry="17" fill="${R}" ${st3(3.4)}/><ellipse cx="150" cy="289" rx="7.5" ry="5.5" fill="${T}"/>`;
  }
  if (e === "Angry") {
    return `<path d="M118 283Q150 265 182 283Q150 301 118 283Z" fill="#fff" ${st3(3.6)}/><path d="M133 276v14M150 273v20M167 276v14" ${st3(2)}/>`;
  }
  if (e === "Waiting") {
    return `<path d="M130 273Q150 270 170 269" ${st3(5.2)} fill="none"/>`;
  }
  if (e === "Worried") {
    return `<path d="M124 275q6.5-7 13 0t13 0t13 0t13 0" fill="none" ${st3(4.2)}/>`;
  }
  if (e === "Crying") {
    return `<path d="M124 286Q150 260 176 286" fill="none" ${st3(5.2)}/>`;
  }
  if (e === "Sleepy") {
    return `<path d="M126 268Q150 284 174 266" fill="none" ${st3(4.5)}/>`;
  }
  return `<path d="M124 259Q150 254 176 258Q171 287 150 287Q129 287 124 259Z" fill="${R}" ${st3(3.4)}/><ellipse cx="150" cy="279" rx="11" ry="5.5" fill="${T}"/>${fg(130, 259, .9)}${fg(161, 258, .75)}`;
}

