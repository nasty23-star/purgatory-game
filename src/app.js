import { STORY } from "./story.js";
import { I18N } from "./i18n.js";
import {
  pick,
  startNewGame,
  choose,
  timeout,
  continueGame,
  availableChoices,
  journalEntries,
  getNode,
} from "./engine.js";
import { buildExportText, getOutcomeRows } from "./exporter.js";

const LANGUAGE_KEY = "purgatory-lang";
const THEME_KEY = "purgatory-theme";
const TOTAL_JOURNALS = Object.keys(STORY.journals).length;

const $ = (id) => document.getElementById(id);

const dom = {
  html: document.documentElement,
  description: document.querySelector('meta[name="description"]'),
  game: $("game"),
  brand: $("brand"),
  brandSub: $("brand-sub"),
  actWord: $("act-word"),
  actRoman: $("act-roman"),
  actName: $("act-name"),
  stats: $("stats"),
  obedienceLabel: $("obedience-label"),
  obedienceValue: $("obedience-value"),
  doubtLabel: $("doubt-label"),
  doubtValue: $("doubt-value"),
  toolsNav: $("tools-nav"),
  archiveButton: $("archive-button"),
  archiveLabel: $("archive-label"),
  archiveCount: $("archive-count"),
  doctorButton: $("doctor-button"),
  doctorButtonLabel: $("doctor-button-label"),
  themeButton: $("theme-button"),
  themeButtonLabel: $("theme-button-label"),
  exportButton: $("export-button"),
  exportButtonLabel: $("export-button-label"),
  langButton: $("lang-button"),
  log: $("log"),
  timerWidget: $("timer-widget"),
  timerLabel: $("timer-label"),
  timerDigits: $("timer-digits"),
  timerTrack: $("timer-track"),
  timerFill: $("timer-fill"),
  prompt: $("choice-prompt"),
  controls: $("controls"),
  archiveDialog: $("archive-dialog"),
  archiveTitle: $("archive-title"),
  archiveSubtitle: $("archive-subtitle"),
  archiveClose: $("archive-close"),
  archiveList: $("archive-list"),
  doctorDialog: $("doctor-dialog"),
  doctorSubtitle: $("doctor-subtitle"),
  doctorTitle: $("doctor-title"),
  doctorClose: $("doctor-close"),
  doctorBody: $("doctor-body"),
  exportDialog: $("export-dialog"),
  exportTitle: $("export-title"),
  exportSubtitle: $("export-subtitle"),
  exportClose: $("export-close"),
  exportPreview: $("export-preview"),
  exportDownload: $("export-download"),
  exportCopy: $("export-copy"),
  exportCancel: $("export-cancel"),
  toast: $("toast"),
  blackout: $("blackout"),
  blackoutLines: $("blackout-lines"),
  blackoutSkip: $("blackout-skip"),
  themeMeta: document.querySelector('meta[name="theme-color"]'),
};

let lang = "ru";
let theme = "dark";
let state;
let toastTimer = 0;
let blackoutRun = 0;

const ui = () => I18N[lang];
const text = (element, value) => {
  element.textContent = value;
};

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The game still works when storage is unavailable.
  }
}

function initialLang() {
  const saved = readStorage(LANGUAGE_KEY);
  if (saved === "ru" || saved === "en") return saved;
  const browser = (navigator.languages?.[0] ?? navigator.language ?? "ru").toLowerCase();
  return browser.startsWith("en") ? "en" : "ru";
}

function initialTheme() {
  const saved = readStorage(THEME_KEY);
  return saved === "light" || saved === "dark" ? saved : "dark";
}

function messagePrefix(cls, label) {
  const prefixes = {
    system: label.prefixSystem,
    ai: label.prefixAi,
    captain: label.prefixCaptain,
    doctor: label.prefixDoctor,
    unknown: label.prefixUnknown,
    danger: label.prefixDanger,
    warning: label.prefixWarning,
  };
  return prefixes[cls] ?? label.prefixSystem;
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  dom.toast.textContent = message;
  dom.toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    dom.toast.classList.remove("is-visible");
  }, 1800);
}

/* ------------------------------------------------------------
   Часы и таймер хода
   ------------------------------------------------------------ */

