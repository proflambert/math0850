# =============================================================================
# Math 0850 eBook — Data Explorer engine (runs in webR on data-explorer.qmd)
#
# The page sends one flat list `ex` (all scalars; lists of values are joined
# with "|"). ex_build() writes the plot as ordinary, readable R code; the page
# runs that exact code, so "Show the R code" always matches the picture.
#
#   ex_plot(ex)    draw the plot
#   ex_stats(ex)   print the summary statistics
#   ex_code(ex)    print the R code
# Base R only.
# =============================================================================

# ---- small helpers ----------------------------------------------------------
ex_split <- function(s) {
  s <- if (is.null(s) || length(s) == 0) "" else as.character(s)[1]
  if (is.na(s) || s == "") character(0) else strsplit(s, "|", fixed = TRUE)[[1]]
}
ex_str  <- function(s) { s <- if (is.null(s) || length(s) == 0) "" else as.character(s)[1]; if (is.na(s)) "" else s }
ex_num  <- function(s) suppressWarnings(as.numeric(ex_str(s)))
ex_flag <- function(s) isTRUE(as.logical(s))
q       <- function(s) deparse(enc2utf8(as.character(s)))            # quoted string literal
qv      <- function(v, numeric = FALSE) {                              # c("a", "b") or c(2007, 2008)
  items <- if (numeric) as.character(v) else vapply(v, q, "")
  if (length(items) == 1) items else paste0("c(", paste(items, collapse = ", "), ")")
}
nm      <- function(x) formatC(x, digits = 7, format = "fg", flag = "#") |> sub(pattern = "\\.?0+$", replacement = "") |> trimws()
nice    <- function(x) as.character(round(x, 6))
r3      <- function(x) formatC(x, format = "f", digits = 3)
sig4    <- function(x) { s <- format(signif(x, 4), scientific = FALSE, trim = TRUE); s }

ex_ti5 <- function(x) {           # TI-84 quartile method (median excluded from both halves when n is odd)
  x <- sort(x[!is.na(x)]); n <- length(x)
  if (n == 0) return(rep(NA, 5))
  if (n == 1) return(rep(x, 5))
  if (n %% 2 == 1) { lo <- x[1:((n - 1) / 2)]; hi <- x[((n + 3) / 2):n] }
  else             { lo <- x[1:(n / 2)];       hi <- x[(n / 2 + 1):n] }
  c(min(x), median(lo), median(x), median(hi), max(x))
}

# colors for categories `lv`, matched by name to the page's color pickers
ex_cols <- function(lv, ex) {
  pal <- ex_split(ex$pal); pl <- ex_split(ex$pal_levels)
  fallback <- c("#2b5d8a", "#e09f3e", "#5b8c5a", "#8250df", "#d1495b", "#6c757d")
  if (length(pal) == 0) pal <- fallback
  out <- if (length(pl) == length(pal)) pal[match(lv, pl)] else rep(pal, length.out = length(lv))
  miss <- is.na(out)
  out[miss] <- rep(fallback, length.out = length(lv))[miss]
  out
}

ex_data <- function(ex) {
  d <- read.csv(file.path("data", ex_str(ex$file)))
  if (names(d)[1] %in% c("X", "")) d <- d[, -1]
  d
}

# ---- filters: returns list(code lines, data, description) --------------------
ex_filters <- function(ex, d, obj) {
  lines <- character(0); desc <- character(0)
  for (k in 1:2) {
    v <- ex_str(ex[[paste0("f", k, "var")]])
    if (v == "" || !(v %in% names(d))) next
    if (is.numeric(d[[v]]) && ex_str(ex[[paste0("f", k, "type")]]) == "numeric") {
      lo <- ex_num(ex[[paste0("f", k, "min")]]); hi <- ex_num(ex[[paste0("f", k, "max")]])
      cond <- c(if (!is.na(lo)) paste(v, ">=", nice(lo)), if (!is.na(hi)) paste(v, "<=", nice(hi)))
      if (length(cond) == 0) next
      lines <- c(lines, sprintf("%s <- subset(%s, %s)", obj, obj, paste(cond, collapse = " & ")))
      desc  <- c(desc, paste(cond, collapse = " and "))
      d <- d[!is.na(d[[v]]) & (is.na(lo) | d[[v]] >= lo) & (is.na(hi) | d[[v]] <= hi), , drop = FALSE]
    } else {
      keep <- ex_split(ex[[paste0("f", k, "keep")]])
      if (length(keep) == 0) keep <- "(none)"
      isnum <- is.numeric(d[[v]])
      cond <- if (length(keep) == 1) paste(v, "==", if (isnum) keep else q(keep)) else paste(v, "%in%", qv(keep, isnum))
      lines <- c(lines, sprintf("%s <- subset(%s, %s)", obj, obj, cond))
      desc  <- c(desc, paste0(v, ": ", paste(keep, collapse = ", ")))
      d <- d[!is.na(d[[v]]) & as.character(d[[v]]) %in% keep, , drop = FALSE]
    }
  }
  list(lines = lines, data = d, desc = desc)
}

