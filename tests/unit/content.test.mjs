import assert from "node:assert/strict";
import test from "node:test";

import { STORY } from "../../src/story.js";
import {
  availableChoices,
  choose,
  continueGame,
  getNode,
  startNewGame,
  timeout,
} from "../../src/engine.js";

const NODE_IDS = Object.keys(STORY.nodes);

function collectPairs(value, where = "STORY", found = []) {
  if (value == null || typeof value !== "object") return found;
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectPairs(item, `${where}[${index}]`, found));
    return found;
  }
  if ("ru" in value || "en" in value) {
    found.push({ where, value });
    return found;
  }
  for (const [key, child] of Object.entries(value)) {
    collectPairs(child, `${where}.${key}`, found);
  }
  return found;
}

function allTargets(story = STORY) {
  const targets = [];
  for (const [nodeId, node] of Object.entries(story.nodes)) {
    if (node.next) targets.push([`${nodeId}.next`, node.next]);
    if (node.timer) {
      targets.push([`${nodeId}.timer.timeout`, node.timer.timeout.next]);
    }
    for (const choice of node.choices ?? []) {
      targets.push([`${nodeId}.choice.${choice.id}`, choice.next]);
    }
  }
  return targets;
}

function signature(state) {
  return JSON.stringify({
    nodeId: state.nodeId,
    obedience: state.obedience,
    doubt: state.doubt,
    trust: state.trust,
    journals: [...state.journals].sort(),
    flags: Object.fromEntries(Object.entries(state.flags).sort()),
    ending: state.ending,
  });
}

test("every localised field has non-empty Russian and English text", () => {
  const pairs = collectPairs(STORY);
  assert.ok(pairs.length > 100);
  for (const { where, value } of pairs) {
    assert.equal(typeof value.ru, "string", `${where}: ru is missing`);
    assert.equal(typeof value.en, "string", `${where}: en is missing`);
    assert.ok(value.ru.trim(), `${where}: ru is empty`);
    assert.ok(value.en.trim(), `${where}: en is empty`);
  }
});

test("all story links point to existing nodes and IDs are unique", () => {
  assert.ok(STORY.nodes[STORY.start]);

  for (const [nodeId, node] of Object.entries(STORY.nodes)) {
    assert.ok([1, 2, 3, 4, 5].includes(node.act), `${nodeId}: missing or invalid act`);

    if (node.ending) {
      assert.ok(STORY.endings[node.ending], `${nodeId}: unknown ending`);
      assert.ok(node.messages?.length, `${nodeId}: ending has no text`);
      assert.equal(node.choices, undefined);
      assert.equal(node.next, undefined);
    }

    const choiceIds = new Set();
    for (const choice of node.choices ?? []) {
      assert.ok(choice.id, `${nodeId}: choice has no id`);
      assert.ok(!choiceIds.has(choice.id), `${nodeId}: duplicate choice id`);
      choiceIds.add(choice.id);
      assert.ok(choice.next, `${nodeId}.${choice.id}: missing next node`);
    }

    if (node.timer) {
      assert.ok(node.timer.seconds > 0, `${nodeId}: non-positive timer`);
      assert.ok(node.timer.timeout?.next, `${nodeId}: timer has no target`);
      assert.ok(node.timer.timeout?.label, `${nodeId}: timer has no label`);
    }

    if (node.blackout) {
      assert.ok(
        Array.isArray(node.blackout.lines) && node.blackout.lines.length > 0,
        `${nodeId}: empty blackout`,
      );
      assert.ok(node.next, `${nodeId}: blackout has no continuation`);
    }
  }

  for (const [where, target] of allTargets()) {
    assert.ok(STORY.nodes[target], `${where}: target "${target}" is missing`);
  }
});

test("the game declares three distinct endings with complete outcomes", () => {
  assert.deepEqual(Object.keys(STORY.endings).sort(), ["council", "protocol", "rebel"]);

  for (const [endingId, ending] of Object.entries(STORY.endings)) {
    for (const key of ["crew", "ship", "pastor", "doctorAwake", "doctorAsleep"]) {
      const outcome = ending.outcomes[key];
      assert.ok(outcome?.ru && outcome?.en, `${endingId}.${key}: incomplete`);
    }
  }
});

