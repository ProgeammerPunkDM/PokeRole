// Синхронизация чарников и бросков. Вне Owlbear работает на localStorage (удобно для проверки).
import OBR from "../vendor/obr.js";
import { config } from "./rules.js";
import { normalize, pack, byteSize, uid } from "./model.js";

export const NS = "com.progeammerpunkdm.pokerole";
const PRE = NS + "/s/";
const CFG = NS + "/cfg";
export const LINK = NS + "/sheet";
export const CHANNEL = NS + "/log";
export const LIMIT = 16384;
export const inOBR = OBR.isAvailable;
export { OBR };

export const local = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(NS + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); return true; } catch { return false; } },
};

export const state = { sheets: new Map(), box: new Map(), me: { id: "local", name: "Я", gm: true }, used: 0, log: [], applied: new Set() };
const subs = new Set();
export const onChange = (f) => subs.add(f);
const emit = (what) => subs.forEach((f) => f(what));
export const roomKey = () => (inOBR ? OBR.room.id : "solo");

function readMeta(meta) {
  state.sheets.clear();
  for (const [k, v] of Object.entries(meta)) {
    if (!k.startsWith(PRE)) continue;
    const s = normalize(v);
    if (s) { s.id = k.slice(PRE.length); state.sheets.set(s.id, s); }
  }
  config.spdFromVit = meta[CFG]?.spdFromVit === true;
  state.used = byteSize(meta);
}

let meta = {};
export async function init() {
  if (inOBR) {
    await new Promise((r) => OBR.onReady(r));
    const [id, name, role] = await Promise.all([OBR.player.getId(), OBR.player.getName(), OBR.player.getRole()]);
    state.me = { id, name, gm: role === "GM" };
    OBR.player.onChange((p) => {
      if (p.name === state.me.name && (p.role === "GM") === state.me.gm) return;
      state.me = { id: p.id, name: p.name, gm: p.role === "GM" };
      emit("sheets");
    });
    meta = await OBR.room.getMetadata();
    OBR.room.onMetadataChange((m) => { meta = m; readMeta(m); emit("sheets"); });
    OBR.broadcast.onMessage(CHANNEL, (e) => receive(e.data));
  } else meta = local.get("/solo", {});
  readMeta(meta);
  for (const r of local.get("/box", [])) { const s = normalize(r); if (s) state.box.set(s.id, s); }
  const saved = local.get("/log/" + roomKey(), {});
  state.log = (saved.log || []).map(cleanEntry).filter(Boolean);
  state.applied = new Set(saved.applied || []);
}

const write = async (patch) => {
  const next = { ...meta, ...patch };
  for (const k of Object.keys(patch)) if (patch[k] === undefined) delete next[k];
  if (byteSize(next) > LIMIT && byteSize(next) > byteSize(meta))
    throw new Error("Хранилище комнаты заполнено (16 КБ). Уберите лишние чарники в личный бокс или сократите заметки.");
  if (inOBR) await OBR.room.setMetadata(patch);
  else local.set("/solo", next);
  meta = next;
  readMeta(meta);
  emit("sheets");
};

export const saveConfig = (c) => write({ [CFG]: c });
export const canEdit = (s) => state.me.gm || s.o === state.me.id;
export const canSee = (s) => state.me.gm || !s.h || s.o === state.me.id;

/** Сохраняет чарник там, где он лежит: в личном боксе или в комнате. */
export async function save(s) {
  const clean = normalize(s);
  if (state.box.has(s.id)) return saveBox(clean);
  await write({ [PRE + s.id]: pack(clean) });
}
export const saveMany = (list) => write(Object.fromEntries(list.map((s) => [PRE + s.id, pack(normalize(s))])));
export async function remove(id) {
  if (state.box.delete(id)) { flushBox(); emit("sheets"); } else await write({ [PRE + id]: undefined });
}
function flushBox() {
  if (!local.set("/box", [...state.box.values()].map(pack))) throw new Error("Браузер запретил локальное хранилище — личный бокс недоступен.");
}
function saveBox(s) {
  const old = state.box.get(s.id);
  state.box.set(s.id, s);
  try { flushBox(); } catch (e) { old ? state.box.set(s.id, old) : state.box.delete(s.id); throw e; }
  emit("sheets");
}
// Порядок важен: сначала запись в новое место, потом удаление из старого.
export async function toBox(s) { const c = { ...s, init: null }; saveBox(c); await write({ [PRE + s.id]: undefined }); }
export async function fromBox(s) {
  await write({ [PRE + s.id]: pack({ ...s, o: state.me.id, on: state.me.name }) });
  state.box.delete(s.id); flushBox(); emit("sheets");
}
export const find = (id) => state.sheets.get(id) || state.box.get(id);