# order of categories: the page's level order, keeping only levels present
ex_levels <- function(x, lev) {
  present <- unique(as.character(x[!is.na(x)]))
  lev <- lev[lev %in% present]
  c(lev, sort(setdiff(present, lev)))
}

# ---- build the plot code ------------------------------------------------------
# Returns list(ok, msg, show = code for display, run = code to evaluate, d, info)
ex_build <- function(ex) {
  d0   <- ex_data(ex)
  obj  <- ex_str(ex$obj); file <- ex_str(ex$file)
  v1   <- ex_str(ex$v1);  v2   <- ex_str(ex$v2)
  plot <- ex_str(ex$plot)
  if (v1 == "" || !(v1 %in% names(d0))) return(list(ok = FALSE, msg = "Choose a variable to plot."))
  if (v2 != "" && !(v2 %in% names(d0))) v2 <- ""

  f <- ex_filters(ex, d0, obj)
  d <- f$data
  col  <- ex_str(ex$col);  if (col == "") col <- "#2b5d8a"
  pal  <- ex_split(ex$pal); if (length(pal) == 0) pal <- c("#2b5d8a", "#e09f3e", "#5b8c5a", "#8250df", "#d1495b", "#6c757d")
  main <- ex_str(ex$title); xlab <- ex_str(ex$xlab); ylab <- ex_str(ex$ylab)
  head <- c(sprintf("%s <- read.csv(%s)", obj, q(file)), f$lines)
  col_of <- function(v) paste0(obj, "$", v)
  mar <- c(4.5, 4.8, 4.2, 1.2)
  body <- character(0)
  info <- list(v1 = v1, v2 = v2, plot = plot, d = d, filters = f$desc)

  num1 <- is.numeric(d0[[v1]]) && ex_str(ex$t1) != "categorical"
  num2 <- v2 != "" && is.numeric(d0[[v2]]) && ex_str(ex$t2) != "categorical"

  if (nrow(d) == 0) return(list(ok = FALSE, msg = "No data left after the filters. Loosen a filter.", info = info))

  # ---------------- one numeric variable ----------------
  if (plot %in% c("hist", "box", "hist_group", "box_group")) {
    yv <- if (num1) v1 else v2           # the numeric variable
    gv <- if (num1) v2 else v1           # the grouping variable ("" if none)
    if (plot %in% c("hist", "box")) gv <- ""
    x  <- d[[yv]]; x <- x[!is.na(x)]
    if (length(x) < 2) return(list(ok = FALSE, msg = "Not enough data to plot. Loosen a filter.", info = info))
    info$y <- yv; info$g <- gv
    xv <- yv  # variable name used in code

    if (plot %in% c("hist", "hist_group")) {
      # ---- breaks: numeric `br` (for checks) and the code that makes it
      if (ex_str(ex$bins_mode) == "width") {
        w <- ex_num(ex$width); s0 <- ex_num(ex$start)
        if (is.na(w) || w <= 0) w <- diff(pretty(range(x), 10))[1]
        if (is.na(s0) || s0 > min(x)) s0 <- floor(min(x) / w) * w
        nb <- max(1, ceiling((max(x) - s0) / w - 1e-9))
        if (nb > 200) { w <- signif((max(x) - s0) / 200, 2); nb <- ceiling((max(x) - s0) / w - 1e-9) }
        br <- s0 + (0:nb) * w
        brk_code <- sprintf("seq(%s, %s, by = %s)", nice(s0), nice(s0 + nb * w), nice(w))
      } else {
        k <- round(ex_num(ex$bins)); if (is.na(k)) k <- 10; k <- max(1, min(100, k))
        if (max(x) == min(x)) return(list(ok = FALSE, msg = "All values are the same, so equal-width bins can't be made. Try bin width instead.", info = info))
        br <- seq(min(x), max(x), length.out = k + 1)
        brk_code <- sprintf("seq(min(%s, na.rm = TRUE), max(%s, na.rm = TRUE), length.out = %d)", col_of(yv), col_of(yv), k + 1)
      }
      info$breaks <- br
      bw <- br[2] - br[1]
      counts_max <- function(xx) if (length(xx)) max(hist(xx, breaks = br, right = FALSE, plot = FALSE)$counts) else 0
      peak <- function(xx) if (ex_flag(ex$normal) && length(xx) > 1 && sd(xx) > 0) dnorm(0, 0, sd(xx)) * length(xx) * bw else 0

      overlay <- function(var) {
        out <- character(0)
        if (ex_flag(ex$normal))
          out <- c(out, sprintf("curve(dnorm(x, mean(%s), sd(%s)) * length(%s) * diff(br)[1], add = TRUE, lwd = 2.5, col = %s)",
                                var, var, var, q("#d1495b")))
        if (ex_flag(ex$mean)) out <- c(out, sprintf("abline(v = mean(%s), lwd = 3, col = %s)", var, q("#1b1f24")))
        for (k in 1:3) if (ex_flag(ex[[paste0("sd", k)]]))
          out <- c(out, sprintf("abline(v = mean(%s) + c(-%d, %d) * sd(%s), lwd = 2, lty = %d, col = %s)", var, k, k, var, k + 1, q("#1b1f24")))
        out
      }
      legend_code <- function() {
        labs <- character(0); lty <- numeric(0); lwd <- numeric(0); cl <- character(0)
        if (ex_flag(ex$normal)) { labs <- c(labs, "Normal curve"); lty <- c(lty, 1); lwd <- c(lwd, 2.5); cl <- c(cl, "#d1495b") }
        if (ex_flag(ex$mean))   { labs <- c(labs, "Mean");         lty <- c(lty, 1); lwd <- c(lwd, 3);   cl <- c(cl, "#1b1f24") }
        for (k in 1:3) if (ex_flag(ex[[paste0("sd", k)]])) {
          labs <- c(labs, sprintf("Mean \u00b1 %d SD", k)); lty <- c(lty, k + 1); lwd <- c(lwd, 2); cl <- c(cl, "#1b1f24") }
        if (length(labs) == 0) return(character(0))
        sprintf("legend(\"topright\", legend = %s, lty = %s, lwd = %s, col = %s, bty = \"n\", cex = 0.85)",
                qv(labs), qv(lty, TRUE), qv(lwd, TRUE), qv(cl))
      }

      if (gv == "") {
        ytop <- ceiling(max(counts_max(x), peak(x)) * 1.12)
        body <- c(sprintf("%s <- na.omit(%s)", xv, col_of(yv)),
                  sprintf("br <- %s   # bins [a, b)", brk_code),
                  sprintf("par(las = 1, bty = \"l\", mar = c(%s))", paste(mar, collapse = ", ")),
                  sprintf("hist(%s, breaks = br, right = FALSE, col = %s, border = \"white\",\n     main = %s, xlab = %s, ylab = %s, ylim = c(0, %d))",
                          xv, q(col), q(main), q(xlab), q(ylab), ytop),
                  overlay(xv), legend_code())
      } else {
        g  <- as.character(d[[gv]][!is.na(d[[yv]])])
        lv <- ex_levels(g, ex_split(if (num1) ex$lev2 else ex$lev1))
        if (length(lv) > 6) return(list(ok = FALSE, msg = "Too many groups for separate histograms (6 at most).", info = info))
        info$levels <- lv
        isnum <- is.numeric(d[[gv]])
        tops <- sapply(lv, function(l) { xx <- x[!is.na(g) & g == l]; ceiling(max(1, counts_max(xx), peak(xx)) * 1.15) })
        ov <- overlay(xv)
        body <- c(sprintf("br <- %s   # same bins [a, b) for every group", brk_code),
                  sprintf("groups <- %s", qv(lv, isnum)),
                  sprintf("cols <- %s", qv(ex_cols(lv, ex))),
                  sprintf("tops <- %s   # height of each panel's y-axis", qv(unname(tops), TRUE)),
                  sprintf("par(mfrow = c(%d, 1), las = 1, bty = \"l\", mar = c(4, 4.8, 2, 1.2), oma = c(0, 0, 2.5, 0))", length(lv)),
                  "for (i in seq_along(groups)) {",
                  sprintf("  %s <- na.omit(%s[%s %%in%% groups[i]])", xv, col_of(yv), col_of(gv)),
                  sprintf("  hist(%s, breaks = br, right = FALSE, col = cols[i], border = \"white\",\n       main = groups[i], xlab = %s, ylab = %s, ylim = c(0, tops[i]))",
                          xv, q(xlab), q(ylab)),
                  if (length(ov)) paste0("  ", ov) else NULL,
                  if (length(legend_code())) paste0("  if (i == 1) ", legend_code()) else NULL,
                  "}",
                  sprintf("mtext(%s, outer = TRUE, font = 2, cex = 1.2)", q(main)))
      }
    } else {  # boxplots (horizontal)
      if (gv == "") {
        body <- c(sprintf("par(las = 1, bty = \"l\", mar = c(%s))", paste(mar, collapse = ", ")),
                  sprintf("boxplot(%s, horizontal = TRUE, col = %s, main = %s, xlab = %s, ylab = %s)",
                          col_of(yv), q(col), q(main), q(xlab), q(ylab)))
      } else {
        g  <- as.character(d[[gv]][!is.na(d[[yv]])])
        lv <- ex_levels(g, ex_split(if (num1) ex$lev2 else ex$lev1))
        info$levels <- lv
        isnum <- is.numeric(d[[gv]])
        left <- max(4.8, 0.55 * max(nchar(lv)) + 2.8)
        body <- c(sprintf("%s$%s <- factor(%s, levels = %s)", obj, gv, col_of(gv), qv(lv, isnum)),
                  sprintf("par(las = 1, bty = \"l\", mar = c(4.5, %s, 4.2, 1.2))", nice(left)),
                  sprintf("boxplot(%s ~ %s, data = %s, horizontal = TRUE, col = %s,\n        main = %s, xlab = %s, ylab = \"\")",
                          yv, gv, obj, qv(ex_cols(lv, ex)), q(main), q(xlab)),
                  sprintf("title(ylab = %s, line = %s)", q(ylab), nice(left - 1.3)))
      }
    }
  }

  # ---------------- one categorical variable: bar plot ----------------
  else if (plot == "bar") {
    x <- d[[v1]]; x <- x[!is.na(x)]
    if (length(x) == 0) return(list(ok = FALSE, msg = "No data to plot. Loosen a filter.", info = info))
    lv <- ex_levels(x, ex_split(ex$lev1)); info$levels <- lv
    isnum <- is.numeric(d[[v1]])
    prop <- ex_flag(ex$prop)
    tb <- table(factor(as.character(x), levels = lv)); top <- if (prop) max(prop.table(tb)) else max(tb)
    body <- c(sprintf("counts <- table(factor(%s, levels = %s))", col_of(v1), qv(lv, isnum)),
              if (prop) "heights <- prop.table(counts)" else "heights <- counts",
              sprintf("par(las = 1, bty = \"l\", mar = c(%s))", paste(mar, collapse = ", ")),
              sprintf("bp <- barplot(heights, col = %s, border = NA, main = %s, xlab = %s, ylab = %s,\n              ylim = c(0, %s))",
                      if (length(ex_split(ex$pal_levels))) qv(ex_cols(lv, ex)) else q(col), q(main), q(xlab), q(ylab), nice(signif(top * 1.15, 3))),
              sprintf("text(bp, heights, %s, pos = 3, cex = 0.9)", if (prop) "round(heights, 3)" else "heights"))
  }

  # ---------------- two categorical variables ----------------
  else if (plot %in% c("bar_stacked", "bar_side", "bar_fill")) {
    keep <- !is.na(d[[v1]]) & !is.na(d[[v2]])
    if (!any(keep)) return(list(ok = FALSE, msg = "No data to plot. Loosen a filter.", info = info))
    l1 <- ex_levels(d[[v1]][keep], ex_split(ex$lev1)); l2 <- ex_levels(d[[v2]][keep], ex_split(ex$lev2))
    info$levels <- l1; info$levels2 <- l2
    n1 <- is.numeric(d[[v1]]); n2 <- is.numeric(d[[v2]])
    tb <- table(factor(as.character(d[[v2]][keep]), levels = l2), factor(as.character(d[[v1]][keep]), levels = l1))
    fill <- plot == "bar_fill"; side <- plot == "bar_side"
    top <- if (fill) 1 else if (side) max(tb) else max(colSums(tb))
    right <- max(8, 0.5 * max(nchar(c(l2, ex_str(ex$legend)))) + 3)
    body <- c(sprintf("tab <- table(factor(%s, levels = %s),\n             factor(%s, levels = %s))", col_of(v2), qv(l2, n2), col_of(v1), qv(l1, n1)),
              if (fill) "tab <- prop.table(tab, margin = 2)   # proportions within each bar" else NULL,
              sprintf("par(las = 1, bty = \"l\", mar = c(4.5, 4.8, 4.2, %s), xpd = TRUE)", nice(right)),
              sprintf("barplot(tab, beside = %s, col = %s, border = %s,\n        main = %s, xlab = %s, ylab = %s, ylim = c(0, %s),\n        legend.text = TRUE, args.legend = list(x = \"topright\", inset = c(-%s, 0), bty = \"n\", title = %s))",
                      if (side) "TRUE" else "FALSE", qv(ex_cols(l2, ex)), if (side) "NA" else "\"white\"",
                      q(main), q(xlab), q(ylab), if (fill) "1" else nice(signif(top * 1.08, 3)),
                      nice(round(right / 30, 2)), q(ex_str(ex$legend))))
  }

  # ---------------- scatterplot ----------------
  else if (plot == "scatter") {
    if (v2 == "") return(list(ok = FALSE, msg = "Choose a second numeric variable for the scatterplot.", info = info))
    xv <- v1; yv <- v2
    ok <- !is.na(d[[xv]]) & !is.na(d[[yv]])
    if (sum(ok) < 3) return(list(ok = FALSE, msg = "Not enough pairs to plot. Loosen a filter.", info = info))
    info$x <- xv; info$y <- yv
    cg <- ex_str(ex$cgroup); if (cg != "" && !(cg %in% names(d))) cg <- ""
    r  <- cor(d[[xv]], d[[yv]], use = "complete.obs")
    fit <- lm(d[[yv]] ~ d[[xv]]); b0 <- unname(coef(fit)[1]); b1 <- unname(coef(fit)[2])
    info$r <- r; info$b0 <- b0; info$b1 <- b1
    title2 <- main
    eqline <- sprintf("r = %s,  \u0177 = %sx %s %s", sub("^-", "\u2212", r3(r)), sub("^-", "\u2212", sig4(b1)), if (b0 < 0) "\u2212" else "+", sig4(abs(b0)))
    if (ex_flag(ex$eq)) title2 <- paste0(main, "\n", eqline)
    mar2 <- if (ex_flag(ex$eq)) c(4.5, 4.8, 5, 1.2) else mar
    body <- c(sprintf("par(las = 1, bty = \"l\", mar = c(%s))", paste(mar2, collapse = ", ")))
    if (ex_flag(ex$line) || ex_flag(ex$eq))
      body <- c(body, sprintf("fit <- lm(%s ~ %s, data = %s)   # regression line", yv, xv, obj),
                sprintf("coef(fit)                          # intercept b = %s, slope m = %s", sig4(b0), sig4(b1)),
                sprintf("cor(%s, %s, use = \"complete.obs\")  # r = %s", col_of(xv), col_of(yv), r3(r)))
    if (cg == "") {
      body <- c(body, sprintf("plot(%s, %s, pch = 19, col = adjustcolor(%s, 0.6),\n     main = %s, xlab = %s, ylab = %s)",
                              col_of(xv), col_of(yv), q(col), q(title2), q(xlab), q(ylab)))
    } else {
      lv <- ex_levels(d[[cg]][ok], ex_split(ex$lev_cg)); info$cg <- cg; info$cg_levels <- lv
      isnum <- is.numeric(d[[cg]])
      body <- c(body,
                sprintf("groups <- factor(%s, levels = %s)", col_of(cg), qv(lv, isnum)),
                sprintf("cols <- %s", qv(ex_cols(lv, ex))),
                sprintf("plot(%s, %s, pch = 19, col = adjustcolor(cols[groups], 0.7),\n     main = %s, xlab = %s, ylab = %s)",
                        col_of(xv), col_of(yv), q(title2), q(xlab), q(ylab)),
                sprintf("legend(\"topleft\", legend = levels(groups), col = cols, pch = 19, bty = \"n\", title = %s)", q(ex_str(ex$legend))))
    }
    if (ex_flag(ex$line)) body <- c(body,
      sprintf("xr <- range(fit$model$%s)   # draw the line only over the data (no extrapolation)", xv),
      sprintf("lines(xr, predict(fit, data.frame(%s = xr)), lwd = 2.5, col = %s)", xv, q("#d1495b")))
  } else {
    return(list(ok = FALSE, msg = "Choose a plot type.", info = info))
  }

  show <- paste(c(head, body), collapse = "\n")
  run  <- sub(sprintf("read.csv(%s)", q(file)), sprintf("read.csv(%s)", q(file.path("data", file))), show, fixed = TRUE)
  list(ok = TRUE, show = show, run = run, info = info)
}

