# Variable table for a data set page, built from data/explorer-meta.json
dataset_table <- function(key) {
  m <- jsonlite::fromJSON("data/explorer-meta.json", simplifyVector = FALSE)[[key]]
  rows <- vapply(m$vars, function(v) {
    type <- paste0(if (v$type == "numeric") "Numeric" else "Categorical", ", ", tolower(v$kind),
                   if (v$level != "NA") paste0(", ", tolower(v$level)) else "")
    vals <- if (v$type == "numeric") sprintf("%s to %s", format(v$min, big.mark = ","), format(v$max, big.mark = ",")) else paste(unlist(v$levels), collapse = ", ")
    sprintf("| `%s` | %s | %s | %s | %s |", v$name, v$desc, type, vals, if (v$missing > 0) v$missing else "0")
  }, "")
  cat("| Variable | Description | Type | Values | Missing |\n|---|---|---|---|---|\n", paste(rows, collapse = "\n"), "\n", sep = "")
}
