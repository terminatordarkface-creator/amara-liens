// Réglages de la version en ligne (Supabase).
// L'adresse et la clé « publishable » ne sont pas secrètes : elles sont faites pour être
// dans l'application. La sécurité vient des règles de la base (RLS). Ne mettez JAMAIS ici
// la clé « secret » ou « service_role ».
export const SUPABASE_URL = 'https://hbejqmymzsignwtkbjeh.supabase.co';
export const SUPABASE_CLE = 'sb_publishable_DuHoYv3xHSZMguvbn5DvJQ_7E3OVarZ';

// index.html et enligne.html : la vraie application (en ligne) ; demo.html : la démonstration.
// Paiement en ligne de l'abonnement (LigdiCash : Orange Money, Moov Money).
// À passer à true quand les clés LigdiCash sont collées dans Supabase et la fonction déployée.
export const PAIEMENT_EN_LIGNE = false;

export const EN_LIGNE = typeof window !== 'undefined' && window.AMARA_EN_LIGNE === true;
