#!/usr/bin/env python3
"""Chromium smoke tests for the static EduProduct storefront."""

from __future__ import annotations

import contextlib
import http.server
import socket
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def free_port() -> int:
    with contextlib.closing(socket.socket()) as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def main() -> None:
    port = free_port()
    handler = lambda *args, **kwargs: QuietHandler(*args, directory=ROOT, **kwargs)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    errors: list[str] = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1280, "height": 900})
            page = context.new_page()
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on(
                "console",
                lambda message: errors.append(message.text)
                if message.type == "error" and "Failed to load resource" not in message.text
                else None,
            )
            page.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")

            hero = page.locator(".hero-copy")
            assert hero.is_visible()
            assert hero.evaluate("element => getComputedStyle(element).opacity") == "1", "above-fold hero must never stay hidden behind reveal animation"
            assert page.locator('[data-testid="product-card"]').count() == 3
            assert page.locator('input[type="password"], input[type="email"], input[autocomplete*="cc-"]').count() == 0

            page.get_by_test_id("preview-teacher-prompts").click()
            assert page.get_by_role("dialog").is_visible()
            preview_link = page.get_by_test_id("preview-pdf-link")
            assert preview_link.get_attribute("href") == "previews/product-01-preview.pdf"
            page.keyboard.press("Escape")
            assert not page.get_by_role("dialog").is_visible()

            page.get_by_test_id("add-teacher-prompts").click()
            page.locator('[data-action="close-cart"]').last.click()
            page.get_by_test_id("add-student-tracker").click()
            assert page.get_by_test_id("cart-count").inner_text() == "2"
            assert page.get_by_test_id("cart-drawer").is_visible()
            total_before = page.get_by_test_id("cart-total").inner_text()
            page.get_by_test_id("remove-teacher-prompts").click()
            assert page.get_by_test_id("cart-count").inner_text() == "1"
            assert page.get_by_test_id("cart-total").inner_text() != total_before

            page.get_by_test_id("currency-select").select_option("USD")
            assert "$" in page.get_by_test_id("cart-total").inner_text()
            page.get_by_test_id("test-checkout").click()
            assert page.get_by_test_id("test-success").is_visible()
            assert "لم يتم خصم" in page.get_by_test_id("test-success").inner_text()

            mobile = context.new_page()
            mobile_errors: list[str] = []
            mobile.on("pageerror", lambda error: mobile_errors.append(str(error)))
            mobile.set_viewport_size({"width": 390, "height": 844})
            mobile.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
            overflow = mobile.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
            assert not overflow, "390px viewport has horizontal overflow"
            mobile.get_by_test_id("menu-toggle").click()
            assert mobile.get_by_test_id("mobile-menu").is_visible()
            assert not mobile_errors

            reduced = browser.new_context(
                viewport={"width": 390, "height": 844},
                reduced_motion="reduce",
            ).new_page()
            reduced.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
            animation_duration = reduced.locator('[data-testid="product-card"]').first.evaluate(
                "element => getComputedStyle(element).animationDuration"
            )
            assert animation_duration in {"0s", "0.01ms"}

            assert not errors, f"JavaScript/console errors: {errors}"
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    print("browser smoke: PASS")


if __name__ == "__main__":
    main()
