import { ATTRS, SOCIAL, SKILLS, STAGES, STATUSES, maxHp, maxWill } from "./rules.js";

const int = (v, lo, hi, d = 0) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
const str = (v, len = 80) => (typeof v === "string" ? v.slice(0, len) : "");
const ids = Object.keys;
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");

const nums = (src, keys, lo, hi, d) => Object.fromEntries(keys.map((k) => [k, int(src?.[k], lo, hi, d)]));

/** Приводит чарник из любого источника (метаданные комнаты, импорт) к безопасной полной форме. */
export function normalize(r) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return null;
  const k = r.k === "p" ? "p" : "t";
  return {
    id: typeof r.id === "string" && /^[\w-]{1,40}$/.test(r.id) ? r.id : uid(), k, n: str(r.n, 60), o: str(r.o, 80), on: str(r.on, 60),
    h: r.h ? 1 : 0, sp: str(r.sp, 60), tr: str(r.tr, 40), r: int(r.r, 0, 7),
    img: /^https:\/\//.test(r.img) ? str(r.img, 400) : "",
    a: nums(r.a, ids(ATTRS), 0, 20, 1), s: nums(r.s, ids(SOCIAL), 0, 20, 1),
    sk: nums(r.sk, SKILLS.map((x) => x.id), 0, 10, 0),
    x: (Array.isArray(r.x) ? r.x : []).slice(0, 10).filter(Array.isArray).map((e) => [str(e[0], 30), int(e[1], 0, 10)]),
    hp: int(r.hp, 0, 99), wl: int(r.wl, 0, 99), hb: int(r.hb, -20, 50), wb: int(r.wb, -20, 50),
    na: str(r.na, 40), ab: str(r.ab, 60), it: str(r.it, 80), cn: str(r.cn, 80), ag: str(r.ag, 20),
    mo: int(r.mo, 0, 9999999), bg: str(r.bg, 200), inv: str(r.inv, 800), nt: str(r.nt, 1200),
    ge: int(r.ge, 0, 3), hi: r.hi ? 1 : 0, tp: int(r.tp, 0, 999), pi: int(r.pi, 0, 3), wu: int(r.wu, 0, 2), dt: int(r.dt, 0, 20),
    hap: int(r.hap, 0, 5), loy: int(r.loy, 0, 5),
    mv: (Array.isArray(r.mv) ? r.mv : []).slice(0, 30).map(normMove).filter(Boolean),
    st: nums(r.st, ids(STAGES), -5, 5, 0),
    c: (Array.isArray(r.c) ? r.c : []).filter((x) => Object.hasOwn(STATUSES, x)),
    ac: int(r.ac, 0, 9), ev: r.ev ? 1 : 0, cl: r.cl ? 1 : 0,
    init: r.init === null || r.init === undefined ? null : int(r.init, -20, 99),
  };
}
function normMove(m) {
  if (typeof m === "string") return str(m, 60);
  if (!m || typeof m !== "object" || !m.n) return null;
  return {
    n: str(m.n, 60), t: str(m.t, 12) || "Normal", c: ["Physical", "Special", "Support"].includes(m.c) ? m.c : "Physical",
    p: int(m.p, 0, 20), d: str(m.d, 20), a1: str(m.a1, 20), a2: str(m.a2, 20), e: str(m.e, 300),
  };
}

/** Убирает значения по умолчанию: лимит метаданных комнаты всего 16 КБ на все расширения. */
export function pack(s) {
  const out = {};
  for (const [k, v] of Object.entries(s)) {
    if (v === "" || v === 0 || v === null || (Array.isArray(v) && !v.length)) continue;
    if (k === "a" || k === "s" || k === "sk" || k === "st") {
      const d = k === "a" || k === "s" ? 1 : 0;
      const e = Object.entries(v).filter(([, x]) => x !== d);
      if (e.length) out[k] = Object.fromEntries(e);
    } else out[k] = v;
  }
  return out;
}

export function newTrainer(owner) {
  const s = normalize({ k: "t", n: "Новый тренер", r: 1, ge: 1, mo: 2000, o: owner.id, on: owner.name });
  return refill(s, null);
}
export function newPokemon(species, owner, rank = species.r) {
  const s = normalize({ k: "p", n: species.n, sp: species.n, r: rank, o: owner.id, on: owner.name, ab: species.ab[0], hap: 2, loy: 2 });
  Object.keys(ATTRS).forEach((k, i) => (s.a[k] = species.a[i]));
  s.mv = species.mv.filter((m) => m[0] === 0).map((m) => m[1]).slice(0, species.a[4] + 3);
  return refill(s, species);
}
export function refill(s, species) { s.hp = maxHp(s, species); s.wl = maxWill(s); return s; }
export const byteSize = (v) => new TextEncoder().encode(JSON.stringify(v)).length;
