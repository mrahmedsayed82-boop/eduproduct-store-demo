from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = root.joinpath("index.html").read_text(encoding="utf-8")
app = root.joinpath("app.js").read_text(encoding="utf-8")

for forbidden in (
    'type="password"',
    "owner123",
    "payment.cardNumber",
    "payment.cvv",
    "payment.expiry",
    "تم الدفع بنجاح",
):
    assert forbidden not in html, f"unsafe demo behavior remains: {forbidden}"

assert "نسخة عرض آمنة" in html
assert "لا تجمع بيانات بطاقات" in html
assert "طلب المنتج" in html
assert "localStorage" in app
print("security check: PASS")
