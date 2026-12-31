// Mode essai : une base séparée, sur cet appareil seulement, remplie de données fictives.
const CLE = 'gc-essai-donnees-2';
const jour = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

function fictif() {
  const D = {}, h = (n, i) => Date.now() - n * 864e5 + i * 1000;
  const noms = [['Boutique Espoir', 'Marché central'], ['Madame Fanta', 'Marché central'], ['Restaurant Soleil', 'Centre-ville'], ['Dépôt du Fleuve', 'Rive droite'], ['Grossiste Étoile', 'Zone du marché']];
  noms.forEach(([nom, quartier], i) => { D['clients/essai-c' + i] = { nom, quartier, tel: '', cree: h(30, i) }; });
  const G = { champs: ['CH', 'kg', 8000, 250, 300000, 350], froid: ['CF', 'kg', 5000, 300, 200000, 425], etranger: ['ET', 'sac', 400, 13500, 500000, 17000], oignon: ['OL', 'kg', 6000, 220, 180000, 325], oignonE: ['OE', 'sac', 300, 11000, 350000, 14500] };
  // [client, quantité (sacs), part payée, il y a n jours]
  const V = { champs: [[0, 10, 0, 24], [1, 6, 1, 15], [2, 4, 0.5, 8], [-1, 2, 1, 1], [3, 12, 0, 0]], froid: [[0, 8, 0, 19], [4, 15, 0.4, 11], [-1, 3, 1, 2], [2, 5, 1, 0]], etranger: [[0, 20, 0, 14], [3, 30, 0.5, 9], [1, 10, 1, 3], [4, 12, 0, 0]], oignon: [[0, 12, 0, 9], [1, 5, 0, 6], [-1, 2, 1, 1], [2, 7, 1, 0]], oignonE: [[0, 15, 0, 4], [4, 25, 0.6, 3], [3, 8, 0, 2], [-1, 2, 1, 0]] };
  let i = 0;
  for (const t in G) {
    const [c, u, qte, prix, transport, pv] = G[t];
    // Trois fournisseurs par saison, chacun avec sa part et son prix.
    const FO = [['Fournisseur Baobab', 0.5, 1], ['Fournisseur Karité', 0.3, 1.04], ['Fournisseur Néré', 0.2, 0.97]].map(([nom, part, px], j) => {
      const fid = 'essai-f' + t + j;
      D['fournisseurs/' + fid] = { saison: t, nom, tel: '', lieu: '', alias: [], cree: h(27, i) };
      const q2 = Math.round(qte * part), p2 = Math.round(prix * px);
      D['arrivages/essai-a' + t + j] = { type: t, date: jour(26 - j), fournisseur: nom, fid, de: '', qte: q2, prix: p2, transport: Math.round(transport * part), autres: 0, regl: [{ date: jour(26 - j), montant: Math.round(q2 * p2 * [1, 0.6, 0.4][j]) }], cree: h(26 - j, i++) };
      return [fid, nom];
    });
    const vu = {};
    V[t].forEach(([cl, sacs, part, n]) => {
      const pes = u === 'kg' ? Array.from({ length: sacs }, (_, j) => 45 + ((j * 7 + n * 3) % 13) / 2 - 2) : null, q = pes ? pes.reduce((x, y) => x + y, 0) : sacs, total = q * pv, d = jour(n), k = d.slice(2).replace(/-/g, ''); vu[k] = (vu[k] || 0) + 1; i++;
      D['ventes/essai-v' + i] = { num: `GC-${c}-${k}-${vu[k]}`, date: d, client: cl < 0 ? '' : 'essai-c' + cl, clientNom: cl < 0 ? '' : noms[cl][0], lignes: [{ type: t, f: FO[i % 3][0], fNom: FO[i % 3][1], sacs, poids: null, pesees: pes, qte: q, prix: pv, montant: Math.round(total) }], total: Math.round(total), paye: part === 1 ? Math.round(total) : Math.round(total * part), mode: ['Espèces', 'Orange Money', 'Wave'][i % 3], cree: h(n, i) };
    });
    D['depenses/essai-d' + t] = { saison: t, montant: 7500 + i * 500, cat: 'Manutention', note: '', date: jour(0), cree: h(0, i) };
    D['pertes/essai-p' + t] = { type: t, f: FO[0][0], fNom: FO[0][1], qte: u === 'kg' ? 45 : 2, motif: 'Pourri', date: jour(5), cree: h(5, i) };
  }
  D['reglages/societe'] = { prix: Object.fromEntries(Object.keys(G).map((t) => [t, G[t][5]])), seuil: { champs: 500, froid: 500, etranger: 20, oignon: 500, oignonE: 20 }, poids: 45, tel: '', adresse: 'Adresse fictive' };
  return D;
}

export function baseEssai() {
  let D; try { D = JSON.parse(localStorage.getItem(CLE)); } catch {}
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch {} };
  if (!D) { D = fictif(); garder(); }
  const E = [];
  const vue = (c) => ({ docs: Object.keys(D).filter((k) => k.startsWith(c + '/')).map((k) => ({ id: k.slice(c.length + 1), data: () => D[k] })), metadata: { fromCache: false } });
  const lot = async (L) => { L.forEach(([c, id, x]) => { if (x) D[c + '/' + id] = JSON.parse(JSON.stringify(x)); else delete D[c + '/' + id]; }); garder(); new Set(L.map((l) => l[0])).forEach((c) => E.forEach(([k, f]) => k === c && f(vue(c)))); };
  return { lot, collection: (c) => ({ onSnapshot(f) { E.push([c, f]); setTimeout(() => f(vue(c))); } }), doc: (p) => { const [c, id] = p.split('/'); return { set: (x) => lot([[c, id, x]]), delete: () => lot([[c, id, null]]) }; } };
}
export const effacerEssai = () => { try { localStorage.removeItem(CLE); } catch {} };
