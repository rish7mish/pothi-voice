import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCommand } from "./commands";
import { addNote, applyAction } from "./edit";
import { toNumber } from "./hindi";
import type { PageText } from "./types";

test("numbers", () => {
  assert.equal(toNumber("छठे"), 6);
  assert.equal(toNumber("६"), 6);
  assert.equal(toNumber("four"), 4);
  assert.equal(toNumber("चार"), 4);
  assert.equal(toNumber("राम"), null);
});

test("replace commands, Hindi and English", () => {
  assert.deepEqual(parseCommand("करोणो की जगह करोड़ों लिखो"), { type: "replace", target: "करोणो", value: "करोड़ों", para: undefined });
  assert.deepEqual(parseCommand("Replace करोणो with करोड़ों."), { type: "replace", target: "करोणो", value: "करोड़ों", para: undefined });
  assert.deepEqual(parseCommand("तीसरे पैराग्राफ में यज्ञो को यज्ञों करो"), { type: "replace", target: "यज्ञो", value: "यज्ञों", para: 2 });
});

test("deletions", () => {
  assert.deepEqual(parseCommand("छठे पैराग्राफ का आखिरी वाक्य हटाओ"), { type: "delete_sentence", which: "last", para: 5 });
  assert.deepEqual(parseCommand("paragraph 2 delete"), { type: "delete_para", para: 1 });
  assert.deepEqual(parseCommand("उनके हटाओ"), { type: "delete_word", target: "उनके", para: undefined });
});

test("navigation, notes and replies", () => {
  assert.equal(parseCommand("अगला पन्ना")?.type, "next_page");
  assert.equal(parseCommand("next page")?.type, "next_page");
  assert.equal(parseCommand("वापस करो")?.type, "undo");
  assert.equal(parseCommand("पूरा हुआ।")?.type, "done");
  assert.deepEqual(parseCommand("पैराग्राफ चार"), { type: "focus", para: 3 });
  assert.deepEqual(parseCommand("इसका अर्थ जोड़ो"), { type: "note_start", para: undefined });
  assert.equal(parseCommand("बस")?.type, "note_end");
  assert.equal(parseCommand("हाँ")?.type, "yes");
  assert.deepEqual(parseCommand("दो"), { type: "choose", index: 1 });
  assert.equal(parseCommand("आज मौसम अच्छा है"), null);
});

const page: PageText = {
  paras: ["राजा ने करोणो रुपये दान किए। सब प्रसन्न हुए।", "यज्ञो मे भगवान आए। देवता भी आए।"],
  notes: {},
  uncertain: ["करोणो"],
};

test("replace finds the paragraph by itself and clears the uncertain mark", () => {
  const r = applyAction(page, { type: "replace", target: "करोणो", value: "करोड़ों" }, null);
  assert.equal(r.kind, "applied");
  if (r.kind !== "applied") return;
  assert.equal(r.para, 0);
  assert.equal(r.text.paras[0], "राजा ने करोड़ों रुपये दान किए। सब प्रसन्न हुए।");
  assert.deepEqual(r.text.uncertain, []);
});

test("a misheard word offers the closest matches", () => {
  const r = applyAction(page, { type: "replace", target: "करोनो", value: "करोड़ों", para: 0 }, null);
  assert.equal(r.kind, "applied"); // loose match treats ण and न alike
  const r2 = applyAction(page, { type: "replace", target: "करोड़", value: "करोड़ों", para: 0 }, null);
  assert.equal(r2.kind, "choose");
  if (r2.kind === "choose") assert.equal(r2.candidates[0], "करोणो");
});

test("sentence and paragraph deletion", () => {
  const r = applyAction(page, { type: "delete_sentence", which: "last", para: 1 }, null);
  assert.equal(r.kind, "applied");
  if (r.kind === "applied") assert.equal(r.text.paras[1], "यज्ञो मे भगवान आए।");
  assert.equal(applyAction(page, { type: "delete_para", para: 1 }, null).kind, "confirm");
  assert.equal(applyAction(page, { type: "delete_sentence", which: "last" }, null).kind, "ask_para");
});

test("notes stay with their paragraph", () => {
  const withNote = addNote(page, 1, "यहाँ यज्ञ का अर्थ है");
  const r = applyAction(withNote, { type: "delete_para", para: 0 }, null);
  assert.equal(r.kind, "confirm");
  if (r.kind === "confirm") assert.equal(r.text.notes[0], "यहाँ यज्ञ का अर्थ है");
});
