// Все игровые формулы Pokérole 3.0 собраны здесь — домашние правила правьте в этом файле.

export const ATTRS = { str: "Сила", dex: "Ловкость", vit: "Живучесть", spe: "Спец. сила", ins: "Интуиция" };
export const SOCIAL = { tou: "Крутизна", coo: "Стиль", bea: "Красота", cut: "Милота", cle: "Смекалка" };
export const ATTR_EN = {
  str: "Strength", dex: "Dexterity", vit: "Vitality", spe: "Special", ins: "Insight",
  tou: "Tough", coo: "Cool", bea: "Beauty", cut: "Cute", cle: "Clever",
};
// k — кому доступен навык: t — тренер, p — покемон
export const SKILLS = [
  { id: "brawl", en: "Brawl", ru: "Драка", g: "Бой", k: "tp" },
  { id: "channel", en: "Channel", ru: "Концентрация", g: "Бой", k: "p" },
  { id: "clash", en: "Clash", ru: "Столкновение", g: "Бой", k: "p" },
  { id: "throw", en: "Throw", ru: "Метание", g: "Бой", k: "t" },
  { id: "weapons", en: "Weapons", ru: "Оружие", g: "Бой", k: "t" },
  { id: "evasion", en: "Evasion", ru: "Уклонение", g: "Бой", k: "tp" },
  { id: "alert", en: "Alert", ru: "Внимание", g: "Выживание", k: "tp" },
  { id: "athletic", en: "Athletic", ru: "Атлетика", g: "Выживание", k: "tp" },
  { id: "nature", en: "Nature", ru: "Природа", g: "Выживание", k: "tp" },
  { id: "stealth", en: "Stealth", ru: "Скрытность", g: "Выживание", k: "tp" },
  { id: "charm", en: "Charm", ru: "Обаяние", g: "Общение", k: "p" },
  { id: "empathy", en: "Empathy", ru: "Эмпатия", g: "Общение", k: "t" },
  { id: "etiquette", en: "Etiquette", ru: "Этикет", g: "Общение", k: "tp" },
  { id: "intimidate", en: "Intimidate", ru: "Запугивание", g: "Общение", k: "tp" },
  { id: "perform", en: "Perform", ru: "Выступление", g: "Общение", k: "tp" },
  { id: "crafts", en: "Crafts", ru: "Ремесло", g: "Знания", k: "t" },
  { id: "lore", en: "Lore", ru: "Эрудиция", g: "Знания", k: "t" },
  { id: "medicine", en: "Medicine", ru: "Медицина", g: "Знания", k: "t" },
  { id: "science", en: "Science", ru: "Наука", g: "Знания", k: "t" },
];
export const RANKS = ["Starter", "Rookie", "Standard", "Advanced", "Expert", "Ace", "Master", "Champion"];

export const STAGES = { str: "Сила", dex: "Ловкость", spe: "Спец. сила", def: "Защита", spd: "Спец. защита", acc: "Точность", eva: "Уклонение" };

// [название, английское название, эффект] — с. 88–91
export const STATUSES = {
  burn1: ["Ожог 1", "1st Degree Burn", "1 урон сразу и в конце каждого раунда. Лечение: Ловкость + Атлетика, накопить 4 успеха."],
  burn2: ["Ожог 2", "2nd Degree Burn", "2 урона сразу и в конце каждого раунда. Лечение: Ловкость + Атлетика, накопить 6 успехов."],
  burn3: ["Ожог 3", "3rd Degree Burn", "3 урона сразу и в конце каждого раунда, +1 с каждым раундом. Лечение: Ловкость + Атлетика, накопить 8 успехов."],
  poison: ["Яд", "Poison", "2 урона сразу и в конце каждого раунда."],
  toxic: ["Сильный яд", "Badly Poisoned", "2 урона сразу и в конце каждого раунда, +1 с каждым раундом."],
  para: ["Паралич", "Paralysis", "−2 к Ловкости (учитывается автоматически)."],
  frozen: ["Заморозка", "Frozen Solid", "Действовать нельзя. Ледяной блок: 5 HP, защита и спец. защита 2."],
  sleep: ["Сон", "Sleep", "Действовать нельзя. В начале хода бросок Интуиции, накопить 5 успехов."],
  confuse: ["Смятение", "Confusion", "Снимает успехи с бросков действий по рангу (учитывается автоматически); при провале 1 урон. В начале раунда бросок Интуиции: 2 успеха — раунд без эффекта."],
  love: ["Влюблённость", "In Love", "Сдерживает атаки по возлюбленному. Верность или Интуиция, 3 успеха — атакует в полную силу."],
  flinch: ["Вздрогнул", "Flinched", "Теряет следующее действие и не может реагировать до конца своего хода."],
  disable: ["Запрет движения", "Disabled", "Одно из движений нельзя использовать."],
  block: ["Заблокирован", "Blocked", "Нельзя покинуть бой или смениться."],
};

