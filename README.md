# Calculator App

A clean, responsive, fully working calculator web app built with plain **HTML, CSS, and JavaScript** (zero dependencies).

## Features

- **Basic & Scientific Arithmetic**: Addition (`+`), subtraction (`−`), multiplication (`×`), division (`÷`), percentages (`%`), sign toggle (`±`), decimals, parentheses, square root (`√x`), square (`x²`), exponent (`xʸ`), reciprocal (`1/x`), and `π`.
- **Safe Expression Parser**: Uses a custom recursive-descent parser in `calculator.js` (no `eval()`) with proper operator precedence, implicit multiplication, and floating-point precision cleanup (e.g. `0.1 + 0.2 = 0.3`).
- **Live Preview**: Shows the calculated result as you type before pressing `=`.
- **Intuitive Percentages**: Supports both standalone (`50% = 0.5`) and contextual (`200 + 10% = 220`, `200 − 10% = 180`).
- **Calculation History**: Saves up to 30 recent calculations in `localStorage`. Click any entry to reuse the result.
- **Light & Dark Themes**: Toggle anytime (remembers your choice).
- **Full Keyboard Support**:
  - `0–9`, `.`, `+`, `-`, `*`, `/`, `%`, `^`, `(`, `)`
  - `Enter` or `=` to evaluate
  - `Backspace` to delete last entry
  - `Esc` or `Delete` to clear all
  - `S` to toggle scientific mode, `H` to toggle history, `T` to switch theme
- **Copy Result**: One-click copy button in the display.

## Run Locally

Just open `index.html` in any web browser—no build step or install required!

## Run Tests

Requires Node.js 18+:

```bash
node --test
```

## Deploy to GitHub Pages

1. Go to your repository **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose the `main` branch and `/ (root)` folder, then click **Save**.
4. Your calculator will be live at `https://abdullahcodex-9.github.io/calculator-app/`.

## Project Structure

- `index.html` — App layout and accessible markup
- `style.css` — Responsive styling with dark/light themes
- `calculator.js` — Safe expression parser and math helpers
- `app.js` — UI interactions, keyboard shortcuts, theme, and history
- `calculator.test.js` — Automated unit tests (`node --test`)

## License

MIT
