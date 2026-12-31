"""Construit le site dans site/ à partir de l'interface (src/app.html) et de src/cloud.js."""
import hashlib,json,pathlib,re,shutil,subprocess
B=pathlib.Path(__file__).resolve().parent.parent;D=B/'site';s=(B/'src/app.html').read_text()
def r(a,b):
    global s; assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('''<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600&display=swap">''','''<meta name="description" content="Gestion commerciale de Globale Commerce OE">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#1e5130">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Globale Commerce">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png">
<style>'''+''.join('@font-face{font-family:"%s";font-weight:%s;font-display:swap;src:url(fonts/%s-%s.woff2)}'%x for x in[('Barlow',400,'barlow',400),('Barlow',500,'barlow',500),('Barlow',600,'barlow',600),('Barlow Condensed','600 700','barlow-condensed',700)])+'</style>')
s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s)
r('<nav id="nav"></nav>','''<style>
#porte{position:fixed;inset:0;z-index:20;background:#1e5130;color:#fff;overflow:auto;display:grid;place-items:center;padding:24px 16px}#porte[hidden]{display:none}
#porte>div{width:min(380px,100%)}#porte img{width:112px;display:block;margin:0 auto 14px;border-radius:24px}#porte h1{text-align:center}#porte form{margin-top:18px;background:var(--bg);color:var(--ink);padding:20px;border-radius:16px}#porte form[hidden]{display:none}#porte form .b{width:100%}#pinfo{text-align:center;margin-top:8px}
#sync{margin:0;padding:6px 16px;font-size:14px;font-weight:500;text-align:center;background:var(--soft);color:var(--mut)}#essai{display:flex;justify-content:space-between;align-items:center;gap:12px;background:#f0c04a;color:#1b2413;padding:6px 16px}#essai .b{min-height:38px;padding:4px 14px;background:#fff;color:#1b2413;border-color:#fff}#essai[hidden],#sync[hidden],#maj[hidden]{display:none}#sync[data-k=w]{background:#fff3cd;color:#4d3b05}#sync[data-k=r]{background:#b3321f;color:#fff}
#maj{position:fixed;z-index:25;right:16px;bottom:100px}@media(min-width:900px){#sync,#essai{margin-left:228px}}
</style>
<div id="porte" hidden><div><img src="icon-192.png" alt=""><h1>Globale Commerce OE</h1><p id="pinfo"></p>
<form id="pform" class="stk"><h2 id="pt">Connexion</h2><label>E-mail<input id="pmail" type="email" autocomplete="username" required></label><label>Mot de passe<input id="pmdp" type="password" autocomplete="current-password" minlength="6" required></label><p id="perr" class="err" role="alert"></p><button class="b y" id="pok">Se connecter</button><button type="button" class="b" id="pch"></button><button type="button" class="b" id="poub">Mot de passe oublié</button></form><button type="button" class="b y" id="pess" style="width:100%;margin-top:16px">Essayer avec des données fictives</button><p style="text-align:center;font-size:14.5px;margin-top:8px">Sans compte. Rien n’est envoyé sur internet.</p></div></div>
<div id="essai" hidden><span><b>Mode essai</b> : données fictives</span><button class="b" id="essq">Quitter</button></div><p id="sync" role="status" hidden></p><button id="maj" class="b y" hidden>Nouvelle version : mettre à jour</button>
<nav id="nav"></nav>''')
r('<div id="toast" role="status" hidden></div>\n<script>','<div id="toast" role="status" hidden></div>\n<script src="config.js"></script>\n<script src="cloud.js"></script>\n<script>')
r("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js","vendor/jspdf.umd.min.js")
r("Vérifiez que vous êtes connecté à votre compte Claude, puis rouvrez la page.","Vérifiez le réseau, puis rouvrez l’application.")
r("La connexion est lente. Vos données arrivent dès que le réseau répond.","Première ouverture sur cet appareil : internet est nécessaire pour recevoir vos données.")
r("  const lent=setTimeout(()=>{if(etat==='load'){etat='lent';rendre()}},10000);\n","  let lent;\n")
r("rendre();return}\n  let prevu=0;","rendre();return}\n  lib().catch(()=>{});lent=setTimeout(()=>{if(etat==='load'){etat='lent';rendre()}},10000);\n  let prevu=0;")
# réglages : compte et sauvegarde
r("""'<button class="b" data-a="sauve">Télécharger une sauvegarde</button>':''}</div>`""","""'<div class="row"><button class="b" data-a="sauve">Télécharger une sauvegarde</button><button class="b" data-a="restaure">Remettre une sauvegarde</button></div>':''}${window.GC.essai?'<div class="row"><button class="b" data-a="refaire">Recommencer l’essai</button><button class="b p" data-a="finEssai">Quitter le mode essai</button></div>':`<div><h2>Mode essai</h2><p class="mut" style="margin:4px 0 10px">Entraînez-vous avec des données fictives. Vos vraies données ne bougent pas.</p><button class="b" data-a="essayer">Ouvrir le mode essai</button></div><p class="mut">Compte : ${esc(window.GC.email())}</p><button class="b" data-a="sortir">Se déconnecter</button>`}</div>`""")
r("const A={\n","""const A={
  essayer(){window.GC.ouvrirEssai()},finEssai(){window.GC.quitterEssai()},refaire(_,b){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Toucher encore pour tout remettre';return}window.GC.refaireEssai()},
  sortir(_,b){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Toucher encore pour se déconnecter';return}window.GC.sortir()},
  restaure(_,b){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{let x;try{x=JSON.parse(await i.files[0].text())}catch{}
    const L=x&&typeof x==='object'?COLS.flatMap(c=>(Array.isArray(x[c])?x[c]:[]).filter(d=>d&&/^[\\w-]{1,100}$/.test(d.id)).map(d=>[c,d])):[];if(!L.length){toast('Ce fichier n’est pas une sauvegarde de l’application.');return}
    b.textContent=`Remettre ${L.length} lignes : toucher pour confirmer`;b.dataset.a='rest2';A.lot=L};i.click()},
  async rest2(_,b){const L=A.lot||[];b.disabled=true;try{for(let i=0;i<L.length;i+=50)await Promise.all(L.slice(i,i+50).map(([c,{id,...d}])=>ecrire(c,id,d)));toast('Sauvegarde remise');rendre()}catch(e){toast(e.message);b.disabled=false}},
""")
(D/'index.html').write_text(s)
subprocess.run(['npx','esbuild','src/cloud.js','--bundle','--minify','--format=iife','--target=safari15','--legal-comments=none','--outfile=site/cloud.js','--log-level=warning'],cwd=B,check=True)
shutil.copy(B/'node_modules/jspdf/dist/jspdf.umd.min.js',D/'vendor/')
for f,w in(('barlow',400),('barlow',500),('barlow',600),('barlow-condensed',700)):shutil.copy(B/f'node_modules/@fontsource/{f}/files/{f}-latin-{w}-normal.woff2',D/f'fonts/{f}-{w}.woff2')
(D/'manifest.webmanifest').write_text(json.dumps({"name":"Globale Commerce OE","short_name":"Globale Commerce","lang":"fr","start_url":"./","scope":"./","display":"standalone","background_color":"#1e5130","theme_color":"#1e5130","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},ensure_ascii=False,indent=2))
(D/'firestore.rules').write_text("""rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
""")
(D/'.nojekyll').write_text('')
A=['index.html','cloud.js','config.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','vendor/jspdf.umd.min.js']+sorted('fonts/'+f.name for f in(D/'fonts').iterdir())
v=hashlib.sha256(b''.join((D/a).read_bytes() for a in A)).hexdigest()[:12]
(D/'sw.js').write_text("""const CACHE = 'globale-commerce-%s';
const FICHIERS = %s;
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('globale-commerce-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
// L'application s'ouvre depuis l'appareil, même sans réseau. Les appels à Firebase ne sont jamais mis en cache.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const r = await c.match(e.request, { ignoreSearch: true });
    if (r) return r;
    try { return await fetch(e.request); } catch (x) { const i = e.request.mode === 'navigate' && (await c.match('./')); if (i) return i; throw x; }
  })());
});
"""%(v,json.dumps(['./']+A)))
print('version',v)
