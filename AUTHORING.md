# Writing a chapter: quick reference

Copy `1-1-integers.qmd` as a starting point. (This book uses the same engine as the Math 1040 eBook, plus two 0850 boxes and fraction answers.) Every chapter starts with:

```yaml
---
title: "1.3 - Decimals and Percents"
body-classes: chapter-page
---
```

`body-classes: chapter-page` makes the page heading read "Chapter 1.3 - ..."
while the sidebar keeps "1.2 - ...". Add the file to `_quarto.yml` under its unit.

## Mastery topics

Add `mastery` to the chapter's body classes and a gold "★ Mastery topic" tag appears
beside the chapter title:

```yaml
body-classes: chapter-page mastery
```

List the unit's mastery topics under `## Mastery topics` on its `unit-N.qmd` page.

## Sections and badges

```markdown
## Reading {.core time="6 min"}
## Worked Examples {.core time="5 min"}
## Self-Check {.core time="3 min"}
## Try It {.core time="4 min"}
## Extra Practice {.extra time="10 min"}
## Key Points
```

`.core` / `.extra` add the blue "Core" or gray "Extra practice" badge.
`## Heading {.deeper time="5 min"}` adds a teal "Deeper understanding · optional"
badge, for a whole optional section.
To move a section in or out of the core, change that one word.

## Callout boxes

| Write | You get | Starts |
|---|---|---|
| `::: cyu` | ✅ Check Your Understanding | open |
| `::: say` | 💬 Say It Like a Statistician (Unit 3 only) | open |
| `::: calc` | 🧮 Calculator Tips (generic; TI-30XS as the example) | collapsed |
| `::: watch` | ⚠️ Common Mistakes | open |
| `::: ti84` | 🧮 TI-84 Steps (kept from 1040; not used in 0850) | collapsed |
| `::: keypoints` | 📌 Remember | open |
| `::: {.bulb title="Your question or label"}` | 💡 Lightbulb | collapsed |
| `::: {.deeper title="Topic"}` | 🔭 Deeper Understanding (optional): Topic. Starts with a "you can skip this" note. Can hold explorers, tables and CYUs (use more colons on the outer box). | collapsed |

Each box ends with `:::`. You can override any default: `title="..."`, `collapse="true"`.
When one box holds another fenced block, give the outer box more colons (`::::`).

## Questions

**Multiple choice** (one correct answer, counted from 1; feedback is optional):

```markdown
:::: cyu
::: {.mc answer="2"}
Question text?

- Wrong option [Feedback shown if they pick this.]{.fb}
- Right option
- Another wrong option

::: explain
Shown once they get it right.
:::
:::
::::
```

**Dropdown blank** (inline, works inside tables; separate choices with `;`):

```markdown
[ ]{.choice options="Numeric;Categorical" answer="Numeric"}
[ ]{.choice options="Discrete;Continuous" answer="Discrete;Continuous" note="Why either works."}
```

List more than one answer to accept either. The `note` appears once they get it right;
add `hint="..."` to show a hint after a wrong pick.

**Number blank** (`tol` is the allowed error; `hint` shows after a wrong answer):

```markdown
[ ]{.num answer="0.124" tol="0.001" hint="Divide the count by the sample size."}
```

Students can type fractions (`3/4`, `-5/6`) and mixed numbers (`1 1/2`) in any number
blank. The answer can be a fraction too. Add `simplest="true"` to require a fully reduced
fraction (an equal but unreduced answer gets "write it in simplest form"):

```markdown
[ ]{.num answer="5/8" simplest="true"}
```

**Written answer** (student types, then compares with the model answer):

```markdown
::: written
Prompt text.

::: model
The model answer.
:::
:::
```

The compare button unlocks after 6 words. Change `MIN_WORDS` at the top
of `assets/book.js` for every question, or add `min-words="0"` to one question:
`::: {.written min-words="0"}`.

Several answer boxes with one model answer (revealed after every box is filled):
`::: {.written labels="Interpret r;Interpret r²"}`.

**Locked solution** (opens once every blank above it in the section has been tried):

```markdown
::: gated
::: {.bulb title="Full solution"}
...
:::
:::
```

Curves and custom windows (Unit 4):

```markdown
::: {.graph fn="x^2-5*x+4" dashed="2.5" points="2.5,-2.25" labels="true"}
:::
::: {.graph xfn="0.5*y^2-3" range="6"}          <!-- x as a function of y (sideways) -->
:::
::: {.graph fn="-16*x^2+40*x+12" xmin="0" xmax="3" ymin="0" ymax="40" xstep="0.25" ystep="5" xlabelstep="0.5" ylabelstep="10" xlabel="t (seconds)" ylabel="h (feet)"}
:::
```

`fn` takes `^`, `sqrt()`, `abs()`, `log()` (base 10), `ln()`, `exp()`; separate
several curves with `;`. `dashed` draws dashed vertical lines (lines of
symmetry). `plot-points` accepts the same window settings, and clicks snap to
`xstep`/`ystep`.

More explorers: `::: {.quad-explorer a="1" b="-2" c="-3"}`,
`::: {.exp-explorer a="100" b="1.10" tmax="20" unit="years"}`, and the die
roller `::: {.die-sim sides="6"}`.

Two graphs side by side (stacks on phones):

```markdown
::::: g-grid4
:::: g-cell
**Label** 
::: {.graph ...}
:::
::::
:::: g-cell
...
::::
:::::
```

