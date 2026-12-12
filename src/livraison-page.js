// =====================================================================
// AMARA — Page Livraison, ouverte en scannant l'étiquette de l'habit
// Le code est dans l'adresse après « # » : il n'est jamais envoyé aux
// serveurs web, seulement à la base qui renvoie cette seule commande.
// =====================================================================
import { SUPABASE_URL, SUPABASE_CLE } from './config.js';

const racine = document.getElementById('livraison');
const el = (tag, attrs = {}, ...enfants) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'onclick') n.addEventListener('click', v);
    else n.setAttribute(k, v);
  }
  for (const e of enfants.flat()) if (e != null && e !== false) n.append(e);
  return n;
};
const argent = (n, devise) => `${new Intl.NumberFormat('fr-FR').format(n || 0)} ${devise || 'FCFA'}`;
const quand = d => new Date(d).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
const vide = texte => racine.replaceChildren(el('div', { class: 'sv-vide' }, texte));
const chiffres = t => String(t || '').replace(/\D/g, '');
const intl = t => { const d = chiffres(t); return d.length === 8 ? '226' + d : d; };

let client = null;
let jeton = '';

function livree(s) {
  racine.replaceChildren(
    el('h1', { class: 'sv-atelier' }, s.atelier || 'Atelier'),
    el('section', { class: 'sv-carte lv-ok' },
      el('b', {}, '✓ Commande livrée'),
      el('div', {}, `${s.ref || ''}${s.article ? ` · ${s.article}` : ''}`),
      s.livre_le ? el('div', { class: 'sv-sous' }, `Livrée le ${quand(s.livre_le)}`) : null),
    el('div', { class: 'sv-pied' }, 'Livraison par AMARA'));
}

