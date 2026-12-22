/* Pharmacy Data Lab: engine, router and views. Runs with no server (open index.html). */
(function () {
"use strict";
var L = window.LAB, app = document.getElementById("app");
var SQLJS = null, userDb = null, refDb = null;
var KEY = "plab.v1";
var prog = load();
function load() { try { return Object.assign({ done: {}, ex: {} }, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return { done: {}, ex: {} }; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) { /* private mode */ } }
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function b64(s) { var bin = atob(s), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
var KW = /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|JOIN|ON|AS|WITH|OVER|PARTITION BY|LIMIT|CASE|WHEN|THEN|ELSE|END|AND|OR|NOT|BETWEEN|INSERT INTO|VALUES|DO UPDATE SET|ON CONFLICT|DESC|ASC|IF|CALCULATE)\b/g;
function hl(code) { return esc(code).replace(KW, "<span class='k'>$1</span>"); }

/* ---------- database ---------- */
function openDb() { return new SQLJS.Database(b64(window.PHARMACY_DB_B64)); }
function run(db, sql) {
  var t0 = performance.now(), res = db.exec(sql), ms = performance.now() - t0;
  if (!res.length) return { columns: [], values: [], rows: 0, changed: db.getRowsModified(), ms: ms };
  var last = res[res.length - 1];
  return { columns: last.columns, values: last.values, rows: last.values.length, ms: ms };
}
function table(r, max) {
  max = max || 200;
  if (!r.columns.length) return "<div class='msg ok'>Done. " + r.changed + " row(s) changed.</div>";
  var h = "<table class='t'><tr>" + r.columns.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
  r.values.slice(0, max).forEach(function (row) {
    h += "<tr>" + row.map(function (v) { return "<td>" + (v === null ? "<i style='color:#a79f98'>NULL</i>" : esc(v)) + "</td>"; }).join("") + "</tr>";
  });
  return h + "</table><div class='msg'>" + r.rows + " row(s)" + (r.rows > max ? ", showing the first " + max : "") + " in " + r.ms.toFixed(1) + " ms</div>";
}
function norm(r) {
  var rows = r.values.map(function (row) {
    return JSON.stringify(row.map(function (v) { return typeof v === "number" ? Math.round(v * 100) / 100 : v; }));
  });
  return rows.sort();
}

/* ---------- router ---------- */
function route() {
  var p = (location.hash || "#tutorials").slice(1).split("/");
  var tab = p[0] || "tutorials";
  [].forEach.call(document.querySelectorAll("#tabs a"), function (a) { a.classList.toggle("on", a.dataset.tab === tab); });
  if (tab === "playground") return playground();
  if (tab === "exercises") return exercises(p[1]);
  if (tab === "interview") return interview(p[1]);
  if (tab === "reference") return reference();
  return tutorials(p[1], parseInt(p[2], 10));
}
function go(h) { if (location.hash === h) route(); else location.hash = h; }

/* ---------- tutorials ---------- */
var GROUPS = [
  { name: "Know the data", ids: ["data"] },
  { name: "Clean the bills", ids: ["dups", "rownum"] },
  { name: "Stock and expiry", ids: ["reorder", "expiry"] },
  { name: "Dashboards and ETL", ids: ["powerbi", "etl"] }
];
function seenCount(id) { return (prog.seen && prog.seen[id] ? prog.seen[id].length : 0); }
function markSeen(id, step) {
  prog.seen = prog.seen || {}; var s = prog.seen[id] = prog.seen[id] || [];
  if (s.indexOf(step) < 0) { s.push(step); save(); }
}
function tutorials(id, step) {
  var li = Math.max(0, L.LESSONS.findIndex(function (x) { return x.id === id; }));
  var les = L.LESSONS[li];
  step = isNaN(step) ? 0 : Math.min(Math.max(step, 0), les.steps.length - 1);
  markSeen(les.id, step);
  var st = les.steps[step], doneCount = L.LESSONS.filter(function (x) { return prog.done[x.id]; }).length;
  var pct = Math.round(doneCount * 100 / L.LESSONS.length);
  var group = GROUPS.find(function (g) { return g.ids.indexOf(les.id) >= 0; });
  var gi = 0;
  var side = "<aside class='side'><h3>Course <span>" + L.LESSONS.length + " lessons</span></h3>" + GROUPS.map(function (g, n) {
    var lessons = g.ids.map(function (lid) { return L.LESSONS.find(function (x) { return x.id === lid; }); });
    var d = lessons.filter(function (x) { return prog.done[x.id]; }).length;
    return "<div class='grp'><span>" + (n + 1) + ". " + g.name + "</span><span>" + d + "/" + lessons.length + "</span></div>" + lessons.map(function (x) {
      return "<div class='lesson " + (x.id === les.id ? "on " : "") + (prog.done[x.id] ? "done" : "") + "' data-go='#tutorials/" + x.id + "/0'><span class='dot'></span><span>" + x.title + "<small>" + x.steps.length + " steps, " + x.min + " min</small></span></div>";
    }).join("");
  }).join("") + "<div class='prog'><div><b>Progress</b><span>" + doneCount + " / " + L.LESSONS.length + "</span></div><div class='ptrack'><i style='width:" + pct + "%'></i></div></div></aside>";
  var stage = "<section class='stage'><div class='crumb'><span>Tutorials</span><span>" + (group ? group.name : "") + "</span></div><h1>" + les.title + "</h1><p class='lead'>" + les.lead + "</p><div class='vis' id='vis' key='" + step + "'>" + les.vis(step) + "</div></section>";
  var isDax = les.id === "powerbi";
  var seen = (prog.seen[les.id] || []);
  var learn = "<div class='card learn'><h3>You'll learn <span>" + seen.length + "/" + les.steps.length + "</span></h3>" + les.steps.map(function (s, i) {
    return "<div class='li " + (seen.indexOf(i) >= 0 ? "yes" : "") + "' data-go='#tutorials/" + les.id + "/" + i + "'><span class='tick'></span>" + s.title + "</div>";
  }).join("") + "</div>";
  var panel = "<aside class='panel'><div class='card anim' key='" + step + "'><div class='step-top'><span>Step " + (step + 1) + " of " + les.steps.length + "</span><span class='tag'><i></i>" + st.tag + "</span></div><h2>" + st.title + "</h2><p>" + st.text + "</p>" +
    (st.insight ? "<div class='insight'><span class='ico'>i</span><div>" + st.insight + "</div></div>" : "") +
    (st.sql ? "<div class='mono' style='color:#a79f98;font-size:12px;margin-top:10px'>" + (isDax ? "DAX" : "SQL") + "</div><pre class='code'>" + hl(st.sql) + "</pre>" + (isDax ? "" : "<button class='btn small' data-try='" + encodeURIComponent(st.sql) + "'>Try it in the Playground</button>") : "") +
    (st.say ? "<div class='say'><b>Say it in an interview:</b><br>" + esc(st.say) + "</div>" : "") + "</div>" + learn + "</aside>";
  var nums = les.steps.map(function (s, i) {
    var cls = i === step ? "on" : (seen.indexOf(i) >= 0 ? "seen" : "");
    return "<button class='sbtn " + cls + "' title='" + esc(s.title) + "' data-go='#tutorials/" + les.id + "/" + i + "'><b>" + (i + 1) + "</b>" + (i === step ? "<em>" + esc(s.title.length > 22 ? s.title.slice(0, 21) + "..." : s.title) + "</em>" : "") + "</button>";
  }).join("");
  var last = step === les.steps.length - 1, nextLes = L.LESSONS[li + 1];
  var bar = "<div class='bar'><div class='meta'>Lesson " + (li + 1) + " of " + L.LESSONS.length + " &middot; " + les.min + " min<b>" + les.title + "</b></div><div class='steps'>" + nums + "</div>" +
    "<button class='btn' id='prev' " + (step === 0 && li === 0 ? "disabled" : "") + ">Previous</button><button class='btn primary' id='next'>" + (last ? (nextLes ? "Finish lesson" : "Finish course") : "Next") + "</button></div>";
  app.innerHTML = "<div class='tut'>" + side + stage + panel + bar + "</div>";
  function prev() {
    if (step > 0) go("#tutorials/" + les.id + "/" + (step - 1));
    else if (li > 0) go("#tutorials/" + L.LESSONS[li - 1].id + "/" + (L.LESSONS[li - 1].steps.length - 1));
  }
  function next() {
    if (!last) return go("#tutorials/" + les.id + "/" + (step + 1));
    prog.done[les.id] = true; save();
    go(nextLes ? "#tutorials/" + nextLes.id + "/0" : "#exercises");
  }
  document.getElementById("prev").onclick = prev;
  document.getElementById("next").onclick = next;
  window.__nav = { prev: prev, next: next };
  var vis = document.getElementById("vis");
  vis.addEventListener("click", function (e) {
    var c = e.target.closest("[data-pb]");
    if (c) { L.setPb(c.dataset.pb); vis.innerHTML = les.vis(step); }
  });
}

/* ---------- playground ---------- */
var pgSql = "SELECT category, COUNT(*) AS drugs\nFROM drugs\nGROUP BY category\nORDER BY drugs DESC;";
var SAMPLES = [
  ["Drugs per category", "SELECT category, COUNT(*) AS drugs\nFROM drugs\nGROUP BY category\nORDER BY drugs DESC;"],
  ["Total stock per drug", "SELECT d.name, SUM(b.qty) AS stock\nFROM drugs d\nJOIN stock_batches b ON b.drug_id = d.drug_id\nGROUP BY d.drug_id\nORDER BY stock\nLIMIT 15;"],
  ["Duplicate bills", "SELECT patient_id, bill_date, amount, COUNT(*) AS copies\nFROM billing\nGROUP BY patient_id, bill_date, amount\nHAVING COUNT(*) > 1\nORDER BY copies DESC\nLIMIT 20;"],
  ["Newest copy only", "WITH ranked AS (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY patient_id, bill_date, amount\n    ORDER BY updated_at DESC) AS rn\n  FROM billing\n)\nSELECT COUNT(*) AS bills_kept FROM ranked WHERE rn = 1;"],
  ["Expiring in 30 days", "SELECT b.batch_id, d.name, b.qty, b.expiry_date\nFROM stock_batches b\nJOIN drugs d ON d.drug_id = b.drug_id\nWHERE b.expiry_date BETWEEN '2026-12-22' AND date('2026-12-22', '+30 day')\nORDER BY b.expiry_date\nLIMIT 20;"]
];
function schema() {
  var names = run(userDb, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").values.map(function (r) { return r[0]; });
  return names.map(function (n) {
    var cols = run(userDb, "PRAGMA table_info(" + n + ")").values.map(function (c) { return c[1] + " <span style='opacity:.6'>" + (c[2] || "").toLowerCase() + "</span>"; });
    var cnt = run(userDb, "SELECT COUNT(*) FROM " + n).values[0][0];
    return "<div class='tb'><h4 data-ins='" + n + "'>" + n + " <small style='color:#a79f98;font-weight:400'>" + cnt + " rows</small></h4>" + cols.map(function (c) { return "<div class='col'>" + c + "</div>"; }).join("") + "</div>";
  }).join("");
}
function playground() {
  if (window.__pendingSql) { pgSql = window.__pendingSql; window.__pendingSql = null; }
  app.innerHTML = "<div class='page'><h1 class='pt'>Playground</h1><p class='pl'>Write real SQL on the practice database. Press Ctrl+Enter to run. Dates use the fixed day 2026-12-22 as today.</p><div class='pg'><div class='schema card'>" + schema() +
    "</div><div><div class='toolbar'><button class='btn primary' id='run'>Run (Ctrl+Enter)</button><select id='samples'><option value=''>Example queries...</option>" +
    SAMPLES.map(function (s, i) { return "<option value='" + i + "'>" + s[0] + "</option>"; }).join("") + "</select><button class='btn' id='reset'>Reset data</button></div>" +
    "<textarea class='sql' id='sql' spellcheck='false'></textarea><div class='result' id='out'><div class='msg'>Results appear here.</div></div></div></div></div>";
  var ta = document.getElementById("sql"), out = document.getElementById("out");
  ta.value = pgSql;
  function exec() {
    pgSql = ta.value;
    try { out.innerHTML = table(run(userDb, ta.value)); } catch (e) { out.innerHTML = "<div class='msg err'>" + esc(e.message) + "</div>"; }
  }
  document.getElementById("run").onclick = exec;
  ta.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); exec(); }
    if (e.key === "Tab") { e.preventDefault(); var s = ta.selectionStart; ta.value = ta.value.slice(0, s) + "  " + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2; }
  });
  document.getElementById("samples").onchange = function () { if (this.value !== "") { ta.value = SAMPLES[+this.value][1]; exec(); } };
  document.getElementById("reset").onclick = function () { userDb = openDb(); out.innerHTML = "<div class='msg ok'>Data reset to the original.</div>"; };
  [].forEach.call(document.querySelectorAll("[data-ins]"), function (h) { h.onclick = function () { ta.value = "SELECT * FROM " + h.dataset.ins + " LIMIT 10;"; ta.focus(); }; });
  if (window.__autorun) { window.__autorun = false; exec(); }
}

