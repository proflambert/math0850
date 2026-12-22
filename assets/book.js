/* Math 0850 eBook (same engine as the Math 1040 eBook) — interactive questions. Plain JavaScript, no libraries.
 *
 * Authoring (in .qmd files):
 *
 *  Multiple choice (one correct answer, counted from 1):
 *    ::: {.mc answer="2"}
 *    Question text?
 *
 *    - Option A [Optional feedback shown if this option is picked.]{.fb}
 *    - Option B
 *
 *    ::: explain
 *    Shown after the correct answer is chosen.
 *    :::
 *    :::
 *
 *  Dropdown blank (inline; separate options with ; and list every acceptable answer):
 *    [ ]{.choice options="Numeric;Categorical" answer="Numeric"}
 *    [ ]{.choice options="Discrete;Continuous" answer="Discrete;Continuous" note="Why both work."}
 *    [ ]{.choice options="Discrete;Continuous" answer="Continuous" hint="Shown after a wrong pick."}
 *
 *  Number blank (inline):
 *    [ ]{.num answer="0.124" tol="0.001" hint="Shown after a wrong answer."}
 *    Fractions (0850): students may type 3/4, -5/6 or 1 1/2. The answer can be a fraction too:
 *    [ ]{.pt answer="0,3"}   point blank: the student types (0, 3).
 *    [ ]{.num answer="5/8" simplest="true"}   simplest="true" asks for a fully reduced fraction.
 *
 *  Written answer, compared with a hidden model answer
 *  (optional: min-words="0", labels="Part one;Part two" for several boxes):
 *    ::: written
 *    Prompt text.
 *
 *    ::: model
 *    The model answer.
 *    :::
 *    :::
 *
 *  Gate (hidden until every blank/question earlier in the same section was tried):
 *    ::: gated
 *    ...usually a ::: bulb with the full solution...
 *    :::
 *
 *  Core / Extra badge on a section:   ## Worked Example {.core time="5 min"}
 */
