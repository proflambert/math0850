-- Math 0850 eBook (same filter as Math 1040): short names for the recurring callouts.
-- Write  ::: cyu  instead of a full Quarto callout.
--
--   cyu        Check Your Understanding     open
--   say        Say It Like a Statistician   open
--   ti84       TI-84 Steps                  collapsed
--   keypoints  Key Points                   open
--   bulb       Lightbulb (answer / hint)    collapsed   (give it a title="...")
--   deeper     Deeper Understanding         collapsed   (optional enrichment; adds a "you can skip this" note)
--   calc       Calculator Tips              collapsed   (0850: generic scientific calculator, TI-30XS example)
--   watch      Common Mistakes              open        (0850)
--
-- Any title="..." or collapse="true|false" you write yourself wins over the defaults.
-- Each callout is wrapped in <div class="m-KIND"> so styles.css can color it.

local kinds = {
  cyu       = { "note",      "Check Your Understanding",   false },
  say       = { "important", "Say It Like a Statistician", false },
  ti84      = { "caution",   "TI-84 Steps",                true  },
  keypoints = { "warning",   "Remember",                   false },
  bulb      = { "tip",       "Show answer",                true  },
  deeper    = { "note",      "Deeper Understanding (optional)", true },
  calc      = { "caution",   "Calculator Tips",            true  },
  watch     = { "warning",   "Common Mistakes",            false },
}

function Div(el)
  for cls, spec in pairs(kinds) do
    if el.classes:includes(cls) then
      local title = el.attributes["title"] or spec[2]
      local collapse = spec[3]
      if el.attributes["collapse"] ~= nil then collapse = (el.attributes["collapse"] == "true") end
      local content = el.content
      if cls == "deeper" then
        local note = pandoc.Para({ pandoc.Emph({ pandoc.Str("Optional: this goes beyond what you need for the quiz and tests. Read it if you're curious, and skip it if not.") }) })
        content = pandoc.Blocks({ note }) .. content
        if el.attributes["title"] and not el.attributes["title"]:find("optional") then
          title = "Deeper Understanding (optional): " .. el.attributes["title"]
        end
      end
      local callout = quarto.Callout({
        type = spec[1],
        title = title,
        content = content,
        collapse = collapse,
      })
      return pandoc.Div({ callout }, pandoc.Attr(el.identifier, { "m-" .. cls }))   -- keeps {#id} so other text can link here
    end
  end
end
