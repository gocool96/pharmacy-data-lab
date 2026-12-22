"""Builds the made-up practice database for the Pharmacy Data Lab.

Every row is generated here with a fixed random seed. Nothing comes from a real
pharmacy, patient or employer. Run: python build/make_data.py
"""

import base64
import datetime as dt
import random
import sys
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TODAY = dt.date(2026, 12, 22)  # the lessons treat this as "today"
rnd = random.Random(2026)

GENERICS = {
    "Pain": "Paracetamol Ibuprofen Diclofenac Naproxen Tramadol Aceclofenac Mefenamic",
    "Antibiotic": "Amoxicillin Azithromycin Ciprofloxacin Cefixime Doxycycline Metronidazole Cephalexin Levofloxacin Clarithromycin Ofloxacin",
    "Diabetes": "Metformin Glimepiride Gliclazide Sitagliptin Pioglitazone Vildagliptin Insulin-Glargine Voglibose",
    "Heart": "Atenolol Amlodipine Losartan Telmisartan Ramipril Metoprolol Atorvastatin Rosuvastatin Clopidogrel Aspirin Furosemide Bisoprolol",
    "Stomach": "Pantoprazole Omeprazole Rabeprazole Ranitidine Domperidone Ondansetron Esomeprazole Lansoprazole",
    "Allergy": "Cetirizine Levocetirizine Montelukast Fexofenadine Loratadine Chlorpheniramine",
    "Vitamin": "Vitamin-D3 Vitamin-B12 Folic-Acid Calcium-Carbonate Iron-Sucrose Zinc-Sulphate Multivitamin Vitamin-C",
    "Mental health": "Sertraline Escitalopram Alprazolam Clonazepam Olanzapine Fluoxetine Amitriptyline",
    "Respiratory": "Salbutamol Budesonide Theophylline Ambroxol Dextromethorphan Acetylcysteine Guaifenesin",
    "Thyroid and hormones": "Levothyroxine Carbimazole Prednisolone Dexamethasone Hydrocortisone Estradiol",
    "Skin": "Clotrimazole Mupirocin Betamethasone Fusidic-Acid Terbinafine Ketoconazole Permethrin",
    "Other": "Albendazole Ivermectin Tamsulosin Finasteride Sildenafil Allopurinol Colchicine Gabapentin Pregabalin Levetiracetam",
}
STRENGTHS = ["5 mg", "10 mg", "20 mg", "25 mg", "40 mg", "50 mg", "100 mg", "250 mg", "500 mg", "650 mg"]
FORMS = ["Tablet", "Capsule", "Syrup", "Injection"]
SUPPLIERS = ["Sunrise Distributors", "Harbor Pharma Supply", "Lotus Medical Traders",
             "Evergreen Wholesale", "Bluebird Healthcare", "Maple Stockists"]


def build_drugs(n=1000):
    pool = [(g, cat) for cat, names in GENERICS.items() for g in names.split()]
    seen, rows = set(), []
    while len(rows) < n:
        g, cat = rnd.choice(pool)
        name = "%s %s %s" % (g.replace("-", " "), rnd.choice(STRENGTHS), rnd.choice(FORMS))
        if name in seen:
            continue
        seen.add(name)
        rows.append((len(rows) + 1, name, cat, rnd.choice(SUPPLIERS),
                     round(rnd.uniform(2, 220), 2), 100, rnd.randint(2, 7)))
    return rows