/* ---------- exercises ---------- */
function exercises(id) {
  var cur = L.EX.find(function (x) { return x.id === id; }) || L.EX.find(function (x) { return !prog.ex[x.id]; }) || L.EX[0];
  var done = L.EX.filter(function (x) { return prog.ex[x.id]; }).length;
  var list = L.EX.map(function (x) {
    return "<div class='item " + (x.id === cur.id ? "on " : "") + (prog.ex[x.id] ? "done" : "") + "' data-go='#exercises/" + x.id + "'><span class='dot'></span><span>" + x.title + "</span><span class='diff'>" + x.lvl + "</span></div>";
  }).join("");
  app.innerHTML = "<div class='page'><h1 class='pt'>Exercises</h1><p class='pl'>" + done + " of " + L.EX.length + " solved. Your query is run, and its rows are compared with the correct answer. Column names and row order do not matter.</p><div class='ex'><div class='exlist card'>" + list + "</div><div class='card'>" +
    "<span class='tag'>" + cur.lvl + "</span><h2 style='margin:10px 0 6px'>" + cur.title + "</h2><p>" + esc(cur.q) + "</p>" +
    "<textarea class='sql' id='sql' spellcheck='false' placeholder='Write your SQL here...'></textarea>" +
    "<div class='toolbar'><button class='btn' id='run'>Run</button><button class='btn primary' id='check'>Check my answer</button><button class='btn' id='hint'>Hint</button><button class='btn' id='sol'>Show solution</button></div>" +
    "<div id='verdict'></div><div id='extra'></div><div class='result' id='out' style='display:none'></div></div></div></div>";
  var ta = document.getElementById("sql"), out = document.getElementById("out"), verdict = document.getElementById("verdict"), extra = document.getElementById("extra");
  function show() { out.style.display = "block"; }
  function runUser() { try { var r = run(userDb, ta.value); show(); out.innerHTML = table(r); return r; } catch (e) { show(); out.innerHTML = "<div class='msg err'>" + esc(e.message) + "</div>"; return null; } }
  document.getElementById("run").onclick = runUser;
  ta.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runUser(); } });
  document.getElementById("hint").onclick = function () { extra.innerHTML = "<div class='insight'><b>Hint.</b> " + esc(cur.hint) + "</div>"; };
  document.getElementById("sol").onclick = function () {
    if (!window.confirm("Try the hint first. Show the solution anyway?")) return;
    extra.innerHTML = "<div class='insight'><b>Solution.</b></div><pre class='code'>" + hl(cur.sol) + "</pre>";
  };
  document.getElementById("check").onclick = function () {
    var mine = runUser(); if (!mine) { verdict.innerHTML = ""; return; }
    var want = run(refDb, cur.sol);
    var a = norm(mine), b = norm(want), ok = mine.columns.length === want.columns.length && a.length === b.length && a.every(function (v, i) { return v === b[i]; });
    if (ok) { prog.ex[cur.id] = true; save(); var n = L.EX[L.EX.indexOf(cur) + 1]; verdict.innerHTML = "<div class='verdict pass'>Correct. " + want.rows + " row(s) match.</div>" + (n ? "<div style='margin-top:10px'><button class='btn primary' data-go='#exercises/" + n.id + "'>Next exercise</button></div>" : ""); }
    else verdict.innerHTML = "<div class='verdict fail'>Not yet. You returned " + mine.rows + " row(s) with " + mine.columns.length + " column(s). The answer has " + want.rows + " row(s) with " + want.columns.length + " column(s). Check the hint.</div>";
  };
}

