from pathlib import Path

html = Path(__file__).resolve().parents[1].joinpath("index.html").read_text(encoding="utf-8")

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
assert "localStorage" in html
print("security check: PASS")
