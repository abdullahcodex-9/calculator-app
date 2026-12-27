const test = require("node:test");
const assert = require("node:assert/strict");
const {
  evaluate,
  formatNumber,
  applyUnaryFunction,
} = require("./calculator.js");

test("basic arithmetic", () => {
  assert.equal(evaluate("2 + 3"), 5);
  assert.equal(evaluate("10 − 4"), 6);
  assert.equal(evaluate("6 × 7"), 42);
  assert.equal(evaluate("20 ÷ 4"), 5);
});

test("operator precedence and parentheses", () => {
  assert.equal(evaluate("2 + 3 × 4"), 14);
  assert.equal(evaluate("(2 + 3) × 4"), 20);
  assert.equal(evaluate("2 × (3 + (4 − 1))"), 12);
  assert.equal(evaluate("2^3 + 1"), 9);
  assert.equal(evaluate("2^3^2"), 512);
});

test("implicit multiplication", () => {
  assert.equal(evaluate("2(3 + 4)"), 14);
  assert.equal(evaluate("(2 + 1)(3 + 1)"), 12);
  assert.ok(Math.abs(evaluate("2π") - 2 * Math.PI) < 1e-10);
});

test("floating point precision cleanup", () => {
  assert.equal(evaluate("0.1 + 0.2"), 0.3);
  assert.equal(evaluate("0.3 − 0.1"), 0.2);
  assert.equal(formatNumber(0.1 + 0.2), "0.3");
});

test("negative and unary numbers", () => {
  assert.equal(evaluate("−5 + 3"), -2);
  assert.equal(evaluate("5 × (−2)"), -10);
  assert.equal(evaluate("−−7"), 7);
});

test("percentage calculations", () => {
  assert.equal(evaluate("50%"), 0.5);
  assert.equal(evaluate("200 + 10%"), 220);
  assert.equal(evaluate("200 − 10%"), 180);
  assert.equal(evaluate("200 × 10%"), 20);
  assert.equal(evaluate("50% + 50%"), 1);
});

test("scientific helpers", () => {
  assert.equal(evaluate("sqrt(9) + 1"), 4);
  assert.equal(applyUnaryFunction("sqrt", 16), 4);
  assert.equal(applyUnaryFunction("square", 9), 81);
  assert.equal(applyUnaryFunction("reciprocal", 4), 0.25);
});

test("error handling", () => {
  assert.throws(() => evaluate("10 ÷ 0"), /Cannot divide by 0/);
  assert.throws(() => applyUnaryFunction("reciprocal", 0), /Cannot divide by 0/);
  assert.throws(() => applyUnaryFunction("sqrt", -9), /Invalid sqrt input/);
  assert.throws(() => evaluate("sqrt(-4)"), /Invalid sqrt input/);
  assert.throws(() => evaluate("(2 + 3"), /Missing closing/);
  assert.throws(() => evaluate("5 +"), /Incomplete expression/);
  assert.throws(() => evaluate("1..2 + 3"), /Invalid number/);
});
