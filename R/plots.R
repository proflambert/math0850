# =============================================================================
# Math 0850 eBook: static charts drawn when the book is BUILT (not in webR).
# Use in a chapter:   source("R/plots.R")   inside an {r} chunk with include: false
# Base R only. Histograms use [a, b) bins so they match the frequency tables.
# =============================================================================

pal <- list(main = "#2b5d8a", accent = "#d1495b", light = "#9cc3e4",
            grid = "grey88", text = "#2b3a55",
            groups = c(Adelie = "#2b5d8a", Chinstrap = "#e09f3e", Gentoo = "#5b8c5a"))

penguins <- read.csv("data/penguins.csv")[, -1]

book_par <- function(...) par(mar = c(4.2, 4.2, 2.5, 1), las = 1, bty = "l",
                              col.axis = pal$text, col.lab = pal$text, ...)

# Bar chart of counts (or proportions); bars in the given order
bar_plot <- function(x, prop = FALSE, xlab = "", main = "", order = NULL, cols = pal$main) {
  t <- table(x)
  if (!is.null(order)) t <- t[order]
  if (prop) t <- prop.table(t)
  book_par()
  b <- barplot(t, col = cols, border = NA, xlab = xlab, main = main,
               ylab = if (prop) "Proportion" else "Count", ylim = c(0, max(t) * 1.15))
  text(b, t, if (prop) formatC(t, format = "f", digits = 2) else t, pos = 3, cex = 0.9, col = pal$text)
  invisible(t)
}

# Pie chart labeled with percents
pie_plot <- function(x, main = "", order = NULL, cols = NULL) {
  t <- table(x); if (!is.null(order)) t <- t[order]
  pct <- round(100 * t / sum(t), 1)
  if (is.null(cols)) cols <- c(pal$main, "#e09f3e", "#5b8c5a", "#8250df", pal$accent)[seq_along(t)]
  par(mar = c(0.5, 0.5, 2, 0.5))
  pie(t, labels = paste0(names(t), "\n", pct, "%"), col = cols, border = "white", main = main,
      clockwise = TRUE, init.angle = 90, cex = 0.95, col.main = pal$text)
}

# Histogram with [a, b) bins
hist_plot <- function(x, breaks, xlab = "", main = "", col = pal$main) {
  book_par()
  hist(x, breaks = breaks, right = FALSE, col = col, border = "white", xaxt = "n",
       xlab = xlab, main = main, ylab = "Frequency")
  axis(1, at = breaks)
}

# Scatterplot, optionally with the regression line
scatter_plot <- function(x, y, xlab = "", ylab = "", main = "", line = FALSE, col = pal$main) {
  ok <- complete.cases(x, y)
  book_par()
  plot(x[ok], y[ok], pch = 19, cex = 0.6, col = adjustcolor(col, 0.55), xlab = xlab, ylab = ylab,
       main = main, cex.main = 1)
  if (line) abline(lm(y[ok] ~ x[ok]), col = pal$accent, lwd = 2.5)
}

# Normal curve with the empirical-rule percents in each region
empirical_plot <- function(mu, sigma, xlab = "", main = "", digits = NULL, axis_labels = TRUE) {
  xs <- seq(mu - 3.6 * sigma, mu + 3.6 * sigma, length.out = 500)
  top <- dnorm(mu, mu, sigma)
  par(mar = c(4.2, 1, 2.5, 1), col.axis = pal$text, col.lab = pal$text)
  plot(xs, dnorm(xs, mu, sigma), type = "n", yaxt = "n", xaxt = "n", bty = "n", xlab = xlab, ylab = "",
       main = main, ylim = c(0, top * 1.12), cex.main = 1)
  polygon(c(min(xs), xs, max(xs)), c(0, dnorm(xs, mu, sigma), 0), col = adjustcolor(pal$light, 0.5), border = NA)
  lines(xs, dnorm(xs, mu, sigma), lwd = 2, col = pal$main)
  abline(h = 0, col = "grey60")
  k <- -3:3; at <- mu + k * sigma
  segments(at, 0, at, dnorm(at, mu, sigma), col = pal$main, lty = 2)
  lab <- if (is.null(digits)) format(at, trim = TRUE) else formatC(at, format = "f", digits = digits)
  axis(1, at = at, labels = if (axis_labels) lab else FALSE)
  mids <- mu + c(-3.35, -2.55, -1.5, -0.5, 0.5, 1.5, 2.55, 3.35) * sigma
  pc <- c("0.15%", "2.35%", "13.5%", "34%", "34%", "13.5%", "2.35%", "0.15%")
  hy <- c(0.07, 0.13, 0.12, 0.35, 0.35, 0.12, 0.13, 0.07) * top
  text(mids, hy, pc, cex = c(0.7, 0.8, 0.9, 1, 1, 0.9, 0.8, 0.7), col = pal$text, font = 2)
}

# Five-number summary (median of each half, middle value excluded)
fivenum_halves <- function(x) {
  x <- sort(x[!is.na(x)]); n <- length(x)
  if (n %% 2 == 1) { lo <- x[1:((n - 1) / 2)]; hi <- x[((n + 3) / 2):n] }
  else             { lo <- x[1:(n / 2)];       hi <- x[(n / 2 + 1):n] }
  c(Min = min(x), Q1 = median(lo), Median = median(x), Q3 = median(hi), Max = max(x))
}
