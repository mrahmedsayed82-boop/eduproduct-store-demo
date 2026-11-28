#!/usr/bin/env python3
import json, sqlite3
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; DB=ROOT/'database/eduproduct.db'; EXPORT=ROOT/'database/db_export.json'
assert DB.exists()
with sqlite3.connect(DB) as con:
    cols={r[1] for r in con.execute('PRAGMA table_info(products)')}
    assert {'availability','preview_url','cover_url'} <= cols
    assert con.execute('SELECT COUNT(*) FROM products').fetchone()[0]==3
    assert con.execute("SELECT COUNT(*) FROM products WHERE availability='ready'").fetchone()[0]==3
    assert con.execute('SELECT COUNT(*) FROM customers').fetchone()[0]==0
    assert con.execute('SELECT COUNT(*) FROM orders').fetchone()[0]==0
    assert con.execute('SELECT COUNT(*) FROM order_items').fetchone()[0]==0
    assert con.execute('SELECT COUNT(*) FROM products WHERE rating IS NOT NULL OR sales_count IS NOT NULL').fetchone()[0]==0
    assert con.execute('SELECT id,price_aed FROM products ORDER BY display_order').fetchall()==[('teacher-prompts',79),('lesson-5e',99),('student-tracker',89)]
data=json.loads(EXPORT.read_text()); assert len(data['products'])==3 and data['customers']==[] and data['orders']==[]
assert 'email' not in json.dumps(data).lower() and 'full_name' not in json.dumps(data).lower()
print('database tests: PASS')