(function () {
  "use strict";

  // Words a student must type before "Compare with model answer" unlocks. 0 = no lock.
  var MIN_WORDS = 6;

  var norm = function (s) { return String(s).trim().toLowerCase(); };
  var el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  var attr = function (node, name) {
    return node.getAttribute("data-" + name) != null ? node.getAttribute("data-" + name) : node.getAttribute(name);
  };
  var markAttempted = function (node) {
    node.setAttribute("data-attempted", "1");
    document.dispatchEvent(new CustomEvent("m1040:attempt"));
  };

  /* ---------- dropdown blanks ---------- */
  function initChoice(sp) {
    var opts = (attr(sp, "options") || "").split(";").map(function (o) { return o.trim(); });
    var answers = (attr(sp, "answer") || "").split(";").map(norm);
    var note = attr(sp, "note");
    var hint = attr(sp, "hint");
    sp.innerHTML = "";
    sp.classList.add("q-item");
    var sel = el("select", "q-select");
    sel.setAttribute("aria-label", "Choose an answer");
    sel.appendChild(el("option", null, "choose…")).value = "";
    opts.forEach(function (o) { var op = el("option", null, o); op.value = o; sel.appendChild(op); });
    var mark = el("span", "q-mark");
    var noteEl = note ? el("span", "q-note", note) : null;
    var hintEl = hint ? el("span", "q-note q-hint", hint) : null;
    sp.appendChild(sel); sp.appendChild(mark);
    if (noteEl) sp.appendChild(noteEl); if (hintEl) sp.appendChild(hintEl);
    sel.addEventListener("change", function () {
      sp.classList.remove("is-right", "is-wrong");
      if (noteEl) noteEl.classList.remove("show");
      if (hintEl) hintEl.classList.remove("show");
      if (!sel.value) { mark.textContent = ""; return; }
      var ok = answers.indexOf(norm(sel.value)) >= 0;
      sp.classList.add(ok ? "is-right" : "is-wrong");
      mark.textContent = ok ? "✓" : "✗";
      mark.title = ok ? "Correct" : "Not quite — try again";
      if (ok && noteEl) noteEl.classList.add("show");
      if (!ok && hintEl) hintEl.classList.add("show");
      markAttempted(sp);
    });
  }

  /* ---------- number blanks ---------- */
  /* Reads 12, -3.5, $1,250, 3/4, -5/6, or a mixed number like 1 1/2. */
  var gcd = function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; };
  function readNumber(raw) {
    var s = String(raw).replace(/[\u2212\u2013]/g, "-").replace(/[,$]/g, "").trim().replace(/\s+/g, " ");
    var m = s.match(/^(-?)(\d+) (\d+)\s*\/\s*(\d+)$/);
    if (m && +m[4] !== 0) { var sg = m[1] ? -1 : 1; return { v: sg * (+m[2] + m[3] / m[4]), frac: true, n: sg * (m[2] * m[4] + +m[3]), d: +m[4] }; }
    s = s.replace(/ /g, "");
    m = s.match(/^\(?(-?\d+)\)?\/\(?(-?\d+)\)?$/);
    if (m && +m[2] !== 0) return { v: m[1] / m[2], frac: true, n: +m[1], d: +m[2] };
    if (/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return { v: parseFloat(s), frac: false };
    return null;
  }
  function initNum(sp) {
    var ansObj = readNumber(attr(sp, "answer"));
    var ans = ansObj ? ansObj.v : NaN;
    var tol = parseFloat(attr(sp, "tol") || "0");
    var simplest = attr(sp, "simplest") === "true";
    var hint = attr(sp, "hint");
    sp.innerHTML = "";
    sp.classList.add("q-item");
    var inp = el("input", "q-num"); inp.type = "text"; inp.inputMode = "decimal"; inp.size = 7;
    inp.setAttribute("aria-label", "Type a number");
    var btn = el("button", "q-btn q-btn-small", "Check"); btn.type = "button";
    var mark = el("span", "q-mark");
    var hintEl = hint ? el("span", "q-note", hint) : null;
    var simpEl = simplest ? el("span", "q-note", "That's equal, but write it in simplest form.") : null;
    sp.appendChild(inp); sp.appendChild(btn); sp.appendChild(mark); if (hintEl) sp.appendChild(hintEl); if (simpEl) sp.appendChild(simpEl);
    var check = function () {
      sp.classList.remove("is-right", "is-wrong"); if (hintEl) hintEl.classList.remove("show"); if (simpEl) simpEl.classList.remove("show");
      var r = readNumber(inp.value);
      if (!r) { mark.textContent = "?"; mark.title = "Enter a number, like 12, -3.5, or 3/4"; return; }
      var ok = Math.abs(r.v - ans) <= tol + 1e-9;
      if (ok && simplest && r.frac && (gcd(r.n, r.d) !== 1 || r.d < 0) && r.d !== 1) {
        sp.classList.add("is-wrong"); mark.textContent = "≈"; simpEl.classList.add("show"); markAttempted(sp); return;
      }
      sp.classList.add(ok ? "is-right" : "is-wrong");
      mark.textContent = ok ? "✓" : "✗";
      if (!ok && hintEl) hintEl.classList.add("show");
      markAttempted(sp);
    };
    btn.addEventListener("click", check);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
  }


  /* ---------- point blanks ---------- */
  /* [ ]{.pt answer="0,3"}  The student types the whole point, like (0, 3). */
  function initPoint(sp) {
    var ans = String(attr(sp, "answer")).split(/[,;]/).map(function (t) { var r = readNumber(t); return r ? r.v : NaN; });
    var tol = parseFloat(attr(sp, "tol") || "0");
    var hint = attr(sp, "hint");
    sp.innerHTML = "";
    sp.classList.add("q-item");
    var inp = el("input", "q-num q-pt"); inp.type = "text"; inp.size = 9; inp.placeholder = "(x, y)";
    inp.setAttribute("aria-label", "Type a point as (x, y)");
    var btn = el("button", "q-btn q-btn-small", "Check"); btn.type = "button";
    var mark = el("span", "q-mark");
    var note = el("span", "q-note");
    var hintEl = hint ? el("span", "q-note", hint) : null;
    sp.appendChild(inp); sp.appendChild(btn); sp.appendChild(mark); sp.appendChild(note); if (hintEl) sp.appendChild(hintEl);
    var check = function () {
      sp.classList.remove("is-right", "is-wrong"); note.classList.remove("show"); if (hintEl) hintEl.classList.remove("show");
      var raw = inp.value.replace(/[\u2212\u2013]/g, "-").trim();
      if (!raw) return;
      var parens = /^\(.*\)$/.test(raw);
      var parts = raw.replace(/^\(|\)$/g, "").split(/[,;]/).map(function (t) { return readNumber(t); });
      var bad = function (msg) { sp.classList.add("is-wrong"); mark.textContent = "✗"; note.textContent = msg; note.classList.add("show"); markAttempted(sp); };
      if (parts.length !== 2 || !parts[0] || !parts[1]) return bad("A point has two numbers, x and y. Type it like (x, y).");
      var ok = Math.abs(parts[0].v - ans[0]) <= tol + 1e-9 && Math.abs(parts[1].v - ans[1]) <= tol + 1e-9;
      if (ok && !parens) return bad("Right numbers! Write it as a point, with parentheses: (x, y).");
      sp.classList.add(ok ? "is-right" : "is-wrong");
      mark.textContent = ok ? "✓" : "✗";
      if (!ok && hintEl) hintEl.classList.add("show");
      markAttempted(sp);
    };
    btn.addEventListener("click", check);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
  }

  /* ---------- multiple choice ---------- */
  var mcCount = 0;
  function initMC(div) {
    var list = div.querySelector(":scope > ul, :scope > ol");
    if (!list) return;
    var answer = parseInt(attr(div, "answer"), 10);
    var explain = div.querySelector(":scope > .explain");
    var name = "mc" + (++mcCount);
    var box = el("div", "mc-options");
    var items = Array.prototype.slice.call(list.children);
    items.forEach(function (li, i) {
      var fb = li.querySelector(".fb");
      if (fb) fb.parentNode.removeChild(fb);
      var lab = el("label", "mc-option");
      var r = el("input"); r.type = "radio"; r.name = name; r.value = String(i + 1);
      var txt = el("span", "mc-text", li.innerHTML);
      lab.appendChild(r); lab.appendChild(txt);
      lab._fb = fb ? fb.innerHTML : null;
      box.appendChild(lab);
    });
    list.parentNode.replaceChild(box, list);
    var btn = el("button", "q-btn", "Check"); btn.type = "button";
    var out = el("div", "mc-feedback");
    out.setAttribute("aria-live", "polite");
    box.parentNode.insertBefore(btn, box.nextSibling);
    btn.parentNode.insertBefore(out, btn.nextSibling);
    if (explain) { explain.classList.add("mc-explain"); out.parentNode.insertBefore(explain, out.nextSibling); }
    btn.addEventListener("click", function () {
      var picked = box.querySelector("input:checked");
      box.querySelectorAll(".mc-option").forEach(function (l) { l.classList.remove("is-right", "is-wrong"); });
      if (!picked) { out.className = "mc-feedback"; out.textContent = "Pick an answer first."; return; }
      var lab = picked.closest(".mc-option");
      var ok = parseInt(picked.value, 10) === answer;
      lab.classList.add(ok ? "is-right" : "is-wrong");
      out.className = "mc-feedback " + (ok ? "is-right" : "is-wrong");
      out.innerHTML = (ok ? "✓ Correct!" : "✗ Not quite — try again.") + (lab._fb ? " " + lab._fb : "");
      if (explain) explain.classList.toggle("show", ok);
      markAttempted(div);
    });
  }

  /* ---------- written answers ----------
     One box by default. labels="Interpret r;Interpret r²" gives one box per label
     and reveals the single model answer only after every box is filled in.
     min-words="0" turns the lock off for this question (default MIN_WORDS). */
  function initWritten(div) {
    var model = div.querySelector(":scope > .model");
    if (!model) return;
    model.parentNode.removeChild(model);
    var labels = (attr(div, "labels") || "").split(";").map(function (x) { return x.trim(); }).filter(Boolean);
    if (!labels.length) labels = [""];
    var mw = attr(div, "min-words");
    var minWords = mw != null && mw !== "" ? parseInt(mw, 10) : MIN_WORDS;
    var boxes = labels.map(function (lab) {
      if (lab) div.appendChild(el("div", "w-label", lab));
      var ta = el("textarea", "w-input"); ta.rows = 3;
      ta.placeholder = labels.length > 1 ? "Write your answer here." : "Write your answer here, then compare it with the model answer.";
      ta.setAttribute("aria-label", lab || "Your answer");
      div.appendChild(ta);
      return ta;
    });
    var btn = el("button", "q-btn", "Compare with model answer"); btn.type = "button";
    var count = el("span", "w-count");
    var wrap = el("div", "w-model");
    wrap.appendChild(el("div", "w-model-title", "Model answer — how does yours compare?"));
    wrap.appendChild(model);
    div.appendChild(btn); div.appendChild(count); div.appendChild(wrap);
    var words = function (ta) { return ta.value.trim().split(/\s+/).filter(Boolean).length; };
    var refresh = function () {
      var need = Math.max(minWords, 1);
      var short = boxes.filter(function (ta) { return words(ta) < need; }).length;
      btn.disabled = short > 0;
      if (!short) { count.textContent = ""; return; }
      if (boxes.length > 1) count.textContent = "Answer every part to unlock (" + (boxes.length - short) + " of " + boxes.length + " done).";
      else count.textContent = minWords > 1 ? "Write at least " + minWords + " words to unlock (" + words(boxes[0]) + " so far)." : "Write your answer to unlock.";
    };
    boxes.forEach(function (ta) { ta.addEventListener("input", refresh); });
    refresh();
    btn.addEventListener("click", function () {
      wrap.classList.add("show");
      markAttempted(div);
    });
  }

  /* ---------- gates ---------- */
  function initGate(g) {
    var section = g.closest("section") || document.body;
    var msg = el("div", "gate-msg");
    g.parentNode.insertBefore(msg, g);
    g.classList.add("is-locked");
    var update = function () {
      var items = Array.prototype.filter.call(
        section.querySelectorAll(".choice, .num, .pt, .mc, .written, .plot-points, .graph-line"),
        function (n) {   // only questions that come before the gate on the page
          return !g.contains(n) && (n.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING);
        });
      var done = items.filter(function (n) { return n.getAttribute("data-attempted"); }).length;
      if (done >= items.length) {
        g.classList.remove("is-locked"); msg.style.display = "none";
      } else {
        msg.innerHTML = "🔒 Try every blank above to unlock the full solution (" + done + " of " + items.length + " tried).";
      }
    };
    document.addEventListener("m1040:attempt", update);
    update();
  }

  /* ---------- Core / Extra badges ---------- */
  function initBadges() {
    document.querySelectorAll("section.core, section.extra, section.deeper").forEach(function (s) {
      var h = s.querySelector("h2, h3");
      if (!h || h.querySelector(".sec-badge")) return;
      var kind = s.classList.contains("core") ? "core" : s.classList.contains("extra") ? "extra" : "deeper";
      var label = {core: "Core", extra: "Extra practice", deeper: "Deeper understanding · optional"}[kind];
      var t = attr(s, "time");
      var b = el("span", "sec-badge badge-" + kind, label + (t ? " · " + t : ""));
      h.appendChild(b);
    });
  }


  /* ---------- Data preview: <div class="data-preview" data-src="data/x.csv" data-hide="col1;col2" data-rows="10"> ---------- */
  function parseCSV(text) {
    var rows = [], row = [], cell = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = ""; if (row.length > 1 || row[0] !== "") rows.push(row); row = [];
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function dataPreview(box) {
    if (!box || box.dataset.ready === box.dataset.src) return;
    box.dataset.ready = box.dataset.src;
    var few = parseInt(attr(box, "rows") || "10", 10);
    var hide = (attr(box, "hide") || "").split(";").filter(Boolean);
    box.innerHTML = '<div class="dp-head"><span class="dp-title">Data preview</span><span class="dp-info">Loading…</span>' +
      '<span class="dp-buttons"></span></div><div class="dp-body"></div>';
    fetch(box.dataset.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (text) {
      var rows = parseCSV(text), head = rows[0], data = rows.slice(1);
      var keep = head.map(function (h, i) { return h !== "" && hide.indexOf(h) < 0 ? i : -1; }).filter(function (i) { return i >= 0; });
      var showAll = false, open = true;
      var info = box.querySelector(".dp-info"), body = box.querySelector(".dp-body"), btns = box.querySelector(".dp-buttons");
      var bAll = el("button", "btn btn-sm btn-outline-primary"), bHide = el("button", "btn btn-sm btn-outline-secondary");
      bAll.type = bHide.type = "button";
      btns.appendChild(bAll); btns.appendChild(bHide);
      function render() {
        var n = showAll ? data.length : Math.min(few, data.length);
        var html = '<div class="dp-scroll' + (showAll ? " dp-all" : "") + '"><table class="dp-table"><thead><tr><th class="dp-rownum">#</th>' +
          keep.map(function (i) { return "<th>" + head[i] + "</th>"; }).join("") + "</tr></thead><tbody>";
        for (var r = 0; r < n; r++) {
          html += '<tr><td class="dp-rownum">' + (r + 1) + "</td>" + keep.map(function (i) {
            var v = data[r][i]; return (v === "NA" || v === "" || v === undefined) ? '<td class="dp-na">NA</td>' : "<td>" + v + "</td>";
          }).join("") + "</tr>";
        }
        body.innerHTML = html + "</tbody></table></div>";
        body.style.display = open ? "" : "none";
        info.textContent = open ? (showAll ? "All " + data.length.toLocaleString() + " rows" : "First " + n + " of " + data.length.toLocaleString() + " rows") +
          " · " + keep.length + " variables · NA = missing" : data.length.toLocaleString() + " rows, " + keep.length + " variables (hidden)";
        bAll.textContent = showAll ? "Show first " + few + " rows" : "Show all " + data.length.toLocaleString() + " rows";
        bAll.style.display = open ? "" : "none";
        bHide.textContent = open ? "Hide" : "Show";
      }
      bAll.onclick = function () { showAll = !showAll; render(); };
      bHide.onclick = function () { open = !open; render(); };
      render();
    }).catch(function () { box.querySelector(".dp-info").textContent = "Couldn't load the data file."; });
  }
  window.M1040DataPreview = dataPreview;

  function init() {
    document.querySelectorAll("span.choice").forEach(initChoice);
    document.querySelectorAll("span.num").forEach(initNum);
    document.querySelectorAll("span.pt").forEach(initPoint);
    document.querySelectorAll("div.mc").forEach(initMC);
    document.querySelectorAll("div.written").forEach(initWritten);
    document.querySelectorAll("div.gated").forEach(initGate);
    initBadges();
    document.querySelectorAll("div.data-preview").forEach(dataPreview);
    // The widgets above rebuild parts of the page. If MathJax was already partway
    // through typesetting, some rebuilt math could be left as raw LaTeX, so ask
    // MathJax to typeset anything it missed (now, and again once the page loads).
    var retypeset = function () {
      var MJ = window.MathJax;
      if (!MJ || !MJ.typesetPromise) return;
      if (MJ.startup && MJ.startup.promise) MJ.startup.promise = MJ.startup.promise.then(function () { return MJ.typesetPromise(); }).catch(function () {});
      else MJ.typesetPromise().catch(function () {});
    };
    retypeset();
    window.addEventListener("load", function () { setTimeout(retypeset, 300); setTimeout(retypeset, 1500); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
