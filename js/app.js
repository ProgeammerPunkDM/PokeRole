import * as R from "./rules.js";
import { OBR, NS, LINK, LIMIT, inOBR, state, db, init, loadData, onChange, local, find, save, saveMany, remove, toBox, fromBox,
  canEdit, canSee, post, markApplied, saveConfig, clearLog, speciesOf, sprite, moveOf, moveName, abilityName } from "./store.js";
import { newTrainer, newPokemon, normalize, pack, refill, uid } from "./model.js";

const $ = (q, el = document) => el.querySelector(q);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sign = (n) => (n > 0 ? "+" + n : String(n));
const TYPE_COLOR = { Normal: "#8a8a6a", Fire: "#d9651f", Water: "#4a78d8", Grass: "#4f9a37", Electric: "#b38f00", Ice: "#4a9c9c", Fighting: "#b02a24", Poison: "#93388f", Ground: "#a8842f", Flying: "#7c68c8", Psychic: "#d63e6c", Bug: "#7f8c14", Rock: "#93822c", Ghost: "#64507f", Dragon: "#6232e0", Dark: "#5c483a", Steel: "#76769a", Fairy: "#c0618a" };
const CAT = { Physical: "Физическое", Special: "Специальное", Support: "Поддержка" };
const typeTag = (t) => `<span class="type" style="background:${TYPE_COLOR[t] || "#777"}">${esc(t)}</span>`;

const ui = { tab: "sheets", sheet: null, sub: "main", pick: [], mod: 0, need: 1, target: "", token: null, secret: false, fate: false, free: 4, crit: false, wide: false, chance: 1, last: "" };
// Чарники с открытым замком. По умолчанию атрибуты и навыки закрыты от случайных нажатий.
const unlocked = new Set(local.get("/unlocked", []));
const setLock = (id, open) => { open ? unlocked.add(id) : unlocked.delete(id); local.set("/unlocked", [...unlocked].slice(-200)); };
let players = [];

// ---------- Отрисовка ----------
let pending = false;
function render() {
  const a = document.activeElement;
  // Не перерисовываем, пока человек печатает: иначе чужое обновление сотрёт ввод.
  if (a && $("#view").contains(a) && a.matches("input:not([type=checkbox]),textarea")) { pending = true; return; }
  pending = false;
  const s = ui.sheet && find(ui.sheet);
  if (ui.sheet && (!s || (!canSee(s) && !state.box.has(s.id)))) ui.sheet = null;
  const tabs = { sheets: "Чарники", fight: "Бой", dice: "Кубы", log: "Журнал" };
  $("#tabs").innerHTML = Object.entries(tabs).map(([k, v]) => `<button data-act="tab" data-v="${k}" aria-current="${ui.tab === k}">${v}</button>`).join("") +
    `<span class="sp"></span>${inOBR ? `<button data-act="wide" title="Изменить ширину окна" aria-label="Изменить ширину окна">⇔</button>` : ""}`;
  const top = $("#view").scrollTop;
  $("#view").innerHTML = ui.tab === "sheets" ? (ui.sheet ? sheetView(find(ui.sheet)) : listView()) : { fight: fightView, dice: diceView, log: logView }[ui.tab]();
  $("#view").scrollTop = top;
  const last = ui.last && ui.tab !== "log" && state.log.find((e) => e.id === ui.last);
  $("#last").innerHTML = last ? entryView(last, true) : "";
}
document.addEventListener("focusout", () => setTimeout(() => pending && render(), 0));

const pic = (s, big) => { const u = sprite(s, big); return u ? `<img src="${esc(u)}" alt="" loading="lazy">` : `<span class="ph">${esc((s.n || "?")[0])}</span>`; };
const hpMax = (s) => R.maxHp(s, speciesOf(s));
const hpBar = (s) => { const m = hpMax(s), p = s.hp / m; return `<div class="bar ${p <= .25 ? "low" : p <= .5 ? "mid" : ""}"><i style="width:${Math.min(100, p * 100)}%"></i></div>`; };
const wlBar = (s) => `<div class="bar w"><i style="width:${Math.min(100, (s.wl / R.maxWill(s)) * 100)}%"></i></div>`;

function itemView(s, kid) {
  return `<button class="item ${kid ? "kid" : ""}" data-act="open" data-id="${s.id}">${pic(s)}<div class="grow"><b>${esc(s.n)}</b>
    ${s.h ? '<span class="small dim">скрыт</span>' : ""}<div class="small dim">${s.k === "p" ? esc(s.sp) : "Тренер"} · ${R.RANKS[s.r]} · HP ${s.hp}/${hpMax(s)} · Воля ${s.wl}/${R.maxWill(s)}</div>
    ${hpBar(s)}${wlBar(s)}</div></button>`;
}

function listView() {
  const all = [...state.sheets.values()].filter(canSee), used = new Set();
  let html = "";
  for (const t of all.filter((s) => s.k === "t")) {
    const kids = all.filter((s) => s.k === "p" && s.tr === t.id);
    kids.forEach((k) => used.add(k.id));
    html += `<div>${itemView(t)}${kids.map((k) => itemView(k, true)).join("")}</div>`;
  }
  const wild = all.filter((s) => s.k === "p" && !used.has(s.id));
  const box = [...state.box.values()];
  const pct = Math.round((state.used / LIMIT) * 100);
  return `${linkBar()}<div class="row card"><button class="pri" data-act="newT">+ Тренер</button><button class="pri" data-act="newP">+ Покемон</button>
    <span class="grow"></span><button data-act="import">Импорт</button><button data-act="exportAll">Экспорт</button></div>
    ${all.length ? `<div class="list">${html}</div>` : '<p class="empty">Чарников пока нет. Создайте тренера, затем добавьте ему покемонов.</p>'}
    ${wild.length ? `<h3 style="margin-top:12px">Без тренера</h3><div class="list">${wild.map((s) => itemView(s)).join("")}</div>` : ""}
    <h3 style="margin-top:14px">Личный бокс (${box.length})</h3>
    ${box.length ? `<div class="list">${box.map((s) => itemView(s)).join("")}</div>` : '<p class="small dim">Чарники в боксе хранятся только в этом браузере и не занимают место в комнате.</p>'}
    ${state.me.gm ? `<label class="small"><input type="checkbox" data-act-change="cfg" ${R.config.spdFromVit ? "checked" : ""}> Спец. защита от Живучести (вариант 1 из книги, с. 27)</label>` : ""}
    <p class="small dim">Память комнаты: ${pct}% из 16 КБ${pct > 80 ? ". Уберите неактивных покемонов в бокс." : ""}</p>`;
}
function linkBar() {
  if (!ui.token) return "";
  return `<div class="card">Токен «${esc(ui.token.name)}»: выберите чарник, чтобы привязать его. <button class="sm" data-act="cancelLink">Отмена</button></div>`;
}

