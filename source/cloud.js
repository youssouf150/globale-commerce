// Relie l'application à Firebase : compte par e-mail et données Firestore, avec copie complète sur l'appareil.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch } from 'firebase/firestore';
import { baseEssai, effacerEssai } from './essai.js';

const $ = (s) => document.querySelector(s);
const cfg = window.GC_CONFIG?.firebase;
const pret = !!(cfg?.apiKey && cfg?.projectId);
const etat = (m, k = '') => { const e = $('#sync'); e.textContent = m; e.dataset.k = k; e.hidden = !m; };
const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const noter = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const ERR = {
  'auth/invalid-credential': 'E-mail ou mot de passe incorrect.', 'auth/wrong-password': 'E-mail ou mot de passe incorrect.', 'auth/user-not-found': 'E-mail ou mot de passe incorrect.',
  'auth/invalid-email': "L'adresse e-mail n'est pas valide.", 'auth/missing-password': 'Tapez le mot de passe.', 'auth/email-already-in-use': 'Ce compte existe déjà : touchez « Se connecter ».',
  'auth/weak-password': 'Le mot de passe doit avoir au moins 6 caractères.', 'auth/network-request-failed': 'Pas de réseau. La première connexion a besoin d\'internet.', 'auth/too-many-requests': 'Trop d\'essais. Attendez quelques minutes.',
  'auth/operation-not-allowed': "La connexion par e-mail n'est pas activée dans Firebase (Authentication).", 'auth/configuration-not-found': "La connexion par e-mail n'est pas activée dans Firebase (Authentication).", 'auth/admin-restricted-operation': 'La création de compte est fermée.',
};

let resoudre;
const attenteDb = new Promise((r) => { resoudre = r; });
let auth, uid = null;

function base(fs, id) {
  const racine = 'users/' + id + '/', attente = {}, retard = {};
  const point = () => {
    if (Object.values(attente).some(Boolean)) etat(navigator.onLine ? 'Envoi en cours…' : 'Hors ligne : enregistré sur cet appareil, envoi au retour du réseau', navigator.onLine ? '' : 'w');
    else if (!navigator.onLine) etat('Hors ligne : vous pouvez continuer à travailler', 'w');
    else etat('');
  };
  addEventListener('online', point); addEventListener('offline', point); point();
  const refus = (e) => etat(e.code === 'permission-denied' ? 'Firebase refuse l\'accès : publiez les règles Firestore.' : 'Un enregistrement n\'a pas été accepté par Firebase (' + e.code + ').', 'r');
  // Firestore garde l'écriture sur l'appareil tout de suite ; on n'attend le serveur qu'un court instant.
  const local = (p) => {
    p.catch(refus);
    const delai = new Promise((r) => setTimeout(r, navigator.onLine ? 2500 : 60));
    return Promise.race([p.catch((e) => { throw { code: e.code === 'permission-denied' ? 'invalid_argument' : 'unavailable' }; }), delai]);
  };
  return {
    // Tout le lot est accepté ensemble ou pas du tout.
    lot: (L) => { const b = writeBatch(fs); L.forEach(([c, i, x]) => { const d = doc(fs, racine + c + '/' + i); if (x) b.set(d, JSON.parse(JSON.stringify(x))); else b.delete(d); }); return local(b.commit()); },
    collection: (c) => ({
      onSnapshot(ok, ko) {
        // Une collection déjà reçue en entier une fois peut être modifiée sans réseau.
        const cle = 'gc-recu-' + id + '-' + c;
        return onSnapshot(collection(fs, racine + c), { includeMetadataChanges: true }, (s) => {
          if (!s.metadata.fromCache) noter(cle, '1');
          attente[c] = s.metadata.hasPendingWrites; point();
          ok({ docs: s.docs, metadata: { fromCache: s.metadata.fromCache && !lire(cle) } });
        }, (e) => { refus(e); ko?.(e); });
      },
    }),
    doc: (p) => ({
      set: (x) => local(setDoc(doc(fs, racine + p), JSON.parse(JSON.stringify(x)))),
      delete: () => local(deleteDoc(doc(fs, racine + p))),
    }),
  };
}