// ---------- Журнал ----------
const S = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
const N = (v) => (Number.isFinite(v) ? v : 0);
export function cleanEntry(e) {
  if (!e || typeof e !== "object" || typeof e.id !== "string" || !/^[\w-]{1,40}$/.test(e.id)) return null;
  return {
    id: e.id, at: N(e.at), by: S(e.by, 60), who: S(e.who, 60), title: S(e.title, 120), info: S(e.info, 400), res: S(e.res, 200),
    tone: ["ok", "bad", "crit"].includes(e.tone) ? e.tone : "", chance: e.chance ? 1 : 0, secret: e.secret ? 1 : 0,
    dice: (Array.isArray(e.dice) ? e.dice : []).slice(0, 60).map((d) => Math.min(6, Math.max(1, N(d)))),
    tgt: S(e.tgt, 40), dmg: Math.max(0, Math.min(99, N(e.dmg))),
    hit: Math.max(0, Math.min(60, N(e.hit))), ev: e.ev ? 1 : 0, cl: e.cl ? 1 : 0,
  };
}
export function receive(msg, persist = !inOBR) {
  if (msg?.applied) state.applied.add(S(msg.applied, 40));
  else {
    const e = cleanEntry(msg);
    if (!e || state.log.some((x) => x.id === e.id)) return null;
    state.log.unshift(e);
    state.log.length = Math.min(80, state.log.length);
  }
  if (persist) persistLog();
  emit("log");
  return msg;
}
export function persistLog() {
  const live = new Set(state.log.map((e) => e.id));
  local.set("/log/" + roomKey(), { log: state.log, applied: [...state.applied].filter((x) => live.has(x)) });
}
export async function post(entry) {
  const e = { id: uid(), at: Date.now(), by: state.me.name, ...entry };
  if (inOBR) await OBR.broadcast.sendMessage(CHANNEL, e, { destination: e.secret ? "LOCAL" : "ALL" });
  receive(e);
  return e.id;
}
export async function markApplied(id) {
  if (inOBR) await OBR.broadcast.sendMessage(CHANNEL, { applied: id }, { destination: "ALL" });
  receive({ applied: id });
}
export function clearLog() { state.log = []; state.applied.clear(); persistLog(); if (inOBR) OBR.broadcast.sendMessage(CHANNEL + "/clear", 1, { destination: "LOCAL" }); emit("log"); }

// ---------- Данные ----------
const BASE = new URL("../data/", import.meta.url);
export const db = {};
export async function loadData() {
  const names = ["pokedex", "moves", "abilities", "natures", "ru", "abilities_ru"];
  const res = await Promise.all(names.map(async (n) => {
    const r = await fetch(new URL(n + ".json", BASE));
    if (!r.ok) throw new Error(`Не загрузились данные: ${n}.json (${r.status})`);
    return r.json();
  }));
  names.forEach((n, i) => (db[n] = res[i]));
  db.species = new Map(db.pokedex.map((p) => [p.n, p]));
}
export const speciesOf = (s) => (s.k === "p" ? db.species.get(s.sp) || null : null);
const SPR = "https://raw.githubusercontent.com/Pokerole-Software-Development/Pokerole-Data/master/images/";
export const sprite = (s, big) => s.img || (speciesOf(s) ? SPR + (big ? "HomeSprites/" : "BoxSprites/") + encodeURIComponent(speciesOf(s).img) : "");
/** Движение из базы (по английскому названию) или своё; ru и er — русские название и эффект. */
export function moveOf(m) {
  if (typeof m !== "string") return m;
  const n = m.trim(), d = db.moves[n], [ru, er] = db.ru[n] || [];
  return { n, ru, er, missing: !d, ...(d || { t: "Normal", c: "Support", e: "Нет в базе данных." }) };
}
export const abilityName = (a) => (db.abilities_ru[a] ? `${a} / ${db.abilities_ru[a][0]}` : a || "—");
export const moveName = (m) => (m.ru ? `${m.n} / ${m.ru}` : m.n);
