// Собирает data/ru.json (движения) и data/abilities_ru.json (способности): [русское название, эффект].
// Типовые фразы переводят правила ниже, остальные — словарь tools/ru/phrases.txt.
// node tools/build-ru.mjs           — собрать (ошибка, если что-то не переведено)
// node tools/build-ru.mjs --missing — показать непереведённые фразы
import { readFileSync, writeFileSync } from "node:fs";
const at = (p) => new URL(p, import.meta.url), text = (p) => readFileSync(at(p), "utf8").trim().split("\n");
const moves = JSON.parse(readFileSync(at("../data/moves.json")));
const names = Object.fromEntries(text("ru/names.txt").map((l) => l.split("=")));

export const split = (e) => e.replace(/\s+/g, " ").replace(/S\.T\.A\.B\./g, "STAB").replace(/Sp\. /g, "Sp~ ").replace(/\b(ie|eg)\. /g, "$1~ ").replace(/\bp\. /g, "p~ ")
  .split(/(?<=[.!?])\s+(?=[*("A-Z0-9])/).map((s) => s.replace(/~/g, ".").trim()).filter(Boolean);
const key = (s) => s.replace(/^\*+\s*/, "").replace(/Pokémon/g, "Pokemon").replace(/’/g, "'").replace(/[.\s]+$/, "").toLowerCase();
const dict = {};
{ const t = text("ru/phrases.txt"); for (const l of t) { const i = l.indexOf(" => "); if (i > 0) dict[key(l.slice(0, i))] = l.slice(i + 4); } }

const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 > 20) ? b : c);
const dice = (n) => `${n} ${plural(n, "куб", "куба", "кубов")}`;
const STAT = { strength: "Сила", dexterity: "Ловкость", vitality: "Живучесть", special: "Спец. сила", insight: "Интуиция", defense: "Защита", "sp. defense": "Спец. защита" };
const stats = (s) => {
  const p = s.replace(/ scores?$/, "").split(/\s*,\s*(?:and\s+|&\s+)?|\s+and\s+|\s*&\s*/).filter(Boolean).map((x) => STAT[x]);
  return p.length && p.every(Boolean) ? (p.length > 1 ? p.slice(0, -1).join(", ") + " и " + p.at(-1) : p[0]) : null;
};
const WHO = [ // [как в тексте, именительный, родительный, множественное число]
  [/^(the )?user$/, "пользователь", "пользователя"], [/^itself$/, "пользователь", "пользователя"],
  [/^(the )?(target|targets)$/, "цель", "цели"], [/^(the |one )?foe$/, "враг", "врага"],
  [/^(those|the) affected$/, "поражённые цели", "поражённых целей", 1],
  [/^(the )?user ?and allies in range$/, "пользователь и союзники в радиусе", "пользователя и союзников в радиусе", 1],
  [/^all grass-type pokemon$/, "все Травяные покемоны", "всех Травяных покемонов", 1],
  [/^everyone on the user's side of the field$/, "все на стороне пользователя", "всех на стороне пользователя", 1],
  [/^all allies targeted$/, "выбранные союзники", "выбранных союзников", 1],
  [/^electric-type or steel-type targets$/, "Электрические и Стальные цели", "Электрических и Стальных целей", 1],
];
const who = (s) => { const w = WHO.find((x) => x[0].test(s.trim())); return w && { nom: w[1], gen: w[2], pl: !!w[3] }; };
const AIL = { flinch: "Вздрагивание", paralyze: "Паралич", poison: "Яд", "badly poison": "Сильный яд", freeze: "Заморозку", confuse: "Смятение" };

/** Одно действие строчными буквами: «цель получает Паралич», «Защита цели −1». */
function clause(s) {
  let m, w, st;
  if ((m = /^(flinch|paralyze|badly poison|poison|freeze|confuse) (.+?)( each hit| after each hit)?$/.exec(s)) && (w = who(m[2])))
    return `${w.nom} ${w.pl ? "получают" : "получает"} ${AIL[m[1]]}${m[3] ? " (за каждое попадание)" : ""}`;
  if ((m = /^inflict (\d)\w\w deg?ree burn (?:on|to) (.+)$/.exec(s)) && (w = who(m[2]))) return `${w.nom} ${w.pl ? "получают" : "получает"} Ожог ${m[1]}-й степени`;
  if ((m = /^put (.+) to sleep$/.exec(s)) && (w = who(m[1]))) return `${w.nom} ${w.pl ? "засыпают" : "засыпает"}`;
  const amount = (verb, n) => (/^(reduce|lower)/.test(verb) ? "−" : "+") + n;
  if ((m = /^(reduce|increase) by (\d) (?:the )?(.+?)'s? (.+)$/.exec(s)) && (w = who(m[3])) && (st = stats(m[4]))) return `${st} ${w.gen} ${amount(m[1], m[2])}`;
  if ((m = /^(reduce|increase) by (\d) their (.+)$/.exec(s)) && (st = stats(m[3]))) return `${st} цели ${amount(m[1], m[2])}`;
  if ((m = /^(reduce|increase) by (\d) (?:the |an? )?(.+?) of (.+)$/.exec(s)) && (st = stats(m[3])) && (w = who(m[4]))) return `${st} ${w.gen} ${amount(m[1], m[2])}`;
  if ((m = /^(reduce|increase) (?:the )?(.+?)'s? (.+) by (\d)$/.exec(s)) && (w = who(m[2])) && (st = stats(m[3]))) return `${st} ${w.gen} ${amount(m[1], m[4])}`;
  if ((m = /^(reduce|increase) (?:the )?(.+?) of (.+) by (\d)$/.exec(s)) && (st = stats(m[2])) && (w = who(m[3]))) return `${st} ${w.gen} ${amount(m[1], m[4])}`;
  if ((m = /^(reduce|increase) (.+?) by (\d)$/.exec(s)) && (st = stats(m[2]))) return `${st} цели ${amount(m[1], m[3])}`;
  if ((m = /^reduce (?:by )?(\d) success (?:to|from) all (?:the )?accuracy rolls of (.+)$/.exec(s)) && (w = who(m[2]))) return `все броски точности ${w.gen} теряют ${m[1]} ${plural(+m[1], "успех", "успеха", "успехов")}`;
  return null;
}

const COND = [ // условие перед «добавьте кубы»
  [/^if the (?:target already has|target has) an active status condition$/, "Если у цели уже есть состояние"],
  [/^if (\w+) terrain is active$/, (m) => `Если активно ${{ electric: "Электрическое", misty: "Туманное", grassy: "Травяное", psychic: "Психическое" }[m[1]]} поле`],
];
function rule(s) {
  let m, c;
  if ((c = clause(s))) return c;
  if ((m = /^roll (\d) chance di[ec]e? (?:to|for) (.+)$/.exec(s)) && (c = clause(m[2]))) return `Бросьте ${dice(+m[1])} шанса: ${c}`;
  if ((m = /^low accuracy (\d)$/.exec(s))) return `Низкая точность ${m[1]}`;
  if ((m = /^reaction (\d)$/.exec(s))) return `Реакция ${m[1]}`;
  if ((m = /^late reaction (\d)$/.exec(s))) return `Поздняя реакция ${m[1]}`;
  if ((m = /^duration (\d) rounds?$/.exec(s))) return `Длительность: ${m[1]} ${plural(+m[1], "раунд", "раунда", "раундов")}`;
  if ((m = /^see (?:more on |strength chart on )?p\. ?(\d+)(?: for more info)?$/.exec(s))) return `Подробнее на с. ${m[1]}`;
  if ((m = /^up to (\d+) dice (?:may|might) be (added|removed|rolled) this way$/.exec(s))) return `Так можно ${{ added: "добавить", removed: "убрать", rolled: "бросить" }[m[2]]} не больше ${m[1]} кубов`;
  if ((m = /^roll (\w+)-type damage dice according to the user's rank: /.exec(s)))
    return `Бросьте кубы ${{ ghost: "Призрачного", psychic: "Психического", fight: "Боевого" }[m[1]]} урона по рангу пользователя: Starter 1 / Rookie 2 / Standard 4 / Advanced 6 / Expert 8 / Ace и выше 10`;
  if ((m = /^if the target is out of range due to using "fly", "bounce",? or "sky drop",? this move hits any ?ways?$/.exec(s))) return "Попадает, даже если цель вне досягаемости из-за Fly, Bounce или Sky Drop";
  if ((m = /^if (?:the|a) target is out of range due to (?:using )?the move "(\w+)",? this move hits anyways$/.exec(s))) return `Попадает, даже если цель вне досягаемости из-за ${m[1][0].toUpperCase() + m[1].slice(1)}`;
  if ((m = /^(.+?),? add (\d) extra dice to the damage pool(?: of this move)?$/.exec(s))) for (const [re, ru] of COND) { const q = re.exec(m[1]); if (q) return `${typeof ru === "string" ? ru : ru(q)}, добавьте ${dice(+m[2])} к урону`; }
  if ((m = /^suggested effects: (.+?),? see p\. 610 for more info$/.exec(s))) {
    const parts = m[1].split(", ").map((x) => SUG[x] ?? ((c = rule(x.replace(/^(roll \d chance dice to .+)$/, "$1 the target"))) ? c[0].toLowerCase() + c.slice(1) : null));
    if (parts.every(Boolean)) return `Возможные эффекты: ${parts.join(", ")}. Подробнее на с. 610`;
  }
  return null;
}
const SUG = { "attribute increase": "усиление атрибута", "attribute decrease": "ослабление атрибута", "damage increase": "больше урона", "ignore ability": "игнорирование способности", "remove barriers": "снятие барьеров", "remove terrain": "снятие поля", "sound move": "звуковое движение", paralyze: "Паралич", blocked: "блокировка", "activate psychic terrain": "Психическое поле", "in love": "Влюблённость", "heal 1 hp": "лечение 1 HP", "roll 3 chance dice to inflict 1st degree burn": "3 куба шанса на Ожог 1-й степени", "roll 3 chance dice to inflict frozen": "3 куба шанса на Заморозку" };

const missing = new Map();
function sentence(raw, joined) {
  const k = key(raw), stars = /^\*+/.exec(raw)?.[0] || "", t = dict[k] ?? rule(k);
  if (!t) { missing.set(raw, 1); return raw; }
  return stars + (joined ? t : t[0].toUpperCase() + t.slice(1)) + (/[.!?,:]$/.test(t) ? "" : ".");
}
// Фраза после запятой или двоеточия продолжает предыдущую.
const effect = (e) => split(e).reduce((r, s) => [...r, sentence(s, /[,:]$/.test(r.at(-1) || ""))], []).join(" ");
const abil = {};
for (const l of text("ru/abilities.txt")) { const [, en, ru, e] = /^(.+?)=(.+?)\|(.+)$/.exec(l); abil[en] = [ru, e]; }
for (const n in JSON.parse(readFileSync(at("../data/abilities.json")))) if (!abil[n]) missing.set("ABILITY " + n, 1);
const out = {};
for (const [n, m] of Object.entries(moves)) out[n] = [names[n] ?? (missing.set("NAME " + n, 1), n), effect(m.e || "")];
if (process.argv.includes("--missing")) console.log([...missing.keys()].join("\n"));
else if (missing.size) { console.error(`Не переведено фраз: ${missing.size}. Запустите с --missing.`); process.exit(1); }
else { writeFileSync(at("../data/ru.json"), JSON.stringify(out)); writeFileSync(at("../data/abilities_ru.json"), JSON.stringify(abil)); console.log("ok", Object.keys(out).length); }
