export const TO_HUB_WITH_DOCTOR = [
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

export const PROTOCOL_PATH = [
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

export const REBEL_PATH = [...PROTOCOL_PATH.slice(0, -1), "rebel"];

export const COUNCIL_PATH = [...TO_HUB_WITH_DOCTOR, "leave", "continue", "continue", "council"];
