import { STORY } from "./story.js";

const COUNTERS = ["obedience", "doubt", "trust"];

export function pick(pair, lang) {
  if (pair == null) return "";
  if (typeof pair === "string") return pair;
  return pair[lang] ?? pair.ru ?? pair.en ?? "";
}

export function createEmptyState(now = Date.now()) {
  return {
    nodeId: null,
    act: null,
    obedience: 0,
    doubt: 0,
    trust: 0,
    journals: [],
    flags: {},
    history: [],
    ending: null,
    startedAt: now,
  };
}

function cloneState(state) {
  return {
    ...state,
    flags: { ...state.flags },
    journals: [...state.journals],
    history: [...state.history],
  };
}

export function hasJournal(state, journalId) {
  return state.journals.includes(journalId);
}

export function journalEntries(state) {
  return STORY.journals
    ? [...state.journals].sort((a, b) => STORY.journals[a].order - STORY.journals[b].order)
    : [];
}

function applyEffects(state, effects, now) {
  if (!effects) return;

  for (const counter of COUNTERS) {
    if (typeof effects[counter] === "number") {
      state[counter] = Math.max(0, state[counter] + effects[counter]);
    }
  }

  if (effects.flags) Object.assign(state.flags, effects.flags);

  if (effects.journal && !state.journals.includes(effects.journal)) {
    state.journals.push(effects.journal);
    state.journals.sort((a, b) => STORY.journals[a].order - STORY.journals[b].order);
    state.history.push({ kind: "journal", at: now, journal: effects.journal });
  }
}

function visibleMessages(node, state) {
  return (node.messages ?? []).filter((message) => !message.when || message.when(state));
}

function enterNode(state, nodeId, now) {
  const node = STORY.nodes[nodeId];
  if (!node) throw new Error(`Unknown story node: ${nodeId}`);

  const next = cloneState(state);
  next.nodeId = nodeId;

  if (node.clearLog) next.history.push({ kind: "clear", at: now });

  if (node.act != null && next.act !== node.act) {
    next.act = node.act;
    next.history.push({ kind: "act", at: now, act: node.act });
  }

  if (node.effects) applyEffects(next, node.effects, now);

  for (const message of visibleMessages(node, next)) {
    next.history.push({
      kind: "message",
      at: now,
      text: message.text,
      cls: message.cls ?? "system",
    });
  }

  if (node.ending) {
    next.ending = node.ending;
    next.history.push({ kind: "ending", at: now, ending: node.ending });
  }

  return next;
}

export function startNewGame(now = Date.now()) {
  return enterNode(createEmptyState(now), STORY.start, now);
}

export function getNode(state) {
  return STORY.nodes[state.nodeId];
}

export function availableChoices(state) {
  const node = getNode(state);
  return (node.choices ?? []).filter((choice) => !choice.when || choice.when(state));
}

export function canContinue(state) {
  const node = getNode(state);
  return Boolean(node && !node.ending && node.next);
}

export function choose(state, choiceId, now = Date.now()) {
  const choice = availableChoices(state).find((item) => item.id === choiceId);
  if (!choice) {
    throw new Error(`Choice "${choiceId}" is not available at ${state.nodeId}`);
  }

  const next = cloneState(state);
  next.history.push({
    kind: "choice",
    at: now,
    text: choice.label,
    cls: choice.cls ?? "",
    timedOut: false,
  });
  applyEffects(next, choice.effects, now);
  return enterNode(next, choice.next, now);
}

export function timeout(state, now = Date.now()) {
  const node = getNode(state);
  if (!node.timer) throw new Error(`No timer at ${state.nodeId}`);

  const choice = node.timer.timeout;
  const next = cloneState(state);
  next.history.push({
    kind: "choice",
    at: now,
    text: choice.label,
    cls: "timeout",
    timedOut: true,
  });
  applyEffects(next, choice.effects, now);
  return enterNode(next, choice.next, now);
}

export function continueGame(state, now = Date.now()) {
  const node = getNode(state);
  if (!node?.next) throw new Error(`No continuation at ${state.nodeId}`);
  return enterNode(state, node.next, now);
}
