# Foto della pagina della fonte di una notizia (5/11/2026, Marco: «i prossimi video li voglio tutti con questo stile»,
# cioè con schede vere della fonte). Due foto: larga per il video lungo, stretta (come sul telefono) per lo Short.
# Stampa in JSON se le foto sono buone (ok) e l'immagine di anteprima della pagina (og:image), se c'è. Niente login, niente cookie salvati.
# Uso: python foto-pagina.py <url> <larga.png> <stretta.png>
import json
import re
import sys

from playwright.sync_api import sync_playwright

# avvisi dei cookie e barre fisse che coprono la pagina: si nascondono, non si cliccano
NASCONDI = """
[id*="cookie" i], [class*="cookie" i], [id*="consent" i], [class*="consent" i], [aria-label*="cookie" i],
#onetrust-banner-sdk, #onetrust-consent-sdk, .fc-consent-root, #CybotCookiebotDialog, [class*="gdpr" i],
[class*="newsletter" i][class*="modal" i], [role="dialog"] { display: none !important; }
html, body { overflow: auto !important; }
"""

ERRORE = re.compile(r"internal server error|page not found|\b404\b|access denied|just a moment|verify you are (a )?human|"
                    r"are you a robot|enable javascript and cookies|captcha|sign in to continue|log in to continue", re.I)


# le righe del titolo della pagina, in frazioni della foto (23/12/2026): l'evidenziatore dello Short ci passa sopra
RIGHE = """([w, h]) => {
  const t = [...document.querySelectorAll('h1')].find((e) => { const r = e.getBoundingClientRect();
    return e.innerText.trim().length >= 8 && r.width > 120 && r.top >= 0 && r.top < h * 0.8; });
  if (!t) return [];
  const g = document.createRange(); g.selectNodeContents(t);
  const righe = [];
  for (const r of g.getClientRects()) {
    if (r.width < 4 || r.height < 10) continue;
    const u = righe.find((x) => Math.abs(x.top - r.top) < r.height * 0.5);
    if (u) { u.left = Math.min(u.left, r.left); u.right = Math.max(u.right, r.right); }
    else righe.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
  }
  return righe.filter((r) => r.left >= 0 && r.right <= w && r.bottom <= h).slice(0, 5)
    .map((r) => ({ x: +(r.left / w).toFixed(4), y: +(r.top / h).toFixed(4), w: +((r.right - r.left) / w).toFixed(4), h: +((r.bottom - r.top) / h).toFixed(4) }));
}"""


def foto(browser, url, out, larghezza, altezza, scala, righe=None):
    pagina = browser.new_page(viewport={"width": larghezza, "height": altezza}, device_scale_factor=scala,
                              user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36")
    try:
        risposta = pagina.goto(url, wait_until="domcontentloaded", timeout=30000)
        # pagina di errore o bloccata (OpenAI dà 500 ai browser automatici): niente foto
        if risposta is None or risposta.status >= 400:
            return None
        try:
            pagina.wait_for_load_state("networkidle", timeout=8000)
        except Exception:
            pass
        testo = pagina.inner_text("body").strip()
        # pagine vuote, errori disegnati dalla pagina (OpenAI risponde 200 e scrive «500 Internal Server Error»),
        # muri anti-robot e richieste di login
        if len(testo) < 300 or ERRORE.search(testo[:4000]):
            return None
        pagina.add_style_tag(content=NASCONDI)
        pagina.wait_for_timeout(800)
        # nella foto dello Short il titolo della pagina deve vedersi: se sta più in basso si scende fino a lui (non su GitHub)
        if righe is not None and "github.com" not in url:
            pagina.evaluate("""(h) => { const t = [...document.querySelectorAll('h1')].find((e) => e.innerText.trim().length >= 8 && e.getBoundingClientRect().width > 120);
              if (t) { const r = t.getBoundingClientRect(); if (r.top > h * 0.35) window.scrollBy({ top: r.top - 110, behavior: 'instant' }); } }""", altezza)
            pagina.wait_for_timeout(400)
        pagina.screenshot(path=out)
        if righe is not None:
            righe.extend(pagina.evaluate(RIGHE, [larghezza, altezza]))
        og = pagina.evaluate("""() => { const m = document.querySelector('meta[property="og:image"], meta[name="twitter:image"]');
          return m ? new URL(m.content, location.href).href : ''; }""")
        return og
    finally:
        pagina.close()


def main():
    url, larga, stretta = sys.argv[1:4]
    righe = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            og = foto(browser, url, larga, 960, 600, 2)
            ok = og is not None and foto(browser, url, stretta, 560, 640, 2, righe) is not None
        finally:
            browser.close()
    print(json.dumps({"ok": ok, "og": og or "", "evidenze": righe}))


if __name__ == "__main__":
    main()
