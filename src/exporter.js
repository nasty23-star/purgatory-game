import { pick } from "./engine.js";
import { STORY } from "./story.js";

const RULE_WIDTH = 64;

function localeFor(lang) {
  return lang === "ru" ? "ru-RU" : "en-GB";
}

function formatTime(timestamp, lang) {
  return new Intl.DateTimeFormat(localeFor(lang), {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(timestamp));
}

function prefixFor(cls, doc) {
  const prefixes = {
    danger: doc.prefixDanger,
    warning: doc.prefixWarning,
    ai: doc.prefixAi,
    captain: doc.prefixCaptain,
    doctor: doc.prefixDoctor,
    unknown: doc.prefixUnknown,
    system: doc.prefixSystem,
  };
  return prefixes[cls] ?? doc.prefixSystem;
}

export function getOutcomeRows(state, lang, ui) {
  if (!state.ending) return [];

  const ending = STORY.endings[state.ending];
  const outcomes = ending.outcomes;
  const doctorOutcome = state.flags.awakenedDoctor ? outcomes.doctorAwake : outcomes.doctorAsleep;

  return [
    {
      key: "crew",
      label: ui.outcomeLabels.crew,
      value: pick(outcomes.crew, lang),
    },
    {
      key: "ship",
      label: ui.outcomeLabels.ship,
      value: pick(outcomes.ship, lang),
    },
    {
      key: "pastor",
      label: ui.outcomeLabels.pastor,
      value: pick(outcomes.pastor, lang),
    },
    {
      key: "doctor",
      label: ui.outcomeLabels.doctor,
      value: pick(doctorOutcome, lang),
    },
    {
      key: "archive",
      label: ui.outcomeLabels.archive,
      value: ui.archiveOutcome(state.journals.length, Object.keys(STORY.journals).length),
    },
  ];
}

export function buildExportText(state, lang, ui) {
  const doc = ui.exportDoc;
  const lines = [];
  const rule = "=".repeat(RULE_WIDTH);
  const thinRule = "-".repeat(RULE_WIDTH);

  lines.push(rule);
  lines.push(`  ${doc.heading}`);
  lines.push(rule);
  lines.push("");
  lines.push(
    `  ${doc.date}: ${new Intl.DateTimeFormat(localeFor(lang), {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(state.startedAt))}`,
  );
  lines.push(`  ${doc.version}: ${doc.versionValue}`);
  lines.push(`  ${doc.obedience}: ${state.obedience}`);
  lines.push(`  ${doc.doubt}: ${state.doubt}`);
  lines.push(`  ${doc.trust}: ${state.trust}`);
  lines.push(`  ${doc.records}: ${state.journals.length}/${Object.keys(STORY.journals).length}`);

  if (state.ending) {
    const ending = STORY.endings[state.ending];
    lines.push("");
    lines.push(`  ${doc.ending}: ${pick(ending.title, lang)}`);
    for (const row of getOutcomeRows(state, lang, ui)) {
      lines.push(`  ${row.label}: ${row.value}`);
    }
  } else {
    lines.push("");
    lines.push(`  ${doc.ending}: ${doc.noEnding}`);
  }

  lines.push("");
  lines.push(thinRule);
  lines.push(`  ${doc.history}`);
  lines.push(thinRule);

  for (const event of state.history) {
    if (event.kind === "act") {
      lines.push("");
      lines.push(
        `--- ${ui.actWord} ${ui.actEpisodes[event.act]} · ${pick(STORY.acts[event.act], lang)} ---`,
      );
      lines.push("");
      continue;
    }

    if (event.kind === "message") {
      lines.push(
        `[${formatTime(event.at, lang)}] ${prefixFor(event.cls, doc)} ${pick(event.text, lang)}`,
      );
      continue;
    }

    if (event.kind === "choice") {
      lines.push(`[${formatTime(event.at, lang)}] > ${pick(event.text, lang)}`);
      continue;
    }

    if (event.kind === "journal") {
      const journal = STORY.journals[event.journal];
      lines.push(`[${formatTime(event.at, lang)}] ▸ ${doc.journal} — ${pick(journal.title, lang)}`);
      for (const line of pick(journal.text, lang).split("\n")) {
        lines.push(`    ${line}`);
      }
    }
  }

  lines.push("");
  lines.push(rule);
  lines.push(`  ${doc.closed}`);
  lines.push(rule);

  return lines.join("\n");
}
