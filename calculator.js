(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.CalculatorEngine = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const OPERATOR_MAP = {
    "×": "*",
    "÷": "/",
    "−": "-",
    "–": "-",
    "—": "-",
    "π": "PI",
  };

  function normalizeExpression(raw) {
    let out = String(raw || "").trim();
    for (const [symbol, ascii] of Object.entries(OPERATOR_MAP)) {
      out = out.split(symbol).join(ascii);
    }
    return out;
  }

  function cleanNumber(num) {
    if (!Number.isFinite(num)) {
      throw new Error("Result is out of range");
    }
    if (Object.is(num, -0) || Math.abs(num) < 1e-14) {
      return 0;
    }
    const rounded = Number(num.toPrecision(12));
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  function formatNumber(num) {
    const cleaned = cleanNumber(num);
    const abs = Math.abs(cleaned);
    if (abs !== 0 && (abs >= 1e12 || abs < 1e-7)) {
      return cleaned.toExponential(6).replace(/\.?0+e/, "e");
    }
    return String(cleaned);
  }

  function tokenize(input) {
    const expr = normalizeExpression(input).replace(/\s+/g, "");
    if (!expr) {
      throw new Error("Empty expression");
    }

    const tokens = [];
    let i = 0;

    while (i < expr.length) {
      const ch = expr[i];

      if (/[0-9.]/.test(ch)) {
        let numStr = "";
        let dotCount = 0;
        while (i < expr.length && /[0-9.]/.test(expr[i])) {
          if (expr[i] === ".") {
            dotCount += 1;
            if (dotCount > 1) {
              throw new Error("Invalid number");
            }
          }
          numStr += expr[i];
          i += 1;
        }
        if (numStr === ".") {
          throw new Error("Invalid number");
        }
        const value = Number(numStr);
        if (!Number.isFinite(value)) {
          throw new Error("Invalid number");
        }
        tokens.push({ type: "number", value });
        continue;
      }

      if (expr.slice(i, i + 2) === "PI") {
        tokens.push({ type: "number", value: Math.PI });
        i += 2;
        continue;
      }

      if (expr.slice(i, i + 4) === "sqrt") {
        tokens.push({ type: "func", value: "sqrt" });
        i += 4;
        continue;
      }

      if ("+-*/^%".includes(ch)) {
        tokens.push({ type: "op", value: ch });
        i += 1;
        continue;
      }

      if (ch === "(" || ch === ")") {
        tokens.push({ type: "paren", value: ch });
        i += 1;
        continue;
      }

      throw new Error(`Unexpected character: ${ch}`);
    }

    // Insert implicit multiplication (e.g., 2(3), (2)(3), 2π, 2sqrt(9), )2)
    const expanded = [];
    for (let j = 0; j < tokens.length; j += 1) {
      const curr = tokens[j];
      const prev = expanded[expanded.length - 1];
      if (prev) {
        const prevEndsValue =
          prev.type === "number" ||
          (prev.type === "paren" && prev.value === ")") ||
          (prev.type === "op" && prev.value === "%");
        const currStartsValue =
          curr.type === "number" ||
          curr.type === "func" ||
          (curr.type === "paren" && curr.value === "(");
        if (prevEndsValue && currStartsValue) {
          expanded.push({ type: "op", value: "*" });
        }
      }
      expanded.push(curr);
    }

    return expanded;
  }

  function evaluate(expression) {
    const tokens = tokenize(expression);
    let pos = 0;

    function peek() {
      return tokens[pos];
    }

    function consume() {
      const tok = tokens[pos];
      pos += 1;
      return tok;
    }

    // Grammar (lowest to highest precedence):
    // expr       := term (('+' | '-') term)*
    // term       := unary (('*' | '/') unary)*
    // unary      := ('+' | '-') unary | power
    // power      := postfix ('^' unary)?
    // postfix    := primary ('%')*
    // primary    := number | 'sqrt' '(' expr ')' | '(' expr ')'

    function parseExpr() {
      let left = parseTerm();

      while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const right = parseTerm();

        // Intuitive calculator percentage: 200 + 10% => 220, 200 - 10% => 180
        // Keep 50% + 50% => 1 (don't compound when left is itself a bare percent).
        const rightVal =
          right.isPercent && !left.isPercent ? left.value * right.value : right.value;

        left = {
          value: op === "+" ? left.value + rightVal : left.value - rightVal,
          isPercent: false,
        };
      }

      return left;
    }

    function parseTerm() {
      let left = parseUnary();

      while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/")) {
        const op = consume().value;
        const right = parseUnary();

        if (op === "/") {
          if (right.value === 0) {
            throw new Error("Cannot divide by 0");
          }
          left = { value: left.value / right.value, isPercent: false };
        } else {
          left = { value: left.value * right.value, isPercent: false };
        }
      }

      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const operand = parseUnary();
        return {
          value: op === "-" ? -operand.value : operand.value,
          isPercent: operand.isPercent,
        };
      }
      return parsePower();
    }

    function parsePower() {
      const base = parsePostfix();
      if (peek() && peek().type === "op" && peek().value === "^") {
        consume();
        const exponent = parseUnary();
        const result = Math.pow(base.value, exponent.value);
        if (!Number.isFinite(result)) {
          throw new Error("Invalid power operation");
        }
        return { value: result, isPercent: false };
      }
      return base;
    }

    function parsePostfix() {
      let node = parsePrimary();
      let isPercent = false;

      while (peek() && peek().type === "op" && peek().value === "%") {
        consume();
        node = { value: node.value / 100, isPercent: true };
        isPercent = node.isPercent;
      }

      return { value: node.value, isPercent };
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) {
        throw new Error("Incomplete expression");
      }

      if (tok.type === "number") {
        consume();
        return { value: tok.value, isPercent: false };
      }

      if (tok.type === "func" && tok.value === "sqrt") {
        consume();
        const open = peek();
        if (!open || open.type !== "paren" || open.value !== "(") {
          throw new Error("Expected '(' after sqrt");
        }
        consume();
        const inner = parseExpr();
        const close = peek();
        if (!close || close.type !== "paren" || close.value !== ")") {
          throw new Error("Missing closing ')'");
        }
        consume();
        if (inner.value < 0) {
          throw new Error("Invalid sqrt input");
        }
        return { value: Math.sqrt(inner.value), isPercent: false };
      }

      if (tok.type === "paren" && tok.value === "(") {
        consume();
        const inner = parseExpr();
        const close = peek();
        if (!close || close.type !== "paren" || close.value !== ")") {
          throw new Error("Missing closing ')'");
        }
        consume();
        return { value: inner.value, isPercent: false };
      }

      throw new Error("Invalid expression");
    }

    const result = parseExpr();
    if (pos < tokens.length) {
      throw new Error("Invalid expression");
    }

    return cleanNumber(result.value);
  }

  function applyUnaryFunction(name, value) {
    const num = Number(value);
    if (!Number.isFinite(num)) {
      throw new Error("Invalid input");
    }
    switch (name) {
      case "sqrt":
        if (num < 0) throw new Error("Invalid sqrt input");
        return cleanNumber(Math.sqrt(num));
      case "square":
        return cleanNumber(num * num);
      case "reciprocal":
        if (num === 0) throw new Error("Cannot divide by 0");
        return cleanNumber(1 / num);
      default:
        throw new Error(`Unknown function: ${name}`);
    }
  }

  return {
    evaluate,
    formatNumber,
    cleanNumber,
    applyUnaryFunction,
    normalizeExpression,
  };
});
