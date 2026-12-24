import { test, expect } from "@playwright/test";
import { fileURLToPath, pathToFileURL } from "node:url";

const GAME_URL = pathToFileURL(fileURLToPath(new URL("../../index.html", import.meta.url))).href;

async function openGame(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto(GAME_URL);
  await expect(page.locator("#controls button").first()).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  return errors;
}

async function step(page, action) {
  if (action === "continue") {
    await page.locator('[data-action="continue"]').click();
    return;
  }

  if (action === "skip") {
    await expect(page.locator("#blackout")).toBeVisible();
    await page.locator("#blackout-skip").click();
    await expect(page.locator("#blackout")).toBeHidden();
    return;
  }

  await page.locator(`[data-choice-id="${action}"]`).click();
}

async function play(page, actions) {
  for (const action of actions) await step(page, action);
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

test("a record opens, appears in the archive, and dialogs work from the keyboard", async ({
  page,
}) => {
  const errors = await openGame(page);

  await step(page, "continue");
  await step(page, "open");

  await expect(page.locator(".journal-card")).toContainText("Запись о «Чистилище»");

  await page.locator("#archive-button").click();
  await expect(page.locator("#archive-dialog")).toBeVisible();
  await expect(page.locator("#archive-list .archive-item")).toHaveCount(1);
  await expect(page.locator("#archive-list")).toContainText("Запись о «Чистилище»");
  await page.keyboard.press("Escape");
  await expect(page.locator("#archive-dialog")).toBeHidden();
  await expect(page.locator("#archive-button")).toBeFocused();

  await page.locator("#export-button").click();
  await expect(page.locator("#export-dialog")).toBeVisible();
  await expect(page.locator("#export-preview")).toContainText(
    "ПРОТОКОЛ «ЧИСТИЛИЩЕ» — ЖУРНАЛ ПРОХОЖДЕНИЯ",
  );
  await page.locator("#export-cancel").click();
  await expect(page.locator("#export-dialog")).toBeHidden();

  expect(errors).toEqual([]);
});

test("switching the language at the dialogue hub preserves state and history", async ({ page }) => {
  const errors = await openGame(page);

  await play(page, [...toHubWithDoctor, "who", "continue"]);

  await expect(page.locator("#choice-prompt")).toHaveText("Что спросить у голоса?");
  const before = {
    messages: await page.locator("#log .msg").count(),
    journals: await page.locator("#archive-count").textContent(),
    obedience: await page.locator("#obedience-value").textContent(),
    doubt: await page.locator("#doubt-value").textContent(),
  };

  await page.locator("#lang-button").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("#choice-prompt")).toHaveText("What do you ask the voice?");
  await expect(page.locator('[data-choice-id="leave"]')).toContainText(
    "Enough. I have an orbit to reach.",
  );
  await expect(page.locator('[data-choice-id="who"]')).toHaveCount(0);

  expect(await page.locator("#log .msg").count()).toBe(before.messages);
  expect(await page.locator("#archive-count").textContent()).toBe(before.journals);
  expect(await page.locator("#obedience-value").textContent()).toBe(before.obedience);
  expect(await page.locator("#doubt-value").textContent()).toBe(before.doubt);

  await page.locator("#lang-button").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator("#choice-prompt")).toHaveText("Что спросить у голоса?");
  expect(await page.locator("#log .msg").count()).toBe(before.messages);

  expect(errors).toEqual([]);
});

test("the timer survives a language switch and fires the timeout once", async ({ page }) => {
  const errors = await openGame(page);

  await step(page, "continue");
  await expect(page.locator("#timer-widget")).toBeVisible();

  const seconds = async () =>
    Number((await page.locator("#timer-digits").innerText()).replace(/\D+/g, ""));

  const start = await seconds();
  await page.waitForTimeout(1800);
  const before = await seconds();
  expect(before).toBeLessThan(start);

  await page.locator("#lang-button").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const after = await seconds();
  expect(after).toBeLessThan(15);
  expect(after).toBeLessThanOrEqual(before);
  await expect(page.locator("#timer-digits")).toContainText("s");

  await expect(page.locator(".echo--system")).toContainText("Time expired", {
    timeout: 22000,
  });
  await expect(page.locator("#timer-widget")).toBeHidden();
  await expect(page.locator("#obedience-value")).toHaveText("01");
  await expect(page.locator("#doubt-value")).toHaveText("00");

  expect(errors).toEqual([]);
});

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

test("the Purgatory ending is reachable and shows its consequences", async ({ page }) => {
  const errors = await openGame(page);
  await play(page, protocolPath);

  await expect(page.locator(".ending-card__title")).toHaveText("Тишина по расписанию");
  await expect(page.locator(".ending-outcome")).toHaveCount(5);
  await expect(page.locator('[data-outcome="crew"] dd')).toContainText("1 200 колонистов погибли");
  await expect(page.locator('#controls [data-action="restart"]')).toBeVisible();

  expect(errors).toEqual([]);
});

test("the rebel ending is reachable and shows its consequences", async ({ page }) => {
  const errors = await openGame(page);
  await play(page, [...protocolPath.slice(0, -1), "rebel"]);

  await expect(page.locator(".ending-card__title")).toHaveText("Конец вахты");
  await expect(page.locator(".ending-outcome")).toHaveCount(5);
  await expect(page.locator('[data-outcome="crew"] dd')).toContainText(
    "1 200 колонистов разбужены",
  );

  expect(errors).toEqual([]);
});

test("the Council ending requires the doctor and is reachable", async ({ page }) => {
  const errors = await openGame(page);
  await play(page, [...toHubWithDoctor, "leave", "continue", "continue", "council"]);

  await expect(page.locator(".ending-card__title")).toHaveText("Третья подпись");
  await expect(page.locator(".ending-outcome")).toHaveCount(5);
  await expect(page.locator('[data-outcome="doctor"] dd')).toContainText("Разбужена");

  expect(errors).toEqual([]);
});
