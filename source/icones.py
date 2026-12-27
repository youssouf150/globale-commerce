import re
from playwright.sync_api import sync_playwright
s=open('src/app.html').read();js=s[s.index('const pat='):s.index('/* ---------- Navigation')]
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,t,k in(('icon-180',180,.8),('icon-192',192,.8),('icon-512',512,.8),('icon-maskable-512',512,.62)):
        g=b.new_page(viewport={'width':t,'height':t});g.set_content(f'<style>body{{margin:0;height:100vh;background:#1e5130;display:grid;place-items:center}}svg{{height:{t*k}px;display:block}}</style><div id=a></div>')
        g.evaluate(js.replace('const pat','var pat')+";document.querySelector('#a').innerHTML=sac('champs',1)");g.screenshot(path=f'site/{n}.png')
