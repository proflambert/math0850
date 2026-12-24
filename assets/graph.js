/* Math 0850 eBook — graphing controls. Plain JavaScript + SVG, no libraries.
 *
 * Authoring (in .qmd files). Points are "x,y" pairs separated by ";".
 *
 *  Static graph (range sets the grid from -range to range; default 10):
 *    ::: {.graph points="-5,2;9,1" lines="0.5,-2" vlines="3" labels="true" range="10"}
 *    :::
 *    lines = "m,b" pairs separated by ";"  (y = mx + b)
 *    vlines = x values of vertical lines, separated by ";"
 *    segments = "x1,y1,x2,y2" separated by ";"
 *    tri = "x1,y1,x2,y2" draws a rise/run triangle between two points
 *    labels="true" writes each point's coordinates beside it
 *
 *  Plot points (students click the grid; Check compares with the answer):
 *    ::: {.plot-points answer="3,0;4,1;0,-3"}
 *    :::
 *
 *  Graph a line (students click two points on the line; Check tests them):
 *    ::: {.graph-line answer="0.5,-2"}       answer is "m,b"
 *    :::
 *
 *  Explorers (sliders / dragging; nothing graded):
 *    ::: {.line-explorer m="1" b="2"}
 *    :::
 *    ::: {.slope-explorer p1="-3,-2" p2="3,2"}
 *    :::
 *    ::: {.profit-explorer startup="2000" cost="1.50" price="5.00" item="necklaces"}
 *    :::
 *
 *  Number line for an inequality (lo/hi may be -inf/inf; closed="true" uses a filled dot):
 *    ::: {.numberline lo="-3" hi="inf" lo-closed="true" from="-10" to="10"}
 *    :::
 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var attr = function (n, k) { var v = n.getAttribute("data-" + k); return v == null ? n.getAttribute(k) : v; };
  var markAttempted = function (node) {
    if (!node.getAttribute("data-attempted")) {
      node.setAttribute("data-attempted", "1");
      document.dispatchEvent(new CustomEvent("m1040:attempt"));
    }
  };
  var pairs = function (s) {
    if (!s) return [];
    return s.split(";").map(function (p) { return p.split(",").map(function (v) { return parseFloat(v); }); })
      .filter(function (p) { return p.every(function (v) { return !isNaN(v); }); });
  };
  var svgEl = function (tag, a, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in a) e.setAttribute(k, a[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  var html = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var fmt = function (v) { var r = Math.round(v * 100) / 100; return (r < 0 ? "−" : "") + Math.abs(r); };
  // tick labels get thousands separators (10,000); point labels keep plain numbers so the comma between x and y stays clear
  var tfmt = function (v) { var r = Math.round(v * 100) / 100; return (r < 0 ? "−" : "") + (Math.abs(r) >= 10000 ? Math.abs(r).toLocaleString("en-US") : Math.abs(r)); };
  var nice = function (span, n) {   // a "nice" step (1, 2, 5 x 10^k) giving about n intervals
    var raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  };
  var gcd = function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; };
  var fracText = function (num, den) {
    if (den === 0) return "undefined";
    if (num === 0) return "0";
    var s = (num < 0) !== (den < 0) ? "−" : "";
    num = Math.abs(num); den = Math.abs(den);
    var g = gcd(num, den); num /= g; den /= g;
    return s + (den === 1 ? num : num + "/" + den);
  };

  /* ---------- a coordinate grid ---------- */
  function Grid(container, opts) {
    opts = opts || {};
    var R = this.R = opts.range || 10;
    var size = 340, pad = 22, padL = opts.padL || pad;
    var labelBelow = !!opts.xlabel && opts.ymin != null && opts.ymin >= 0, padB = labelBelow ? 40 : pad;
    this.xmin = opts.xmin != null ? opts.xmin : -R; this.xmax = opts.xmax != null ? opts.xmax : R;
    this.ymin = opts.ymin != null ? opts.ymin : -R; this.ymax = opts.ymax != null ? opts.ymax : R;
    var W = size, H = size;
    this.sx = function (x) { return padL + (x - this.xmin) / (this.xmax - this.xmin) * (W - padL - pad); };
    this.sy = function (y) { return H - padB - (y - this.ymin) / (this.ymax - this.ymin) * (H - pad - padB); };
    this.ix = function (px) { return this.xmin + (px - padL) / (W - padL - pad) * (this.xmax - this.xmin); };
    this.iy = function (py) { return this.ymin + (H - padB - py) / (H - pad - padB) * (this.ymax - this.ymin); };
    var svg = this.svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, class: "g-svg", role: "img" });
    svg.setAttribute("aria-label", opts.label || "Coordinate grid");
    var stepX = opts.stepX || (this.xmax - this.xmin > 30 ? Math.ceil((this.xmax - this.xmin) / 20) : 1);
    var stepY = opts.stepY || (this.ymax - this.ymin > 30 ? Math.ceil((this.ymax - this.ymin) / 20) : 1);
    var g = svgEl("g", { class: "g-grid" }, svg);
    for (var x = Math.ceil(this.xmin / stepX) * stepX; x <= this.xmax; x += stepX)
      svgEl("line", { x1: this.sx(x), y1: this.sy(this.ymin), x2: this.sx(x), y2: this.sy(this.ymax), class: x === 0 ? "g-axis" : "g-line" }, g);
    for (var y = Math.ceil(this.ymin / stepY) * stepY; y <= this.ymax; y += stepY)
      svgEl("line", { x1: this.sx(this.xmin), y1: this.sy(y), x2: this.sx(this.xmax), y2: this.sy(y), class: y === 0 ? "g-axis" : "g-line" }, g);
    var labX = opts.labelStepX || stepX * (this.xmax - this.xmin > 12 ? 2 : 1);
    var labY = opts.labelStepY || stepY * (this.ymax - this.ymin > 12 ? 2 : 1);
    var y0 = Math.min(Math.max(0, this.ymin), this.ymax), x0 = Math.min(Math.max(0, this.xmin), this.xmax);
    for (x = Math.ceil(this.xmin / labX) * labX; x <= this.xmax; x += labX) if (x !== 0)
      svgEl("text", { x: this.sx(x), y: this.sy(y0) + 13, class: "g-tick", "text-anchor": "middle" }, g).textContent = tfmt(x);
    for (y = Math.ceil(this.ymin / labY) * labY; y <= this.ymax; y += labY) if (y !== 0)
      svgEl("text", { x: this.sx(x0) - 4, y: this.sy(y) + 4, class: "g-tick", "text-anchor": "end" }, g).textContent = tfmt(y);
    if (opts.xlabel) { if (labelBelow) svgEl("text", { x: (this.sx(this.xmin) + this.sx(this.xmax)) / 2, y: H - 8, class: "g-axlabel", "text-anchor": "middle" }, g).textContent = opts.xlabel;
      else svgEl("text", { x: this.sx(this.xmax), y: this.sy(y0) - 6, class: "g-axlabel", "text-anchor": "end" }, g).textContent = opts.xlabel; }
    if (opts.ylabel) svgEl("text", { x: this.sx(x0) + 6, y: this.sy(this.ymax) + 12, class: "g-axlabel" }, g).textContent = opts.ylabel;
    this.snapX = opts.stepX || 1; this.snapY = opts.stepY || 1;
    this.layer = svgEl("g", {}, svg);
    container.appendChild(svg);
  }
  Grid.prototype.clip = function (m, b) {   // endpoints of y = mx + b inside the window
    var pts = [], self = this;
    [[this.xmin, m * this.xmin + b], [this.xmax, m * this.xmax + b]].forEach(function (p) { if (p[1] >= self.ymin - 1e-9 && p[1] <= self.ymax + 1e-9) pts.push(p); });
    if (m !== 0) [[(this.ymin - b) / m, this.ymin], [(this.ymax - b) / m, this.ymax]].forEach(function (p) { if (p[0] > self.xmin && p[0] < self.xmax) pts.push(p); });
    return pts.length >= 2 ? [pts[0], pts[1]] : null;
  };
  Grid.prototype.line = function (m, b, cls, parent) {
    var e = this.clip(m, b); if (!e) return null;
    return svgEl("line", { x1: this.sx(e[0][0]), y1: this.sy(e[0][1]), x2: this.sx(e[1][0]), y2: this.sy(e[1][1]), class: cls || "g-plot" }, parent || this.layer);
  };
  Grid.prototype.vline = function (x, cls, parent) {
    return svgEl("line", { x1: this.sx(x), y1: this.sy(this.ymin), x2: this.sx(x), y2: this.sy(this.ymax), class: cls || "g-plot" }, parent || this.layer);
  };
  // pos (optional): { side: "left" | "right", dx: extra horizontal gap } to override
  // where the label goes, set per point with labelpos="x,y:side:dx:dy", e.g. "1,5:left:0:12"
  Grid.prototype.point = function (x, y, cls, label, parent, pos) {
    var p = parent || this.layer;
    var c = svgEl("circle", { cx: this.sx(x), cy: this.sy(y), r: 5, class: cls || "g-pt" }, p);
    if (label) {
      var right = pos && pos.side ? pos.side === "right" : this.sx(x) < 280;
      var gap = 8 + (pos && pos.dx ? pos.dx : 0);
      svgEl("text", { x: this.sx(x) + (right ? gap : -gap), y: this.sy(y) - 8 + (pos && pos.dy ? pos.dy : 0), class: "g-ptlabel", "text-anchor": right ? "start" : "end" }, p).textContent = label;
    }
    return c;
  };
  var labelPos = function (div) {
    var out = {};
    (attr(div, "labelpos") || "").split(";").filter(Boolean).forEach(function (e) {
      var parts = e.split(":"), xy = parts[0].split(",").map(parseFloat);
      out[xy[0] + "," + xy[1]] = { side: (parts[1] || "").trim(), dx: parseFloat(parts[2] || "0"), dy: parseFloat(parts[3] || "0") };
    });
    return function (x, y) { return out[x + "," + y]; };
  };
  Grid.prototype.seg = function (x1, y1, x2, y2, cls, parent) {
    return svgEl("line", { x1: this.sx(x1), y1: this.sy(y1), x2: this.sx(x2), y2: this.sy(y2), class: cls || "g-plot" }, parent || this.layer);
  };
  Grid.prototype.tri = function (x1, y1, x2, y2, parent) {   // rise/run triangle
    var p = parent || this.layer;
    this.seg(x1, y1, x2, y1, "g-run", p);
    this.seg(x2, y1, x2, y2, "g-rise", p);
    svgEl("text", { x: (this.sx(x1) + this.sx(x2)) / 2, y: this.sy(y1) + (y2 >= y1 ? 15 : -7), class: "g-runlabel", "text-anchor": "middle" }, p).textContent = "run = " + fmt(x2 - x1);
    svgEl("text", { x: this.sx(x2) + 6, y: (this.sy(y1) + this.sy(y2)) / 2 + 4, class: "g-riselabel" }, p).textContent = "rise = " + fmt(y2 - y1);
  };
  // y = f(x) as a smooth path, broken where it leaves the window
  Grid.prototype.curve = function (f, cls, parent, xFromY) {
    var d = "", pen = false, N = 600, self = this;
    var lo = xFromY ? this.ymin : this.xmin, hi = xFromY ? this.ymax : this.xmax;
    var pad = (xFromY ? this.xmax - this.xmin : this.ymax - this.ymin) * 0.5;
    var fmin = (xFromY ? this.xmin : this.ymin) - pad, fmax = (xFromY ? this.xmax : this.ymax) + pad;
    for (var i = 0; i <= N; i++) {
      var t = lo + (hi - lo) * i / N, v;
      try { v = f(t); } catch (e) { v = NaN; }
      if (!isFinite(v) || v < fmin || v > fmax) { pen = false; continue; }
      var X = xFromY ? self.sx(v) : self.sx(t), Y = xFromY ? self.sy(t) : self.sy(v);
      d += (pen ? "L" : "M") + X.toFixed(2) + "," + Y.toFixed(2); pen = true;
    }
    if (!this.clipId) {
      this.clipId = "gclip" + Math.random().toString(36).slice(2, 8);
      var cp = svgEl("clipPath", { id: this.clipId }, this.svg);
      svgEl("rect", { x: Math.min(this.sx(this.xmin), this.sx(this.xmax)), y: this.sy(this.ymax), width: Math.abs(this.sx(this.xmax) - this.sx(this.xmin)), height: this.sy(this.ymin) - this.sy(this.ymax) }, cp);
    }
    return svgEl("path", { d: d, class: (cls || "g-plot") + " g-curve", "clip-path": "url(#" + this.clipId + ")" }, parent || this.layer);
  };
  // turn "x^2 - 5*x + 4" into a JS function of x (or of y)
  var makeFn = function (expr, v) {
    var js = String(expr).replace(/\u2212/g, "-"), prev;
    do { prev = js; js = js.replace(/(\b[\w.]+|\([^()]*\))\^(\([^()]*\)|-?[\w.]+)/g, "Math.pow($1,$2)"); } while (js !== prev);
    js = js
      .replace(/\b(sqrt|abs|log|exp|ln)\b/g, function (m) { return m === "ln" ? "Math.log" : m === "log" ? "Math.log10" : "Math." + m; });
    return new Function(v || "x", "return (" + js + ");");
  };
  // grid options from a div's attributes
  var gridOpts = function (div, label) {
    var o = { range: parseFloat(attr(div, "range") || "10"), label: div.getAttribute("aria-label") || label || "Graph",
      xlabel: attr(div, "xlabel"), ylabel: attr(div, "ylabel") };
    ["xmin", "xmax", "ymin", "ymax"].forEach(function (k) { var v = attr(div, k); if (v != null && v !== "") o[k] = parseFloat(v); });
    if (attr(div, "xstep")) o.stepX = parseFloat(attr(div, "xstep"));
    if (attr(div, "ystep")) o.stepY = parseFloat(attr(div, "ystep"));
    if (attr(div, "xlabelstep")) o.labelStepX = parseFloat(attr(div, "xlabelstep"));
    if (attr(div, "ylabelstep")) o.labelStepY = parseFloat(attr(div, "ylabelstep"));
    if (o.xmin != null && o.xmin >= 0) o.padL = 40;
    if (attr(div, "padl")) o.padL = parseFloat(attr(div, "padl"));
    return o;
  };

  Grid.prototype.snap = function (evt) {
    var r = this.svg.getBoundingClientRect();
    var vb = this.svg.viewBox.baseVal;
    var px = (evt.clientX - r.left) * vb.width / r.width, py = (evt.clientY - r.top) * vb.height / r.height;
    var sX = this.snapX || 1, sY = this.snapY || 1;
    var x = Math.round(this.ix(px) / sX) * sX, y = Math.round(this.iy(py) / sY) * sY;
    x = Math.round(x * 1e6) / 1e6; y = Math.round(y * 1e6) / 1e6;
    if (x < this.xmin || x > this.xmax || y < this.ymin || y > this.ymax) return null;
    return [x, y];
  };

  /* ---------- static graph ---------- */
  function initGraph(div) {
    var box = html("div", "g-wrap");
    div.appendChild(box);
    var G = new Grid(box, gridOpts(div));
    (attr(div, "fn") || "").split(";").filter(Boolean).forEach(function (e) { G.curve(makeFn(e, "x")); });
    (attr(div, "xfn") || "").split(";").filter(Boolean).forEach(function (e) { G.curve(makeFn(e, "y"), "g-plot", null, true); });
    (attr(div, "dashed") || "").split(";").filter(Boolean).forEach(function (x) { G.vline(parseFloat(x), "g-sym"); });
    var labels = attr(div, "labels") === "true";
    pairs(attr(div, "lines")).forEach(function (l) { G.line(l[0], l[1]); });
    (attr(div, "vlines") || "").split(";").filter(Boolean).forEach(function (x) { G.vline(parseFloat(x)); });
    pairs(attr(div, "segments")).forEach(function (s) { G.seg(s[0], s[1], s[2], s[3]); });
    pairs(attr(div, "tri")).forEach(function (t) { G.tri(t[0], t[1], t[2], t[3]); });
    var lp = labelPos(div);
    pairs(attr(div, "points")).forEach(function (p) { G.point(p[0], p[1], "g-pt", labels ? "(" + fmt(p[0]) + ", " + fmt(p[1]) + ")" : null, null, lp(p[0], p[1])); });
  }

  /* ---------- plot points ---------- */
  function initPlotPoints(div) {
    var ans = pairs(attr(div, "answer"));
    div.classList.add("g-exercise");
    var box = html("div", "g-wrap"); div.appendChild(box);
    var G = new Grid(box, gridOpts(div, "Click the grid to plot points"));
    (attr(div, "fn") || "").split(";").filter(Boolean).forEach(function (e) { G.curve(makeFn(e, "x"), "g-plot g-faint"); });
    G.svg.classList.add("g-click");
    var placed = [], marks = svgEl("g", {}, G.svg);
    var row = html("div", "g-row");
    var check = html("button", "q-btn q-btn-small", "Check"); check.type = "button";
    var clear = html("button", "q-btn q-btn-small g-btn-light", "Clear"); clear.type = "button";
    var fb = html("span", "g-fb");
    var status = html("span", "g-status", "Click to place a point. Click it again to remove it.");
    row.appendChild(check); row.appendChild(clear); row.appendChild(fb);
    div.appendChild(row); div.appendChild(status);
    // connect="curve": draw a smooth curve through the student's points (sorted by x);
    // curve="x^2-2*x-3": once the points are right, draw the full graph of that function
    var connect = attr(div, "connect") === "curve", fullFn = attr(div, "curve"), solved = false;
    if (connect) status.textContent = "Click to place a point. Click it again to remove it. Your points are connected with a smooth curve.";
    var smooth = function (pts) {   // Catmull-Rom spline through the points, as SVG cubic Beziers
      var P = pts.map(function (q) { return [G.sx(q[0]), G.sy(q[1])]; });
      var d = "M" + P[0][0].toFixed(2) + "," + P[0][1].toFixed(2);
      for (var k = 0; k < P.length - 1; k++) {
        var p0 = P[k - 1] || P[k], p1 = P[k], p2 = P[k + 1], p3 = P[k + 2] || P[k + 1];
        d += "C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(2) + "," + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(2) + " " +
             (p2[0] - (p3[0] - p1[0]) / 6).toFixed(2) + "," + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(2) + " " +
             p2[0].toFixed(2) + "," + p2[1].toFixed(2);
      }
      return svgEl("path", { d: d, class: "g-plot g-user g-curve" }, marks);
    };
    var draw = function () {
      while (marks.firstChild) marks.removeChild(marks.firstChild);
      if (solved && fullFn) G.curve(makeFn(fullFn, "x"), "g-plot g-user", marks);
      else if (connect && placed.length >= 2) {
        var srt = placed.slice().sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
        var distinct = srt.every(function (p, k) { return k === 0 || p[0] !== srt[k - 1][0]; });
        if (distinct) smooth(srt);
      }
      placed.forEach(function (p) { G.point(p[0], p[1], "g-pt g-pt-user", "(" + p[0] + ", " + p[1] + ")", marks, lp(p[0], p[1])); });
    };
    var lp = labelPos(div);
    G.svg.addEventListener("click", function (e) {
      var p = G.snap(e); if (!p) return;
      var i = placed.findIndex(function (q) { return q[0] === p[0] && q[1] === p[1]; });
      if (i >= 0) placed.splice(i, 1); else placed.push(p);
      div.classList.remove("is-right", "is-wrong"); fb.textContent = ""; solved = false;
      draw();
    });
    clear.addEventListener("click", function () { placed = []; solved = false; draw(); fb.textContent = ""; div.classList.remove("is-right", "is-wrong"); });
    check.addEventListener("click", function () {
      var has = function (list, p) { return list.some(function (q) { return q[0] === p[0] && q[1] === p[1]; }); };
      var missing = ans.filter(function (p) { return !has(placed, p); }).length;
      var extra = placed.filter(function (p) { return !has(ans, p); }).length;
      var ok = missing === 0 && extra === 0;
      div.classList.remove("is-right", "is-wrong"); div.classList.add(ok ? "is-right" : "is-wrong");
      if (ok && fullFn) { solved = true; draw(); }
      fb.textContent = ok ? (fullFn ? "✓ All correct! Here is the whole graph." : "✓ All correct!") : "✗ " + (ans.length - missing) + " of " + ans.length + " correct" + (extra ? ", and " + extra + " point" + (extra > 1 ? "s are" : " is") + " in the wrong place" : "") + ". Remember: x first (left/right), then y (up/down).";
      markAttempted(div);
    });
    div.plotPoints = function (list) { placed = list.slice(); draw(); };   // used by the test script
  }

  /* ---------- graph a line ---------- */
  function initGraphLine(div) {
    var a = (attr(div, "answer") || "").split(",").map(parseFloat);
    var m = a[0], b = a[1];
    var R = parseFloat(attr(div, "range") || "10");
    div.classList.add("g-exercise");
    var box = html("div", "g-wrap"); div.appendChild(box);
    var G = new Grid(box, { range: R, label: "Click two points on the line" });
    G.svg.classList.add("g-click");
    var placed = [], marks = svgEl("g", {}, G.svg);
    var row = html("div", "g-row");
    var check = html("button", "q-btn q-btn-small", "Check"); check.type = "button";
    var clear = html("button", "q-btn q-btn-small g-btn-light", "Clear"); clear.type = "button";
    var fb = html("span", "g-fb");
    row.appendChild(check); row.appendChild(clear); row.appendChild(fb);
    div.appendChild(row);
    div.appendChild(html("span", "g-status", "Click two points that are on the line. The line through them is drawn for you."));
    var draw = function () {
      while (marks.firstChild) marks.removeChild(marks.firstChild);
      if (placed.length === 2) {
        var p = placed[0], q = placed[1];
        if (p[0] === q[0]) G.vline(p[0], "g-plot g-user", marks);
        else { var mm = (q[1] - p[1]) / (q[0] - p[0]); G.line(mm, p[1] - mm * p[0], "g-plot g-user", marks); }
      }
      placed.forEach(function (p) { G.point(p[0], p[1], "g-pt g-pt-user", "(" + p[0] + ", " + p[1] + ")", marks); });
    };
    G.svg.addEventListener("click", function (e) {
      var p = G.snap(e); if (!p) return;
      var i = placed.findIndex(function (q) { return q[0] === p[0] && q[1] === p[1]; });
      if (i >= 0) placed.splice(i, 1); else { if (placed.length === 2) placed.shift(); placed.push(p); }
      div.classList.remove("is-right", "is-wrong"); fb.textContent = "";
      draw();
    });
    clear.addEventListener("click", function () { placed = []; draw(); fb.textContent = ""; div.classList.remove("is-right", "is-wrong"); });
    check.addEventListener("click", function () {
      if (placed.length < 2) { fb.textContent = "Place two points first."; return; }
      var on = function (p) { return Math.abs(p[1] - (m * p[0] + b)) < 1e-9; };
      var good = placed.filter(on).length;
      var ok = good === 2;
      div.classList.remove("is-right", "is-wrong"); div.classList.add(ok ? "is-right" : "is-wrong");
      fb.textContent = ok ? "✓ Both points are on the line. Nice graph!" : "✗ " + good + " of your 2 points " + (good === 1 ? "is" : "are") + " on the line. Check each point in the equation.";
      markAttempted(div);
    });
    div.plotPoints = function (list) { placed = list.slice(); draw(); };
  }

  /* ---------- slider helper ---------- */

  /* ---------- quadratic explorer: sliders for a, b, c ---------- */
  function initQuadExplorer(div) {
    var a = parseFloat(attr(div, "a") || "1"), b = parseFloat(attr(div, "b") || "0"), c = parseFloat(attr(div, "c") || "0");
    div.classList.add("g-explorer");
    var controls = html("div", "g-controls"); div.appendChild(controls);
    var eq = html("div", "g-eq"); div.appendChild(eq);
    var box = html("div", "g-wrap"); div.appendChild(box);
    var G = new Grid(box, { label: "Graph of f(x) = ax² + bx + c" });
    var layer = svgEl("g", {}, G.svg);
    var info = html("div", "g-info"); div.appendChild(info);
    var term = function (k, s, first) { if (k === 0) return ""; var sg = k < 0 ? (first ? "−" : " − ") : (first ? "" : " + "); var m = Math.abs(k); return sg + (m === 1 && s ? "" : fmt(m)) + s; };
    var redraw = function () {
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      var f = function (x) { return a * x * x + b * x + c; };
      var t = term(a, "x²", true) + term(b, "x", a === 0) + term(c, "", a === 0 && b === 0);
      eq.textContent = "f(x) = " + (t || "0");
      if (a === 0) { G.line(b, c, "g-plot", layer); info.textContent = "With a = 0 there's no x² term, so this is a line, not a parabola."; return; }
      var h = -b / (2 * a), k = f(h);
      if (Math.abs(h) <= 10) G.vline(h, "g-sym", layer);
      G.curve(f, "g-plot", layer);
      if (Math.abs(h) <= 10 && Math.abs(k) <= 10) G.point(h, k, "g-pt", "vertex (" + fmt(h) + ", " + fmt(k) + ")", layer);
      if (Math.abs(c) <= 10) G.point(0, c, "g-pt g-pt-be", null, layer);
      var D = b * b - 4 * a * c, xi;
      if (D < -1e-9) xi = "none"; else if (Math.abs(D) < 1e-9) xi = "(" + fmt(h) + ", 0)";
      else { var r1 = (-b - Math.sqrt(D)) / (2 * a), r2 = (-b + Math.sqrt(D)) / (2 * a); xi = "(" + fmt(Math.min(r1, r2)) + ", 0) and (" + fmt(Math.max(r1, r2)) + ", 0)"; }
      info.textContent = "Opens " + (a > 0 ? "up, so the vertex is a minimum" : "down, so the vertex is a maximum") +
        "   ·   vertex (" + fmt(h) + ", " + fmt(k) + ")   ·   y-intercept (0, " + fmt(c) + ")   ·   x-intercepts: " + xi;
    };
    slider(controls, "a", -3, 3, 0.25, a, function (v) { a = v; redraw(); return fmt(v); }).update();
    slider(controls, "b", -8, 8, 1, b, function (v) { b = v; redraw(); return fmt(v); }).update();
    slider(controls, "c", -8, 8, 1, c, function (v) { c = v; redraw(); return fmt(v); }).update();
  }

  /* ---------- exponential explorer: f(t) = a(b)^t ---------- */
  function initExpExplorer(div) {
    var a = parseFloat(attr(div, "a") || "100"), b = parseFloat(attr(div, "b") || "1.1");
    var tmax = parseFloat(attr(div, "tmax") || "20"), unit = attr(div, "unit") || "years";
    div.classList.add("g-explorer");
    var controls = html("div", "g-controls"); div.appendChild(controls);
    var eq = html("div", "g-eq"); div.appendChild(eq);
    var box = html("div", "g-wrap"); div.appendChild(box);
    var info = html("div", "g-info"); div.appendChild(info);
    var redraw = function () {
      box.innerHTML = "";
      var f = function (t) { return a * Math.pow(b, t); };
      var ymax = Math.max(a * 1.2, Math.min(f(tmax), a * 8)) * 1.05, ys = nice(ymax, 5), xs = nice(tmax, 5);
      var G = new Grid(box, { xmin: 0, xmax: tmax, ymin: 0, ymax: ymax, stepX: xs, stepY: ys, labelStepX: xs, labelStepY: ys, padL: 44, xlabel: "t (" + unit + ")", ylabel: "f(t)", label: "Exponential graph" });
      G.curve(f, "g-plot");
      G.point(0, a, "g-pt", "(0, " + fmt(a) + ")");
      eq.textContent = "f(t) = " + fmt(a) + "(" + b.toFixed(2) + ")ᵗ";
      var r = Math.round(Math.abs(b - 1) * 100);
      info.textContent = b > 1 ? "Exponential growth: b > 1, growth rate r = b − 1 = " + r + "% per " + unit.replace(/s$/, "") + ".   f(" + tmax + ") ≈ " + fmt(f(tmax)) :
        b < 1 ? "Exponential decay: 0 < b < 1, decay rate r = 1 − b = " + r + "% per " + unit.replace(/s$/, "") + ".   f(" + tmax + ") ≈ " + fmt(f(tmax)) :
        "b = 1: the value never changes. That's not growth or decay.";
    };
    slider(controls, "a (start)", 10, 500, 10, a, function (v) { a = v; redraw(); return fmt(v); }).update();
    slider(controls, "b (base)", 0.5, 1.5, 0.01, b, function (v) { b = v; redraw(); return v.toFixed(2); }).update();
  }

  /* ---------- die simulator: law of large numbers ---------- */
  function initDieSim(div) {
    var sides = parseInt(attr(div, "sides") || "6", 10);
    div.classList.add("g-explorer", "g-die");
    var counts, n;
    var row = html("div", "g-row");
    [1, 10, 100, 1000].forEach(function (k) {
      var bt = html("button", "q-btn q-btn-small", "Roll " + k); bt.type = "button";
      bt.addEventListener("click", function () { for (var i = 0; i < k; i++) counts[Math.floor(Math.random() * sides)]++; n += k; draw(); });
      row.appendChild(bt);
    });
    var reset = html("button", "q-btn q-btn-small g-btn-light", "Reset"); reset.type = "button"; row.appendChild(reset);
    div.appendChild(row);
    var total = html("div", "g-info"); div.appendChild(total);
    var box = html("div", "g-wrap"); div.appendChild(box);
    var draw = function () {
      box.innerHTML = "";
      var W = 340, H = 200, L = 34, B = 26, T = 10, bw = (W - L - 10) / sides;
      var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, class: "g-svg", role: "img", "aria-label": "Sample proportion of each outcome" }, box);
      var ymax = 0.5, sy = function (v) { return H - B - v / ymax * (H - B - T); };
      [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach(function (v) {
        svgEl("line", { x1: L, x2: W - 10, y1: sy(v), y2: sy(v), class: "g-line" }, svg);
        svgEl("text", { x: L - 4, y: sy(v) + 4, class: "g-tick", "text-anchor": "end" }, svg).textContent = v.toFixed(1);
      });
      for (var i = 0; i < sides; i++) {
        var ph = n ? counts[i] / n : 0, x = L + i * bw;
        svgEl("rect", { x: x + bw * 0.15, width: bw * 0.7, y: sy(Math.min(ph, ymax)), height: sy(0) - sy(Math.min(ph, ymax)), class: "g-bar" }, svg);
        svgEl("text", { x: x + bw / 2, y: H - 8, class: "g-tick", "text-anchor": "middle" }, svg).textContent = i + 1;
      }
      svgEl("line", { x1: L, x2: W - 10, y1: sy(1 / sides), y2: sy(1 / sides), class: "g-sym" }, svg);
      svgEl("text", { x: W - 12, y: sy(1 / sides) - 5, class: "g-riselabel", "text-anchor": "end" }, svg).textContent = "p = 1/" + sides + " ≈ " + (1 / sides).toFixed(3);
      total.textContent = n === 0 ? "No rolls yet. Click a button to roll the die." :
        "Rolls: " + n.toLocaleString("en-US") + "   ·   sample proportions p̂: " + counts.map(function (c, i) { return (i + 1) + ": " + (c / n).toFixed(3); }).join(",  ");
    };
    reset.addEventListener("click", function () { counts = []; for (var i = 0; i < sides; i++) counts.push(0); n = 0; draw(); });
    reset.click();
  }

  function slider(parent, label, min, max, step, value, onInput) {
    var wrap = html("label", "g-slider");
    var name = html("span", "g-slider-name", label);
    var inp = document.createElement("input");
    inp.type = "range"; inp.min = min; inp.max = max; inp.step = step; inp.value = value;
    var out = html("span", "g-slider-val");
    wrap.appendChild(name); wrap.appendChild(inp); wrap.appendChild(out);
    parent.appendChild(wrap);
    var upd = function () { out.textContent = onInput(parseFloat(inp.value)); };
    inp.addEventListener("input", upd);
    return { input: inp, update: upd };
  }

  /* ---------- line explorer ---------- */
  function initLineExplorer(div) {
    var m = parseFloat(attr(div, "m") || "1"), b = parseFloat(attr(div, "b") || "0");
    div.classList.add("g-explorer");
    var controls = html("div", "g-controls"); div.appendChild(controls);
    var eq = html("div", "g-eq"); div.appendChild(eq);
    var box = html("div", "g-wrap"); div.appendChild(box);
    var G = new Grid(box, { label: "Graph of y = mx + b" });
    var layer = svgEl("g", {}, G.svg);
    var info = html("div", "g-info"); div.appendChild(info);
    var mText = function (v) {
      var fr = { "0.25": "1/4", "0.5": "1/2", "0.75": "3/4", "1.5": "3/2", "2.5": "5/2" };
      var a = Math.abs(v), s = v < 0 ? "−" : "";
      return s + (fr[String(a)] || String(a));
    };
    var redraw = function () {
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      G.line(m, b, "g-plot", layer);
      G.point(0, b, "g-pt", "(0, " + fmt(b) + ")", layer);
      if (m !== 0 && Math.abs(b) <= 10) {
        var r = 1, run = 1;
        // show a rise/run step from the y-intercept, using a whole-number run when m is a simple fraction
        var den = { "0.25": 4, "0.5": 2, "0.75": 4, "1.5": 2, "2.5": 2 }[String(Math.abs(m))] || 1;
        run = den; r = m * den;
        while (run * 2 <= 4 && Math.abs(b + r * 2) <= 10) { run *= 2; r *= 2; }   // bigger step = easier to see
        if (Math.abs(b + r) <= 10 && run <= 10) G.tri(0, b, run, b + r, layer);
      }
      var mt = m === 1 ? "" : m === -1 ? "−" : mText(m);
      var bt = b === 0 ? "" : (b > 0 ? " + " : " − ") + Math.abs(b);
      eq.innerHTML = "y = " + (m === 0 ? (b === 0 ? "0" : fmt(b)) : mt + "x" + bt);
      var xint = m === 0 ? (b === 0 ? "every point" : "none") : "(" + fmt(-b / m) + ", 0)";
      info.textContent = "Slope: " + mText(m) + (m > 0 ? " (the line goes up)" : m < 0 ? " (the line goes down)" : " (flat line)") +
        "   ·   y-intercept: (0, " + fmt(b) + ")   ·   x-intercept: " + xint;
    };
    slider(controls, "slope m", -4, 4, 0.25, m, function (v) { m = v; redraw(); return mText(v); }).update();
    slider(controls, "y-intercept b", -8, 8, 1, b, function (v) { b = v; redraw(); return fmt(v); }).update();
  }

  /* ---------- slope explorer (drag the points) ---------- */
  function initSlopeExplorer(div) {
    var p = pairs(attr(div, "p1") || "-3,-2")[0], q = pairs(attr(div, "p2") || "3,2")[0];
    div.classList.add("g-explorer");
    var box = html("div", "g-wrap"); div.appendChild(box);
    var G = new Grid(box, { label: "Drag the two points" });
    var layer = svgEl("g", {}, G.svg);
    var info = html("div", "g-info"); div.appendChild(info);
    div.appendChild(html("span", "g-status", "Drag either point. The slope updates as you go."));
    var dragging = null;
    var redraw = function () {
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      if (p[0] === q[0]) G.vline(p[0], "g-plot", layer);
      else { var mm = (q[1] - p[1]) / (q[0] - p[0]); G.line(mm, p[1] - mm * p[0], "g-plot", layer); }
      var A = p[0] <= q[0] ? p : q, B = p[0] <= q[0] ? q : p;
      if (A[0] !== B[0] && A[1] !== B[1]) G.tri(A[0], A[1], B[0], B[1], layer);
      [p, q].forEach(function (pt, i) {
        var c = G.point(pt[0], pt[1], "g-pt g-drag", "(" + pt[0] + ", " + pt[1] + ")", layer);
        c.setAttribute("r", 8);
        c.addEventListener("pointerdown", function (e) { dragging = i === 0 ? "p" : "q"; e.preventDefault(); });
      });
      var rise = B[1] - A[1], run = B[0] - A[0];
      info.textContent = "m = rise / run = " + fmt(rise) + " / " + fmt(run) + " = " + fracText(rise, run) +
        (run === 0 ? "  (vertical line)" : rise === 0 ? "  (horizontal line)" : rise / run > 0 ? "  (positive: goes up)" : "  (negative: goes down)");
    };
    G.svg.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var s = G.snap(e); if (!s) return;
      var other = dragging === "p" ? q : p;
      if (s[0] === other[0] && s[1] === other[1]) return;
      if (dragging === "p") p = s; else q = s;
      redraw();
    });
    window.addEventListener("pointerup", function () { dragging = null; });
    G.svg.style.touchAction = "none";
    redraw();
  }

  /* ---------- profit explorer ---------- */
  function initProfitExplorer(div) {
    var startup = parseFloat(attr(div, "startup") || "2000"), cost = parseFloat(attr(div, "cost") || "1.5"), price = parseFloat(attr(div, "price") || "5");
    var item = attr(div, "item") || "items";
    div.classList.add("g-explorer");
    var controls = html("div", "g-controls"); div.appendChild(controls);
    var eq = html("div", "g-eq"); div.appendChild(eq);
    var box = html("div", "g-wrap"); div.appendChild(box);
    var info = html("div", "g-info"); div.appendChild(info);
    var money = function (v) { return (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var redraw = function () {
      box.innerHTML = "";
      var per = price - cost;
      var be = per > 0 ? startup / per : Infinity;
      var xmax = isFinite(be) ? Math.max(10, Math.ceil(be * 1.6 / 100) * 100) : 1000;
      var ymin = -startup * 1.15, ymax = Math.max(startup * 0.6, per * xmax * 1.05 - startup);
      var sxStep = nice(xmax, 5), syStep = nice(ymax - ymin, 5);
      var G = new Grid(box, { xmin: 0, xmax: xmax, ymin: ymin, ymax: ymax, stepX: sxStep, stepY: syStep,
        labelStepX: sxStep, labelStepY: syStep, padL: 50, xlabel: item, ylabel: "profit y ($)", label: "Profit graph" });
      G.line(per, -startup, "g-plot");
      G.point(0, -startup, "g-pt", "(0, " + money(-startup) + ")");
      if (isFinite(be)) G.point(be, 0, "g-pt g-pt-be", "break-even (" + fmt(be) + ", 0)");
      eq.textContent = "y = " + (per < 0 ? "−" : "") + Math.abs(per).toFixed(2) + "x" + (startup > 0 ? " − " + startup.toLocaleString("en-US") : "");
      info.textContent = per <= 0 ? "Net profit per item is " + money(per) + ". If each sale loses money, the business never breaks even!" :
        startup === 0 ? "Net profit per item (m): " + money(per) + "   ·   With no startup cost, every sale is profit from the first one." : "Net profit per item (m): " + money(per) + "   ·   Break-even: sell " + Math.ceil(be - 1e-9).toLocaleString("en-US") + " " + item + " (x-intercept " + fmt(be) + ", rounded up)";
    };
    slider(controls, "startup cost", 0, 30000, 100, startup, function (v) { startup = v; redraw(); return money(v); }).update();
    slider(controls, "cost per item", 0, 20, 0.05, cost, function (v) { cost = v; redraw(); return money(v); }).update();
    slider(controls, "sales price", 0, 30, 0.05, price, function (v) { price = v; redraw(); return money(v); }).update();
  }

  /* ---------- number line ---------- */
  function initNumberLine(div) {
    var from = parseFloat(attr(div, "from") || "-10"), to = parseFloat(attr(div, "to") || "10");
    var lo = attr(div, "lo") || "-inf", hi = attr(div, "hi") || "inf";
    var loC = attr(div, "lo-closed") === "true", hiC = attr(div, "hi-closed") === "true";
    var W = 520, H = 70, pad = 24;
    var sx = function (x) { return pad + (x - from) / (to - from) * (W - 2 * pad); };
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, class: "nl-svg", role: "img" });
    svg.setAttribute("aria-label", "Number line from " + from + " to " + to);
    var y = 32;
    svgEl("line", { x1: 6, y1: y, x2: W - 6, y2: y, class: "nl-axis" }, svg);
    svgEl("path", { d: "M6," + y + " l8,-5 v10 z", class: "nl-arrow" }, svg);
    svgEl("path", { d: "M" + (W - 6) + "," + y + " l-8,-5 v10 z", class: "nl-arrow" }, svg);
    var step = to - from > 24 ? 5 : to - from > 12 ? 2 : 1;
    for (var x = Math.ceil(from); x <= to; x++) {
      svgEl("line", { x1: sx(x), y1: y - 5, x2: sx(x), y2: y + 5, class: "nl-tick" }, svg);
      if (x % step === 0) svgEl("text", { x: sx(x), y: y + 22, class: "g-tick", "text-anchor": "middle" }, svg).textContent = fmt(x);
    }
    var a = lo === "-inf" ? 6 : sx(parseFloat(lo)), b = hi === "inf" ? W - 6 : sx(parseFloat(hi));
    svgEl("line", { x1: a, y1: y, x2: b, y2: y, class: "nl-shade" }, svg);
    if (lo === "-inf") svgEl("path", { d: "M6," + y + " l12,-7 v14 z", class: "nl-shade-arrow" }, svg);
    if (hi === "inf") svgEl("path", { d: "M" + (W - 6) + "," + y + " l-12,-7 v14 z", class: "nl-shade-arrow" }, svg);
    if (lo !== "-inf") svgEl("circle", { cx: a, cy: y, r: 6, class: loC ? "nl-closed" : "nl-open" }, svg);
    if (hi !== "inf") svgEl("circle", { cx: b, cy: y, r: 6, class: hiC ? "nl-closed" : "nl-open" }, svg);
    div.appendChild(svg);
  }

  function init() {
    document.querySelectorAll("div.graph").forEach(function (d) { try { initGraph(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.plot-points").forEach(function (d) { try { initPlotPoints(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.graph-line").forEach(function (d) { try { initGraphLine(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.line-explorer").forEach(function (d) { try { initLineExplorer(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.slope-explorer").forEach(function (d) { try { initSlopeExplorer(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.profit-explorer").forEach(function (d) { try { initProfitExplorer(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.numberline").forEach(function (d) { try { initNumberLine(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.quad-explorer").forEach(function (d) { try { initQuadExplorer(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.exp-explorer").forEach(function (d) { try { initExpExplorer(d); } catch (e) { console.error("graph.js:", e); } });
    document.querySelectorAll("div.die-sim").forEach(function (d) { try { initDieSim(d); } catch (e) { console.error("graph.js:", e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