## Point answers

`[ ]{.pt answer="0,3"}` makes a box where the student types a whole point,
like `(0, 3)`. Parentheses are required (with a nudge if they're missing), and a
single number gets "A point has two numbers". Use it for intercepts so students
practice writing $(0, 3)$, not just 3. Supports `tol` and `hint` like `.num`.

## Graphs and number lines (assets/graph.js)

Plain JavaScript, no webR, so they load instantly. The grid is -10 to 10 unless
you set `range`. Points are `x,y` pairs separated by `;`. Lines are `m,b`
pairs (slope, y-intercept).

```markdown
::: {.graph points="2,7;5,1" lines="0.5,-2" vlines="-4" segments="2,7,5,1" tri="2,7,5,1" labels="true"}
:::
```

`tri="x1,y1,x2,y2"` draws the dashed run/rise steps with labels. `labels="true"`
writes each point's coordinates.

Graded graph questions (they count for `::: gated`, like the other questions):

```markdown
::: {.plot-points answer="-4,3;2,-5;0,6"}     <!-- click to plot the exact set of points -->
<!-- add connect="curve" to join the student's points with a smooth curve as they plot,
     and curve="x^2-2*x-3" to draw the whole graph once the points are right (4.2A Try It) -->
<!-- labelpos="1,5:left:0:12;0,-3:right" moves a point's label (side, extra gap, drop in px);
     works on .graph and .plot-points -->
:::

::: {.graph-line answer="-2,4"}               <!-- click any two points on y = -2x + 4 -->
:::
```

Explorers (not graded):

```markdown
::: {.line-explorer m="1" b="2"}              <!-- sliders for m and b -->
:::
::: {.slope-explorer p1="-3,-2" p2="3,2"}     <!-- drag two points, see rise/run -->
:::
::: {.profit-explorer startup="2000" cost="1.50" price="5.00" item="necklaces"}
:::
```

Number lines for inequalities. Use `-inf` or `inf` for an open end; endpoints
are open dots unless you add `lo-closed="true"` or `hi-closed="true"`:

```markdown
::: {.numberline lo="-3" hi="6" lo-closed="true"}
:::
```

## Sentence templates

Give an SLS box an id so prompts elsewhere can link to it:
`::: {.say #sls-r}`, then `[Say It Like a Statistician template](#sls-r)`.


Inside a `say` box, mark the blanks with `[text]{.tmpl}`:

```markdown
"In the sample, there is a [strength and direction]{.tmpl} correlation between ..."
```

## Data (Unit 3)

`data/penguins.csv` (copy it from the 1040 book when Unit 3 is built). Use a normal R chunk (it runs when
the book is built, not in the student's browser) to show a table:

````markdown
```{r}
#| echo: false
births <- read.csv("data/births14.csv")
knitr::kable(head(births, 6))
```
````

## Static charts (drawn when the book is built)

`R/plots.R` holds shared plotting functions so every chart looks the same:
`bar_plot()`, `hist_plot()` (uses [a, b) bins to match frequency tables),
`box_plot()`, `scatter_plot()`, and `ti_fivenum()` (quartiles the TI-84 way).

````markdown
```{r}
#| include: false
source("R/plots.R")
```

```{r}
#| echo: false
#| fig-width: 6
#| fig-height: 3.6
#| fig-alt: "Describe the chart for screen readers."
hist_plot(births$weight, breaks = 0:11, xlab = "Birth weight (pounds)")
```
````

## Interactive charts (run in the student's browser)

Chapters 1.4–1.7 use `{ojs}` cells (Observable JavaScript, built into Quarto)
for the explorers: bar charts, histograms with a bin-width slider, scatterplots
with r, and the regression predictor. They load the CSV with
`FileAttachment("data/births14.csv").csv({typed: true})` and need no R or webR,
so they load instantly.


## Linking to the Data Explorer

Any page can open the Data Explorer with settings already chosen.

**Simple links** set the data set, variables and plot type:

```
[Data Explorer](data-explorer.html?data=births14&v1=weight&v2=habit&plot=box_group)
```

- `data`: `births14` or `penguins`
- `v1`, `v2`: variable names (`v2` is optional)
- `plot`: `hist`, `box`, `bar`, `scatter`, `box_group`, `hist_group`,
  `bar_stacked`, `bar_side`, `bar_fill`

**Full links** keep everything else too (bins, toggles, filters, labels,
colors). The easiest way to make one: set up the plot in the Data Explorer and
press **Copy link to this plot**, then paste the link into the chapter.

## Adding a variable or data set to the Data Explorer

Edit `data/explorer-meta.json`. Each variable needs a `name` (the CSV column),
`label` (axis label with units), `short` (lowercase phrase used in default
titles), `desc`, `type` (`numeric` or `categorical`), `kind`, `level`, and
either `min`/`max`/`missing` (numeric) or `levels`/`missing` (categorical;
`levels` sets the order of the categories). The data set pages build their
variable tables from the same file.

## Data preview table

Any page can show a preview of a CSV file (first rows, "Show all", "Hide"):

````
```{=html}
<div class="data-preview" data-src="data/births14.csv" data-rows="10" data-hide="whitemom"></div>
```
````

`data-rows` sets how many rows show at first; `data-hide` lists columns to
leave out, separated by `;`. The CSV must be in `data/`.
