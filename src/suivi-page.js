// =====================================================================
// AMARA — Page publique de suivi d'une commande (lien envoyé au client)
// Le code est dans l'adresse après « # » : il n'est jamais envoyé aux
// serveurs web, seulement à la base qui renvoie cette seule commande.
// =====================================================================
import { SUPABASE_URL, SUPABASE_CLE } from './config.js';

const racine = document.getElementById('suivi');
const el = (tag, attrs = {}, ...enfants) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v; else n.setAttribute(k, v);
  }
  for (const e of enfants.flat()) if (e != null && e !== false) n.append(e);
  return n;
};
const argent = (n, devise) => `${new Intl.NumberFormat('fr-FR').format(n || 0)} ${devise || 'FCFA'}`;
const date = d => {
  if (!d) return '';
  const x = new Date(String(d).length === 10 ? d + 'T12:00:00' : d);
  return isNaN(x) ? '' : x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
};
const vide = texte => racine.replaceChildren(el('div', { class: 'sv-vide' }, texte));

function afficher(s) {
  document.title = `Suivi ${s.ref || ''} · ${s.atelier || ''}`;
  const etapes = Array.isArray(s.etapes) ? s.etapes : [];
  const livree = s.statut === 'Livrée';
  const prete = s.statut === 'Prête à livrer';
  const i = livree || prete ? etapes.length : etapes.indexOf(s.etape);
  const liste = el('ul', { class: 'sv-etapes' },
    etapes.map((e, k) => el('li', { class: k < i ? 'fait' : k === i ? 'ici' : '' }, e)));
  const statut = livree ? 'Livrée' : prete ? 'Prête : vous pouvez venir la chercher' : s.statut === 'Annulée' ? 'Annulée' : `En cours · ${s.etape || ''}`;
  const tel = String(s.telephone || '').replace(/\D/g, '');
  const wa = tel.length >= 8 ? `https://wa.me/${tel.length === 8 ? '226' + tel : tel}?text=${encodeURIComponent(`Bonjour, je vous écris pour ma commande ${s.ref || ''}.`)}` : '';
  racine.replaceChildren(
    el('h1', { class: 'sv-atelier' }, s.atelier || 'Votre atelier'),
    el('div', { class: 'sv-sous' }, s.client ? `Bonjour ${s.client}, voici où en est votre commande.` : 'Voici où en est votre commande.'),
    el('section', { class: 'sv-carte' },
      el('div', { class: 'sv-ref' }, `Commande ${s.ref || ''}`),
      el('div', { class: 'sv-article' }, s.article || ''),
      el('span', { class: 'sv-statut' }, statut),
      s.statut === 'Annulée' ? null : liste,
      !livree && s.deadline ? el('div', { class: 'sv-ligne' }, el('span', {}, 'Date prévue'), el('b', {}, date(s.deadline))) : null,
      !livree && s.fittingAt ? el('div', { class: 'sv-ligne' }, el('span', {}, 'Essayage'), el('b', {}, date(s.fittingAt))) : null,
      s.prix ? el('div', { class: 'sv-ligne' }, el('span', {}, 'Déjà réglé'), el('b', {}, argent(s.paye, s.devise))) : null,
      s.prix ? el('div', { class: 'sv-ligne sv-reste' }, el('span', {}, 'Reste à payer'), el('b', {}, s.reste > 0 ? argent(s.reste, s.devise) : 'Rien, merci !')) : null,
      wa ? el('a', { class: 'sv-wa', href: wa, target: '_blank', rel: 'noopener' }, 'Écrire à l’atelier sur WhatsApp') : null),
    el('div', { class: 'sv-pied' }, s.maj_le ? `Mis à jour le ${new Date(s.maj_le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} · ` : '', 'Suivi par AMARA'),
  );
}

async function charger() {
  const jeton = decodeURIComponent(location.hash.replace(/^#\/?/, '')).trim();
  if (!/^[A-Za-z0-9]{20,64}$/.test(jeton)) { vide('Lien de suivi incomplet. Demandez un nouveau lien à votre atelier.'); return; }
  if (!window.supabase) { vide('Impossible de charger le suivi. Vérifiez votre connexion puis rechargez la page.'); return; }
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_CLE, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  try {
    const { data, error } = await client.rpc('lire_suivi', { p_jeton: jeton });
    if (error) throw error;
    if (!data) { vide('Ce suivi n’existe pas ou n’est plus disponible. Demandez un nouveau lien à votre atelier.'); return; }
    afficher(data);
  } catch {
    vide('Impossible de charger le suivi. Vérifiez votre connexion puis rechargez la page.');
  }
}
window.addEventListener('hashchange', charger);
charger();
