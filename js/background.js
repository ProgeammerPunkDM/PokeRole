// Живёт всё время, пока открыта комната: журнал, уведомления, полоски HP/воли на токенах.
import { buildShape, buildText } from "../vendor/obr.js";
import { OBR, NS, LINK, CHANNEL, state, init, loadData, onChange, persistLog, clearLog, canSee, speciesOf, local } from "./store.js";
import { maxHp, maxWill, STATUSES } from "./rules.js";

const BAR = NS + "/bar";
const icon = new URL("../icon.svg", import.meta.url).href;

// Объявлено до первого вызова schedule().
const drawn = new Map(); // id токена -> { key, ids }
let busy = false, again = false, timer = 0;

if (OBR.isAvailable) {
  await init();
  await loadData();
  OBR.broadcast.onMessage(CHANNEL, ({ data }) => {
    persistLog(); // store.js уже добавил запись в state.log
    if (!data?.applied && state.log[0]?.id === data?.id) {
      const e = state.log[0];
      OBR.notification.show(`${e.who || e.by}: ${e.title} — ${e.res}`.slice(0, 200), e.tone === "bad" ? "WARNING" : "INFO");
    }
  });
  OBR.broadcast.onMessage(CHANNEL + "/clear", () => { if (state.log.length) { state.log = []; state.applied.clear(); persistLog(); } });

  OBR.contextMenu.create({
    id: NS + "/open",
    icons: [{ icon, label: "Чарник Pokérole", filter: { max: 1, every: [{ key: "type", value: "IMAGE" }] } }],
    onClick: async (ctx) => {
      const it = ctx.items[0];
      local.set("/focus", { token: it.id, name: it.name, sheet: it.metadata[LINK] || "", at: Date.now() });
      await OBR.action.open();
      await OBR.broadcast.sendMessage(NS + "/focus", 1, { destination: "LOCAL" });
    },
  });

  onChange((w) => w === "sheets" && schedule());
  OBR.scene.items.onChange(schedule);
  OBR.scene.onReadyChange(() => { drawn.clear(); schedule(); });
  schedule();
}

function schedule() { clearTimeout(timer); timer = setTimeout(run, 60); }
async function run() {
  if (busy) { again = true; return; }
  busy = true;
  try { await redraw(); } catch (e) { console.warn("Pokérole: полоски не обновлены", e); }
  busy = false;
  if (again) { again = false; schedule(); }
}

async function redraw() {
  if (!(await OBR.scene.isReady())) return;
  const tokens = await OBR.scene.items.getItems((i) => typeof i.metadata[LINK] === "string");
  const seen = new Set();
  for (const t of tokens) {
    const s = state.sheets.get(t.metadata[LINK]);
    if (!s || !canSee(s) || (!t.visible && !state.me.gm)) continue;
    seen.add(t.id);
    const mh = maxHp(s, speciesOf(s)), mw = maxWill(s);
    const key = JSON.stringify([s.hp, mh, s.wl, mw, s.c, t.scale, t.rotation, t.image?.width, t.image?.height, t.grid?.dpi]);
    const old = drawn.get(t.id);
    if (old?.key === key) continue;
    if (old) await OBR.scene.local.deleteItems(old.ids);
    const items = bars(t, await OBR.scene.items.getItemBounds([t.id]), s, mh, mw);
    await OBR.scene.local.addItems(items);
    drawn.set(t.id, { key, ids: items.map((i) => i.id) });
  }
  for (const [id, d] of drawn) if (!seen.has(id)) { drawn.delete(id); await OBR.scene.local.deleteItems(d.ids); }
}

function bars(t, b, s, mh, mw) {
  const w = b.width * 0.9, h = Math.max(12, b.width * 0.13), x = b.center.x - w / 2;
  const common = (i, z) => i.attachedTo(t.id).layer("ATTACHMENT").locked(true).disableHit(true).disableAutoZIndex(true).zIndex(z)
    .metadata({ [BAR]: 1 }).disableAttachmentBehavior(["ROTATION", "SCALE", "COPY"]);
  const rect = (y, width, color, z, op = 1) => common(buildShape(), z).shapeType("RECTANGLE").width(width).height(h)
    .position({ x, y }).fillColor(color).fillOpacity(op).strokeWidth(0).build();
  const text = (y, str, z) => common(buildText(), z).textType("PLAIN").plainText(str).width(w).height(h).position({ x, y })
    .fontSize(h * 0.85).fontWeight(700).lineHeight(1).textAlign("CENTER").textAlignVertical("MIDDLE").fillColor("#ffffff")
    .strokeColor("#000000").strokeWidth(h * 0.08).build();
  const out = [], y = b.max.y - h * 2;
  const row = (yy, v, m, color, mark) => {
    out.push(rect(yy, w, "#15171f", 1, 0.8));
    if (v > 0) out.push(rect(yy, w * Math.min(1, v / m), color, 2));
    out.push(text(yy, `${mark} ${v}/${m}`, 3));
  };
  row(y, s.hp, mh, s.hp <= mh / 4 ? "#d43c3c" : s.hp <= mh / 2 ? "#d9962b" : "#2f9e5b", "HP");
  row(y + h, s.wl, mw, "#3c74d4", "W");
  if (s.c.length) out.push(text(b.min.y, s.c.map((c) => STATUSES[c][0]).join(", "), 3));
  return out;
}