function createTimer() {
  let intervalId = null;
  let running = false;
  let paused = false;
  let deadline = 0;
  let totalMs = 0;
  let remainingAtPause = 0;
  let onExpire = null;

  function clearIntervalTick() {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  function paint(ms) {
    const clamped = Math.max(0, Math.min(totalMs, ms));
    const seconds = Math.ceil(clamped / 1000);
    const percent = totalMs > 0 ? (clamped / totalMs) * 100 : 0;
    const copy = ui();

    dom.timerLabel.textContent = copy.timerLabel;
    dom.timerDigits.textContent = copy.timerSeconds(seconds);
    dom.timerFill.style.width = `${percent}%`;
    dom.timerTrack.setAttribute("aria-valuenow", String(Math.round(percent)));
    dom.timerWidget.setAttribute("aria-label", copy.timerAria(seconds));
    dom.timerWidget.classList.toggle("is-critical", clamped > 0 && clamped <= 3000);
  }

  function tick() {
    if (!running || paused) return;
    const remaining = deadline - Date.now();

    if (remaining <= 0) {
      paint(0);
      running = false;
      clearIntervalTick();
      const callback = onExpire;
      onExpire = null;
      callback?.();
      return;
    }

    paint(remaining);
  }

  function start(ms, callback) {
    stop();
    running = true;
    paused = false;
    totalMs = ms;
    deadline = Date.now() + ms;
    onExpire = callback;
    dom.timerWidget.hidden = false;
    paint(ms);
    intervalId = window.setInterval(tick, 100);
  }

  function stop() {
    running = false;
    paused = false;
    onExpire = null;
    clearIntervalTick();
    dom.timerWidget.hidden = true;
    dom.timerWidget.classList.remove("is-critical");
    dom.timerFill.style.width = "100%";
    dom.timerTrack.setAttribute("aria-valuenow", "100");
    dom.timerDigits.textContent = "";
    dom.timerLabel.textContent = "";
  }

  function pause() {
    if (!running || paused) return;
    remainingAtPause = Math.max(0, deadline - Date.now());
    if (remainingAtPause <= 0) return;
    paused = true;
    clearIntervalTick();
    paint(remainingAtPause);
  }

  function resume() {
    if (!running || !paused) return;
    paused = false;
    deadline = Date.now() + remainingAtPause;
    intervalId = window.setInterval(tick, 100);
    paint(remainingAtPause);
  }

  function refreshLabels() {
    if (dom.timerWidget.hidden) return;
    dom.timerLabel.textContent = ui().timerLabel;
    if (running) {
      paint(paused ? remainingAtPause : Math.max(0, deadline - Date.now()));
    }
  }

  return {
    start,
    stop,
    pause,
    resume,
    refreshLabels,
    isRunning: () => running,
    isPaused: () => paused,
  };
}

const timer = createTimer();

/* ------------------------------------------------------------
   Верхняя панель
   ------------------------------------------------------------ */

function applyChrome() {
  const copy = ui();
  dom.html.lang = copy.htmlLang;
  dom.html.dataset.theme = theme;
  document.title = copy.title;
  if (dom.description) dom.description.setAttribute("content", copy.description);
  if (dom.themeMeta) {
    dom.themeMeta.setAttribute("content", theme === "dark" ? "#0b0f13" : "#f2ede2");
  }

  text(dom.brand, copy.brand);
  text(dom.brandSub, copy.brandSub);
  text(dom.actWord, copy.actWord);
  text(dom.actRoman, copy.actEpisodes[state.act] ?? "");
  text(dom.actName, pick(STORY.acts[state.act], lang) ?? "");

  text(dom.obedienceLabel, copy.obedience);
  text(dom.doubtLabel, copy.doubt);
  text(dom.obedienceValue, String(state.obedience).padStart(2, "0"));
  text(dom.doubtValue, String(state.doubt).padStart(2, "0"));
  dom.stats.setAttribute("aria-label", copy.countersAria(state));
  dom.toolsNav.setAttribute("aria-label", copy.toolsAria);
  dom.controls.setAttribute("aria-label", copy.controlsAria);

  text(dom.archiveLabel, copy.archive);
  text(dom.archiveCount, `${state.journals.length}/${TOTAL_JOURNALS}`);
  dom.archiveButton.setAttribute(
    "aria-label",
    copy.archiveAria(state.journals.length, TOTAL_JOURNALS),
  );
  dom.archiveButton.title = copy.archiveAria(state.journals.length, TOTAL_JOURNALS);

  const doctorText = state.flags.awakenedDoctor ? copy.doctorButtonAwake : copy.doctorButtonAsleep;
  text(dom.doctorButtonLabel, doctorText);
  dom.doctorButton.setAttribute("aria-label", `${copy.doctorAria}. ${doctorText}`);
  dom.doctorButton.title = copy.doctorAria;

  text(dom.themeButtonLabel, theme === "dark" ? copy.themeToLight : copy.themeToDark);
  dom.themeButton.setAttribute("aria-label", copy.themeAria);
  dom.themeButton.title = copy.themeAria;

  text(dom.exportButtonLabel, copy.export);
  dom.exportButton.setAttribute("aria-label", copy.exportAria);
  dom.exportButton.title = copy.exportAria;

  text(dom.langButton, copy.langSwitch);
  dom.langButton.setAttribute("aria-label", copy.langAria);
  dom.langButton.title = copy.langAria;
}

/* ------------------------------------------------------------
   Лента повествования
   ------------------------------------------------------------ */

function createActDivider(act) {
  const copy = ui();
  const divider = document.createElement("div");
  divider.className = "act-divider";

  const label = document.createElement("span");
  label.textContent = `${copy.actWord} ${copy.actEpisodes[act]}`;

  const name = document.createElement("span");
  name.className = "act-divider__name";
  name.textContent = pick(STORY.acts[act], lang);

  divider.append(label, name);
  return divider;
}

function createMessageElement(event) {
  const copy = ui();
  const message = document.createElement("article");
  message.className = `msg msg--${event.cls}`;
  const prefix = document.createElement("span");
  prefix.className = "msg__prefix";
  prefix.textContent = messagePrefix(event.cls, copy.exportDoc);
  message.append(prefix, document.createTextNode(pick(event.text, lang)));
  return message;
}

function createChoiceEcho(event) {
  const echo = document.createElement("div");
  echo.className = event.timedOut ? "echo echo--system" : "echo";

  const glyph = document.createElement("span");
  glyph.className = "echo__glyph";
  glyph.setAttribute("aria-hidden", "true");
  glyph.textContent = event.timedOut ? "!" : "›";

  const label = document.createElement("span");
  label.textContent = pick(event.text, lang);

  echo.append(glyph, label);
  return echo;
}

function createJournalCard(event) {
  const copy = ui();
  const journal = STORY.journals[event.journal];
  const card = document.createElement("article");
  card.className = "journal-card";
  card.dataset.label = copy.archiveEntry(journal.order);

  const title = document.createElement("h3");
  title.className = "journal-card__title";
  title.textContent = pick(journal.title, lang);

  const body = document.createElement("p");
  body.className = "journal-card__text";
  body.textContent = pick(journal.text, lang);

  card.append(title, body);
  return card;
}

function createEndingSummary() {
  if (!state.ending) return null;

  const copy = ui();
  const ending = STORY.endings[state.ending];
  const section = document.createElement("section");
  section.className = "ending-card";
  section.setAttribute("aria-labelledby", "ending-title");

  const eyebrow = document.createElement("p");
  eyebrow.className = "ending-card__eyebrow";
  eyebrow.textContent = copy.endingLabel;

  const title = document.createElement("h2");
  title.id = "ending-title";
  title.className = "ending-card__title";
  title.textContent = pick(ending.title, lang);

  const rule = document.createElement("div");
  rule.className = "ending-card__rule";

  const outcomesHeading = document.createElement("p");
  outcomesHeading.className = "ending-card__outcomes-heading";
  outcomesHeading.textContent = copy.outcomeHeading;

  const outcomes = document.createElement("dl");
  outcomes.className = "ending-outcomes";

  for (const row of getOutcomeRows(state, lang, copy)) {
    const item = document.createElement("div");
    item.className = "ending-outcome";
    item.dataset.outcome = row.key;

    const label = document.createElement("dt");
    label.textContent = row.label;

    const value = document.createElement("dd");
    value.textContent = row.value;

    item.append(label, value);
    outcomes.append(item);
  }

  section.append(eyebrow, title, rule, outcomesHeading, outcomes);
  return section;
}

function visibleHistory() {
  let start = 0;
  for (let index = 0; index < state.history.length; index += 1) {
    if (state.history[index].kind === "clear") start = index + 1;
  }
  return state.history.slice(start);
}

function renderLog({ preserveScroll = false } = {}) {
  const previousScroll = window.scrollY;
  const fragment = document.createDocumentFragment();

  for (const event of visibleHistory()) {
    if (event.kind === "act") {
      fragment.append(createActDivider(event.act));
    } else if (event.kind === "message") {
      fragment.append(createMessageElement(event));
    } else if (event.kind === "choice") {
      fragment.append(createChoiceEcho(event));
    } else if (event.kind === "journal") {
      fragment.append(createJournalCard(event));
    }
  }

  const summary = createEndingSummary();
  if (summary) fragment.append(summary);

  dom.log.replaceChildren(fragment);

  if (preserveScroll) {
    window.scrollTo({ top: previousScroll, left: 0, behavior: "auto" });
  }
}

/* ------------------------------------------------------------
   Кнопки и переходы
   ------------------------------------------------------------ */

function renderControls({ focusFirst = false } = {}) {
  const copy = ui();
  const node = getNode(state);
  dom.controls.replaceChildren();

  if (node.prompt && !state.ending && !node.blackout) {
    dom.prompt.hidden = false;
    dom.prompt.textContent = pick(node.prompt, lang);
  } else {
    dom.prompt.hidden = true;
    dom.prompt.textContent = "";
  }

  if (state.ending) {
    const restart = document.createElement("button");
    restart.type = "button";
    restart.className = "action action--restart";
    restart.dataset.action = "restart";
    restart.textContent = copy.restart;
    restart.addEventListener("click", handleRestart);
    dom.controls.append(restart);
  } else if (!node.blackout) {
    const choices = availableChoices(state);

    if (choices.length > 0) {
      const originNode = state.nodeId;
      for (const choice of choices) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = ["action", choice.cls ? `action--${choice.cls}` : ""]
          .filter(Boolean)
          .join(" ");
        button.dataset.choiceId = choice.id;
        button.textContent = pick(choice.label, lang);
        button.addEventListener("click", () => {
          handleChoice(choice.id, originNode);
        });
        dom.controls.append(button);
      }
    } else if (node.next) {
      const originNode = state.nodeId;
      const next = document.createElement("button");
      next.type = "button";
      next.className = "action action--continue";
      next.dataset.action = "continue";
      next.textContent = copy.continue;
      next.addEventListener("click", () => handleContinue(originNode));
      dom.controls.append(next);
    }
  }

  if (focusFirst) {
    dom.controls.querySelector("button")?.focus({ preventScroll: true });
  }
}