function num(s, path, v, lo, hi, label) { return `<input type="number" data-f="${path}" value="${v}" min="${lo}" max="${hi}" aria-label="${esc(label)}" ${canEdit(s) ? "" : "disabled"}>`; }
/** Точки характеристики и число. Нажатие на точку ставит значение, на последнюю закрашенную — убирает её. */
function dots(s, path, v, lo, max, label, base = 0) {
  const dis = canEdit(s) && unlocked.has(s.id) ? "" : "disabled";
  return `<span class="dots" role="group" aria-label="${esc(label)}: ${v}">${Array.from({ length: Math.max(max, v) }, (_, i) => `<button class="${i < v ? "on" : ""}${i < base ? " base" : ""}" data-act="dots" data-f="${path}" data-v="${i + 1}" data-lo="${lo}" aria-label="${esc(label)} ${i + 1}" ${dis}></button>`).join("")}</span><b class="n">${v}</b>`;
}
function field(s, label, path, v, extra = "") { return `<label>${label}<input data-f="${path}" value="${esc(v)}" ${extra} ${canEdit(s) ? "" : "disabled"}></label>`; }
const opts = (list, cur) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? "selected" : ""}>${esc(l)}</option>`).join("");

function sheetView(s) {
  const ed = canEdit(s), dis = ed ? "" : "disabled", sp = speciesOf(s), mh = hpMax(s), mw = R.maxWill(s), p = R.pain(s, mh), cf = R.confusion(s), dot = R.statusDamage(s);
  const subs = { main: "Характеристики", moves: `Движения (${s.mv.length}${s.k === "p" ? "/" + R.maxMoves(s) : ""})`, info: "Описание" };
  const head = `${linkBar()}<div class="row"><button class="ghost" data-act="back">← К списку</button><span class="grow"></span>
    ${inOBR && ed ? `<button class="sm" data-act="linkSel" title="Привязать к выделенному на карте токену">Привязать токен</button>` : ""}</div>
  <div class="card"><div class="head">${pic(s, true)}<div class="grow"><input class="name" data-f="n" value="${esc(s.n)}" aria-label="Имя" ${dis}>
    <div class="row" style="margin-top:5px">${sp ? `<span class="dim">${esc(s.sp)}</span>${sp.t.map(typeTag).join("")}` : s.k === "p" ? '<span class="bad">Вид не найден</span>' : '<span class="dim">Тренер</span>'}
    <select data-f="r" aria-label="Ранг" ${dis}>${opts(R.RANKS.map((x, i) => [i, x]), s.r)}</select></div></div></div></div>
  ${s.k === "p" && ed && trainerOf(s) && s.r > trainerOf(s).r ? '<p class="crit">Ранг выше, чем у тренера: покемон может не слушаться.</p>' : ""}
  <div class="card"><div class="vit">${vital(s, "hp", "Здоровье", s.hp, mh, hpBar(s))}${vital(s, "wl", "Воля", s.wl, mw, wlBar(s))}</div>
    <div class="row small" style="margin-top:8px"><span class="dim">Потратить волю:</span>
    <button class="sm" data-act="will" data-v="pain" title="Игнорировать 1 штраф за боль до конца боя (не больше 3)" ${ed && p && s.pi < 3 ? "" : "disabled"}>Терпеть боль${s.pi ? ` ×${s.pi}` : ""}</button>
    <button class="sm" data-act="will" data-v="chance" title="До конца раунда перебрасывать 1 неудачный куб в каждом броске действия" ${ed && !s.wu ? "" : "disabled"}>Рискнуть${s.wu === 1 ? " ✓" : ""}</button>
    <button class="sm ${ui.fate ? "pri" : ""}" data-act="fate" aria-pressed="${ui.fate}" title="Следующий бросок получит 1 автоматический успех. Не для урона и кубов шанса, не вместе с «Рискнуть»" ${ed && s.wu !== 1 && s.wl > 0 ? "" : "disabled"}>Подтолкнуть судьбу</button></div></div>
  ${s.hp === 0 ? '<p class="bad res">Без сознания</p>' : p ? `<p class="bad">Штраф за боль: −${p} успеха к броскам, кроме Живучести и Воли</p>`.replace("−1 успеха", "−1 успех") : ""}${cf ? `<p class="bad">Смятение: −${cf} к успехам действий, при провале 1 урон</p>` : ""}
  <div class="card"><h3>Состояния</h3><div class="chips">${Object.entries(R.STATUSES).map(([k, [ru, en, tip]]) => `<button class="chip ${s.c.includes(k) ? "on" : ""}" aria-pressed="${s.c.includes(k)}" title="${esc(en + ". " + tip)}" data-act="status" data-v="${k}" ${dis}>${ru}</button>`).join("")}</div>
    ${s.c.map((c) => `<p class="small" style="margin:6px 0 0"><b>${R.STATUSES[c][0]}.</b> ${R.STATUSES[c][2]}</p>`).join("")}
    ${dot ? `<button class="sm" style="margin-top:6px" data-act="dot" ${dis}>Нанести урон от состояний: ${dot}</button>` : ""}</div>
  <div class="row" style="margin-bottom:8px">${Object.entries(subs).map(([k, v]) => `<button data-act="sub" data-v="${k}" class="${ui.sub === k ? "pri" : ""}">${v}</button>`).join("")}</div>`;
  return head + { main: mainTab, moves: movesTab, info: infoTab }[ui.sub](s, sp) + (ui.sub === "main" ? tray(s) : "");
}
function vital(s, k, label, v, m, bar) {
  const dis = canEdit(s) ? "" : "disabled";
  return `<div><h3>${label}</h3><div class="row"><button data-act="vit" data-k="${k}" data-v="-1" aria-label="${label} минус 1" ${dis}>−</button>
    <input type="number" data-f="${k}" value="${v}" min="0" max="${m}" aria-label="${label}" ${dis}><span class="big">/ ${m}</span><button data-act="vit" data-k="${k}" data-v="1" aria-label="${label} плюс 1" ${dis}>+</button></div>${bar}</div>`;
}
const pick = (id, label, title) => `<button class="pick ${ui.pick.includes(id) ? "on" : ""}" data-act="pick" data-v="${id}" title="${esc(title)}">${esc(label)}</button>`;

function mainTab(s, sp) {
  const attrs = Object.entries(R.ATTRS).map(([k, l]) => (s.k === "t" && k === "spe" ? "" : `<div class="stat">${pick(k, l, R.ATTR_EN[k])}${dots(s, "a." + k, s.a[k], R.attrBase(sp, k), R.attrLimit(sp, k, s.r), l, sp ? R.attrBase(sp, k) : 0)}</div>`)).join("") + `<div class="stat">${pick("will", "Воля", "Will")}<b class="n">${R.maxWill(s)}</b></div>`;
  const soc = Object.entries(R.SOCIAL).map(([k, l]) => `<div class="stat">${pick(k, l, R.ATTR_EN[k])}${dots(s, "s." + k, s.s[k], 1, 5, l)}</div>`).join("");
  const groups = Object.groupBy(R.SKILLS.filter((x) => x.k.includes(s.k)), (x) => x.g);
  const skills = Object.entries(groups).map(([g, list]) => `<div class="card"><h3>${g}</h3>${list.map((x) => `<div class="stat">${pick(x.id, x.ru, x.en)}${dots(s, "sk." + x.id, s.sk[x.id], 0, 5, x.ru)}</div>`).join("")}</div>`).join("");
  const open = canEdit(s) && unlocked.has(s.id);
  const extra = s.x.map(([n, v], i) => `<div class="stat">${pick("x" + i, n || "—", n)}${dots(s, `x.${i}.1`, v, 0, 5, n)}${open ? `<button class="sm ghost" data-act="delX" data-v="${i}" aria-label="Удалить навык">✕</button>` : ""}</div>`).join("");
  const quick = [["Инициатива", R.initiative(s), "init", "1d6 +"], ["Уклонение", R.evasionPool(s), "evade", ""]];
  if (s.k === "p") quick.push(["Столкновение (физ.)", R.clashPool(s, false), "clash", ""], ["Столкновение (спец.)", R.clashPool(s, true), "clashS", ""]);
  const dis = canEdit(s) ? "" : "disabled", pt = R.points(s, sp);
  const spent = ([a, b], l) => `<span class="${a > b ? "bad" : a < b ? "crit" : ""}">${l} ${a}/${b}</span>`;
  return `<div class="card"><div class="row">${quick.map(([l, v, a, pre]) => `<button data-act="${a}" ${dis}>${l}: <b>${pre} ${v}</b></button>`).join("")}</div>
    <div class="row small" style="margin-top:7px"><span>Защита <b>${R.defense(s)}</b></span><span>Спец. защита <b>${R.spDefense(s)}</b></span><span class="grow"></span>
    ${actionsBar(s)}</div></div>
  <div class="card row small">${canEdit(s) ? `<button data-act="lock" aria-pressed="${!open}" title="${open ? "Закрыть атрибуты и навыки от случайных изменений" : "Разрешить менять атрибуты и навыки"}">${open ? "🔓 Можно менять" : "🔒 Закрыто"}</button>` : ""}<span class="dim">Очки ранга${s.k === "t" ? " и возраста" : ""}:</span>${spent(pt.attrs, "атрибуты")}${spent(pt.social, "социальные")}${spent(pt.skills, "навыки")}<span class="${pt.over ? "bad" : ""}">предел навыка ${pt.limit}</span></div>
  <div class="cols"><div class="card"><h3>Атрибуты</h3>${attrs}${sp ? '<p class="small dim legend"><i></i> база формы, пустые точки — до её предела</p>' : ""}</div><div class="card"><h3>Социальные атрибуты</h3>${soc}</div>${skills}
    <div class="card"><h3>Дополнительные навыки</h3>${extra}${open ? '<button class="sm" data-act="addX">+ Навык</button>' : ""}</div>
    <div class="card"><h3>Временные изменения</h3>${Object.entries(R.STAGES).map(([k, l]) => `<div class="stat"><label>${l}</label>${num(s, "st." + k, s.st[k], -5, 5, l)}</div>`).join("")}<button class="sm" data-act="resetSt" ${dis}>Сбросить</button></div></div>`;
}
/** Счётчик действий: один и тот же на вкладках «Характеристики» и «Движения». */
function actionsBar(s) {
  const dis = canEdit(s) ? "" : "disabled", full = s.ac >= R.MAX_ACTIONS;
  return `<span>Действий: <b>${s.ac}</b></span><button class="sm" data-act="ac" aria-label="Действий плюс 1" ${full ? "disabled" : dis}>+1</button><button class="sm" data-act="round" ${dis}>Новый раунд</button>`;
}
const trainerOf = (s) => (s.tr && find(s.tr)) || null;
const isSkill = (id) => id[0] === "x" || R.SKILLS.some((x) => x.id === id);
const pickDice = (s) => ui.pick.map((i) => traitValue(s, i)).filter(Boolean).reduce((a, b) => a + b[1], 0) + (ui.pick.some(isSkill) ? R.skillBonus(s) : 0) + ui.mod;
function traitValue(s, id) {
  if (id === "will") return ["Воля", R.maxWill(s)];
  if (id in R.ATTRS || id in R.SOCIAL) return [R.ATTRS[id] || R.SOCIAL[id], R.attr(s, id)];
  if (id[0] === "x" && s.x[id.slice(1)]) return s.x[id.slice(1)];
  const k = R.SKILLS.find((x) => x.id === id);
  return k ? [k.ru, s.sk[id]] : null;
}
function rollOpts() {
  return `<label>Мод. кубов <input type="number" data-u="mod" value="${ui.mod}" min="-20" max="20"></label><label>Нужно успехов <input type="number" data-u="need" value="${ui.need}" min="1" max="20"></label>
    ${state.me.gm && inOBR ? `<label><input type="checkbox" data-u="secret" ${ui.secret ? "checked" : ""}> Тайно</label>` : ""}`;
}
function tray(s) {
  const t = ui.pick.map((i) => traitValue(s, i)).filter(Boolean);
  if (!t.length) return `<div class="tray small dim">Нажмите на названия атрибута и навыка, чтобы собрать бросок.</div>`;
  const d = Math.max(0, pickDice(s));
  return `<div class="tray"><div class="row small">${rollOpts()}</div><div class="row" style="margin-top:6px"><button class="pri" data-act="rollPick" ${canEdit(s) ? "" : "disabled"}>Бросить ${d}d6</button><span>${esc(t.map((x) => x.join(" ")).join(" + "))}${R.skillBonus(s) && ui.pick.some(isSkill) ? " + ранг 2" : ""}</span><button class="sm ghost" data-act="clearPick">Сбросить</button></div></div>`;
}

const visibleTargets = (s) => [...state.sheets.values()].filter((x) => canSee(x) && x.id !== s.id);
function movesTab(s, sp) {
  const ed = canEdit(s), dis = ed ? "" : "disabled", tgt = targetInfo();
  const row = (raw, i) => {
    const m = moveOf(raw), acc = R.accuracyPool(s, m), dmgOk = R.isDamaging(m);
    const dmg = dmgOk ? R.damagePool(s, sp?.t || [], m, tgt, { crit: ui.crit, mod: ui.mod }) : null;
    const pen = R.accuracyPenalty(s, m), set = R.setDamage(m), ch = chanceOf(m);
    return `<div class="move"><div class="row"><b>${esc(moveName(m))}</b>${typeTag(m.t)}<span class="small dim">${CAT[m.c] || esc(m.c)}${dmgOk ? ` · сила ${esc(m.p ?? 0)}` : ""}</span><span class="grow"></span>
      ${ed && !isNaN(i) ? `<button class="sm ghost" data-act="delMove" data-v="${i}" aria-label="Удалить ${esc(m.n)}">✕</button>` : ""}</div>
      <p class="small">${esc(m.e)}</p>${m.er ? `<p class="small ru">${esc(m.er)}</p>` : ""}<p class="small dim">Точность: ${esc([m.a1, m.a2].filter(Boolean).join(" + ") || "—")}${pen ? `, −${pen} усп.` : ""}${acc.known ? "" : " (посчитайте вручную, добавьте через модификатор)"}${dmgOk ? ` · Урон: ${esc(m.d || "—")} + ${esc(m.p ?? 0)}${dmg.known ? "" : " (часть задайте модификатором)"}` : ""}</p>
      <div class="row"><button data-act="acc" data-v="${esc(i)}" ${dis}>Точность ${Math.max(0, acc.dice + ui.mod)}d6</button>
      ${dmgOk ? `<button class="pri" data-act="dmg" data-v="${esc(i)}" ${dis}>Урон ${set ?? dmg.dice + "d6"}${effText(dmg.eff, tgt)}</button>` : ""}
      ${ch ? `<button data-act="chance" data-v="${i}" data-n="${ch}" ${dis}>Шанс ${ch}d6</button>` : ""}</div></div>`;
  };
  const rows = s.mv.map(row).join("");
  const man = MANEUVERS.filter((n) => (s.k === "p" ? n !== "Struggle Throw" : n !== "Struggle (Special)"));
  return `<div class="card"><div class="fields"><label>Цель<select data-u="target">${opts([["", "Не выбрана"], ...visibleTargets(s).map((x) => [x.id, x.n])], ui.target)}</select></label>
    <label>Мод. кубов<input type="number" data-u="mod" value="${ui.mod}" min="-20" max="20"></label></div>
    <div class="row small" style="margin-top:7px"><label><input type="checkbox" data-u="crit" ${ui.crit ? "checked" : ""}> Крит (+${R.CRIT_DICE} к урону)</label>
    ${state.me.gm && inOBR ? `<label><input type="checkbox" data-u="secret" ${ui.secret ? "checked" : ""}> Тайно</label>` : ""}<span class="grow"></span>
    ${actionsBar(s)}</div>
    <p class="small dim" style="margin:6px 0 0">${s.ac >= R.MAX_ACTIONS ? "Действия в этом раунде кончились." : `Следующее действие: нужно успехов ${s.ac + 1}`}</p></div>
  <div class="card">${rows || '<p class="empty">Движений нет.</p>'}${s.k === "p" && s.mv.length > R.maxMoves(s) ? `<p class="bad small">Движений больше предела (Интуиция + 3 = ${R.maxMoves(s)}).</p>` : ""}</div>
  <details class="card" ${ui.man ? "open" : ""}><summary data-act="man">Манёвры</summary>${ui.man ? man.map((n) => row(n, n)).join("") : ""}</details>
  ${ed ? `<div class="row"><button class="pri" data-act="addMove">+ Движение</button><button data-act="customMove">+ Своё движение</button></div>` : ""}`;
}
const MANEUVERS = ["Struggle (Physical)", "Struggle (Special)", "Struggle Throw", "Grapple", "Ambush", "Cover An Ally", "Help Another", "Run Away", "Stabilize An Ally"];
const moveAt = (s, v) => moveOf(isNaN(v) ? v : s.mv[v]);
const effText = (e, t) => (!t ? "" : e === null ? " · нет эффекта" : e ? ` · ${sign(e)} к урону` : "");
function chanceOf(m) { const x = /Roll (\d+) Chance Di/i.exec(m.e || ""); return x ? Number(x[1]) : 0; }
function targetInfo() {
  const t = ui.target && state.sheets.get(ui.target);
  return t ? { def: R.defense(t), spd: R.spDefense(t), types: speciesOf(t)?.t || [], id: t.id, n: t.n } : null;
}

function infoTab(s, sp) {
  const ed = canEdit(s), dis = ed ? "" : "disabled", boxed = state.box.has(s.id);
  const trainers = [...state.sheets.values(), ...state.box.values()].filter((x) => x.k === "t" && (canSee(x) || boxed));
  const own = new Map([[s.o, s.on || "—"], [state.me.id, state.me.name], ...players.map((p) => [p.id, p.name])]);
  const abil = s.k === "p" ? `<p style="margin-bottom:0"><b>${esc(abilityName(s.ab))}</b></p><p class="small">${esc(db.abilities[s.ab] || "")}</p><p class="small ru">${esc(db.abilities_ru[s.ab]?.[1] || "")}</p>` : "";
  return `<div class="card"><div class="fields">
    ${s.k === "p" ? `<label>Вид<select data-act-change="species" ${dis}>${sp ? "" : `<option selected>${esc(s.sp)}</option>`}${opts(db.pokedex.map((p) => [p.n, p.n]), s.sp)}</select></label>
      <label>Способность<select data-f="ab" ${dis}>${opts([...new Set([s.ab, ...(sp?.ab || [])])].map((a) => [a, abilityName(a)]), s.ab)}</select></label>
      <label>Тренер<select data-f="tr" ${dis}>${opts([["", "Без тренера"], ...trainers.map((t) => [t.id, t.n])], s.tr)}</select></label>
      ${field(s, "Предмет", "it", s.it)}${field(s, "Счастье (0–5)", "hap", s.hap, 'type="number" min="0" max="5"')}${field(s, "Верность (0–5)", "loy", s.loy, 'type="number" min="0" max="5"')}${field(s, "Очки тренировки", "tp", s.tp, 'type="number" min="0"')}`
    : `${field(s, "Концепт", "cn", s.cn)}${field(s, "Возраст", "ag", s.ag)}<label>Возрастная группа<select data-f="ge" ${dis}>${opts(R.AGES.map((a, i) => [i, a[0]]), s.ge)}</select></label>${field(s, "Деньги", "mo", s.mo, 'type="number" min="0"')}${field(s, "Значки", "bg", s.bg)}`}
    <label>Характер<select data-f="na" ${dis}>${opts([["", "—"], ...Object.entries(db.natures).map(([n, c]) => [n, `${n} (уверенность ${c})`])], s.na)}</select></label>
    <label>HP считать от<select data-f="hi" ${dis}>${opts([[0, "Живучести"], [1, "Интуиции"]], s.hi)}</select></label>
    ${field(s, "Бонус к макс. HP", "hb", s.hb, 'type="number" min="-20" max="50"')}${field(s, "Бонус к макс. воле", "wb", s.wb, 'type="number" min="-20" max="50"')}
    ${field(s, "Ссылка на картинку", "img", s.img, 'placeholder="https://…"')}
    ${state.me.gm && !boxed ? `<label>Владелец<select data-f="o" ${dis}>${opts([...own], s.o)}</select></label>` : ""}</div>${abil}</div>
  ${s.k === "t" ? `<div class="card"><h3>Рюкзак</h3><textarea data-f="inv" maxlength="800" aria-label="Рюкзак" ${dis}>${esc(s.inv)}</textarea></div>` : ""}
  <div class="card"><h3>Заметки</h3><textarea data-f="nt" maxlength="1200" aria-label="Заметки" ${dis}>${esc(s.nt)}</textarea></div>
  <div class="row"><button data-act="refill" ${dis}>Полное восстановление</button><button data-act="export">Экспорт</button>
    ${ed ? `${state.me.gm && !boxed ? `<button data-act="hide">${s.h ? "Показать игрокам" : "Скрыть от игроков"}</button>` : ""}<button data-act="${boxed ? "unbox" : "box"}">${boxed ? "Вернуть в комнату" : "В личный бокс"}</button>
    <button data-act="copy">Копия</button><button data-act="del">Удалить</button>` : ""}</div>`;
}

function fightView() {
  const all = [...state.sheets.values()].filter(canSee);
  const inF = all.filter((s) => s.init !== null).sort((a, b) => b.init - a.init || R.initiative(b) - R.initiative(a));
  const out = all.filter((s) => s.init === null && canEdit(s));
  return `<div class="row card"><b>Порядок ходов</b><span class="grow"></span>${state.me.gm ? '<button data-act="roundAll">Новый раунд</button><button data-act="endFight">Закончить бой</button>' : ""}</div>
    ${inF.map((s) => `<div class="card"><div class="row"><b class="big">${s.init}</b><div class="grow"><button class="ghost" data-act="open" data-id="${s.id}"><b>${esc(s.n)}</b></button>
      <span class="small dim">HP ${s.hp}/${hpMax(s)} · действий ${s.ac}${s.ev ? " · уклонялся" : ""}${s.cl ? " · сталкивался" : ""}</span>${hpBar(s)}<div class="small crit">${s.c.map((c) => R.STATUSES[c][0]).join(", ")}</div></div>
      ${canEdit(s) ? `<button class="sm" data-act="vit" data-k="hp" data-v="-1" data-id="${s.id}" aria-label="Минус 1 HP">−1</button><button class="sm" data-act="vit" data-k="hp" data-v="1" data-id="${s.id}" aria-label="Плюс 1 HP">+1</button><button class="sm ghost" data-act="leave" data-id="${s.id}" aria-label="Убрать из боя">✕</button>` : ""}</div></div>`).join("") || '<p class="empty">Никто не бросил инициативу.</p>'}
    ${out.length ? `<h3>Добавить в бой</h3><div class="chips">${out.map((s) => `<button data-act="init" data-id="${s.id}">${esc(s.n)}: 1d6 + ${R.initiative(s)}</button>`).join("")}</div>` : ""}`;
}
function diceView() {
  return `<div class="card"><h3>Свободный бросок</h3><div class="row"><label>Кубов <input type="number" data-u="free" value="${ui.free}" min="1" max="60"></label>${rollOpts()}</div>
    <p class="small dim">Успех — 4, 5 или 6.</p><button class="pri" data-act="rollFree">Бросить ${Math.max(0, ui.free + ui.mod)}d6</button></div>
    <div class="card"><h3>Кубы шанса</h3><div class="row"><input type="number" data-u="chance" value="${ui.chance}" min="1" max="20" aria-label="Кубов шанса"><button data-act="rollChance">Бросить</button><span class="small dim">Срабатывает, если выпала хотя бы одна 6.</span></div></div>${logList(5)}`;
}
function reactions(e) {
  const t = e.hit && state.sheets.get(e.tgt);
  if (!t || !canEdit(t)) return "";
  const b = (act, l, d) => `<button data-act="${act}" data-id="${t.id}" data-v="${e.id}">${l} ${Math.max(0, d + ui.mod)}d6</button>`;
  return `<div class="row"><span class="small">${esc(t.n)}, нужно ${e.hit}:</span>${e.ev ? b("evade", "Уклониться", R.evasionPool(t)) : ""}${e.cl && t.k === "p" ? b("clash", "Столкнуться физ.", R.clashPool(t, false)) + b("clashS", "спец.", R.clashPool(t, true)) : ""}</div>`;
}
const logList = (n) => state.log.slice(0, n).map((e) => entryView(e)).join("");
function entryView(e, close) {
    const t = e.dmg && state.sheets.get(e.tgt);
    return `<div class="card"><div class="row small dim"><span>${esc(e.who || e.by)}${e.who && e.by !== e.who ? ` (${esc(e.by)})` : ""}</span><span class="grow"></span>${e.secret ? "тайно · " : ""}${new Date(e.at).toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit" })}${close ? '<button class="sm ghost" data-act="closeLast" aria-label="Закрыть результат">✕</button>' : ""}</div>
    <b>${esc(e.title)}</b><div class="dice">${e.dice.map((d) => `<span class="d ${(e.chance ? d === 6 : d >= 4) ? "s" : ""}">${d}</span>`).join("")}</div>
    <div class="res ${e.tone}">${esc(e.res)}</div>${e.info ? `<div class="small dim">${esc(e.info)}</div>` : ""}
    ${reactions(e)}${t && canEdit(t) ? `<button data-act="apply" data-v="${e.id}" ${state.applied.has(e.id) ? "disabled" : ""}>${state.applied.has(e.id) ? "Урон нанесён" : `Нанести ${e.dmg} урона: ${esc(t.n)}`}</button>` : ""}</div>`;
}
const logView = () => `<div class="row" style="margin-bottom:8px"><span class="grow dim small">Последние 80 бросков, хранятся в этом браузере</span><button class="sm" data-act="clearLog">Очистить</button></div>${logList(80) || '<p class="empty">Бросков ещё не было.</p>'}`;

// ---------- Броски ----------
/**
 * Бросок пула. action — бросок действия (смятение, «Рискнуть»), fate — можно потратить волю на автоуспех.
 * Штраф за боль действует и на урон, но не на Живучесть и Волю (с. 66).
 */
async function roll(s, title, dice, { need = 1, minus = 0, pain = true, action = true, info = "", crit = null } = {}) {
  const d = R.rollDice(dice), notes = [info];
  if (s && action && s.wu === 1) {
    const i = d.findIndex((x) => x < 4);
    if (i >= 0) { const was = d[i]; d[i] = R.rollDice(1)[0]; notes.push(`переброс ${was}→${d[i]}`); }
  }
  let fate = 0;
  if (s && action && ui.fate) {
    ui.fate = false;
    if (s.wl > 0 && s.wu !== 1) { fate = 1; notes.push("судьба +1"); await edit(null, (x) => { x.wl--; x.wu = 2; }, s.id); }
  }
  const pn = s && pain ? R.pain(s, hpMax(s)) : 0, cf = s && action ? R.confusion(s) : 0;
  if (pn) notes.push(`боль −${pn}`);
  if (cf) notes.push(`смятение −${cf}`);
  if (minus) notes.push(`низкая точность −${minus}`);
  const net = Math.max(0, R.successes(d) - pn - cf - minus) + fate, ok = net >= need, isCrit = crit !== null && ok && net >= need + crit;
  if (cf && !ok) notes.push("провал в смятении: 1 урон себе");
  const verdict = isCrit ? "критическое попадание!" : ok ? "успех" : need - net >= 3 ? "критический провал" : "провал";
  return { ok, net, isCrit, entry: { who: s?.n || "", title: `${title} (${d.length}d6)`, dice: d, info: notes.filter(Boolean).join(" · "), res: need ? `Успехов: ${net}${need > 1 ? ` из ${need}` : ""} — ${verdict}` : `Успехов: ${net}`, tone: isCrit ? "crit" : ok ? "ok" : "bad", secret: secret(s) } };
}
// Броски скрытых чарников всегда тайные, чтобы не выдать их игрокам.
const secret = (s) => (ui.secret && state.me.gm) || (s?.h ? true : false);

/** Записывает бросок в журнал и показывает его внизу, не переключая вкладку. */
const show = async (entry) => { ui.last = await post(entry); };

// ---------- Действия ----------
const cur = (el) => structuredClone(find(el?.dataset?.id || ui.sheet));
async function edit(el, fn, id) { const s = id ? structuredClone(find(id)) : cur(el); if (!s || !canEdit(s)) return; fn(s); calmPain(s); await save(s); }

// «Терпеть боль» в бою действует до его конца, вне боя — пока HP не поднимется выше половины.
function calmPain(s) { if (s.pi && s.init === null && !R.pain({ ...s, pi: 0 }, hpMax(s))) s.pi = 0; }

const acts = {
  tab: (el) => { ui.tab = el.dataset.v; },
  sub: (el) => { ui.sub = el.dataset.v; },
  back: () => { ui.sheet = null; },
  async wide() { ui.wide = !ui.wide; await OBR.action.setWidth(ui.wide ? 900 : 480); },
  async open(el) {
    if (ui.token && state.box.has(el.dataset.id)) throw new Error("Сначала верните чарник из бокса в комнату.");
    if (ui.token) { await linkTokens([ui.token.id], el.dataset.id); ui.token = null; }
    ui.sheet = el.dataset.id; ui.tab = "sheets"; ui.pick = []; ui.fate = false;
  },
  cancelLink: () => { ui.token = null; },
  async linkSel() {
    const sel = await OBR.player.getSelection();
    if (!sel?.length) throw new Error("Сначала выделите токен на карте.");
    await linkTokens(sel, ui.sheet);
  },
  async newT() { const s = newTrainer(state.me); await save(s); setLock(s.id, true); ui.sheet = s.id; ui.sub = "main"; },
  newP: () => speciesDialog(),
  vit: (el) => edit(el, (s) => { const k = el.dataset.k, m = k === "hp" ? hpMax(s) : R.maxWill(s); s[k] = Math.min(m, Math.max(0, s[k] + Number(el.dataset.v))); }),
  status: (el) => edit(null, (s) => { const v = el.dataset.v; if (v === "burn3" || v === "toxic") s.dt = 0; s.c = s.c.includes(v) ? s.c.filter((x) => x !== v) : [...s.c, v]; }),
  refill: () => edit(null, (s) => { refill(s, speciesOf(s)); s.c = []; s.pi = 0; s.dt = 0; }),
  resetSt: () => edit(null, (s) => { for (const k in s.st) s.st[k] = 0; }),
  ac: () => edit(null, (s) => { s.ac = Math.min(R.MAX_ACTIONS, s.ac + 1); }),
  lock: () => setLock(ui.sheet, !unlocked.has(ui.sheet)),
  closeLast: () => { ui.last = ""; },
  dots: (el) => edit(null, (s) => {
    if (!unlocked.has(s.id)) return;
    const mh = hpMax(s), mw = R.maxWill(s), keys = el.dataset.f.split("."), last = keys.pop(), o = keys.reduce((x, k) => x[k], s), v = Number(el.dataset.v);
    o[last] = Math.max(Number(el.dataset.lo), o[last] === v ? v - 1 : v);
    keepVitals(s, mh, mw);
  }),
  round: () => edit(null, newRound),
  hide: () => edit(null, (s) => { s.h = s.h ? 0 : 1; }),
  addX: async () => { const n = await ask("Название навыка"); if (n) await edit(null, (s) => s.x.push([n, 1])); },
  delX: (el) => edit(null, (s) => { s.x.splice(el.dataset.v, 1); ui.pick = []; }),
  pick: (el) => { const v = el.dataset.v; ui.pick = ui.pick.includes(v) ? ui.pick.filter((x) => x !== v) : [...ui.pick, v].slice(-3); },
  clearPick: () => { ui.pick = []; },
  async rollPick() {
    const s = cur(), t = ui.pick.map((i) => traitValue(s, i)).filter(Boolean);
    await show((await roll(s, t.map((x) => x[0]).join(" + "), pickDice(s), { need: ui.need, pain: !ui.pick.some((x) => x === "vit" || x === "will"), info: ui.mod ? `мод. ${sign(ui.mod)}` : "" })).entry);
  },
  async rollFree() { await show({ ...(await roll(null, "Свободный бросок", ui.free + ui.mod, { need: ui.need })).entry, secret: ui.secret && state.me.gm }); },
  rollChance: () => rollChance(null, "Кубы шанса", ui.chance),
  chance: (el) => { const s = cur(); return rollChance(s, `${moveName(moveAt(s, el.dataset.v))}: шанс`, Number(el.dataset.n)); },
  async init(el) {
    const s = cur(el), d = R.rollDice(1), v = d[0] + R.initiative(s);
    await edit(el, (x) => { if (x.init === null) x.pi = 0; x.init = v; newRound(x); });
    await show({ who: s.n, title: "Инициатива", dice: d, res: `Итого: ${v}`, info: `1d6 + ${R.initiative(s)}`, secret: secret(s) });
  },
  leave: (el) => edit(el, (s) => { s.init = null; }),
  evade: (el) => react(el, "Уклонение", "ev", (s) => R.evasionPool(s)),
  clash: (el) => react(el, "Столкновение (физ.)", "cl", (s) => R.clashPool(s, false)),
  clashS: (el) => react(el, "Столкновение (спец.)", "cl", (s) => R.clashPool(s, true)),
  man: () => { ui.man = !ui.man; },
  fate: () => { ui.fate = !ui.fate; },
  will: (el) => edit(null, (s) => { if (s.wl < 1) throw new Error("Очков воли не осталось."); s.wl--; if (el.dataset.v === "pain") s.pi++; else s.wu = 1; }),
  async dot(el) {
    const s = cur(el), d = R.statusDamage(s);
    await edit(el, (x) => { x.hp = Math.max(0, x.hp - d); x.dt++; });
    await show({ who: s.n, title: "Урон от состояний", dice: [], res: `${d} урона`, info: s.c.map((c) => R.STATUSES[c][0]).join(", "), tone: "bad", secret: secret(s) });
  },
  async acc(el) {
    const s = cur(), m = moveAt(s, el.dataset.v), a = R.accuracyPool(s, m), tgt = targetInfo();
    if (s.ac >= R.MAX_ACTIONS) throw new Error("В этом раунде уже потрачены все 5 действий. Начните новый раунд.");
    const r = await roll(s, `${moveName(m)}: точность`, a.dice + ui.mod, { need: s.ac + 1, minus: R.accuracyPenalty(s, m), crit: R.isDamaging(m) ? R.critNeed(m) : null, pain: !/Will|Vitality/.test(a.label), info: [a.label, tgt && `цель: ${tgt.n}`].filter(Boolean).join(" · ") });
    ui.crit = r.isCrit;
    await edit(null, (x) => { x.ac++; }, s.id);
    const hid = tgt && state.sheets.get(tgt.id)?.h;
    await show({ ...r.entry, tgt: tgt?.id || "", hit: tgt && r.ok ? r.net : 0, ev: R.canEvade(m), cl: R.canClash(m), secret: r.entry.secret || !!hid });
  },
  async dmg(el) {
    const s = cur(), m = moveAt(s, el.dataset.v), tgt = targetInfo(), set = R.setDamage(m);
    const p = R.damagePool(s, speciesOf(s)?.t || [], m, tgt, { crit: ui.crit, mod: ui.mod });
    // Скрытую цель и её защиту игрокам не показываем.
    const hid = tgt && state.sheets.get(tgt.id)?.h, effNote = p.eff === null ? "нет эффекта" : p.eff ? `эффективность ${sign(p.eff)}` : "";
    let total, entry, info;
    if (set !== null) {
      const immune = p.eff === null && !/Typeless/.test(m.e);
      total = immune ? 0 : set; info = ["фиксированный урон", immune && effNote];
      entry = { who: s.n, title: `${moveName(m)}: урон`, dice: [], secret: secret(s) };
    } else {
      const r = await roll(s, `${moveName(m)}: урон`, p.dice, { need: 0, action: false });
      total = R.finalDamage(r.net, tgt ? p.eff : 0); entry = r.entry;
      info = [p.parts.map(([l, v]) => `${l} ${v}`).join(", "), r.entry.info, effNote, m.x?.Recoil && total && `отдача: бросьте ${total}d6 урона по себе`];
    }
    await show({ ...entry, info: info.filter(Boolean).join(" · "), res: tgt ? `Урон по «${tgt.n}»: ${total}` : `Урон: ${total} (без защиты и типа цели)`, tone: ui.crit ? "crit" : "", tgt: tgt?.id || "", dmg: tgt ? total : 0, secret: entry.secret || !!hid });
    ui.crit = false;
  },
  async apply(el) {
    const e = state.log.find((x) => x.id === el.dataset.v), t = e && state.sheets.get(e.tgt);
    if (!t || !canEdit(t) || state.applied.has(e.id)) return;
    const s = structuredClone(t); s.hp = Math.max(0, s.hp - e.dmg);
    await save(s); await markApplied(e.id);
  },
  async roundAll() { await saveMany([...state.sheets.values()].filter((s) => s.init !== null).map((s) => { const c = structuredClone(s); newRound(c); return c; })); },
  async endFight() { await saveMany([...state.sheets.values()].filter((s) => s.init !== null).map((s) => { const c = structuredClone(s); newRound(c); c.init = null; c.pi = 0; return c; })); },
  clearLog: () => clearLog(),
  addMove: () => moveDialog(),
  customMove: () => customMoveDialog(),
  delMove: (el) => edit(null, (s) => { s.mv.splice(el.dataset.v, 1); }),
  async box() { await toBox(find(ui.sheet)); },
  async unbox() { await fromBox(find(ui.sheet)); },
  async copy() { const s = cur(); s.id = uid(); s.n = (s.n + " (копия)").slice(0, 60); s.init = null; await save(s); ui.sheet = s.id; },
  async del() { const s = find(ui.sheet); if (await confirmDlg(`Удалить чарник «${s.n}»? Вернуть его можно будет только из экспорта.`)) { await remove(s.id); ui.sheet = null; } },
  export: () => { const s = find(ui.sheet); download(s.n, [s]); },
  exportAll: () => download("pokerole", [...state.sheets.values(), ...state.box.values()].filter((s) => state.box.has(s.id) || canEdit(s))),
  import: () => importFile(),
};
function newRound(s) { s.ac = 0; s.ev = 0; s.cl = 0; s.wu = 0; }
/** Уклонение и столкновение: нужно не меньше успехов, чем в точности атаки; номер действия не влияет (с. 74). */
async function react(el, title, flag, pool) {
  const s = cur(el), atk = state.log.find((e) => (el.dataset.v ? e.id === el.dataset.v : e.hit && e.tgt === s.id));
  if (s.ac >= R.MAX_ACTIONS) throw new Error("В этом раунде уже потрачены все 5 действий.");
  const notes = [atk ? `против: ${atk.who}, ${atk.title}` : "сравните с точностью атаки", s[flag] && "уже было в этом раунде", flag === "cl" && "при успехе оба получают 1 урон с учётом типов"];
  const r = await roll(s, title, pool(s) + ui.mod, { need: atk?.hit || 0, info: notes.filter(Boolean).join(" · ") });
  await edit(null, (x) => { x[flag] = 1; x.ac++; }, s.id);
  await show({ ...r.entry, tone: atk ? r.entry.tone : "" });
}
async function rollChance(s, title, n) {
  const d = R.rollDice(n), ok = R.chanceHit(d);
  await show({ who: s?.n || "", title: `${title} (${d.length}d6)`, dice: d, chance: 1, res: ok ? "Эффект сработал" : "Не сработал", tone: ok ? "ok" : "bad", secret: secret(s) });
}
async function linkTokens(tokenIds, sheet) {
  await OBR.scene.items.updateItems(tokenIds, (items) => items.forEach((i) => { i.metadata[LINK] = sheet; }));
}

// ---------- Диалоги ----------
const dlg = $("#dlg");
function openDlg(html) { dlg.innerHTML = html; dlg.showModal(); return new Promise((r) => dlg.addEventListener("close", () => r(dlg.returnValue), { once: true })); }
async function ask(label) {
  dlg.returnValue = "";
  const v = await openDlg(`<form method="dialog"><label>${esc(label)}<input id="askv" maxlength="30" style="width:100%"></label><div class="row" style="margin-top:10px"><button class="pri" value="ok">Добавить</button><button value="">Отмена</button></div></form>`);
  return v === "ok" ? $("#askv").value.trim() : "";
}
async function confirmDlg(text) { dlg.returnValue = ""; return (await openDlg(`<form method="dialog"><p>${esc(text)}</p><div class="row"><button class="pri" value="ok">Удалить</button><button value="">Отмена</button></div></form>`)) === "ok"; }
const low = (x) => x.trim().toLowerCase().replaceAll("ё", "е");
function searchDlg(title, controls, results, hint = "Поиск по названию") {
  openDlg(`<div class="row"><h2 class="grow">${title}</h2><button data-close>Закрыть</button></div><div class="row" style="margin-top:8px"><input id="q" class="grow" type="search" placeholder="${hint}" aria-label="Поиск">${controls}</div><div id="results"></div>`);
  const draw = () => { $("#results").innerHTML = results(low($("#q").value)) || '<p class="empty">Ничего не найдено.</p>'; };
  dlg.oninput = draw; draw(); $("#q").focus();
}
function speciesDialog() {
  searchDlg("Новый покемон", `<select id="ft" aria-label="Тип"><option value="">Все типы</option>${opts(R.TYPES.map((t) => [t, t]))}</select>`, (q) => {
    const t = $("#ft").value;
    return db.pokedex.filter((p) => p.n.toLowerCase().includes(q) && (!t || p.t.includes(t))).slice(0, 60)
      .map((p) => `<button data-pick="${esc(p.n)}"><img src="${esc(sprite({ k: "p", sp: p.n }))}" alt="" loading="lazy"><span class="grow">${esc(p.n)}<br><span class="small dim">HP ${p.hp} · ${Object.values(R.ATTRS).map((l, i) => `${l} ${p.a[i]}/${p.m[i]}`).join(" · ")}</span></span>${p.t.map(typeTag).join("")}</button>`).join("");
  }, "Вид или форма (англ.)");
  dlg.onpick = async (name) => { const tr = [...state.sheets.values()].filter((x) => x.k === "t" && x.o === state.me.id), own = tr.length === 1 ? tr[0] : null, s = newPokemon(db.species.get(name), state.me, own?.r); if (own) s.tr = own.id; await save(s); setLock(s.id, true); dlg.close(); ui.sheet = s.id; ui.sub = "main"; ui.pick = []; };
}
function moveDialog() {
  const s = find(ui.sheet), sp = speciesOf(s);
  searchDlg("Добавить движение", sp ? `<label class="small"><input type="checkbox" id="own" checked> Только доступные виду</label>` : "", (q) => {
    const have = new Set(find(ui.sheet).mv.map((m) => m.n || m));
    const src = $("#own")?.checked ? sp.mv : Object.keys(db.moves).map((n) => [null, n]);
    return src.filter(([, n]) => low(moveName(moveOf(n))).includes(q)).slice(0, 80).map(([r, n]) => { const m = moveOf(n);
      return `<button data-pick="${esc(n)}" ${have.has(n) ? "disabled" : ""}><span class="grow">${esc(moveName(m))}<br><span class="small dim">${esc(m.e)}</span><br><span class="small ru">${esc(m.er || "")}</span></span>${typeTag(m.t)}<span class="small dim">${r === null ? "" : R.RANKS[r] + (r > s.r ? " (выше ранга)" : "")}</span></button>`; }).join("");
  });
  dlg.onpick = async (name) => { await edit(null, (x) => x.mv.push(name)); dlg.oninput(); };
}
async function customMoveDialog() {
  dlg.returnValue = "";
  const tr = (list) => opts([["", "—"], ...list.map((x) => [x, x])]);
  const attrs = Object.values(R.ATTR_EN), v = await openDlg(`<form method="dialog"><h2>Своё движение</h2><div class="fields" style="margin:10px 0">
    <label>Название<input name="n" maxlength="60" required></label><label>Тип<select name="t">${opts(R.TYPES.map((t) => [t, t]))}</select></label>
    <label>Категория<select name="c">${opts(Object.entries(CAT))}</select></label><label>Сила<input name="p" type="number" min="0" max="20" value="2"></label>
    <label>Атрибут урона<select name="d">${tr(attrs)}</select></label><label>Точность: атрибут<select name="a1">${tr(attrs)}</select></label><label>Точность: навык<select name="a2">${tr(R.SKILLS.map((x) => x.en))}</select></label></div>
    <label>Эффект<textarea name="e" maxlength="300"></textarea></label><div class="row" style="margin-top:10px"><button class="pri" value="ok">Добавить</button><button value="" formnovalidate>Отмена</button></div></form>`);
  if (v === "ok") { const m = Object.fromEntries(new FormData($("form", dlg))); await edit(null, (s) => s.mv.push(m)); }
}
dlg.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]")) dlg.close();
  const b = e.target.closest("[data-pick]"); if (b) guard(() => dlg.onpick(b.dataset.pick));
});
dlg.addEventListener("close", () => { dlg.oninput = null; dlg.onpick = null; });

function download(name, list) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ pokerole: 1, sheets: list.map(pack) }, null, 1)], { type: "application/json" }));
  a.download = name.replace(/[^\p{L}\p{N}_-]+/gu, "_") + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importFile() {
  const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json";
  i.onchange = () => guard(async () => {
    let data; try { data = JSON.parse(await i.files[0].text()); } catch { throw new Error("Это не файл экспорта Pokérole."); }
    const list = (Array.isArray(data?.sheets) ? data.sheets : []).map(normalize).filter(Boolean);
    if (!list.length) throw new Error("В файле нет чарников.");
    // Новые id, чтобы импорт никогда не перезаписывал существующие чарники.
    const map = new Map(list.map((s) => [s.id, uid()]));
    await saveMany(list.map((s) => ({ ...s, id: map.get(s.id), tr: map.get(s.tr) || "", o: state.me.id, on: state.me.name, init: null })));
  });
  i.click();
}

// ---------- События ----------
let toastT;
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 6000); }
let queue = Promise.resolve();
// Действия выполняются по очереди: быстрые двойные клики не теряют изменения.
function guard(fn) { queue = queue.then(fn).catch((e) => { console.error(e); toast(e?.message || e?.error?.message || "Не удалось сохранить. Попробуйте ещё раз."); }).then(render); return queue; }

document.addEventListener("click", (e) => { const el = e.target.closest("[data-act]"); if (el && !el.disabled && !dlg.contains(el)) guard(() => acts[el.dataset.act](el)); });
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.u) { ui[el.dataset.u] = el.type === "checkbox" ? el.checked : el.type === "number" ? Math.max(Number(el.min), Math.min(Number(el.max), Math.round(Number(el.value) || 0))) : el.value; guard(() => {}); return; }
  if (el.dataset.actChange === "species") { const v = el.value; guard(() => edit(null, (s) => evolve(s, v))); return; }
  if (el.dataset.actChange === "cfg") { const v = el.checked; guard(() => saveConfig({ spdFromVit: v })); return; }
  if (!el.dataset.f) return;
  const path = el.dataset.f, v = el.type === "number" || ["r", "ge", "hi"].includes(path) ? Number(el.value) || 0 : el.value, id = ui.sheet;
  guard(async () => {
    const s = structuredClone(find(id)); if (!s || !canEdit(s)) return;
    if (path === "img" && v && !/^https:\/\//.test(v)) throw new Error("Ссылка на картинку должна начинаться с https://");
    const mh = hpMax(s), mw = R.maxWill(s), keys = path.split("."), last = keys.pop();
    keys.reduce((o, k) => o[k], s)[last] = v;
    if (path === "o") s.on = players.find((p) => p.id === v)?.name || (v === state.me.id ? state.me.name : s.on);
    keepVitals(s, mh, mw); calmPain(s);
    await save(s);
  });
});
// При росте максимума текущие HP и воля растут вместе с ним, при падении — не превышают его.
function keepVitals(s, mh, mw) {
  const h2 = hpMax(s), w2 = R.maxWill(s);
  s.hp = Math.min(h2, s.hp + Math.max(0, h2 - mh)); s.wl = Math.min(w2, s.wl + Math.max(0, w2 - mw));
}
/** Смена вида (эволюция): вложенные в атрибуты очки сохраняются поверх новых базовых значений. */
function evolve(s, name) {
  const old = speciesOf(s), nw = db.species.get(name); if (!nw) return;
  const mh = hpMax(s), mw = R.maxWill(s);
  Object.keys(R.ATTRS).forEach((k) => { s.a[k] = Math.min(R.attrLimit(nw, k, s.r), R.attrBase(nw, k) + (old ? Math.max(0, s.a[k] - R.attrBase(old, k)) : 0)); });
  if (s.n === s.sp) s.n = name;
  s.sp = name; if (!nw.ab.includes(s.ab)) s.ab = nw.ab[0] || "";
  keepVitals(s, mh, mw);
}

function takeFocus() {
  const f = local.get("/focus", null);
  if (!f || Date.now() - f.at > 15000) return;
  local.set("/focus", null);
  ui.tab = "sheets";
  if (f.sheet && state.sheets.has(f.sheet) && canSee(state.sheets.get(f.sheet))) { ui.sheet = f.sheet; ui.token = null; }
  else { ui.sheet = null; ui.token = { id: f.token, name: f.name }; }
  render();
}

try {
  await loadData();
  await init();
  if (inOBR) {
    players = await OBR.party.getPlayers();
    OBR.party.onChange((p) => { players = p; });
    OBR.broadcast.onMessage(NS + "/focus", takeFocus);
  }
  onChange(render);
  render();
  if (inOBR) takeFocus();
} catch (e) {
  console.error(e);
  $("#view").innerHTML = `<p class="empty">Не удалось запустить расширение: ${esc(e?.message || "ошибка Owlbear")}</p>`;
}
