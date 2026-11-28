from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
files={name:root.joinpath(name).read_text(encoding='utf-8') for name in ('index.html','app.js','products.js','README.md')}; combined='\n'.join(files.values())
for forbidden in ('type="email"','type="password"','cardNumber','payment.cardNumber','تم الدفع بنجاح','Payment successful','sk_live_','pk_live_'):
    assert forbidden not in combined, forbidden
assert 'escapeHtml' in files['app.js']
assert 'لم يتم خصم أموال' in combined and 'No money was charged' in combined
assert not re.search(r'data:image/[^;]+;base64,[A-Za-z0-9+/=]{50000}',combined)
assert not any(p.suffix.lower()=='.zip' for p in root.rglob('*') if '.git' not in p.parts and 'products' not in p.parts)
ignore = root.joinpath('.gitignore').read_text(encoding='utf-8')
assert 'database/*.db' in ignore and 'database/db_export.json' in ignore, 'runtime database/export must stay out of public GitHub Pages'
print('security check: PASS')
