import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const indexPath = path.join(root, "index.html");

let jsdomModule;
try {
  jsdomModule = await import("jsdom");
} catch {
  // Some pnpm installations on Windows expose junctions in a way Node's ESM
  // resolver does not follow. Loading the already-installed package entry
  // directly keeps the test suite portable without changing project layout.
  const pnpmDir = path.join(root, "node_modules", ".pnpm");
  const jsdomDir = readdirSync(pnpmDir).find((name) => name.startsWith("jsdom@"));
  const fallback = jsdomDir
    ? path.join(pnpmDir, jsdomDir, "node_modules", "jsdom", "lib", "api.js")
    : "";
  if (!fallback || !existsSync(fallback)) throw new Error("jsdom is not installed");
  jsdomModule = await import(pathToFileURL(fallback).href);
}

const { JSDOM, VirtualConsole } = jsdomModule;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function installDialogShim(window) {
  const prototype = window.HTMLDialogElement?.prototype;
  if (!prototype) return;

  prototype.showModal = function showModal() {
    if (this.hasAttribute("open")) return;
    this.setAttribute("open", "");
    this.dispatchEvent(new window.Event("open"));
  };

  prototype.close = function close(returnValue = "") {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.returnValue = returnValue;
    this.dispatchEvent(new window.Event("close"));
  };
}

function loadGame(t, { lang = "ru" } = {}) {
  const html = readFileSync(indexPath, "utf8");
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => {
    // jsdom reports unsupported CSS (for example color-mix) as jsdomError.
    // Script errors are captured through window.onerror below.
    if (error.type === "unhandled exception") errors.push(error);
  });

  const dom = new JSDOM(html, {
    // A normal origin keeps localStorage available in jsdom. The page itself
    // is still the same single-file build that is opened from disk.
    url: "https://purgatory.test/index.html",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      window.localStorage.setItem("purgatory-lang", lang);
      window.localStorage.setItem("purgatory-theme", "dark");
      window.scrollTo = () => {};
      window.confirm = () => true;
      window.URL.createObjectURL = () => "blob:test";
      window.URL.revokeObjectURL = () => {};
      installDialogShim(window);
      window.addEventListener("error", (event) => {
        errors.push(event.error ?? new Error(event.message));
      });
    },
  });

  t.after(() => dom.window.close());
  return { dom, document: dom.window.document, window: dom.window, errors };
}

function click(document, selector) {
  const element = document.querySelector(selector);
  assert.ok(element, `Missing element for click: ${selector}`);
  element.click();
  return element;
}

async function step(document, action) {
  if (action === "continue") {
    click(document, '[data-action="continue"]');
    return;
  }
  if (action === "skip") {
    click(document, "#blackout-skip");
    return;
  }
  click(document, `[data-choice-id="${action}"]`);
}

async function play(document, actions) {
  for (const action of actions) await step(document, action);
}

const toHubWithDoctor = [
  "continue",
  "open",
  "continue",
  "continue",
  "archive",
  "continue",
  "continue",
  "doctor",
  "continue",
  "skip",
  "continue",
  "continue",
];

const protocolPath = [
  "continue",
  "ignore",
  "continue",
  "continue",
  "obey",
  "continue",
  "continue",
  "isolate",
  "continue",
  "skip",
  "continue",
  "continue",
  "leave",
  "continue",
  "continue",
  "protocol",
];

test("the built page boots, opens a record and renders it in the archive", (t) => {
  const { document, errors } = loadGame(t);

  assert.equal(document.documentElement.lang, "ru");
  assert.ok(document.querySelector("[data-action='continue']"));
  click(document, "[data-action='continue']");
  click(document, "[data-choice-id='open']");

  assert.ok(document.querySelector(".journal-card"));
  assert.match(document.querySelector(".journal-card").textContent, /Запись о «Чистилище»/);
  assert.equal(document.querySelector("#archive-count").textContent, "1/4");

  click(document, "#archive-button");
  assert.ok(document.querySelector("#archive-dialog").open);
  assert.equal(document.querySelectorAll("#archive-list .archive-item").length, 1);
  assert.match(document.querySelector("#archive-list").textContent, /Запись о «Чистилище»/);
  click(document, "#archive-close");
  assert.equal(document.querySelector("#archive-dialog").open, false);

  click(document, "#export-button");
  assert.ok(document.querySelector("#export-dialog").open);
  assert.match(
    document.querySelector("#export-preview").textContent,
    /ПРОТОКОЛ «ЧИСТИЛИЩЕ» — ЖУРНАЛ ПРОХОЖДЕНИЯ/,
  );
  click(document, "#export-cancel");
  assert.equal(document.querySelector("#export-dialog").open, false);

  assert.deepEqual(errors, []);
});