// Ранги: очки атрибутов, социальных атрибутов, навыков, предел навыка (с. 41)
export const RANK_POINTS = [[0, 0, 5, 1], [2, 2, 10, 2], [4, 4, 14, 3], [6, 6, 17, 4], [8, 8, 19, 5], [10, 10, 20, 5], [10, 10, 22, 5], [14, 14, 25, 5]];
// Возраст тренера: очки атрибутов и социальных атрибутов
export const AGES = [["Ребёнок", 0, 0], ["Подросток", 2, 2], ["Взрослый", 4, 4], ["Пожилой", 3, 6]];

export const TYPES = ["Normal", "Fire", "Water", "Grass", "Electric", "Ice", "Fighting", "Poison", "Ground", "Flying",
  "Psychic", "Bug", "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"];
// атакующий тип: [суперэффективно, слабо, нет эффекта]
const CHART = {
  Normal: ["", "Rock Steel", "Ghost"], Fire: ["Grass Ice Bug Steel", "Fire Water Rock Dragon", ""],
  Water: ["Fire Ground Rock", "Water Grass Dragon", ""],
  Grass: ["Water Ground Rock", "Fire Grass Poison Flying Bug Dragon Steel", ""],
  Electric: ["Water Flying", "Grass Electric Dragon", "Ground"],
  Ice: ["Grass Ground Flying Dragon", "Fire Water Ice Steel", ""],
  Fighting: ["Normal Ice Rock Dark Steel", "Poison Flying Psychic Bug Fairy", "Ghost"],
  Poison: ["Grass Fairy", "Poison Ground Rock Ghost", "Steel"],
  Ground: ["Fire Electric Poison Rock Steel", "Grass Bug", "Flying"],
  Flying: ["Grass Fighting Bug", "Electric Rock Steel", ""], Psychic: ["Fighting Poison", "Psychic Steel", "Dark"],
  Bug: ["Grass Psychic Dark", "Fire Fighting Poison Flying Ghost Steel Fairy", ""],
  Rock: ["Fire Ice Flying Bug", "Fighting Ground Steel", ""], Ghost: ["Psychic Ghost", "Dark", "Normal"],
  Dragon: ["Dragon", "Steel", "Fairy"], Dark: ["Psychic Ghost", "Fighting Dark Fairy", ""],
  Steel: ["Ice Rock Fairy", "Fire Water Electric Steel", ""], Fairy: ["Fighting Dragon Dark", "Fire Poison Steel", ""],
};

/** Сумма ступеней эффективности (+1 за слабость, −1 за сопротивление) или null при иммунитете. */
export function effectiveness(type, targetTypes) {
  const row = CHART[type];
  if (!row) return 0;
  let r = 0;
  for (const t of targetTypes) {
    if (row[2].split(" ").includes(t)) return null;
    if (row[0].split(" ").includes(t)) r++;
    if (row[1].split(" ").includes(t)) r--;
  }
  return r;
}

export const TRAINER_BASE_HP = 4;
export const STAB = 1;
export const CRIT_EXTRA = 3; // успехов сверх нужного для крита (High Critical — на 1 меньше)
export const CRIT_DICE = 2;
export const MAX_ACTIONS = 5;

// Выбор Рассказчика (с. 27): спец. защита от Интуиции (по умолчанию) или, как и защита, от Живучести.
export const config = { spdFromVit: false };