function scrollToLatest() {
  window.requestAnimationFrame(() => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      left: 0,
      behavior: "auto",
    });
  });
}

function startTimedNode(node) {
  const expectedNode = state.nodeId;
  timer.start(node.timer.seconds * 1000, () => {
    if (state.nodeId !== expectedNode || state.ending) return;
    state = timeout(state, Date.now());
    present({ scroll: true, focusFirst: true });
  });
}

function startBlackout(node) {
  const run = ++blackoutRun;
  const expectedNode = state.nodeId;
  const copy = ui();
  let finished = false;
  let revealTimer = 0;
  let lineIndex = 0;

  dom.blackout.hidden = false;
  dom.blackout.setAttribute("aria-label", copy.blackoutAria);
  dom.blackoutSkip.textContent = copy.skipBlackout;
  dom.blackoutLines.replaceChildren();
  dom.game.inert = true;
  document.body.classList.add("is-blackout");

  function finish() {
    if (finished || run !== blackoutRun) return;
    finished = true;
    window.clearTimeout(revealTimer);
    blackoutRun += 1;
    dom.blackout.hidden = true;
    dom.game.inert = false;
    document.body.classList.remove("is-blackout");
    if (state.nodeId !== expectedNode) return;
    state = continueGame(state, Date.now());
    present({ scroll: true, focusFirst: true });
  }

  function revealNext() {
    if (finished || run !== blackoutRun) return;

    if (lineIndex >= node.blackout.lines.length) {
      revealTimer = window.setTimeout(finish, 1350);
      return;
    }

    const line = document.createElement("p");
    line.className = "blackout__line";
    line.textContent = pick(node.blackout.lines[lineIndex], lang);
    dom.blackoutLines.append(line);
    window.requestAnimationFrame(() => line.classList.add("is-visible"));
    lineIndex += 1;
    revealTimer = window.setTimeout(revealNext, 850);
  }

  dom.blackoutSkip.onclick = finish;
  revealTimer = window.setTimeout(revealNext, 220);
  window.setTimeout(() => {
    if (!finished && dom.blackoutSkip.isConnected) {
      dom.blackoutSkip.focus({ preventScroll: true });
    }
  }, 0);
}