# ---- public: draw, stats, code -----------------------------------------------
ex_plot <- function(ex) {
  b <- tryCatch(ex_build(ex), error = function(e) list(ok = FALSE, msg = paste("Something went wrong:", conditionMessage(e))))
  if (!isTRUE(b$ok)) {
    op <- par(mar = c(0, 0, 0, 0)); on.exit(par(op))
    plot.new(); text(0.5, 0.5, b$msg, cex = 1.2, col = "#57606a")
    return(invisible(NULL))
  }
  env <- new.env()
  tryCatch(eval(parse(text = b$run), envir = env),
           error = function(e) { plot.new(); text(0.5, 0.5, paste("Plot error:", conditionMessage(e)), col = "#cf222e") })
  invisible(NULL)
}

ex_code <- function(ex) {
  b <- tryCatch(ex_build(ex), error = function(e) list(ok = FALSE, msg = conditionMessage(e)))
  if (!isTRUE(b$ok)) { cat("# ", b$msg, "\n", sep = ""); return(invisible()) }
  cat("# R code for this plot (Data Explorer, Math 0850 eBook)\n", b$show, "\n", sep = "")
}

ex_stats <- function(ex) {
  b <- tryCatch(ex_build(ex), error = function(e) list(ok = FALSE, msg = conditionMessage(e)))
  if (is.null(b$info)) return(invisible())
  i <- b$info; d <- i$d; d0 <- ex_data(ex)
  rule <- function() cat(strrep("\u2500", 60), "\n", sep = "")
  if (length(i$filters)) cat("Filtered: ", paste(i$filters, collapse = "; "), "  (", nrow(d), " of ", nrow(d0), " rows kept)\n", sep = "")
  if (!isTRUE(b$ok)) { cat(b$msg, "\n"); return(invisible()) }
  pad <- function(s, w) formatC(s, width = w, flag = "-")
  padr <- function(s, w) formatC(s, width = w)
  fmt <- function(v) ifelse(is.na(v), "\u2014", format(round(v, 3), nsmall = 0, trim = TRUE, big.mark = ""))
  numrow <- function(x) {
    x <- x[!is.na(x)]; n <- length(x)
    f5 <- ex_ti5(x)
    c(n = n, mean = if (n) mean(x) else NA, sd = if (n > 1) sd(x) else NA, f5)
  }
  hdr <- c("n", "Mean", "SD", "Min", "Q1", "Median", "Q3", "Max")

  if (i$plot %in% c("hist", "box", "hist_group", "box_group")) {
    y <- d[[i$y]]; miss <- sum(is.na(y))
    if (i$g == "") {
      s <- numrow(y)
      cat(i$y, "\n", sep = ""); rule()
      cat(sprintf("n = %d%s\n", s[1], if (miss) sprintf("   (%d missing, not used)", miss) else ""))
      cat(sprintf("Mean x\u0304 = %s     SD s = %s\n", fmt(s[2]), fmt(s[3])))
      cat(sprintf("Min = %s   Q1 = %s   Median = %s   Q3 = %s   Max = %s\n", fmt(s[4]), fmt(s[5]), fmt(s[6]), fmt(s[7]), fmt(s[8])))
      cat(sprintf("Range = %s   IQR = %s\n", fmt(s[8] - s[4]), fmt(s[7] - s[5])))
    } else {
      g <- as.character(d[[i$g]])
      cat(i$y, " by ", i$g, "\n", sep = ""); rule()
      w <- max(8, nchar(i$levels)) + 2
      cat(pad("", w), paste(padr(hdr, 9), collapse = ""), "\n", sep = "")
      for (lv in i$levels) {
        s <- numrow(y[!is.na(g) & g == lv])
        cat(pad(lv, w), padr(s[1], 9), paste(padr(fmt(s[-1]), 9), collapse = ""), "\n", sep = "")
      }
      gm <- sum(is.na(g) & !is.na(y))
      parts <- c(if (miss) sprintf("%d missing %s", miss, i$y), if (gm) sprintf("%d missing %s", gm, i$g))
      if (length(parts)) cat("\nNot used: ", paste(parts, collapse = ", "), ".\n", sep = "")
    }
    cat("\nQuartiles use the median-of-each-half method. R's boxplot can place Q1 and Q3\nslightly differently.\n")
  } else if (i$plot == "bar") {
    x <- d[[i$v1]]; miss <- sum(is.na(x)); x <- as.character(x[!is.na(x)])
    tb <- table(factor(x, levels = i$levels)); n <- sum(tb)
    cat(i$v1, "\n", sep = ""); rule()
    w <- max(10, nchar(i$levels)) + 2
    cat(pad("", w), padr("Count", 8), padr("Proportion", 12), "\n", sep = "")
    for (lv in i$levels) cat(pad(lv, w), padr(tb[[lv]], 8), padr(r3(tb[[lv]] / n), 12), "\n", sep = "")
    cat(pad("Total", w), padr(n, 8), padr(r3(1), 12), "\n", sep = "")
    if (miss) cat(sprintf("\n%d missing, not used.\n", miss))
  } else if (i$plot %in% c("bar_stacked", "bar_side", "bar_fill")) {
    keep <- !is.na(d[[i$v1]]) & !is.na(d[[i$v2]])
    tb <- table(factor(as.character(d[[i$v2]][keep]), levels = i$levels2), factor(as.character(d[[i$v1]][keep]), levels = i$levels))
    w <- max(10, nchar(i$levels2)) + 2; cw <- max(10, nchar(i$levels)) + 2
    cat("Counts: ", i$v2, " (rows) by ", i$v1, " (columns)\n", sep = ""); rule()
    cat(pad("", w), paste(padr(c(i$levels, "Total"), cw), collapse = ""), "\n", sep = "")
    for (r in i$levels2) cat(pad(r, w), paste(padr(c(tb[r, ], sum(tb[r, ])), cw), collapse = ""), "\n", sep = "")
    cat(pad("Total", w), paste(padr(c(colSums(tb), sum(tb)), cw), collapse = ""), "\n", sep = "")
    cat("\nProportions within each ", i$v1, " group (each column adds to 1)\n", sep = ""); rule()
    pt <- prop.table(tb, 2)
    cat(pad("", w), paste(padr(i$levels, cw), collapse = ""), "\n", sep = "")
    for (r in i$levels2) cat(pad(r, w), paste(padr(r3(pt[r, ]), cw), collapse = ""), "\n", sep = "")
    if (sum(!keep)) cat(sprintf("\n%d rows with a missing value, not used.\n", sum(!keep)))
  } else if (i$plot == "scatter") {
    ok <- !is.na(d[[i$x]]) & !is.na(d[[i$y]])
    cat(i$y, " vs. ", i$x, "\n", sep = ""); rule()
    cat(sprintf("n = %d pairs%s\n", sum(ok), if (sum(!ok)) sprintf("   (%d rows with a missing value, not used)", sum(!ok)) else ""))
    cat(sprintf("r = %s     r\u00b2 = %s\n", r3(i$r), r3(i$r^2)))
    cat(sprintf("Regression line: \u0177 = %sx %s %s\n", sub("^-", "\u2212", sig4(i$b1)), if (i$b0 < 0) "\u2212" else "+", sig4(abs(i$b0))))
    cat(sprintf("   slope m = %s, intercept b = %s\n", sig4(i$b1), sig4(i$b0)))
    if (!is.null(i$cg)) {
      cat("\nBy ", i$cg, " (deeper understanding)\n", sep = ""); rule()
      g <- as.character(d[[i$cg]])
      w <- max(10, nchar(i$cg_levels)) + 2
      cat(pad("", w), padr("n", 6), padr("r", 9), "\n", sep = "")
      for (lv in i$cg_levels) {
        k <- ok & !is.na(g) & g == lv
        rr <- if (sum(k) > 2) r3(cor(d[[i$x]][k], d[[i$y]][k])) else "\u2014"
        cat(pad(lv, w), padr(sum(k), 6), padr(rr, 9), "\n", sep = "")
      }
    }
  }
  invisible()
}
