import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = process.env.TEST_API;
if (!base)
  throw new Error(
    "TEST_API must point to a disposable test API/database; see README.",
  );
async function request(method, path, body, status = 200) {
  const r = await fetch(base + "/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const j = await r.json();
  assert.equal(r.status, status, JSON.stringify(j));
  return j.data;
}
const get = (p) => request("GET", p);
const post = (p, b, status) => request("POST", p, b, status);
test("database health", async () =>
  assert.equal((await get("health")).status, "ok"));
test("unknown ID is rejected", async () => {
  const r = await fetch(base + "/boards/" + randomUUID());
  assert.equal(r.status, 404);
});
test("boards, custom stages, card editing and guarded movement", async () => {
  const b = await post("boards", {
    name: "API test " + randomUUID(),
    description: "Test board",
  });
  const detail = await get("boards/" + b.id);
  assert.equal(detail.stages.length, 3);
  const s = await post("boards/" + b.id + "/stages", { name: "Review" });
  assert.equal(s.position, 3);
  const input = {
    stageId: detail.stages[0].stage.id,
    title: "Test task",
    description: "Details",
    assignee: "Tester",
    label: "Test",
    priority: "HIGH",
    dueDate: "2027-02-28",
  };
  const c = await post("cards", input);
  assert.equal(c.title, input.title);
  await request("PUT", "cards/" + c.id, { ...input, title: "Updated" });
  await request("PATCH", "cards/" + c.id + "/move", { stageId: s.id });
  assert.equal(
    (await get("boards/" + b.id)).stages.at(-1).cards[0].title,
    "Updated",
  );
  const other = await post("boards", { name: "Other" });
  const od = await get("boards/" + other.id);
  await request(
    "PATCH",
    "cards/" + c.id + "/move",
    { stageId: od.stages[0].stage.id },
    409,
  );
  await post("cards", { ...input, priority: "UNKNOWN" }, 400);
  await post("boards", { name: " " }, 400);
  await request("DELETE", "cards/" + c.id);
  assert.equal((await get("boards/" + b.id)).stages.at(-1).cards.length, 0);
});

async function orderBoard() {
  const b = await post("boards", { name: "Order " + randomUUID() });
  const stages = (await get("boards/" + b.id)).stages.map((s) => s.stage.id);
  return { id: b.id, stages };
}
const add = async (title, stageId) =>
  (await post("cards", { stageId, title, priority: "NORMAL" })).id;
const move = (id, stageId, position, status) =>
  request("PATCH", "cards/" + id + "/move", { stageId, position }, status);
// Titles of one stage in stored order; also checks that positions are 0..n-1.
async function titles(board, index) {
  const cards = (await get("boards/" + board.id)).stages[index].cards;
  assert.deepEqual(
    cards.map((c) => c.position),
    cards.map((_, i) => i),
  );
  return cards.map((c) => c.title);
}

test("a moved card lands at the requested position", async () => {
  const b = await orderBoard();
  const [first, second] = b.stages;
  const a = await add("A", first);
  await add("B", first);
  const c = await add("C", first);
  await add("X", second);
  await add("Y", second);
  assert.deepEqual(await titles(b, 0), ["A", "B", "C"]);
  await move(c, first, 0);
  assert.deepEqual(await titles(b, 0), ["C", "A", "B"]);
  await move(a, second, 1);
  assert.deepEqual(await titles(b, 0), ["C", "B"]);
  assert.deepEqual(await titles(b, 1), ["X", "A", "Y"]);
  await move(c, second);
  assert.deepEqual(await titles(b, 1), ["X", "A", "Y", "C"]);
  await move(c, second, 99);
  assert.deepEqual(await titles(b, 1), ["X", "A", "Y", "C"]);
  await move(c, second, -1, 400);
  await move(c, second, "0", 400);
  await request("DELETE", "cards/" + a);
  assert.deepEqual(await titles(b, 1), ["X", "Y", "C"]);
  assert.deepEqual(await titles(b, 0), ["B"]);
});

test("twenty simultaneous moves lose no card and leave no gap", async () => {
  const b = await orderBoard();
  const ids = [];
  for (let i = 0; i < 20; i++) ids.push(await add("K" + i, b.stages[i % 2]));
  await Promise.all(ids.map((id, i) => move(id, b.stages[2], i % 5)));
  assert.deepEqual(await titles(b, 0), []);
  assert.deepEqual(await titles(b, 1), []);
  assert.deepEqual(
    (await titles(b, 2)).sort(),
    ids.map((_, i) => "K" + i).sort(),
  );
});

test("simultaneously created cards get distinct positions", async () => {
  const b = await orderBoard();
  await Promise.all(
    Array.from({ length: 10 }, (_, i) => add("N" + i, b.stages[0])),
  );
  assert.equal((await titles(b, 0)).length, 10);
});
