import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../js/rules.js";
import { normalize, pack, newPokemon, newTrainer, byteSize } from "../js/model.js";
const load = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const dex = load("pokedex"), moves = load("moves");
const pika = dex.find((p) => p.n === "Pikachu");
const mk = () => newPokemon(pika, { id: "u", name: "U" });

test("производные характеристики Пикачу", () => {
  const s = mk();
  assert.equal(R.maxHp(s, pika), 5); assert.equal(R.maxWill(s), 5); assert.equal(s.hp, 5);
});
test("эффективность типов", () => {
  assert.equal(R.effectiveness("Electric", ["Water", "Flying"]), 2);
  assert.equal(R.effectiveness("Electric", ["Ground"]), null);
  assert.equal(R.effectiveness("Grass", ["Fire", "Flying"]), -2);
  assert.equal(R.effectiveness("Typeless", ["Ghost"]), 0);
});
test("пулы движения", () => {
  const s = mk(); s.sk.channel = 2; s.st.spe = 1;
  const m = moves.Thunderbolt;
  assert.equal(R.accuracyPool(s, m).dice, 4);
  assert.equal(R.damagePool(s, pika.t, m, null).dice, 3 + 3 + R.STAB);
  assert.equal(R.damagePool(s, pika.t, m, { def: 9, spd: 2, types: ["Water"] }).dice, 5);
  assert.equal(R.damagePool(s, pika.t, m, { def: 1, spd: 10, types: [] }).dice, 1);
});
test("упаковка обратима, чарник компактен", () => {
  for (const p of dex) { const s = newPokemon(p, { id: "u", name: "U" }); assert.deepEqual(normalize(JSON.parse(JSON.stringify(pack(s)))), s); }
  assert.ok(byteSize(pack(mk())) < 700);
});
test("мусор в метаданных не ломает нормализацию", () => {
  assert.equal(normalize(null), null);
  const s = normalize({ id: '"><img>', img: "javascript:alert(1)", mv: [null, 5, { n: 1 }], x: [1], c: ["constructor"], a: "x" });
  assert.match(s.id, /^[0-9a-f]+$/); assert.equal(s.img, ""); assert.deepEqual(s.c, []);
});
test("новые чарники получают разные id", () => {
  assert.notEqual(mk().id, mk().id); assert.match(mk().id, /^[0-9a-f]{12}$/);
});
test("примеры из книги", () => {
  const t = newTrainer({ id: "u", name: "U" });
  t.a.vit = 3; t.a.ins = 1;
  assert.equal(R.maxHp(t, null), 7); assert.equal(R.maxWill(t), 4); // Chase, с. 43
  assert.deepEqual(R.points(t, null).attrs, [2, 4]); assert.equal(R.points(t, null).skills[1], 10);
});
test("итоговый урон", () => {
  assert.equal(R.finalDamage(0, 0), 1); assert.equal(R.finalDamage(0, 2), 1);
  assert.equal(R.finalDamage(0, -1), 0); assert.equal(R.finalDamage(3, 1), 4); assert.equal(R.finalDamage(3, null), 0);
});
test("штраф за боль", () => {
  const s = mk(); s.hp = 3; assert.equal(R.pain(s, 7), 1); s.hp = 4; assert.equal(R.pain(s, 7), 0);
  s.hp = 1; assert.equal(R.pain(s, 7), 2); s.pi = 1; assert.equal(R.pain(s, 7), 1); s.hp = 0; assert.equal(R.pain(s, 7), 0);
});
test("усиления, паралич, состояния, ранг Master", () => {
  const s = mk();
  s.st.str = -5; assert.equal(R.attr(s, "str"), 1); s.a.str = 9; s.st.str = 3; assert.equal(R.attr(s, "str"), 10);
  s.c = ["para", "toxic", "burn1"]; assert.equal(R.attr(s, "dex"), 0); assert.equal(R.statusDamage(s), 3); s.dt = 2; assert.equal(R.statusDamage(s), 5);
  const e = R.evasionPool(s); s.r = 6; assert.equal(R.evasionPool(s), e + 2); assert.equal(R.maxHp(s, pika), 8);
});
test("уклонение и столкновение", () => {
  assert.equal(R.canEvade(moves.Swift ?? {}), false); assert.equal(R.canClash(moves.Thunderbolt), true); assert.equal(R.canClash(moves["Swords Dance"]), false);
  assert.equal(R.setDamage(moves["Dragon Rage"]), 2); assert.equal(R.setDamage(moves["Sonic Boom"]), 1);
});
test("все движения из списков видов есть в базе", () => {
  const miss = new Set(dex.flatMap((p) => p.mv.map((m) => m[1])).filter((n) => !moves[n]));
  assert.deepEqual([...miss], ["Any Move"]);
});
test("у каждого движения есть русское название и полный перевод эффекта", () => {
  const ru = load("ru"), names = new Set();
  for (const [n, m] of Object.entries(moves)) {
    const [name, e] = ru[n] || [];
    assert.match(name || "", /[а-яё]/i, n); assert.ok(!names.has(name), name); names.add(name);
    assert.equal(!!m.e, !!e, n);
    assert.doesNotMatch(e, /\b(the|user|target|dice|move|damage)\b/i, n);
  }
  assert.equal(Object.keys(ru).length, Object.keys(moves).length);
});
test("у каждой способности есть русское название и перевод", () => {
  const ru = load("abilities_ru"), en = load("abilities");
  assert.deepEqual(Object.keys(ru).sort(), Object.keys(en).sort());
  assert.equal(new Set(Object.values(ru).map((x) => x[0])).size, Object.keys(en).length);
  for (const [n, [name, e]] of Object.entries(ru)) {
    assert.match(name, /[а-яё]/i, n); assert.match(e, /[.)]$/, n);
    assert.doesNotMatch(e, /§|\b(the|pokemon|user|damage)\b/i, n);
  }
});
test("новый покемон любой формы получает её базу и предел", () => {
  for (const p of dex) {
    const s = newPokemon(p, { id: "u", name: "U" }, 1);
    Object.keys(R.ATTRS).forEach((k, i) => {
      assert.equal(s.a[k], p.a[i], p.n); assert.equal(R.attrLimit(p, k, 1), p.m[i]); assert.equal(R.attrLimit(p, k, 7), p.m[i] + 2);
    });
    assert.equal(R.points(s, p).attrs[0], 0, p.n); assert.equal(s.hp, p.hp + p.a[2]);
  }
});