const n = (x) => Number(x) || 0;
/** Бонус Master и Champion: +3 к HP, воле, инициативе и защитам. */
const top = (s) => (s.r >= 6 ? 3 : 0);
/** Master и Champion: +2 куба на любой бросок с навыком. */
export const skillBonus = (s) => (s.r >= 6 ? 2 : 0);
/** Усиление поднимает максимум до 10, ослабление опускает минимум до 1 (с. 78–79). */
export function staged(base, m) {
  if (m > 0) return Math.max(base, Math.min(10, base + m));
  if (m < 0) return Math.max(Math.min(1, base), base + m);
  return base;
}
export function attr(s, k) {
  const v = staged(n(k in ATTRS ? s.a[k] : s.s[k]), n(s.st[k]));
  return k === "dex" && s.c.includes("para") ? Math.max(0, v - 2) : v;
}
/** База и предел атрибута k: у покемона — от вида и формы, у тренера 1 и 5. Champion может превысить предел на 2. */
export const attrBase = (species, k) => (species ? species.a[Object.keys(ATTRS).indexOf(k)] : 1);
export const attrLimit = (species, k, rank) => (species ? species.m[Object.keys(ATTRS).indexOf(k)] : 5) + (rank === RANKS.length - 1 ? 2 : 0);
export const maxHp = (s, species) => Math.max(1, (species ? species.hp : TRAINER_BASE_HP) + n(s.hi ? s.a.ins : s.a.vit) + n(s.hb) + top(s));
export const maxWill = (s) => Math.max(1, n(s.a.ins) + 3 + n(s.wb) + top(s));
export const defense = (s) => staged(n(s.a.vit) + top(s), n(s.st.def));
export const spDefense = (s) => staged(n(config.spdFromVit ? s.a.vit : s.a.ins) + top(s), n(s.st.spd));
export const initiative = (s) => attr(s, "dex") + n(s.sk.alert) + top(s);
export const evasionPool = (s) => attr(s, "dex") + n(s.sk.evasion) + n(s.st.eva) + skillBonus(s);
export const clashPool = (s, special) => attr(s, special ? "spe" : "str") + n(s.sk.clash) + skillBonus(s);
export const maxMoves = (s) => n(s.a.ins) + 3;

/** Штраф за боль: сколько успехов снимается (с. 66). Воля позволяет игнорировать часть штрафа. */
export function pain(s, max) {
  const raw = s.hp <= 0 ? 0 : s.hp === 1 && max > 1 ? 2 : s.hp <= Math.floor(max / 2) ? 1 : 0;
  return Math.max(0, raw - n(s.pi));
}
/** Успехи, которые снимает смятение, по рангу. */
export const confusion = (s) => (!s.c.includes("confuse") ? 0 : s.r <= 2 ? 1 : s.r <= 5 ? 2 : 3);
/** Урон от состояний в конце раунда; s.dt — сколько раз он уже был нанесён. */
export function statusDamage(s) {
  let d = 0;
  if (s.c.includes("burn3")) d += 3 + n(s.dt); else if (s.c.includes("burn2")) d += 2; else if (s.c.includes("burn1")) d += 1;
  if (s.c.includes("toxic")) d += 2 + n(s.dt); else if (s.c.includes("poison")) d += 2;
  return d;
}
/** Потраченные и доступные очки развития. */
export function points(s, species) {
  const [a, so, sk, lim] = RANK_POINTS[s.r], age = s.k === "t" ? AGES[s.ge] : ["", 0, 0];
  const keys = Object.keys(ATTRS).filter((k) => s.k === "p" || k !== "spe");
  const skills = [...SKILLS.filter((x) => x.k.includes(s.k)).map((x) => s.sk[x.id]), ...s.x.map((x) => x[1])];
  return {
    attrs: [keys.reduce((t, k) => t + s.a[k] - attrBase(species, k), 0), a + age[1]],
    social: [Object.values(s.s).reduce((t, v) => t + v - 1, 0), so + age[2]],
    skills: [skills.reduce((t, v) => t + v, 0), sk], limit: lim, over: skills.some((v) => v > lim),
  };
}

const byEn = {};
for (const [k, v] of Object.entries(ATTR_EN)) byEn[v] = k;
const skillByEn = Object.fromEntries(SKILLS.map((x) => [x.en, x.id]));