test("switching the language at the hub keeps the same state and history", async (t) => {
  const { document, errors } = loadGame(t);

  await play(document, [...toHubWithDoctor, "who", "continue"]);
  assert.equal(document.querySelector("#choice-prompt").textContent, "Что спросить у голоса?");

  const before = {
    messages: document.querySelectorAll("#log .msg").length,
    journals: document.querySelector("#archive-count").textContent,
    obedience: document.querySelector("#obedience-value").textContent,
    doubt: document.querySelector("#doubt-value").textContent,
    ending: Boolean(document.querySelector(".ending-card")),
  };
  assert.equal(before.journals, "3/4");
  assert.equal(before.doubt, "05");
  assert.equal(before.ending, false);

  click(document, "#lang-button");
  assert.equal(document.documentElement.lang, "en");
  assert.equal(document.querySelector("#choice-prompt").textContent, "What do you ask the voice?");
  assert.match(
    document.querySelector('[data-choice-id="leave"]').textContent,
    /Enough\. I have an orbit to reach\./,
  );
  assert.equal(document.querySelector('[data-choice-id="who"]'), null);
  assert.equal(document.querySelectorAll("#log .msg").length, before.messages);
  assert.equal(document.querySelector("#archive-count").textContent, before.journals);
  assert.equal(document.querySelector("#obedience-value").textContent, before.obedience);
  assert.equal(document.querySelector("#doubt-value").textContent, before.doubt);

  click(document, "#lang-button");
  assert.equal(document.documentElement.lang, "ru");
  assert.equal(document.querySelector("#choice-prompt").textContent, "Что спросить у голоса?");
  assert.equal(document.querySelectorAll("#log .msg").length, before.messages);

  assert.deepEqual(errors, []);
});

test("the running timer is not reset when its labels switch language", async (t) => {
  const { document, errors } = loadGame(t);

  click(document, "[data-action='continue']");
  assert.equal(document.querySelector("#timer-widget").hidden, false);
  const initial = document.querySelector("#timer-digits").textContent;
  assert.equal(initial, "15 с");

  await delay(1200);
  const before = Number(document.querySelector("#timer-digits").textContent.replace(/\D+/g, ""));
  assert.ok(before < 15);

  click(document, "#lang-button");
  const after = Number(document.querySelector("#timer-digits").textContent.replace(/\D+/g, ""));
  assert.equal(document.documentElement.lang, "en");
  assert.ok(after < 15);
  assert.ok(after <= before);
  assert.match(document.querySelector("#timer-digits").textContent, /s$/);
  assert.equal(document.querySelector("#timer-widget").hidden, false);

  assert.deepEqual(errors, []);
});

test("opening a dialog pauses the countdown and closing it resumes the clock", async (t) => {
  const { document, errors } = loadGame(t);
  const readSeconds = () =>
    Number(document.querySelector("#timer-digits").textContent.replace(/\D+/g, ""));

  click(document, "[data-action='continue']");
  await delay(1200);
  const beforeOpening = readSeconds();
  assert.ok(beforeOpening < 15);
  assert.ok(beforeOpening > 0);

  click(document, "#archive-button");
  assert.ok(document.querySelector("#archive-dialog").open);
  await delay(1200);
  assert.equal(readSeconds(), beforeOpening);

  click(document, "#archive-close");
  await delay(1200);
  assert.ok(readSeconds() < beforeOpening);

  assert.deepEqual(errors, []);
});

test("each of the three endings can be reached through the rendered controls", async (t) => {
  for (const [pathActions, expectedTitle, expectedCrew] of [
    [protocolPath, "Тишина по расписанию", "1 200 колонистов погибли"],
    [[...protocolPath.slice(0, -1), "rebel"], "Конец вахты", "1 200 колонистов разбужены"],
    [
      [...toHubWithDoctor, "leave", "continue", "continue", "council"],
      "Третья подпись",
      "1 200 спят под надзором Совета",
    ],
  ]) {
    const { document, errors } = loadGame(t);
    await play(document, pathActions);

    assert.equal(document.querySelector(".ending-card__title")?.textContent, expectedTitle);
    assert.equal(document.querySelectorAll(".ending-outcome").length, 5);
    assert.match(
      document.querySelector('[data-outcome="crew"] dd').textContent,
      new RegExp(expectedCrew),
    );
    assert.ok(document.querySelector('#controls [data-action="restart"]'));
    assert.deepEqual(errors, []);
  }
});

test("a fresh game shows the truthful number of records", (t) => {
  const { document, errors } = loadGame(t);
  assert.equal(document.querySelector("#archive-count").textContent, "0/4");
  assert.equal(document.querySelectorAll(".ending-card").length, 0);
  assert.match(document.querySelector("#archive-label").textContent, /АРХИВ/);
  assert.deepEqual(errors, []);
});
