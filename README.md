# Math 0850 interactive eBook

Quarto book + quarto-live, published to GitHub Pages. It uses the same engine,
boxes, question types, and layout as the Math 1040 eBook.

## One-time setup

1. Install [Quarto](https://quarto.org) and R, then in R: `install.packages(c("knitr", "rmarkdown"))`.
2. The quarto-live extension is already in `_extensions/r-wasm/live` (commit it).
3. Preview locally: `quarto preview`

## Publishing

Push to `main` on GitHub. The workflow in `.github/workflows/publish.yml`
renders the book and pushes it to the `gh-pages` branch. In the repo's
**Settings → Pages**, set the source to the `gh-pages` branch.

## Layout

| Path | What it is |
|---|---|
| `AUTHORING.md` | **How to write a chapter**: callouts, questions, badges. |
| `1-1-integers.qmd` | Prototype chapter. Copy it to start a new one. |
| `unit-N.qmd`, `N-N-*.qmd`, `N-review.qmd` | Unit intro pages, chapters, and unit reviews. |
| `assets/` | `callouts.lua` (callout shortcuts), `book.js` (interactive questions). |
| `styles.css` | Colors, icons, and question styling. |
| `formulas.qmd`, `data-penguins.qmd` | Reference pages (placeholders for now). |
| `_quarto.yml` | Book structure (add new chapters here). |
| `_variables.yml` | Book-wide values, such as the author name on the Welcome page. |
| `STATUS.md` | What's built, decisions, and what's next. |