function activateNode() {
  const node = getNode(state);
  if (!node || state.ending) return;
  if (node.blackout) {
    startBlackout(node);
  } else if (node.timer) {
    startTimedNode(node);
  }
}

function present({ scroll = false, focusFirst = false } = {}) {
  timer.stop();
  applyChrome();
  renderLog();
  renderControls({ focusFirst });
  if (scroll) scrollToLatest();
  activateNode();
}

function handleChoice(choiceId, originNode) {
  if (state.ending || state.nodeId !== originNode) return;
  timer.stop();
  try {
    state = choose(state, choiceId, Date.now());
  } catch (error) {
    console.error(error);
    return;
  }
  present({ scroll: true, focusFirst: true });
}

function handleContinue(originNode) {
  if (state.ending || state.nodeId !== originNode) return;
  timer.stop();
  try {
    state = continueGame(state, Date.now());
  } catch (error) {
    console.error(error);
    return;
  }
  present({ scroll: true, focusFirst: true });
}

function handleRestart() {
  if (!window.confirm(ui().restartConfirm)) return;
  timer.stop();
  for (const dialog of [dom.archiveDialog, dom.doctorDialog, dom.exportDialog]) {
    if (dialog.open) dialog.close();
  }
  state = startNewGame(Date.now());
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  present({ focusFirst: true });
}