const mobile = matchMedia('(pointer:coarse)').matches;
const fichiers = {
  async save({ filename, data }) {
    const b = data instanceof Blob ? data : new Blob([data], { type: filename.endsWith('.csv') ? 'text/csv' : 'application/json' });
    const f = new File([b], filename, { type: b.type || 'application/pdf' });
    if (mobile && navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return { status: 'saved' }; } catch (e) { if (e.name === 'AbortError') throw { code: 'declined' }; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return { status: 'saved' };
  },
};

window.claude = { use: (n) => (n === 'db' ? attenteDb : Promise.resolve(n === 'downloads' ? fichiers : null)) };
const modeEssai = (v) => { try { v ? localStorage.setItem('gc-mode', 'essai') : localStorage.removeItem('gc-mode'); } catch {} };
const entrer = () => { window.GC.essai = true; $('#porte').hidden = true; $('#essai').hidden = false; resoudre(baseEssai()); };
window.GC = { essai: false, ouvrirEssai() { modeEssai(1); location.reload(); }, quitterEssai() { modeEssai(0); location.reload(); }, refaireEssai() { effacerEssai(); location.reload(); }, email: () => auth?.currentUser?.email || '', sortir: async () => { await signOut(auth); location.reload(); } };

const porte = $('#porte');
$('#pess').onclick = () => { modeEssai(1); entrer(); };
$('#essq').onclick = () => window.GC.quitterEssai();
if (lire('gc-mode') === 'essai') entrer();
else if (!pret) {
  $('#pform').hidden = true; $('#pinfo').textContent = "L'application n'est pas encore reliée à Firebase. Il manque la configuration du projet dans le fichier config.js."; porte.hidden = false;
} else {
  const app = initializeApp(cfg);
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  if (window.GC_CONFIG.test) connectAuthEmulator(auth, window.GC_CONFIG.test, { disableWarnings: true });
  auth.languageCode = 'fr';
  onAuthStateChanged(auth, (u) => {
    if (window.GC.essai) return;
    if (uid && u?.uid !== uid) { location.reload(); return; }
    porte.hidden = !!u;
    if (u && !uid) {
      uid = u.uid; navigator.storage?.persist?.().catch(() => {});
      resoudre(base(initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }), uid));
    }
  });
  let creer = false;
  const vue = () => { $('#pt').textContent = creer ? 'Créer le compte' : 'Connexion'; $('#pok').textContent = creer ? 'Créer mon compte' : 'Se connecter'; $('#pch').textContent = creer ? "J'ai déjà un compte" : 'Première fois : créer le compte'; $('#poub').hidden = creer; $('#pmdp').autocomplete = creer ? 'new-password' : 'current-password'; $('#perr').textContent = ''; };
  $('#pch').onclick = () => { creer = !creer; vue(); };
  $('#poub').onclick = async () => {
    const m = $('#pmail').value.trim(); if (!m) { $('#perr').textContent = "Tapez d'abord votre e-mail."; return; }
    try { await sendPasswordResetEmail(auth, m); $('#perr').textContent = 'Si ce compte existe, un e-mail pour changer le mot de passe a été envoyé.'; } catch (e) { $('#perr').textContent = ERR[e.code] || 'Impossible pour le moment (' + e.code + ').'; }
  };
  $('#pform').onsubmit = async (e) => {
    e.preventDefault(); const b = $('#pok'); b.disabled = true; $('#perr').textContent = '';
    try { await (creer ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, $('#pmail').value.trim(), $('#pmdp').value); $('#pmdp').value = ''; } catch (x) { $('#perr').textContent = ERR[x.code] || 'Connexion impossible (' + x.code + ').'; }
    b.disabled = false;
  };
  vue();
}

if ('serviceWorker' in navigator && location.protocol === 'https:' || window.GC_CONFIG?.sw) {
  const neuf = (w) => {
    // Sur l'écran de connexion, rien n'est en cours : la mise à jour se fait seule.
    if (!porte.hidden && !$('#pmail').value && !$('#pmdp').value) { w.postMessage('SKIP_WAITING'); return; }
    const b = $('#maj'); b.hidden = false; b.onclick = () => w.postMessage('SKIP_WAITING'); };
  navigator.serviceWorker.register('sw.js').then((r) => {
    if (r.waiting && navigator.serviceWorker.controller) neuf(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) neuf(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
  let avait = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait) location.reload(); avait = true; });
}