test("journal order is contiguous, four records exist, and every id is used", () => {
  const journals = Object.values(STORY.journals);
  assert.equal(journals.length, 4);
  assert.deepEqual(
    journals.map((journal) => journal.order).sort((a, b) => a - b),
    [1, 2, 3, 4],
  );
});

test("all nodes, choices, timers, journals and endings are reachable", () => {
  const queue = [startNewGame(0)];
  const visited = new Set();
  const reachedNodes = new Set();
  const reachedChoices = new Set();
  const reachedTimers = new Set();
  const reachedJournals = new Set();
  const reachedEndings = new Set();
  let cursor = 0;

  while (cursor < queue.length) {
    const state = queue[cursor];
    cursor += 1;

    const stateSignature = signature(state);
    if (visited.has(stateSignature)) continue;
    visited.add(stateSignature);

    reachedNodes.add(state.nodeId);
    for (const journal of state.journals) reachedJournals.add(journal);
    if (state.ending) reachedEndings.add(state.ending);
    if (state.ending) continue;

    const node = getNode(state);
    const choices = availableChoices(state);

    for (const choice of choices) {
      reachedChoices.add(`${state.nodeId}:${choice.id}`);
      queue.push(choose(state, choice.id, 1));
    }

    if (node.timer) {
      reachedTimers.add(state.nodeId);
      queue.push(timeout(state, 1));
    } else if (choices.length === 0 && node.next) {
      queue.push(continueGame(state, 1));
    }

    if (queue.length > 100000) {
      assert.fail("state exploration exceeded 100000 states");
    }
  }

  assert.ok(visited.size > 50);
  assert.deepEqual(reachedNodes, new Set(NODE_IDS));
  for (const journalId of Object.keys(STORY.journals)) {
    assert.ok(reachedJournals.has(journalId), `journal "${journalId}" unreachable`);
  }
  assert.deepEqual(reachedEndings, new Set(Object.keys(STORY.endings)));

  const declaredChoices = new Set();
  const declaredTimers = new Set();
  for (const [nodeId, node] of Object.entries(STORY.nodes)) {
    for (const choice of node.choices ?? []) {
      declaredChoices.add(`${nodeId}:${choice.id}`);
    }
    if (node.timer) declaredTimers.add(nodeId);
  }
  assert.deepEqual(reachedChoices, declaredChoices);
  assert.deepEqual(reachedTimers, declaredTimers);
});

test("conditional dialogue requires the counters and flags it advertises", () => {
  const extraChoice = (state, nodeId, choiceId) =>
    availableChoices(state).some((choice) => state.nodeId === nodeId && choice.id === choiceId);

  let state = startNewGame(0);
  state = continueGame(state, 1); // act1.decision
  state = choose(state, "open", 2); // +1 doubt, protocol
  state = continueGame(state, 3); // act2.arrival
  state = continueGame(state, 4); // act2.decision
  state = choose(state, "archive", 5); // +1 doubt, earth
  state = continueGame(state, 6); // act3.arrival
  state = continueGame(state, 7); // act3.decision

  assert.equal(state.nodeId, "act3.decision");
  assert.ok(extraChoice(state, "act3.decision", "doctor"));
  state = choose(state, "doctor", 8); // +2 doubt, doctor flag
  state = continueGame(state, 9); // act3.blackout
  state = continueGame(state, 10); // act3.aftermath
  state = continueGame(state, 11); // act4.arrival
  state = continueGame(state, 12); // act4.hub

  assert.equal(state.nodeId, "act4.hub");
  assert.equal(state.doubt, 4);
  assert.equal(state.obedience, 0);
  assert.ok(extraChoice(state, "act4.hub", "doubt"));
  assert.ok(!extraChoice(state, "act4.hub", "order"));
});
