#!/usr/bin/env python3
from __future__ import annotations
import contextlib,http.server,socket,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_args): pass
def free_port():
    with contextlib.closing(socket.socket()) as sock: sock.bind(('127.0.0.1',0)); return sock.getsockname()[1]
def main():
    port=free_port(); server=http.server.ThreadingHTTPServer(('127.0.0.1',port),lambda *a,**kw:QuietHandler(*a,directory=ROOT,**kw)); threading.Thread(target=server.serve_forever,daemon=True).start(); errors=[]
    try:
      with sync_playwright() as p:
        browser=p.chromium.launch(headless=True); context=browser.new_context(viewport={'width':1280,'height':900}); page=context.new_page()
        page.on('pageerror',lambda error:errors.append(str(error))); page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        page.goto(f'http://127.0.0.1:{port}/',wait_until='networkidle')
        assert page.locator('.hero-copy').is_visible(); assert page.locator('[data-testid="product-card"]').count()==3
        assert page.locator('input[type="password"], input[type="email"], input[autocomplete*="cc-"]').count()==0
        page.get_by_test_id('language-toggle').click(); assert page.locator('html').get_attribute('lang')=='en' and page.locator('html').get_attribute('dir')=='ltr'
        assert page.get_by_test_id('product-card').first.get_by_text('120 Practical AI Prompts for Teachers').is_visible()
        page.get_by_test_id('language-toggle').click(); assert page.locator('html').get_attribute('dir')=='rtl'
        page.get_by_test_id('preview-teacher-prompts').click(); assert page.get_by_role('dialog').is_visible(); assert page.get_by_test_id('preview-pdf-link').get_attribute('href')=='previews/product-01-preview.pdf'; page.keyboard.press('Escape')
        page.get_by_test_id('add-teacher-prompts').click(); assert page.get_by_test_id('cart-count').inner_text()=='1'
        page.locator('[data-action="close-cart"]').last.click()
        page.get_by_test_id('mystery-button').click(); assert page.get_by_test_id('mystery-result').is_visible() and '%' in page.get_by_test_id('mystery-result').inner_text()
        page.locator('[data-action="open-cart"]').click()
        page.get_by_test_id('test-checkout').click(); assert page.get_by_test_id('test-success').is_visible(); assert 'لم يتم خصم' in page.get_by_test_id('test-success').inner_text()
        page.locator('[data-action="return-store"]').click()
        page.get_by_test_id('library-button').click(); assert page.get_by_test_id('library-panel').is_visible() and 'DEMO-' in page.get_by_test_id('library-panel').inner_text()
        page.get_by_test_id('library-panel').locator('[data-action="close-panel"]').click()
        page.get_by_test_id('owner-button').click(); owner=page.get_by_test_id('owner-panel'); assert owner.is_visible() and 'محلية' in owner.inner_text(); assert page.get_by_test_id('export-json').is_visible() and page.get_by_test_id('export-sql').is_visible()
        page.keyboard.press('Escape'); page.locator('#sort-select').select_option('price-asc'); cards=page.locator('[data-testid="product-card"]'); assert '79' in cards.nth(0).inner_text() and '99' in cards.nth(2).inner_text()
        mobile=browser.new_context(viewport={'width':390,'height':844}).new_page(); mobile.goto(f'http://127.0.0.1:{port}/',wait_until='networkidle'); assert not mobile.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth')
        reduced=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce').new_page(); reduced.goto(f'http://127.0.0.1:{port}/',wait_until='networkidle'); assert reduced.locator('[data-testid="product-card"]').first.evaluate('e=>getComputedStyle(e).animationDuration') in {'0s','0.01ms'}
        assert not errors,errors; browser.close()
    finally: server.shutdown();server.server_close()
    print('browser smoke: PASS')
if __name__=='__main__': main()
