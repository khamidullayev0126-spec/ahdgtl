// Model nomi kodda emas — faqat AI_MODEL / AI_MODEL_FAST sozlamasidan
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { aiModel } = require("../ai-model");

test("aiModel: AI_MODEL_FAST bo'lmasa AI_MODEL, ikkalasi bo'lmasa bo'sh", () => {
  const save = { a: process.env.AI_MODEL, f: process.env.AI_MODEL_FAST };
  try {
    delete process.env.AI_MODEL; delete process.env.AI_MODEL_FAST;
    assert.equal(aiModel(), ""); assert.equal(aiModel(true), "");
    process.env.AI_MODEL = " katta ";
    assert.equal(aiModel(), "katta"); assert.equal(aiModel(true), "katta");
    process.env.AI_MODEL_FAST = "tez";
    assert.equal(aiModel(true), "tez"); assert.equal(aiModel(), "katta");
  } finally {
    for (const [k, v] of [["AI_MODEL", save.a], ["AI_MODEL_FAST", save.f]]) v === undefined ? delete process.env[k] : (process.env[k] = v);
  }
});

test("server kodida Claude model nomi yozilmagan", () => {
  for (const f of ["studio.js", "agent.js", "chat.js", "bot.js"]) {
    const src = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
    assert.doesNotMatch(src, /["']claude-(opus|sonnet|haiku|fable)[\w.-]*["']/, f);
  }
});