/** Лучший вариант из записи вида "Dexterity/Strength". known=false, если значение нельзя посчитать автоматически. */
export function bestTrait(s, text) {
  let best = { v: 0, label: "", known: !text };
  for (const part of String(text || "").split("/")) {
    let v = null;
    if (byEn[part]) v = attr(s, byEn[part]);
    else if (skillByEn[part]) v = n(s.sk[skillByEn[part]]);
    else if (part === "Will") v = maxWill(s);
    if (v !== null && (!best.known || v > best.v)) best = { v, label: part, known: true };
  }
  return best;
}

export function accuracyPool(s, move) {
  const a = bestTrait(s, move.a1), b = bestTrait(s, move.a2);
  return { dice: a.v + b.v + Math.max(0, n(s.st.acc)) + (move.a2 ? skillBonus(s) : 0), label: [a.label, b.label].filter(Boolean).join(" + "), known: a.known && b.known };
}
/** Low Accuracy движения и ослабление точности снимают успехи, а не кубы (с. 83). */
export const accuracyPenalty = (s, move) => Math.abs(n(move.x?.AccuracyReduction)) + Math.max(0, -n(s.st.acc));
export const critNeed = (move) => (move.x?.AlwaysCrit ? 0 : move.x?.HighCritical ? CRIT_EXTRA - 1 : CRIT_EXTRA);
const social = (move) => /Tough|Cool|Beauty|Cute|Clever/.test(move.a1 || "");
export const canEvade = (move) => !social(move) && !move.x?.NeverMiss && !/attlefield/.test(move.tg || "");
export const canClash = (move) => isDamaging(move) && !social(move) && !move.x?.IgnoreDefenses && move.d !== "SetDamage" && move.t !== "Typeless";
export function setDamage(move) { const m = move.d === "SetDamage" && /(?:Deal|inflict) (\d+)/.exec(move.e); return m ? Number(m[1]) : null; }

export function movePower(s, move) {
  if (move.p === "Happiness + Loyalty") return { v: n(s.hap) + n(s.loy), known: true };
  return { v: n(move.p), known: move.p === undefined || !isNaN(move.p) };
}
export const isDamaging = (move) => move.c !== "Support";
/** У смешанных категорий выбирается защита под лучший атрибут урона. */
const special = (move, label) => move.c === "Special" || (/Special/.test(move.c) && label === "Special");

/** Пул урона. target: {def, spd, types} или null */
export function damagePool(s, types, move, target, { crit = false, mod = 0 } = {}) {
  // У манёвра Struggle атрибут определяется категорией, а не выбором лучшего.
  const src = move.d === "Strength/Special" && (move.c === "Physical" || move.c === "Special") ? { Physical: "Strength", Special: "Special" }[move.c] : move.d;
  const a = bestTrait(s, src), p = movePower(s, move), sp = special(move, a.label);
  const stab = types.includes(move.t) ? STAB : 0;
  const def = target && !move.x?.IgnoreDefenses ? (sp ? target.spd : target.def) : 0;
  const eff = target ? effectiveness(move.t, target.types) : 0;
  const parts = [[a.label || "Атрибут", a.v], ["Сила движения", p.v]];
  if (stab) parts.push(["STAB", stab]);
  if (crit) parts.push(["Крит", CRIT_DICE]);
  if (mod) parts.push(["Мод.", mod]);
  if (def) parts.push([sp ? "Спец. защита" : "Защита", -def]);
  // Защита не может опустить пул ниже одного куба (с. 64).
  return { dice: Math.max(1, parts.reduce((x, y) => x + y[1], 0)), parts, eff, known: a.known && p.known };
}

/** Попадание наносит минимум 1; бонус слабости требует хотя бы 1 успеха, сопротивление может снизить урон до 0 (с. 65). */
export function finalDamage(net, eff) {
  if (eff === null) return 0;
  return net > 0 ? Math.max(0, net + eff) : Math.max(0, 1 + Math.min(0, eff));
}

function d6() {
  const b = new Uint8Array(1);
  do crypto.getRandomValues(b); while (b[0] >= 252);
  return (b[0] % 6) + 1;
}
export const rollDice = (count) => Array.from({ length: Math.min(60, Math.max(0, Math.floor(count))) }, d6);
export const successes = (dice) => dice.filter((d) => d >= 4).length;
/** Кубы шанса срабатывают, если выпала хотя бы одна 6. */
export const chanceHit = (dice) => dice.includes(6);