def main():
    db_path = ROOT / "build" / "pharmacy.db"
    if db_path.exists():
        db_path.unlink()
    c = sqlite3.connect(db_path)
    c.executescript("""
    CREATE TABLE drugs (drug_id INTEGER PRIMARY KEY, name TEXT, category TEXT, supplier TEXT,
                        unit_price REAL, reorder_level INTEGER, lead_time_days INTEGER);
    CREATE TABLE stock_batches (batch_id INTEGER PRIMARY KEY, drug_id INTEGER, batch_no TEXT,
                                qty INTEGER, expiry_date TEXT);
    CREATE TABLE sales (sale_id INTEGER PRIMARY KEY, sale_date TEXT, drug_id INTEGER, qty INTEGER);
    CREATE TABLE billing (bill_id INTEGER PRIMARY KEY, patient_id INTEGER, bill_date TEXT,
                          amount REAL, insurance_covered REAL, updated_at TEXT);
    CREATE INDEX ix_sales_drug ON sales(drug_id);
    CREATE INDEX ix_batch_drug ON stock_batches(drug_id);
    """)
    drugs = build_drugs()
    c.executemany("INSERT INTO drugs VALUES (?,?,?,?,?,?,?)", drugs)

    # Demand: a typical daily rate per drug, sold on about a third of the days.
    sales, sale_id, start = [], 1, TODAY - dt.timedelta(days=60)
    rate = {}
    for d in drugs:
        rate[d[0]] = rnd.choice([1, 1, 2, 2, 3, 4, 6, 9])
        for day in range(60):
            if rnd.random() < 0.34:
                qty = max(1, int(rnd.gauss(rate[d[0]] * 2.4, rate[d[0]] * 0.8)))
                sales.append((sale_id, (start + dt.timedelta(days=day)).isoformat(), d[0], qty))
                sale_id += 1
    c.executemany("INSERT INTO sales VALUES (?,?,?,?)", sales)

    # Stock: 1 to 3 batches. About 14% of drugs end up below the reorder level.
    batches, bid = [], 1
    for d in drugs:
        low = rnd.random() < 0.14
        for i in range(rnd.randint(1, 3)):
            qty = rnd.randint(5, 45) if low else rnd.randint(60, 420)
            roll = rnd.random()
            if roll < 0.04:
                expiry = TODAY - dt.timedelta(days=rnd.randint(1, 120))      # already expired
            elif roll < 0.12:
                expiry = TODAY + dt.timedelta(days=rnd.randint(1, 30))       # expires soon
            else:
                expiry = TODAY + dt.timedelta(days=rnd.randint(60, 800))
            batches.append((bid, d[0], "B%d%02d" % (d[0] % 997, i + 1), qty, expiry.isoformat()))
            bid += 1
    c.executemany("INSERT INTO stock_batches VALUES (?,?,?,?,?)", batches)

    # Billing with deliberate duplicates (same patient, date, amount, saved twice).
    bills, nid = [], 1
    for _ in range(3000):
        patient = rnd.randint(1, 500)
        day = TODAY - dt.timedelta(days=rnd.randint(0, 180))
        amount = round(rnd.uniform(120, 18000), 2)
        covered = round(amount * rnd.choice([0, 0, 0.5, 0.8, 1.0]), 2)
        stamp = day.isoformat() + " 10:%02d" % rnd.randint(0, 59)
        bills.append((nid, patient, day.isoformat(), amount, covered, stamp)); nid += 1
        if rnd.random() < 0.05:
            later = day.isoformat() + " 1%d:%02d" % (rnd.randint(1, 8), rnd.randint(0, 59))
            bills.append((nid, patient, day.isoformat(), amount, covered, later)); nid += 1
    c.executemany("INSERT INTO billing VALUES (?,?,?,?,?,?)", bills)
    c.commit()
    for t in ("drugs", "stock_batches", "sales", "billing"):
        print(t, c.execute("SELECT COUNT(*) FROM " + t).fetchone()[0])
    c.execute("VACUUM"); c.close()

    (ROOT / "data.js").write_text(
        "window.PHARMACY_DB_B64=\"%s\";\n" % base64.b64encode(db_path.read_bytes()).decode(), encoding="ascii")
    wasm = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("sql-wasm.wasm")
    (ROOT / "lib" / "wasm.js").write_text(
        "window.SQL_WASM_B64=\"%s\";\n" % base64.b64encode(wasm.read_bytes()).decode(), encoding="ascii")
    print("db bytes", db_path.stat().st_size)


if __name__ == "__main__":
    main()