function switchLanguage() {
  lang = lang === "ru" ? "en" : "ru";
  writeStorage(LANGUAGE_KEY, lang);
  applyChrome();
  renderLog({ preserveScroll: true });
  renderControls({ focusFirst: false });
  timer.refreshLabels();
}

function toggleTheme() {
  theme = theme === "dark" ? "light" : "dark";
  writeStorage(THEME_KEY, theme);
  applyChrome();
}

/* ------------------------------------------------------------
   Архив, досье, экспорт
   ------------------------------------------------------------ */

function renderArchiveDialog() {
  const copy = ui();
  dom.archiveTitle.textContent = copy.archiveTitle;
  dom.archiveSubtitle.textContent = copy.archiveSubtitle(state.journals.length, TOTAL_JOURNALS);
  dom.archiveClose.setAttribute("aria-label", copy.archiveClose);
  dom.archiveClose.title = copy.closeDialog;
  dom.archiveList.replaceChildren();

  const entries = journalEntries(state);
  if (entries.length === 0) {
    const empty = document.createElement("p");
    empty.className = "archive-empty";
    empty.textContent = copy.archiveEmpty;
    dom.archiveList.append(empty);
    return;
  }

  for (const journalId of entries) {
    const journal = STORY.journals[journalId];
    const item = document.createElement("article");
    item.className = "archive-item";

    const meta = document.createElement("p");
    meta.className = "archive-item__meta";
    meta.textContent = copy.archiveEntry(journal.order);

    const title = document.createElement("h3");
    title.className = "archive-item__title";
    title.textContent = pick(journal.title, lang);

    const body = document.createElement("p");
    body.className = "archive-item__text";
    body.textContent = pick(journal.text, lang);

    item.append(meta, title, body);
    dom.archiveList.append(item);
  }
}

function renderDoctorDialog() {
  const copy = ui();
  dom.doctorTitle.textContent = copy.doctorTitle;
  dom.doctorSubtitle.textContent = copy.doctorSubtitle;
  dom.doctorClose.setAttribute("aria-label", copy.closeDialog);
  dom.doctorClose.title = copy.closeDialog;
  dom.doctorBody.replaceChildren();

  for (const paragraph of copy.doctorParagraphs) {
    const p = document.createElement("p");
    p.textContent = paragraph;
    dom.doctorBody.append(p);
  }

  const note = document.createElement("p");
  note.className = "dossier-note";
  note.textContent = copy.doctorNote;
  dom.doctorBody.append(note);

  const status = document.createElement("dl");
  status.className = "doctor-status";
  const statusLabel = document.createElement("dt");
  statusLabel.textContent = copy.doctorStatusLabel;
  const statusValue = document.createElement("dd");
  statusValue.textContent = state.flags.awakenedDoctor ? copy.doctorAwake : copy.doctorAsleep;
  status.append(statusLabel, statusValue);
  dom.doctorBody.append(status);

  if (state.flags.awakenedDoctor) {
    const wakeNote = document.createElement("p");
    wakeNote.className = "doctor-wake-note";
    wakeNote.textContent = copy.doctorWakeNote;
    dom.doctorBody.append(wakeNote);
  }
}

