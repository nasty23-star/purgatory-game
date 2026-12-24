import assert from "node:assert/strict";
import test from "node:test";

import {
  availableChoices,
  choose,
  continueGame,
  createEmptyState,
  getNode,
  pick,
  startNewGame,
  timeout,
} from "../../src/engine.js";

function choiceIds(state) {
  return availableChoices(state).map((choice) => choice.id);
}

function step(state, action) {
  if (action === "timeout") return timeout(state, 1);
  if (action === "continue") return continueGame(state, 1);
  return choose(state, action, 1);
}

function play(actions) {
  let state = startNewGame(0);
  for (const action of actions) state = step(state, action);
  return state;
}

const toHubWithDoctor = () =>
  play([
    "continue",
    "open", // +1 doubt, protocol
    "continue",
    "continue",
    "archive", // +1 doubt, earth
    "continue",
    "continue",
    "doctor", // +2 doubt, awakenedDoctor
    "continue",
    "continue",
    "continue",
    "continue",
  ]);

test("a fresh game starts in the first scene with an act divider only once", () => {
  const initial = createEmptyState(0);
  assert.equal(initial.nodeId, null);
  assert.equal(initial.history.length, 0);

  const state = startNewGame(0);
  assert.equal(state.nodeId, "act1.arrival");
  assert.equal(state.act, 1);
  assert.equal(state.ending, null);
  assert.equal(state.history.filter((event) => event.kind === "act").length, 1);
  assert.ok(state.history.some((event) => event.kind === "message"));
});

test("choosing does not mutate the previous state", () => {
  const decision = play(["continue"]);
  const before = structuredClone(decision);
  const opened = choose(decision, "open", 1);

  assert.deepEqual(decision, before);
  assert.equal(opened.nodeId, "act1.opened");
  assert.equal(opened.doubt, 1);
  assert.deepEqual(opened.journals, ["protocol"]);
  assert.ok(opened.history.length > before.history.length);
});

test("an effect is applied once and journal order stays stable", () => {
  let state = play(["continue", "open"]);
  assert.equal(state.journals.length, 1);
  assert.equal(state.doubt, 1);
  const historyLength = state.history.length;

  state = continueGame(state, 1);
  assert.ok(state.history.length > historyLength);
  assert.equal(state.history.filter((event) => event.kind === "journal").length, 1);
  assert.equal(state.doubt, 1);
  assert.equal(state.journals.length, 1);
});

test("timeout applies the declared fallback exactly once", () => {
  const decision = play(["continue"]);
  assert.equal(getNode(decision).timer.seconds, 15);

  const afterTimeout = timeout(decision, 1);
  assert.equal(afterTimeout.nodeId, "act1.timeout");
  assert.equal(afterTimeout.obedience, 1);
  assert.equal(afterTimeout.doubt, 0);

  const timedOutChoice = afterTimeout.history.find(
    (event) => event.kind === "choice" && event.timedOut,
  );
  assert.ok(timedOutChoice);
  assert.deepEqual(afterTimeout.journals, []);
});

test("choices that require counters appear only after the threshold", () => {
  const hub = toHubWithDoctor();
  assert.equal(hub.nodeId, "act4.hub");
  assert.equal(hub.doubt, 4);
  assert.equal(hub.obedience, 0);
  assert.equal(hub.trust, 0);
  assert.equal(hub.flags.awakenedDoctor, true);
  assert.ok(hub.journals.includes("protocol"));
  assert.ok(hub.journals.includes("earth"));
  assert.ok(hub.journals.includes("core"));

  const atHub = choiceIds(hub);
  assert.ok(atHub.includes("doubt"));
  assert.ok(atHub.includes("doctor"));
  assert.ok(!atHub.includes("order"));
  assert.ok(!atHub.includes("name"));

  let asked = choose(hub, "who", 1);
  assert.ok(asked.flags.askedWho);
  assert.equal(asked.trust, 1);
  asked = continueGame(asked, 1);
  assert.ok(!choiceIds(asked).includes("who"));

  asked = choose(asked, "why", 1);
  asked = continueGame(asked, 1);
  assert.equal(asked.trust, 2);
  assert.ok(choiceIds(asked).includes("name"));
});

test("hostility closes the trust-based dialogue options", () => {
  const hub = toHubWithDoctor();
  assert.ok(choiceIds(hub).includes("doctor"));
  assert.ok(choiceIds(hub).includes("earth"));

  let state = choose(hub, "accuse", 1);
  assert.equal(state.flags.hostile, true);
  state = continueGame(state, 1);
  assert.equal(state.nodeId, "act4.hub");
  const ids = choiceIds(state);
  assert.ok(!ids.includes("doctor"));
  assert.ok(!ids.includes("earth"));
  assert.ok(!ids.includes("name"));
});

test("the doctor path enables the Council ending and adds the farewell record", () => {
  let state = play([
    "continue",
    "open",
    "continue",
    "continue",
    "archive",
    "continue",
    "continue",
    "doctor",
    "continue",
    "continue",
    "continue",
    "continue",
  ]);

  assert.equal(state.nodeId, "act4.hub");
  state = choose(state, "leave", 1);
  state = continueGame(state, 1);
  state = continueGame(state, 1);
  assert.equal(state.nodeId, "act5.decision");
  assert.ok(state.journals.includes("farewell"));
  assert.equal(state.journals.length, 4);
  assert.ok(choiceIds(state).includes("council"));
});

test("a new game resets all progress", () => {
  const finished = play([
    "continue",
    "open",
    "continue",
    "continue",
    "archive",
    "continue",
    "continue",
    "doctor",
    "continue",
    "continue",
    "continue",
    "continue",
  ]);
  const restarted = startNewGame(0);
  assert.equal(finished.nodeId, "act4.hub");
  assert.equal(restarted.nodeId, "act1.arrival");
  assert.equal(restarted.obedience, 0);
  assert.equal(restarted.doubt, 0);
  assert.deepEqual(restarted.journals, []);
  assert.equal(restarted.ending, null);
  assert.equal(restarted.history.filter((event) => event.kind === "act").length, 1);
});

test("pick resolves both localisations", () => {
  const pair = { ru: "Привет", en: "Hello" };
  assert.equal(pick(pair, "ru"), "Привет");
  assert.equal(pick(pair, "en"), "Hello");
  assert.equal(pick(pair, "fr"), "Привет");
});
