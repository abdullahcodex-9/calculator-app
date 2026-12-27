(function () {
  "use strict";

  const { evaluate, formatNumber, applyUnaryFunction } = window.CalculatorEngine;

  const STORAGE_KEYS = {
    theme: "calculator_theme",
    history: "calculator_history",
  };
  const MAX_HISTORY = 30;
  const OPERATORS = new Set(["+", "−", "×", "÷", "^"]);

  const expressionEl = document.getElementById("expression");
  const resultEl = document.getElementById("result");
  const toastEl = document.getElementById("status-toast");
  const copyBtn = document.getElementById("copy-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const sciToggle = document.getElementById("sci-toggle");
  const sciBar = document.getElementById("scientific-bar");
  const historyToggle = document.getElementById("history-toggle");
  const historyPanel = document.getElementById("history-panel");
  const historyListEl = document.getElementById("history-list");
  const clearHistoryBtn = document.getElementById("clear-history-btn");

  let expression = "";
  let justEvaluated = false;
  let lastError = null;
  let toastTimer = null;
  let history = loadHistory();

  function loadHistory() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.history);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }

  function initTheme() {
    let theme = "dark";
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === "light" || saved === "dark") {
        theme = saved;
      } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
        theme = "light";
      }
    } catch {
      // Default to dark
    }
    document.documentElement.setAttribute("data-theme", theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {
      // Ignore storage errors
    }
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("visible");
    }, 1500);
  }

  function getLastNumberSegment(expr) {
    const match = expr.match(/([0-9.]+)$/);
    return match ? match[1] : "";
  }

  function autoScaleResult(text) {
    if (lastError) {
      resultEl.style.fontSize = "";
      return;
    }
    const len = text.length;
    if (len > 18) resultEl.style.fontSize = "1.45rem";
    else if (len > 14) resultEl.style.fontSize = "1.8rem";
    else if (len > 10) resultEl.style.fontSize = "2.15rem";
    else resultEl.style.fontSize = "";
  }

  function autoCloseParens(expr) {
    let open = 0;
    for (const ch of expr) {
      if (ch === "(") open += 1;
      else if (ch === ")" && open > 0) open -= 1;
    }
    return expr + ")".repeat(open);
  }

  function computePreview() {
    if (!expression || OPERATORS.has(expression.slice(-1))) return "";
    if (!/[+\-−×÷^%()π]/.test(expression)) return "";
    try {
      const value = evaluate(autoCloseParens(expression));
      return formatNumber(value);
    } catch {
      return "";
    }
  }

  function renderDisplay(overrideExpression) {
    if (lastError) {
      expressionEl.textContent = expression || "\u00A0";
      resultEl.textContent = lastError;
      resultEl.classList.add("is-error");
      autoScaleResult(lastError);
      return;
    }

    resultEl.classList.remove("is-error");

    if (justEvaluated && overrideExpression) {
      expressionEl.textContent = overrideExpression;
      const shown = expression || "0";
      resultEl.textContent = shown;
      autoScaleResult(shown);
      return;
    }

    const preview = computePreview();
    if (preview !== "") {
      expressionEl.textContent = expression;
      resultEl.textContent = preview;
      autoScaleResult(preview);
    } else {
      expressionEl.textContent = "\u00A0";
      const shown = expression || "0";
      resultEl.textContent = shown;
      autoScaleResult(shown);
    }
  }

  function renderHistory() {
    historyListEl.innerHTML = "";
    if (history.length === 0) {
      const empty = document.createElement("p");
      empty.className = "history-empty";
      empty.textContent = "No calculations yet.";
      historyListEl.appendChild(empty);
      return;
    }

    for (const item of history) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item";
      btn.title = "Click to reuse result";

      const exprSpan = document.createElement("span");
      exprSpan.className = "history-item-expr";
      exprSpan.textContent = `${item.expression} =`;

      const resSpan = document.createElement("span");
      resSpan.className = "history-item-res";
      resSpan.textContent = item.result;

      btn.appendChild(exprSpan);
      btn.appendChild(resSpan);
      btn.addEventListener("click", () => {
        expression = item.result;
        justEvaluated = true;
        lastError = null;
        renderDisplay(`${item.expression} =`);
      });

      historyListEl.appendChild(btn);
    }
  }

  function pushHistory(expr, res) {
    history.unshift({ expression: expr, result: res });
    if (history.length > MAX_HISTORY) {
      history = history.slice(0, MAX_HISTORY);
    }
    saveHistory();
    renderHistory();
  }

  function clearAll() {
    expression = "";
    justEvaluated = false;
    lastError = null;
    renderDisplay();
  }

  function backspace() {
    if (lastError) {
      clearAll();
      return;
    }
    if (justEvaluated) {
      expression = "";
      justEvaluated = false;
      renderDisplay();
      return;
    }
    if (expression.endsWith("sqrt(")) {
      expression = expression.slice(0, -5);
    } else {
      expression = expression.slice(0, -1);
    }
    renderDisplay();
  }

  function inputDigit(digit) {
    if (lastError || justEvaluated) {
      expression = "";
      lastError = null;
      justEvaluated = false;
    }
    expression += digit;
    renderDisplay();
  }

  function inputDecimal() {
    if (lastError || justEvaluated) {
      expression = "0";
      lastError = null;
      justEvaluated = false;
    }
    const segment = getLastNumberSegment(expression);
    if (segment.includes(".")) return;
    if (!segment) {
      expression += "0.";
    } else {
      expression += ".";
    }
    renderDisplay();
  }

  function inputOperator(op) {
    if (lastError) {
      lastError = null;
      expression = "";
    }
    justEvaluated = false;

    if (op === "%") {
      if (!expression || OPERATORS.has(expression.slice(-1)) || expression.endsWith("(")) {
        return;
      }
      expression += "%";
      renderDisplay();
      return;
    }

    if (!expression) {
      if (op === "−") {
        expression = "−";
        renderDisplay();
      }
      return;
    }

    const last = expression.slice(-1);
    if (last === "(" && op === "−") {
      expression += "−";
      renderDisplay();
      return;
    }

    if (OPERATORS.has(last)) {
      expression = expression.slice(0, -1) + op;
    } else if (last !== "(") {
      expression += op;
    }
    renderDisplay();
  }

  function inputInsert(value) {
    if (lastError) {
      lastError = null;
      expression = "";
    }
    if (justEvaluated && value === "π") {
      expression = "";
    }
    justEvaluated = false;
    expression += value;
    renderDisplay();
  }

  function toggleSign() {
    if (lastError) {
      clearAll();
      return;
    }
    if (!expression) {
      expression = "−";
      renderDisplay();
      return;
    }

    // Wrap or unwrap the current expression if it's a single value / just evaluated
    if (justEvaluated || /^[−-]?(?:[0-9.]+|π)$/.test(expression)) {
      if (expression.startsWith("−") || expression.startsWith("-")) {
        expression = expression.slice(1);
      } else {
        expression = "−" + expression;
      }
      justEvaluated = false;
      renderDisplay();
      return;
    }

    // Otherwise negate the trailing number segment
    const match = expression.match(/(.*?)([0-9.]+)$/);
    if (!match) return;
    const prefix = match[1];
    const num = match[2];
    if (prefix.endsWith("(−")) {
      expression = prefix.slice(0, -2) + num;
    } else {
      expression = `${prefix}(−${num})`;
    }
    renderDisplay();
  }

  function applyFunc(name) {
    if (lastError) {
      clearAll();
      return;
    }
    if (!expression) {
      if (name === "sqrt") {
        expression = "sqrt(";
        renderDisplay();
      }
      return;
    }
    try {
      const currentVal = evaluate(autoCloseParens(expression));
      const nextVal = applyUnaryFunction(name, currentVal);
      const formatted = formatNumber(nextVal);
      const labelMap = {
        sqrt: `√(${expression})`,
        square: `(${expression})²`,
        reciprocal: `1/(${expression})`,
      };
      const label = labelMap[name] || expression;
      pushHistory(label, formatted);
      expression = formatted;
      justEvaluated = true;
      lastError = null;
      renderDisplay(`${label} =`);
    } catch (err) {
      lastError = err.message || "Error";
      renderDisplay();
    }
  }

  function calculateResult() {
    if (!expression || lastError) return;
    const finalExpr = autoCloseParens(expression);
    try {
      const value = evaluate(finalExpr);
      const formatted = formatNumber(value);
      pushHistory(finalExpr, formatted);
      expression = formatted;
      justEvaluated = true;
      lastError = null;
      renderDisplay(`${finalExpr} =`);
    } catch (err) {
      lastError = err.message || "Error";
      renderDisplay();
    }
  }

  function copyResult() {
    const text = resultEl.textContent || "0";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast("Copied!"),
        () => showToast("Copy failed")
      );
      return;
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      showToast(ok ? "Copied!" : "Copy failed");
    } catch {
      showToast("Copy unavailable");
    }
  }

  function handleAction(btn) {
    const action = btn.dataset.action;
    const value = btn.dataset.value;

    switch (action) {
      case "digit":
        inputDigit(value);
        break;
      case "decimal":
        inputDecimal();
        break;
      case "operator":
        inputOperator(value);
        break;
      case "insert":
        inputInsert(value);
        break;
      case "func":
        applyFunc(value);
        break;
      case "negate":
        toggleSign();
        break;
      case "clear":
        clearAll();
        break;
      case "backspace":
        backspace();
        break;
      case "equals":
        calculateResult();
        break;
      default:
        break;
    }
  }

  function flashButton(selector) {
    const btn = document.querySelector(selector);
    if (!btn) return;
    btn.classList.add("is-active");
    setTimeout(() => btn.classList.remove("is-active"), 110);
  }

  document.querySelectorAll(".btn[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => handleAction(btn));
  });

  copyBtn.addEventListener("click", copyResult);
  themeToggle.addEventListener("click", toggleTheme);

  sciToggle.addEventListener("click", () => {
    const isHidden = sciBar.hidden;
    sciBar.hidden = !isHidden;
    sciToggle.setAttribute("aria-pressed", String(isHidden));
  });

  historyToggle.addEventListener("click", () => {
    const isHidden = historyPanel.hidden;
    historyPanel.hidden = !isHidden;
    historyToggle.setAttribute("aria-pressed", String(isHidden));
  });

  clearHistoryBtn.addEventListener("click", () => {
    history = [];
    saveHistory();
    renderHistory();
    showToast("History cleared");
  });

  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const key = event.key;

    if (/^[0-9]$/.test(key)) {
      inputDigit(key);
      flashButton(`.btn[data-action="digit"][data-value="${key}"]`);
    } else if (key === ".") {
      inputDecimal();
      flashButton('.btn[data-action="decimal"]');
    } else if (key === "+") {
      inputOperator("+");
      flashButton('.btn[data-action="operator"][data-value="+"]');
    } else if (key === "-") {
      inputOperator("−");
      flashButton('.btn[data-action="operator"][data-value="−"]');
    } else if (key === "*") {
      inputOperator("×");
      flashButton('.btn[data-action="operator"][data-value="×"]');
    } else if (key === "/") {
      event.preventDefault();
      inputOperator("÷");
      flashButton('.btn[data-action="operator"][data-value="÷"]');
    } else if (key === "%") {
      inputOperator("%");
      flashButton('.btn[data-action="operator"][data-value="%"]');
    } else if (key === "^") {
      inputOperator("^");
    } else if (key === "(" || key === ")") {
      inputInsert(key);
    } else if (key === "Enter" || key === "=") {
      event.preventDefault();
      calculateResult();
      flashButton('.btn[data-action="equals"]');
    } else if (key === "Backspace") {
      backspace();
      flashButton('.btn[data-action="backspace"]');
    } else if (key === "Escape" || key === "Delete") {
      clearAll();
      flashButton('.btn[data-action="clear"]');
    } else if (key.toLowerCase() === "s") {
      sciToggle.click();
    } else if (key.toLowerCase() === "h") {
      historyToggle.click();
    } else if (key.toLowerCase() === "t") {
      toggleTheme();
    }
  });

  initTheme();
  renderHistory();
  renderDisplay();
})();