function renderExportDialog() {
  const copy = ui();
  dom.exportTitle.textContent = copy.exportDialog.title;
  dom.exportSubtitle.textContent = copy.exportDialog.subtitle;
  dom.exportClose.setAttribute("aria-label", copy.exportDialog.close);
  dom.exportClose.title = copy.closeDialog;
  dom.exportPreview.setAttribute("aria-label", copy.exportDialog.previewAria);
  dom.exportDownload.textContent = copy.exportDialog.download;
  dom.exportCopy.textContent = copy.exportDialog.copy;
  dom.exportCancel.textContent = copy.exportDialog.cancel;
  dom.exportCancel.setAttribute("aria-label", copy.exportDialog.cancel);
  dom.exportPreview.textContent = buildExportText(state, lang, copy);
}

function openDialog(dialog) {
  timer.pause();
  if (!dialog.open) dialog.showModal();
}

function closeDialog(dialog) {
  if (dialog.open) dialog.close();
}

function exportFileName() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `purgatory_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
    now.getDate(),
  )}_${pad(now.getHours())}${pad(now.getMinutes())}.txt`;
}

function downloadExport() {
  const content = buildExportText(state, lang, ui());
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = exportFileName();
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fallbackCopy(content) {
  const textarea = document.createElement("textarea");
  textarea.value = content;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.append(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
}

async function copyExport() {
  const copy = ui();
  const content = buildExportText(state, lang, copy);
  let copied = false;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(content);
      copied = true;
    }
  } catch {
    copied = false;
  }

  if (!copied) copied = fallbackCopy(content);

  const message = copied ? copy.exportDialog.copied : copy.exportDialog.copyFailed;
  dom.exportCopy.textContent = message;
  showToast(message);
  window.setTimeout(() => {
    if (dom.exportDialog.open) dom.exportCopy.textContent = copy.exportDialog.copy;
  }, 1600);
}

function bindEvents() {
  dom.langButton.addEventListener("click", switchLanguage);
  dom.themeButton.addEventListener("click", toggleTheme);

  dom.archiveButton.setAttribute("aria-haspopup", "dialog");
  dom.archiveButton.setAttribute("aria-controls", "archive-dialog");
  dom.archiveButton.addEventListener("click", () => {
    renderArchiveDialog();
    openDialog(dom.archiveDialog);
  });

  dom.doctorButton.setAttribute("aria-haspopup", "dialog");
  dom.doctorButton.setAttribute("aria-controls", "doctor-dialog");
  dom.doctorButton.addEventListener("click", () => {
    renderDoctorDialog();
    openDialog(dom.doctorDialog);
  });

  dom.exportButton.setAttribute("aria-haspopup", "dialog");
  dom.exportButton.setAttribute("aria-controls", "export-dialog");
  dom.exportButton.addEventListener("click", () => {
    renderExportDialog();
    openDialog(dom.exportDialog);
  });

  dom.archiveClose.addEventListener("click", () => closeDialog(dom.archiveDialog));
  dom.doctorClose.addEventListener("click", () => closeDialog(dom.doctorDialog));
  dom.exportClose.addEventListener("click", () => closeDialog(dom.exportDialog));
  dom.exportCancel.addEventListener("click", () => closeDialog(dom.exportDialog));
  dom.exportDownload.addEventListener("click", downloadExport);
  dom.exportCopy.addEventListener("click", copyExport);

  for (const dialog of [dom.archiveDialog, dom.doctorDialog, dom.exportDialog]) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      timer.resume();
    });
  }
}

function init() {
  lang = initialLang();
  theme = initialTheme();
  bindEvents();
  state = startNewGame(Date.now());
  present();
}

init();
