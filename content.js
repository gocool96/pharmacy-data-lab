/* Lessons, visuals, exercises and reference text. All data shown here is made up. */
(function () {
"use strict";
var TODAY = "2026-12-22";

function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

/* ---------- sample rows used by the animated visuals ---------- */
var BILLS = [
  { id: 1, p: "P101", d: "2026-12-01", a: 500,  t: "09:00" },
  { id: 2, p: "P102", d: "2026-12-01", a: 800,  t: "09:05" },
  { id: 3, p: "P101", d: "2026-12-03", a: 1200, t: "09:10" },
  { id: 4, p: "P101", d: "2026-12-03", a: 1200, t: "11:40" },
  { id: 5, p: "P103", d: "2026-12-04", a: 300,  t: "10:00" },
  { id: 6, p: "P102", d: "2026-12-05", a: 950,  t: "10:30" },
  { id: 7, p: "P104", d: "2026-12-05", a: 450,  t: "10:00" },
  { id: 8, p: "P104", d: "2026-12-05", a: 450,  t: "15:20" }
];
function groupOf(b) { return b.p + "|" + b.d + "|" + b.a; }
function withGroups() {
  var keys = [], out = BILLS.map(function (b) { return Object.assign({}, b); });
  out.forEach(function (b) { var k = groupOf(b); if (keys.indexOf(k) < 0) keys.push(k); b.g = keys.indexOf(k); });
  out.forEach(function (b) { b.copies = out.filter(function (x) { return x.g === b.g; }).length; });
  return out;
}
function gl(i) { return "ABCDEF".charAt(i); }

function billsTable(opt) {
  var rows = withGroups();
  if (opt.sortByGroup) {
    rows.sort(function (x, y) { return x.g - y.g || y.t.localeCompare(x.t); });
  }
  var rn = {};
  rows.forEach(function (b) { rn[b.g] = (rn[b.g] || 0) + 1; b.rn = rn[b.g]; });
  var h = "<table class='t'><tr><th>bill_id</th><th>patient</th><th>date</th><th>amount</th>" +
    (opt.time ? "<th>saved at</th>" : "") + (opt.group ? "<th>group</th>" : "") +
    (opt.copies ? "<th>copies</th>" : "") + (opt.rn ? "<th>rn</th>" : "") + "</tr>";
  rows.forEach(function (b) {
    var cls = "";
    if (opt.only && b.copies < 2) { if (opt.hideOthers) return; cls = "r-dim"; }
    else if (opt.mark && b.copies > 1) cls = "r-dup";
    if (opt.keep) cls = b.rn === 1 ? "r-keep" : "r-strike";
    if (opt.strike && b.rn > 1) cls = "r-strike";
    h += "<tr class='" + cls + "'><td>" + b.id + "</td><td>" + b.p + "</td><td>" + b.d + "</td><td>" + money(b.a) + "</td>" +
      (opt.time ? "<td>" + b.t + "</td>" : "") +
      (opt.group ? "<td><span class='g g" + b.g + "'>" + gl(b.g) + "</span></td>" : "") +
      (opt.copies ? "<td class='new'>" + b.copies + "</td>" : "") +
      (opt.rn ? "<td class='new'><b>" + b.rn + "</b></td>" : "") + "</tr>";
  });
  return h + "</table>";
}

/* ---------- visuals ---------- */
function visTables(s) {
  var cards = [
    ["drugs", "drug_id, name, category, supplier, unit_price, reorder_level, lead_time_days", "One row per medicine. 1,000 rows."],
    ["stock_batches", "batch_id, drug_id, batch_no, qty, expiry_date", "Medicines arrive in batches. A drug can have several batches, each with its own expiry date."],
    ["sales", "sale_id, sale_date, drug_id, qty", "One row each time a drug is sold. The last 60 days."],
    ["billing", "bill_id, patient_id, bill_date, amount, insurance_covered, updated_at", "One row per patient bill. Some bills are saved twice, on purpose."]
  ];
  var h = "<div class='grid2'>";
  cards.forEach(function (c, i) {
    h += "<div class='tbl-card " + (s === 0 || s === i + 1 ? "on" : "") + "'><h4>" + c[0] + "</h4><code>" + c[1] + "</code><div class='note'>" + c[2] + "</div></div>";
  });
  return h + "</div><div class='note-line'>drug_id links drugs, stock_batches and sales. billing stands alone. All rows are made up.</div>";
}

function visDup(s) {
  var opt = { time: false };
  if (s >= 1) opt.mark = true;
  if (s >= 2) opt.group = true;
  if (s >= 3) opt.copies = true;
  if (s === 4) { opt.only = true; }
  var total = "<div style='margin-top:14px'><span class='kpi'><small>Total in the report</small><span class='big'>" + money(5850) + "</span></span>";
  if (s >= 5) total += "<span class='kpi ok'><small>Real total</small><span class='big'>" + money(4200) + "</span></span><span class='kpi bad'><small>Counted twice</small><span class='big'>" + money(1650) + "</span></span>";
  return billsTable(opt) + total + "</div>";
}

function visRank(s) {
  var opt = { time: true, group: s >= 1, sortByGroup: s >= 2, rn: s >= 3 };
  if (s === 4) opt.strike = true;
  if (s === 5) { opt.keep = true; opt.hideOthers = false; }
  var h = billsTable(opt);
  if (s === 5) h += "<div style='margin-top:14px'><span class='kpi ok'><small>Rows kept</small><span class='big'>6</span></span><span class='kpi ok'><small>Total</small><span class='big'>" + money(4200) + "</span></span></div>";
  return h;
}

var STOCK = [
  { n: "Paracetamol 500 mg", st: 40,  d: 10, lt: 3 },
  { n: "Amoxicillin 250 mg", st: 250, d: 8,  lt: 4 },
  { n: "Metformin 500 mg",   st: 90,  d: 6,  lt: 5 },
  { n: "Atorvastatin 10 mg", st: 120, d: 3,  lt: 2 },
  { n: "Pantoprazole 40 mg", st: 30,  d: 5,  lt: 6 },
  { n: "Cetirizine 10 mg",   st: 500, d: 2,  lt: 3 }
];
function visStock(s) {
  var h = "<div class='barrow' style='color:#a79f98;font-size:12px'><span>DRUG</span><span>STOCK (yellow line = 100)</span><span>UNITS</span>" +
    "<span>" + (s >= 2 ? "DAYS LEFT" : "") + "</span><span>" + (s >= 3 ? "REORDER QTY" : "") + "</span></div>";
  STOCK.forEach(function (x) {
    var low = x.st < 100, days = (x.st / x.d), q = Math.max(0, x.d * (x.lt + 7) - x.st);
    h += "<div class='barrow'><span>" + x.n + "</span><span class='track'><span class='fill " + (s >= 1 && low ? "low" : "") + "' style='display:block;width:" + Math.min(100, x.st / 5) + "%'></span><span class='level' style='left:20%'></span></span>" +
      "<span>" + x.st + (s >= 1 ? (low ? " <b style='color:#ef6b6b'>LOW</b>" : " OK") : "") + "</span>" +
      "<span class='new'>" + (s >= 2 ? days.toFixed(1) : "") + "</span>" +
      "<span class='new'>" + (s >= 3 ? (s >= 4 && x.n.indexOf("Metformin") === 0 ? "<b style='color:#f2c45a'>" + q + "</b>" : q) : "") + "</span></div>";
  });
  if (s >= 3) h += "<div class='note-line'>Reorder qty = daily sales x (lead time + 7 safety days) - stock now. Lead time and daily sales are in the table; safety days are our choice.</div>";
  if (s >= 4) h += "<div class='note-line' style='color:#f2c45a'>Metformin is below 100, but at 6 a day it needs 6 x 12 = 72 units and has 90. The fixed rule says order, the demand rule says wait.</div>";
  return h;
}

function visBatches(s) {
  var B = [
    { b: "B3", q: 200, e: "2027-08-01", dl: 222 }, { b: "B1", q: 20, e: "2026-12-10", dl: -12 },
    { b: "B4", q: 80, e: "2028-02-01", dl: 406 }, { b: "B2", q: 60, e: "2027-01-15", dl: 24 }
  ];
  if (s >= 2) B.sort(function (x, y) { return x.e < y.e ? -1 : 1; });
  var h = "<div style='margin-bottom:8px;color:#a79f98'>One drug, four batches. Today is " + TODAY + ".</div><table class='t'><tr><th>batch</th><th>qty</th><th>expiry_date</th>" + (s >= 4 ? "<th>days left</th>" : "") + "<th></th></tr>";
  B.forEach(function (x) {
    var cls = "", note = "";
    if (s >= 1 && x.dl < 0) { cls = "r-exp"; note = "EXPIRED - take it off the shelf"; }
    if (s >= 3 && x.b === "B2") { cls = "r-first"; note = "SELL THIS FIRST"; }
    else if (s >= 4 && x.dl >= 0 && x.dl <= 30) cls = "r-soon";
    h += "<tr class='" + cls + "'><td>" + x.b + "</td><td>" + x.q + "</td><td>" + x.e + "</td>" + (s >= 4 ? "<td class='new'>" + x.dl + "</td>" : "") + "<td class='new'><b>" + note + "</b></td></tr>";
  });
  return h + "</table>";
}

var PB = [
  ["Paracetamol", "Pain", 40], ["Ibuprofen", "Pain", 150], ["Amlodipine", "Heart", 60], ["Losartan", "Heart", 220],
  ["Atenolol", "Heart", 95], ["Metformin", "Diabetes", 90], ["Glimepiride", "Diabetes", 300], ["Cetirizine", "Allergy", 500]
];
var pbFilter = "All";
function visPbi(s) {
  var cats = ["All", "Pain", "Heart", "Diabetes", "Allergy"];
  var rows = PB.filter(function (r) { return pbFilter === "All" || r[1] === pbFilter; });
  var low = rows.filter(function (r) { return r[2] < 100; }).length;
  var h = "<div class='chips'>" + cats.map(function (c) { return "<button class='chip " + (c === pbFilter ? "on" : "") + "' data-pb='" + c + "'>" + c + "</button>"; }).join("") + "<span style='color:#a79f98;align-self:center;font-size:13px'>&larr; try the filter (it works)</span></div>";
  h += "<div class='kpi " + (s >= 1 ? "bad" : "") + "'><small>Measure: Low stock drugs</small><span class='big'>" + low + "</span></div>";
  h += "<table class='t'><tr><th>drug</th><th>category</th><th>stock</th><th>" + (s >= 0 ? "Low flag (calculated column)" : "") + "</th></tr>";
  rows.forEach(function (r) {
    h += "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td><td>" + r[2] + "</td><td>" + (r[2] < 100 ? "<b style='color:#ef6b6b'>Low</b>" : "OK") + "</td></tr>";
  });
  return h + "</table>";
}

function visEtl(s) {
  var raw = [["name", "  paracetamol 500MG "], ["price", "Rs 12.50"], ["expiry", "15/03/2027"], ["stock", " "]];
  var clean = [["name", "Paracetamol 500 mg"], ["price", "12.5"], ["expiry", "2027-03-15"], ["stock", "NULL"]];
  var h = "<div class='etl'><div class='rec'><h4>Raw file (Extract)</h4>";
  raw.forEach(function (r) { h += "<div><span>" + r[0] + "</span><span class='mono'>\"" + r[1] + "\"</span></div>"; });
  h += "</div><div class='rec'><h4>Cleaned (Transform)</h4>";
  clean.forEach(function (r, i) {
    var done = s >= i + 1 && s <= 6 || s > 4;
    var shown = s >= i + 1 ? r[1] : raw[i][1];
    h += "<div><span>" + r[0] + "</span><span class='mono " + (s >= i + 1 ? "chg new" : "") + "'>" + (s >= i + 1 ? shown : "...") + "</span></div>";
  });
  h += "</div></div><div class='dbbox'>" + (s < 5 ? "Database (Load): empty" : "<b style='color:#6fcf97'>Database (Load):</b> 1 row for Paracetamol 500 mg") + (s >= 6 ? "<br>Run it again: still 1 row. It updated the row, it did not add a second one." : "") + "</div>";
  return h;
}

/* ---------- lessons ---------- */
var LESSONS = [
{ id: "data", title: "The pharmacy's data", min: 5, lead: "Four tables hold almost everything a pharmacy needs to know.", vis: visTables, steps: [
  { tag: "Concept", title: "Four tables", text: "A pharmacy keeps track of what it sells, what is on the shelf and what patients are billed. In a database each of these is a table.", insight: "<b>Insight.</b> A table is just a grid. Each row is one thing, each column is one fact about it." },
  { tag: "Table", title: "drugs", text: "One row for every medicine: its name, category, supplier, price, reorder level and how many days the supplier takes to deliver.", sql: "SELECT * FROM drugs LIMIT 5;" },
  { tag: "Table", title: "stock_batches", text: "Stock arrives in batches. The same drug can have three batches on the shelf, and each batch has its own expiry date.", insight: "<b>Why it matters.</b> Total stock is the sum over all batches of a drug. Expiry is checked per batch.", sql: "SELECT * FROM stock_batches LIMIT 5;" },
  { tag: "Table", title: "sales", text: "Every sale is a row: date, drug and how many units. With 60 days of rows we can work out daily demand.", sql: "SELECT * FROM sales LIMIT 5;" },
  { tag: "Table", title: "billing", text: "Patient bills. Bills are sometimes saved twice by mistake, so this table has duplicates. The next lessons deal with them.", sql: "SELECT * FROM billing LIMIT 5;", say: "\"I worked with patient, insurance and billing data in MySQL and removed duplicates before each report.\" (Say this only if it is true for you.)" }
]},
{ id: "dups", title: "Find duplicates", min: 6, lead: "A bill saved twice is counted twice. Here is how to find those rows.", vis: visDup, steps: [
  { tag: "Problem", title: "The total looks too big", text: "A report adds up all the bills and shows 5,850. But some bills were saved twice, so the real total is lower. Which rows are the copies?", insight: "<b>Insight.</b> Duplicates quietly make totals and patient counts wrong. That is why they are checked before every report." },
  { tag: "Look", title: "Same patient, date and amount", text: "Bills 3 and 4 are the same patient, same date, same amount. So are 7 and 8. Bill numbers differ, so we compare the other columns." },
  { tag: "GROUP BY", title: "Put matching rows in a group", text: "<span class='mono'>GROUP BY patient_id, bill_date, amount</span> puts rows with the same three values into one group (A, B, C...).", sql: "SELECT patient_id, bill_date, amount\nFROM billing\nGROUP BY patient_id, bill_date, amount;" },
  { tag: "COUNT", title: "Count the rows in each group", text: "<span class='mono'>COUNT(*)</span> tells us how many rows are in each group. A group of 1 is fine. A group of 2 means a copy.", sql: "SELECT patient_id, bill_date, amount, COUNT(*) AS copies\nFROM billing\nGROUP BY patient_id, bill_date, amount;" },
  { tag: "HAVING", title: "Keep only groups with copies", text: "<span class='mono'>HAVING COUNT(*) &gt; 1</span> filters the groups, after counting. Only the duplicated bills are left.", insight: "<b>WHERE or HAVING?</b> WHERE filters rows before grouping. HAVING filters groups after.", sql: "SELECT patient_id, bill_date, amount, COUNT(*) AS copies\nFROM billing\nGROUP BY patient_id, bill_date, amount\nHAVING COUNT(*) > 1;" },
  { tag: "Result", title: "What the duplicates cost", text: "Two bills were counted twice: 1,200 and 450. The report was 1,650 too high.", say: "\"Before each report I grouped bills by patient, date and amount and used HAVING COUNT greater than one to find repeated records.\"" }
]},
{ id: "rownum", title: "Keep one copy (ROW_NUMBER)", min: 6, lead: "Finding copies is half the job. Now keep exactly one of each.", vis: visRank, steps: [
  { tag: "Problem", title: "Which copy do we keep?", text: "For each pair we want the newest one, the last time it was saved. The table now shows when each bill was saved." },
  { tag: "PARTITION BY", title: "Look at each group on its own", text: "<span class='mono'>PARTITION BY patient_id, bill_date, amount</span> makes the same groups as before, but without collapsing them into one row.", insight: "<b>GROUP BY vs window function.</b> GROUP BY squeezes each group into one row. A window function keeps every row and adds a column." },
  { tag: "ORDER BY", title: "Newest first inside each group", text: "<span class='mono'>ORDER BY updated_at DESC</span> puts the latest save at the top of its group." },
  { tag: "ROW_NUMBER", title: "Number the rows 1, 2, 3...", text: "<span class='mono'>ROW_NUMBER()</span> gives the first row in each group number 1, the next 2, and so on. Single bills get 1 too.", sql: "SELECT *, ROW_NUMBER() OVER (\n  PARTITION BY patient_id, bill_date, amount\n  ORDER BY updated_at DESC\n) AS rn\nFROM billing;" },
  { tag: "Filter", title: "Everything with rn above 1 is a copy", text: "Rows with rn = 2 or more are the older copies. They are the ones to drop." },
  { tag: "Result", title: "Keep rn = 1", text: "A WITH step holds the numbered rows. Then we keep rn = 1. Six rows remain and the total is 4,200.", sql: "WITH ranked AS (\n  SELECT *, ROW_NUMBER() OVER (\n    PARTITION BY patient_id, bill_date, amount\n    ORDER BY updated_at DESC) AS rn\n  FROM billing\n)\nSELECT * FROM ranked WHERE rn = 1;", say: "\"I used ROW_NUMBER partitioned by the matching columns, ordered by newest, and kept row number one.\"" }
]},
{ id: "reorder", title: "Low stock and reorder", min: 7, lead: "Which drugs are running low, how long will they last, and how much should we order?", vis: visStock, steps: [
  { tag: "Rule", title: "A fixed reorder level", text: "Each drug has a reorder level. Here it is 100 units. If total stock is below it, the drug is flagged. The yellow line shows 100." },
  { tag: "Flag", title: "Mark the low ones", text: "Three drugs are below 100. In SQL we add up the batches, then compare.", sql: "SELECT d.name, SUM(b.qty) AS stock,\n  CASE WHEN SUM(b.qty) < d.reorder_level\n       THEN 'Low' ELSE 'OK' END AS flag\nFROM drugs d\nJOIN stock_batches b ON b.drug_id = d.drug_id\nGROUP BY d.drug_id;" },
  { tag: "Demand", title: "How many days will it last?", text: "Days left = stock / units sold per day. Paracetamol sells 10 a day and has 40, so it lasts 4 days. Cetirizine will last 250 days.", insight: "<b>Insight.</b> Days left is often more useful than a raw number. 40 units can be a week or a day." },
  { tag: "Formula", title: "How much to order", text: "Order enough to cover the supplier's lead time plus a few safety days. Reorder qty = daily sales x (lead time + 7 safety days) - stock now." },
  { tag: "Compare", title: "The fixed rule is not always right", text: "Metformin is below 100, so the fixed rule says order. But 6 a day x (5 + 7) days = 72 units are needed, and it has 90. By demand, no order is needed yet." },
  { tag: "Limit", title: "Be honest about the formula", text: "The 7 safety days is a choice, not a law. Sales can jump. Say that, then explain how you would test it.", sql: "SELECT drug_id, SUM(qty) * 1.0 / 60 AS avg_daily_sales\nFROM sales\nGROUP BY drug_id;", say: "\"One fixed threshold is simple, but not ideal. Today I would use daily usage times lead time plus safety stock.\"" }
]},
{ id: "expiry", title: "Expiry: oldest batch first", min: 5, lead: "Medicines expire. Sell the batch that expires first, and never sell an expired one.", vis: visBatches, steps: [
  { tag: "Problem", title: "Four batches of one drug", text: "Each batch has its own expiry date. Which one should the pharmacist sell from?" },
  { tag: "Rule 1", title: "Remove expired batches", text: "B1 expired on 2026-12-10. It must never be sold. We filter it out with <span class='mono'>expiry_date &gt;= today</span>." },
  { tag: "Rule 2", title: "Sort by expiry date", text: "Oldest expiry at the top. This is called FEFO, first expired, first out. (FIFO, first in first out, is similar but uses arrival date.)" },
  { tag: "Pick", title: "The first valid batch wins", text: "After removing B1, the first one is B2. It expires in 24 days, so it is sold first." },
  { tag: "Alert", title: "Expiring soon", text: "Batches with 30 days or fewer left are marked orange. These can be discounted or returned to the supplier before they are wasted.", sql: "SELECT batch_id, drug_id, expiry_date\nFROM stock_batches\nWHERE expiry_date BETWEEN '2026-12-22'\n  AND date('2026-12-22', '+30 day');", say: "\"I ranked batches by expiry date with ROW_NUMBER and picked the first one that had not expired.\"" }
]},
{ id: "powerbi", title: "Power BI idea: column vs measure", min: 5, lead: "The one distinction every Power BI interview asks about.", vis: visPbi, steps: [
  { tag: "Column", title: "A calculated column: one value per row", text: "Low flag is worked out for each drug separately and stored in the table. Paracetamol: 40 is below 100, so Low.", sql: "Low Flag = IF(Drugs[Stock] < 100, \"Low\", \"OK\")" },
  { tag: "Measure", title: "A measure: one total for the whole view", text: "The red box counts how many drugs are low. It is not stored per row. It is calculated for whatever you are looking at.", sql: "Low Stock Drugs =\nCALCULATE(COUNTROWS(Drugs), Drugs[Stock] < 100)" },
  { tag: "Try it", title: "Use the filter", text: "Click Heart, then Pain. The rows change and the measure changes with them. Each row's Low flag stays the same." },
  { tag: "Rule", title: "How to choose", text: "Need a label for each row, to sort or colour by? Use a column. Need a total, average or count that reacts to filters? Use a measure.", insight: "<b>Insight.</b> Columns are worked out when the data refreshes. Measures are worked out when you click." },
  { tag: "Words", title: "Power Query vs DAX", text: "Power Query cleans and shapes the data before it loads. DAX is the formula language used inside the report.", say: "\"A calculated column gives one value per row. A measure is a total that changes with the filters.\"" }
]},
{ id: "etl", title: "ETL with a pharmacy file", min: 6, lead: "Supplier files are messy. ETL turns them into clean rows in a database.", vis: visEtl, steps: [
  { tag: "Extract", title: "Read the raw file", text: "A supplier sends a price list. Look at the raw values on the left: extra spaces, a currency word, a day-first date and a blank." },
  { tag: "Transform", title: "Clean the name", text: "Trim the spaces and fix the capital letters and spacing: <span class='mono'>paracetamol 500MG</span> becomes <span class='mono'>Paracetamol 500 mg</span>." },
  { tag: "Transform", title: "Make the price a number", text: "<span class='mono'>Rs 12.50</span> is text. A database cannot add it up. Remove the words and store 12.5." },
  { tag: "Transform", title: "One date format", text: "15/03/2027 could mean 3 March or 15 March. Store dates as <span class='mono'>YYYY-MM-DD</span>: 2027-03-15." },
  { tag: "Transform", title: "Blank means NULL", text: "An empty stock cell becomes NULL, which means unknown. It must not become 0, because 0 would mean out of stock.", insight: "<b>Insight.</b> NULL and 0 are different. Treating blank as 0 hides missing data." },
  { tag: "Load", title: "Upsert into the database", text: "An upsert says: update the row if it exists, otherwise add it. The row for Paracetamol 500 mg is saved.", sql: "INSERT INTO drugs (drug_id, name, unit_price)\nVALUES (1001, 'Paracetamol 500 mg', 12.5)\nON CONFLICT(drug_id) DO UPDATE SET\n  name = excluded.name,\n  unit_price = excluded.unit_price;" },
  { tag: "Idempotent", title: "Run it twice, get the same result", text: "Run the whole job again and there is still one row. This property is called idempotent. It makes scheduled reruns safe.", say: "\"ETL means extract, transform, load. I clean the data, load it with an upsert, and a rerun does not create duplicates.\"" }
]}
];

/* ---------- exercises: expected query is run on a clean copy and compared ---------- */
var EX = [
{ id: "e1", title: "Expensive drugs", lvl: "Easy", q: "List drug_id, name and unit_price of all drugs that cost more than 150.", hint: "Use WHERE unit_price > 150.", sol: "SELECT drug_id, name, unit_price FROM drugs WHERE unit_price > 150;" },
{ id: "e2", title: "Drugs per category", lvl: "Easy", q: "How many drugs are in each category? Return category and the count.", hint: "GROUP BY category with COUNT(*).", sol: "SELECT category, COUNT(*) FROM drugs GROUP BY category;" },
{ id: "e3", title: "Total stock per drug", lvl: "Easy", q: "Return drug_id and the total qty across all its batches.", hint: "SUM(qty) from stock_batches, grouped by drug_id.", sol: "SELECT drug_id, SUM(qty) FROM stock_batches GROUP BY drug_id;" },
{ id: "e4", title: "Which drugs are low?", lvl: "Medium", q: "Return drug_id and total stock for drugs whose total stock is below their reorder_level.", hint: "Join stock_batches to drugs. GROUP BY drug_id, then HAVING SUM(qty) < reorder_level (use MIN or MAX of reorder_level inside HAVING).", sol: "SELECT b.drug_id, SUM(b.qty) FROM stock_batches b JOIN drugs d ON d.drug_id = b.drug_id GROUP BY b.drug_id HAVING SUM(b.qty) < MIN(d.reorder_level);" },
{ id: "e5", title: "Find duplicate bills", lvl: "Medium", q: "Return patient_id, bill_date, amount and the number of copies, only for bills saved more than once.", hint: "GROUP BY the three columns, then HAVING COUNT(*) > 1.", sol: "SELECT patient_id, bill_date, amount, COUNT(*) FROM billing GROUP BY patient_id, bill_date, amount HAVING COUNT(*) > 1;" },
{ id: "e6", title: "Bills after cleaning", lvl: "Medium", q: "How many bills are left if every duplicate is removed? Return one number.", hint: "Count the groups from the previous exercise, or use ROW_NUMBER and count rn = 1.", sol: "SELECT COUNT(*) FROM (SELECT 1 FROM billing GROUP BY patient_id, bill_date, amount);" },
{ id: "e7", title: "Outstanding per patient", lvl: "Hard", q: "After keeping only the newest copy of each bill, return patient_id and the total outstanding (amount minus insurance_covered), only for patients whose outstanding is above 20000.", hint: "WITH ranked AS (... ROW_NUMBER() ... PARTITION BY patient_id, bill_date, amount ORDER BY updated_at DESC). Then rn = 1, GROUP BY patient_id, HAVING SUM(...) > 20000.", sol: "WITH r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY patient_id, bill_date, amount ORDER BY updated_at DESC) AS rn FROM billing) SELECT patient_id, ROUND(SUM(amount - insurance_covered), 2) FROM r WHERE rn = 1 GROUP BY patient_id HAVING SUM(amount - insurance_covered) > 20000;" },
{ id: "e8", title: "Days of stock left", lvl: "Hard", q: "For every drug that has sales, return drug_id and days of stock left, rounded to 1 decimal. Days left = total stock / (total units sold in the 60 days / 60).", hint: "Total stock per drug in one subquery, total sold per drug in another, then divide. Multiply by 60.0 to avoid whole-number division.", sol: "SELECT s.drug_id, ROUND(st.q * 60.0 / SUM(s.qty), 1) FROM sales s JOIN (SELECT drug_id, SUM(qty) AS q FROM stock_batches GROUP BY drug_id) st ON st.drug_id = s.drug_id GROUP BY s.drug_id;" },
{ id: "e9", title: "Expiring soon", lvl: "Medium", q: "Today is 2026-12-22. Return the batch_id of every batch that expires within the next 30 days (and has not expired yet).", hint: "expiry_date BETWEEN '2026-12-22' AND date('2026-12-22', '+30 day'). In MySQL this would be DATE_ADD.", sol: "SELECT batch_id FROM stock_batches WHERE expiry_date BETWEEN '2026-12-22' AND date('2026-12-22', '+30 day');" },
{ id: "e10", title: "Which batch to sell first", lvl: "Hard", q: "For each drug, return drug_id and the batch_id with the earliest expiry date that has not expired (today is 2026-12-22).", hint: "Filter expiry_date >= '2026-12-22', then ROW_NUMBER() OVER (PARTITION BY drug_id ORDER BY expiry_date), and keep rn = 1.", sol: "WITH r AS (SELECT drug_id, batch_id, ROW_NUMBER() OVER (PARTITION BY drug_id ORDER BY expiry_date, batch_id) AS rn FROM stock_batches WHERE expiry_date >= '2026-12-22') SELECT drug_id, batch_id FROM r WHERE rn = 1;" },
{ id: "e11", title: "Units sold per month", lvl: "Medium", q: "Return the month (like 2026-11) and the total units sold in that month.", hint: "strftime('%Y-%m', sale_date) gives the month in SQLite. MySQL uses DATE_FORMAT(sale_date, '%Y-%m').", sol: "SELECT strftime('%Y-%m', sale_date), SUM(qty) FROM sales GROUP BY 1;" }
];

/* ---------- reference ---------- */
var REF = [
{ t: "SQL you will be asked", rows: [
  ["WHERE", "Filters rows before grouping."], ["GROUP BY", "Makes one row per group (per drug, per patient...)."],
  ["HAVING", "Filters groups after grouping. Use it with COUNT or SUM."], ["JOIN", "Combines two tables on a shared column, like drug_id."],
  ["ROW_NUMBER()", "Numbers rows 1, 2, 3 inside each PARTITION BY group."], ["CASE WHEN", "If-then inside a query: CASE WHEN x < 100 THEN 'Low' ELSE 'OK' END."],
  ["WITH (CTE)", "A named step you can reuse in the query below it."], ["LAG()", "Value from the previous row, for year-on-year comparisons."] ] },
{ t: "SQLite here vs MySQL", rows: [
  ["Add 30 days", "SQLite: date('2026-12-22', '+30 day')   MySQL: DATE_ADD('2026-12-22', INTERVAL 30 DAY)"],
  ["Month of a date", "SQLite: strftime('%Y-%m', d)   MySQL: DATE_FORMAT(d, '%Y-%m')"],
  ["Today", "SQLite: date('now')   MySQL: CURDATE().  The lessons use the fixed date 2026-12-22."],
  ["Window functions", "ROW_NUMBER, RANK, LAG work in SQLite and in MySQL 8 or later."], ["Row limit", "LIMIT 10 works in both."] ] },
{ t: "Power BI words", rows: [
  ["Power Query", "Cleans and shapes data before it loads."], ["DAX", "The formula language used in reports."],
  ["Calculated column", "One value per row, stored in the table."], ["Measure", "A total that changes with the filters."],
  ["Slicer", "A filter button on the report."], ["Conditional formatting", "Colours that change with the value, like red for low stock."] ] },
{ t: "Pharmacy formulas", rows: [
  ["Days of stock left", "stock now / units sold per day"], ["Reorder quantity", "daily sales x (lead time + safety days) - stock now"],
  ["Safety stock", "Extra units kept in case demand jumps or delivery is late."], ["FEFO", "First expired, first out. Sell the earliest expiry first."],
  ["Outstanding balance", "amount billed - amount covered by insurance"] ] },
{ t: "ETL in one minute", rows: [
  ["Extract", "Get data from the source: a file, an API, a database."], ["Transform", "Clean it: trim spaces, fix dates, turn blanks into NULL."],
  ["Load", "Save it in the database."], ["Upsert", "Update if the row exists, otherwise insert."], ["Idempotent", "Running it twice gives the same result as once."] ] },
{ t: "Say it plainly", rows: [
  ["If you forgot a number", "\"That was a few years ago, so I do not remember the exact figure.\""],
  ["If you did not do it", "\"I have not used that, but the closest thing I have done is ...\""],
  ["About this lab", "\"I built a practice version with made-up data to refresh my SQL.\" Only say what is true."] ] }
];

window.LAB = { LESSONS: LESSONS, EX: EX, REF: REF, TODAY: TODAY, setPb: function (c) { pbFilter = c; } };
})();