function afficher(s) {
  document.title = `Livraison ${s.ref || ''} · ${s.atelier || ''}`;
  if (s.livre_le) { livree(s); return; }
  const telAtelier = intl(s.telephoneAtelier);
  if (!s.pret) {
    racine.replaceChildren(
      el('h1', { class: 'sv-atelier' }, s.atelier || 'Atelier'),
      el('section', { class: 'sv-carte' },
        el('div', { class: 'sv-ref' }, `Commande ${s.ref || ''}`),
        el('div', { class: 'sv-article' }, s.article || ''),
        el('div', {}, 'Cette commande n’est pas encore prête à livrer. Demandez à l’atelier.'),
        telAtelier ? el('a', { class: 'lv-btn', href: `tel:+${telAtelier}`, style: 'margin-top:14px' }, 'Appeler l’atelier') : null),
      el('div', { class: 'sv-pied' }, 'Livraison par AMARA'));
    return;
  }
  const tel = intl(s.telephone);
  const bouton = el('button', { class: 'lv-livre', type: 'button' }, 'Livré : le client a reçu l’habit');
  const info = el('div', { class: 'sv-sous', style: 'text-align:center;margin-top:8px' });
  const champ = (label, attrs) => {
    const input = el('input', { class: 'lv-input', autocomplete: 'off', ...attrs });
    return { input, bloc: el('label', { class: 'lv-champ' }, el('small', {}, label), input) };
  };
  const telLivreur = s.telRequis ? champ('Votre numéro de téléphone (livreur)', { type: 'tel', inputmode: 'tel', placeholder: '70 11 22 33', 'aria-label': 'Votre numéro de téléphone' }) : null;
  const codeClient = s.codeRequis ? champ('Code donné par le client', { type: 'text', inputmode: 'numeric', maxlength: '6', placeholder: '4 chiffres', 'aria-label': 'Code donné par le client' }) : null;
  const MESSAGES = {
    pas_prete: 'L’atelier n’a pas encore marqué cette commande comme prête.',
    code_requis: 'Tapez le code donné par le client.',
    bloque: 'Trop de codes faux : la livraison est bloquée. Appelez l’atelier pour un nouveau code.',
  };
  bouton.addEventListener('click', async () => {
    const code = codeClient ? codeClient.input.value.trim() : '';
    const numero = telLivreur ? telLivreur.input.value.trim() : '';
    if (telLivreur && chiffres(numero).length < 8) { info.textContent = 'Tapez votre numéro de téléphone.'; telLivreur.input.focus(); return; }
    if (codeClient && !/^\d{4,6}$/.test(code)) { info.textContent = 'Tapez le code à 4 chiffres donné par le client.'; codeClient.input.focus(); return; }
    if (!window.confirm('Confirmer que le client a bien reçu sa commande ?')) return;
    bouton.disabled = true;
    info.textContent = 'Enregistrement…';
    try {
      let { data, error } = await client.rpc('confirmer_livraison', { p_jeton: jeton, p_code: code || null, p_tel: numero || null });
      // Base pas encore mise à jour : ancienne validation
      if (error && !s.codeRequis && !s.telRequis) ({ data, error } = await client.rpc('confirmer_livraison', { p_jeton: jeton }));
      if (error) throw error;
      if (!data || !data.ok) {
        const r = data && data.raison;
        if (r === 'code_faux' || r === 'tel_faux') {
          const reste = Number(data.reste) || 0;
          info.textContent = `${r === 'tel_faux' ? 'Ce numéro n’est pas celui du livreur choisi.' : 'Code faux.'} ${reste > 0 ? `Il reste ${reste} essai${reste > 1 ? 's' : ''}.` : MESSAGES.bloque}`;
        } else {
          info.textContent = MESSAGES[r] || 'Impossible d’enregistrer. Rechargez la page puis réessayez.';
        }
        bouton.disabled = r === 'bloque' || (data && data.reste === 0);
        return;
      }
      livree({ atelier: s.atelier, ref: s.ref, article: s.article, livre_le: data.livre_le });
    } catch {
      info.textContent = 'Pas de connexion. Vérifiez internet puis réessayez.';
      bouton.disabled = false;
    }
  });
  racine.replaceChildren(
    el('h1', { class: 'sv-atelier' }, s.atelier || 'Atelier'),
    el('div', { class: 'sv-sous' }, 'Livraison à faire'),
    el('section', { class: 'sv-carte' },
      el('span', { class: 'lv-tag' }, 'À LIVRER'),
      el('div', { class: 'lv-client' }, s.client || 'Client'),
      s.entreprise ? el('div', { class: 'sv-sous' }, s.entreprise) : null,
      el('div', { class: 'sv-ref', style: 'margin-top:6px' }, `Commande ${s.ref || ''}${s.article ? ` · ${s.article}` : ''}`),
      tel ? el('div', { class: 'lv-actions' },
        el('a', { class: 'lv-btn', href: `tel:+${tel}` }, 'Appeler'),
        el('a', { class: 'lv-btn lv-wa', href: `https://wa.me/${tel}?text=${encodeURIComponent(`Bonjour, je suis le livreur de ${s.atelier || 'l’atelier'}. J’arrive avec votre commande ${s.ref || ''}.`)}`, target: '_blank', rel: 'noopener' }, 'WhatsApp')) : null,
      el('div', { class: 'lv-bloc' }, el('small', {}, 'Téléphone'), s.telephone || '—'),
      el('div', { class: 'lv-bloc' }, el('small', {}, 'Adresse / repère'),
        [s.adresse, s.ville].filter(Boolean).join(' · ') || 'Pas d’adresse : appelez le client.'),
      el('div', { class: 'lv-bloc sv-reste' }, el('small', {}, 'Reste à payer'),
        el('b', {}, s.reste > 0 ? `${argent(s.reste, s.devise)} à encaisser` : 'Rien, tout est payé')),
      s.livreur ? el('div', { class: 'lv-bloc' }, el('small', {}, 'Livreur choisi'), s.livreur) : null,
      (telLivreur || codeClient) ? el('div', { class: 'lv-bloc' }, el('small', {}, 'Pour valider'),
        'Demandez au client son code de livraison quand il a l’habit en main.') : null,
      telLivreur ? telLivreur.bloc : null,
      codeClient ? codeClient.bloc : null,
      bouton, info,
      telAtelier ? el('a', { class: 'lv-btn', href: `tel:+${telAtelier}`, style: 'margin-top:12px' }, 'Un problème ? Appeler l’atelier') : null),
    el('div', { class: 'sv-pied' }, 'Livraison par AMARA · ne partagez pas cette page'));
}

async function charger() {
  jeton = decodeURIComponent(location.hash.replace(/^#\/?/, '')).trim();
  if (!/^[A-Za-z0-9]{20,64}$/.test(jeton)) { vide('Code incomplet. Scannez à nouveau l’étiquette de l’habit.'); return; }
  if (!window.supabase) { vide('Impossible de charger la livraison. Vérifiez votre connexion puis rechargez la page.'); return; }
  client = client || window.supabase.createClient(SUPABASE_URL, SUPABASE_CLE, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  try {
    const { data, error } = await client.rpc('lire_livraison', { p_jeton: jeton });
    if (error) throw error;
    if (!data) { vide('Cette étiquette n’est plus valable : la commande est déjà livrée ou a été retirée. Appelez l’atelier.'); return; }
    afficher(data);
  } catch {
    vide('Impossible de charger la livraison. Vérifiez votre connexion puis rechargez la page.');
  }
}
window.addEventListener('hashchange', charger);
charger();