/* ---------- interview (encrypted, password protected) ---------- */
var IV = null, ivCat = "All";
function unb(s) { return b64(s); }
function decrypt(pw) {
  var E = window.INTERVIEW_ENC, enc = new TextEncoder();
  return crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]).then(function (km) {
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb(E.s), iterations: E.n, hash: "SHA-256" }, km, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  }).then(function (k) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb(E.i) }, k, unb(E.c)); })
    .then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
}
function interview(qid) {
  if (!IV) {
    var saved = null; try { saved = sessionStorage.getItem("plab.pw"); } catch (e) { /* ignore */ }
    var form = function (msg) {
      app.innerHTML = "<div class='lock'><div class='card'><div class='lockico'>&#128274;</div><h2>Interview questions</h2><p>This section is locked. Enter the password.</p><input id='pw' type='password' placeholder='Password' autocomplete='off'><button class='btn primary' id='unlock'>Unlock</button><div class='msg err' id='lockmsg'>" + (msg || "") + "</div></div></div>";
      var go2 = function () {
        var v = document.getElementById("pw").value, m = document.getElementById("lockmsg");
        if (!window.crypto || !crypto.subtle) { m.textContent = "This browser cannot unlock (needs https or a modern browser)."; return; }
        m.textContent = "Checking...";
        decrypt(v).then(function (q) { IV = q; try { sessionStorage.setItem("plab.pw", v); } catch (e) { /* ignore */ } route(); }, function () { m.textContent = "Wrong password."; });
      };
      document.getElementById("unlock").onclick = go2;
      document.getElementById("pw").addEventListener("keydown", function (e) { if (e.key === "Enter") go2(); });
      document.getElementById("pw").focus();
    };
    if (saved && window.crypto && crypto.subtle) { decrypt(saved).then(function (q) { IV = q; route(); }, function () { form(); }); return; }
    return form();
  }
  prog.iv = prog.iv || {};
  var cats = ["All"].concat(IV.map(function (x) { return x.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
  var known = IV.filter(function (x, i) { return prog.iv[i] === 1; }).length;
  var idxs = IV.map(function (_, i) { return i; }).filter(function (i) { return ivCat === "All" || IV[i].cat === ivCat; });
  var cur = parseInt(qid, 10); if (isNaN(cur) || idxs.indexOf(cur) < 0) cur = idxs[0];
  var q = IV[cur], pos = idxs.indexOf(cur);
  var list = idxs.map(function (i) { return "<div class='item " + (i === cur ? "on " : "") + (prog.iv[i] === 1 ? "done" : (prog.iv[i] === 0 ? "again" : "")) + "' data-go='#interview/" + i + "'><span class='dot'></span><span>" + (i + 1) + ". " + esc(IV[i].q.length > 52 ? IV[i].q.slice(0, 51) + "..." : IV[i].q) + "</span></div>"; }).join("");
  app.innerHTML = "<div class='page'><h1 class='pt'>Interview practice</h1><p class='pl'>" + IV.length + " general questions. Say the answer out loud first, then press Show answer. " + known + " of " + IV.length + " marked as known.</p>" +
    "<div class='chips' style='max-width:1400px;margin:0 auto 12px'>" + cats.map(function (c) { return "<button class='chip " + (c === ivCat ? "on" : "") + "' data-cat='" + esc(c) + "'>" + esc(c) + "</button>"; }).join("") + "<button class='chip' id='rand'>Random question</button><button class='chip' id='lock'>Lock</button></div>" +
    "<div class='ex'><div class='exlist card'>" + list + "</div><div class='card'><span class='tag'><i></i>" + esc(q.cat) + "</span><span style='float:right;color:#a79f98;font-size:13px'>Question " + (pos + 1) + " of " + idxs.length + "</span><h2 style='margin:12px 0'>" + esc(q.q) + "</h2>" +
    "<button class='btn primary' id='show'>Show answer</button><div id='ans' style='display:none'><div class='say' style='margin-top:14px'><b>Answer</b><br>" + esc(q.a) + "</div>" + (q.sql ? "<pre class='code'>" + hl(q.sql) + "</pre>" + "<button class='btn small' data-try='" + encodeURIComponent(q.sql) + "'>Try it in the Playground</button>" : "") +
    "<div class='toolbar' style='margin-top:14px'><button class='btn' id='knew'>I knew it</button><button class='btn' id='again'>Not yet</button></div></div>" +
    "<div class='toolbar' style='margin-top:18px'><button class='btn' id='ivprev' " + (pos === 0 ? "disabled" : "") + ">Previous</button><button class='btn' id='ivnext' " + (pos === idxs.length - 1 ? "disabled" : "") + ">Next</button></div></div></div></div>";
  document.getElementById("show").onclick = function () { document.getElementById("ans").style.display = "block"; this.style.display = "none"; };
  function mark(v) { prog.iv[cur] = v; save(); var n = idxs[pos + 1]; go("#interview/" + (n === undefined ? cur : n)); }
  document.getElementById("knew").onclick = function () { mark(1); };
  document.getElementById("again").onclick = function () { mark(0); };
  document.getElementById("ivprev").onclick = function () { go("#interview/" + idxs[pos - 1]); };
  document.getElementById("ivnext").onclick = function () { go("#interview/" + idxs[pos + 1]); };
  document.getElementById("rand").onclick = function () { go("#interview/" + idxs[Math.floor(Math.random() * idxs.length)]); };
  document.getElementById("lock").onclick = function () { IV = null; try { sessionStorage.removeItem("plab.pw"); } catch (e) { /* ignore */ } go("#tutorials"); };
  [].forEach.call(document.querySelectorAll("[data-cat]"), function (b) { b.onclick = function () { ivCat = b.dataset.cat; go("#interview"); }; });
}

/* ---------- reference ---------- */
function reference() {
  app.innerHTML = "<div class='page'><h1 class='pt'>Reference</h1><p class='pl'>Short notes to read before an interview.</p><div class='ref'>" + L.REF.map(function (b) {
    return "<div class='card'><h3>" + b.t + "</h3><table>" + b.rows.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</table></div>";
  }).join("") + "</div></div>";
}

/* ---------- events and start ---------- */
document.addEventListener("click", function (e) {
  var g = e.target.closest("[data-go]"); if (g) { go(g.dataset.go); return; }
  var t = e.target.closest("[data-try]"); if (t) { window.__pendingSql = decodeURIComponent(t.dataset.try); window.__autorun = true; go("#playground"); }
});
window.addEventListener("hashchange", function () { window.__nav = null; route(); });
document.addEventListener("keydown", function (e) {
  var tag = (e.target.tagName || "").toLowerCase();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); document.getElementById("q").focus(); return; }
  if (tag === "textarea" || tag === "input" || tag === "select" || !window.__nav) return;
  if (e.key === "ArrowRight") window.__nav.next(); else if (e.key === "ArrowLeft") window.__nav.prev();
});
(function search() {
  var q = document.getElementById("q"), box = document.getElementById("qres");
  function items() {
    var out = [];
    L.LESSONS.forEach(function (l) { out.push({ t: l.title, s: "Lesson", h: "#tutorials/" + l.id + "/0", k: (l.title + " " + l.lead + " " + l.steps.map(function (x) { return x.title + " " + x.tag; }).join(" ")).toLowerCase() }); });
    L.EX.forEach(function (x) { out.push({ t: x.title, s: "Exercise", h: "#exercises/" + x.id, k: (x.title + " " + x.q).toLowerCase() }); });
    L.REF.forEach(function (r) { out.push({ t: r.t, s: "Reference", h: "#reference", k: (r.t + " " + r.rows.join(" ")).toLowerCase() }); });
    return out;
  }
  function show() {
    var v = q.value.trim().toLowerCase();
    if (!v) { box.style.display = "none"; return; }
    var hits = items().filter(function (i) { return v.split(/\s+/).every(function (w) { return i.k.indexOf(w) >= 0; }); }).slice(0, 8);
    box.innerHTML = hits.length ? hits.map(function (i) { return "<a href='" + i.h + "'><span>" + esc(i.t) + "</span><small>" + i.s + "</small></a>"; }).join("") : "<div class='none'>No match</div>";
    box.style.display = "block";
  }
  q.addEventListener("input", show);
  q.addEventListener("keydown", function (e) { if (e.key === "Escape") { q.value = ""; show(); q.blur(); } if (e.key === "Enter") { var f = box.querySelector("a"); if (f) { location.hash = f.getAttribute("href"); q.value = ""; show(); q.blur(); } } });
  box.addEventListener("click", function () { setTimeout(function () { q.value = ""; show(); }, 0); });
  document.addEventListener("click", function (e) { if (!e.target.closest(".search")) box.style.display = "none"; });
})();
if (typeof initSqlJs !== "function") { app.innerHTML = "<div class='loading'>Could not load the SQL engine (lib/sql-wasm.js).</div>"; return; }
initSqlJs({ wasmBinary: b64(window.SQL_WASM_B64) }).then(function (SQL) {
  SQLJS = SQL; userDb = openDb(); refDb = openDb();
  window.__lab = { run: function (s) { return run(userDb, s); } };
  route();
}).catch(function (e) { app.innerHTML = "<div class='loading'>Could not start the SQL engine: " + esc(e.message) + "</div>"; });
})();
