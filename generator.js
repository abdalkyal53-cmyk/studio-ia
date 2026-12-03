/* Générateur de page côté navigateur (STUDIO IA) */
(function(){
function palette(seed) {
  const sets = [
    ['#0F172A', '#6366F1', '#F8FAFC', '#E2E8F0'],
    ['#111827', '#10B981', '#F9FAFB', '#E5E7EB'],
    ['#1C1917', '#F59E0B', '#FFFBEB', '#E7E5E4'],
    ['#0B1020', '#22D3EE', '#F0FDFF', '#DBEAFE'],
    ['#2A0A18', '#F43F5E', '#FFF1F5', '#FBCFE8']
  ];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return sets[h % sets.length];
}

function buildHtml(name, prompt) {
  const p = prompt.toLowerCase();
  const isShop = /boutique|shop|vente|produit|commerce|cosm|vêtement|bijou/.test(p);
  const isResto = /restaurant|café|menu|cuisine|pizz|traiteur/.test(p);
  const isPortfolio = /portfolio|photographe|artiste|designer|freelance|galerie/.test(p);
  const isSport = /sport|fitness|gym|coach|entraîn/.test(p);
  const [ink, accent, light, line] = palette(name + prompt);
  const clean = prompt.replace(/[<>]/g, '');
  const kind = isShop ? 'Boutique en ligne' : isResto ? 'Restaurant' : isPortfolio ? 'Portfolio' : isSport ? 'Coaching' : 'Service';
  const cards = isShop ? [['Sélection', 'Nos produits phares, choisis avec soin.'], ['Livraison', 'Expédition rapide et suivi de commande.'], ['Paiement', 'Paiement sécurisé par carte.']]
    : isResto ? [['Entrées', 'Produits frais de saison.'], ['Plats', 'Recettes maison préparées chaque jour.'], ['Desserts', 'Douceurs faites sur place.']]
    : isPortfolio ? [['Projets', 'Une sélection de réalisations récentes.'], ['Approche', 'Un travail sur mesure, du concept au rendu.'], ['Contact', 'Discutons de votre projet.']]
    : isSport ? [['Programmes', 'Plans adaptés à votre niveau.'], ['Suivi', 'Progression mesurée chaque semaine.'], ['Coaching', 'Accompagnement personnalisé.']]
    : [['Ce que nous faisons', 'Une offre claire, sans surprise.'], ['Pour qui', 'Particuliers et professionnels.'], ['Pourquoi nous', 'Un interlocuteur unique, réactif.']];
  return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + name + '</title><style>' +
    ':root{--ink:' + ink + ';--accent:' + accent + ';--light:' + light + ';--line:' + line + '}' +
    '*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,-apple-system,sans-serif;background:var(--light);color:var(--ink)}' +
    '.nav{display:flex;justify-content:space-between;align-items:center;padding:18px 24px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--light)}' +
    '.nav b{font-size:18px}.nav nav{display:flex;gap:16px}.nav a{color:var(--ink);text-decoration:none;font-size:14px;opacity:.8}' +
    '.hero{padding:90px 24px 70px;text-align:center;max-width:820px;margin:0 auto}' +
    '.tag{display:inline-block;padding:6px 12px;border-radius:999px;background:var(--accent);color:#fff;font-size:12px;letter-spacing:.08em;text-transform:uppercase}' +
    '.hero h1{font-size:clamp(38px,7vw,64px);line-height:1.03;margin:18px 0 14px;letter-spacing:-.03em}' +
    '.hero p{font-size:18px;line-height:1.6;opacity:.75}' +
    '.cta{display:inline-block;margin-top:22px;padding:14px 24px;border-radius:12px;background:var(--ink);color:var(--light);text-decoration:none;font-weight:600}' +
    '.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;padding:0 24px 70px;max-width:1040px;margin:0 auto}' +
    '.grid article{border:1px solid var(--line);border-radius:16px;padding:22px;background:#fff}' +
    '.grid h3{margin:0 0 8px;font-size:18px}.grid p{margin:0;opacity:.7;line-height:1.55;font-size:14.5px}' +
    '.band{background:var(--ink);color:var(--light);padding:70px 24px;text-align:center}.band h2{margin:0 0 12px;font-size:32px}.band p{max-width:720px;margin:0 auto;opacity:.75;line-height:1.7}' +
    '.contact{max-width:560px;margin:0 auto;padding:70px 24px}.contact h2{font-size:30px;margin:0 0 18px}' +
    '.contact input,.contact textarea{width:100%;padding:13px;border:1px solid var(--line);border-radius:10px;margin-bottom:10px;font:inherit;background:#fff}' +
    '.contact textarea{min-height:110px}.contact button{width:100%;padding:14px;border:0;border-radius:10px;background:var(--accent);color:#fff;font-weight:600;font-size:15px}' +
    '.ok{color:var(--accent);font-weight:600}' +
    'footer{display:flex;justify-content:space-between;padding:22px 24px;border-top:1px solid var(--line);font-size:12.5px;opacity:.6}' +
    '@media(max-width:760px){.grid{grid-template-columns:1fr}.nav nav{display:none}}' +
    '</style></head><body>' +
    '<header class="nav"><b>' + name + '</b><nav><a href="#offre">Offre</a><a href="#plus">Détails</a><a href="#contact">Contact</a></nav></header>' +
    '<section class="hero"><span class="tag">' + kind + '</span><h1>' + name + '</h1><p>' + clean + '</p><a class="cta" href="#contact">' + (isShop ? 'Découvrir la boutique' : isResto ? 'Voir le menu' : isPortfolio ? 'Voir les projets' : 'Nous contacter') + '</a></section>' +
    '<section id="offre" class="grid">' + cards.map(c => '<article><h3>' + c[0] + '</h3><p>' + c[1] + '</p></article>').join('') + '</section>' +
    '<section id="plus" class="band"><h2>À propos</h2><p>' + clean + '</p></section>' +
    '<section id="contact" class="contact"><h2>Contact</h2><form onsubmit="event.preventDefault();this.querySelector(&quot;.ok&quot;).hidden=false;"><input placeholder="Votre nom" required><input type="email" placeholder="Votre e-mail" required><textarea placeholder="Votre message" required></textarea><button>Envoyer</button><p class="ok" hidden>Merci, message enregistré.</p></form></section>' +
    '<footer><span>' + name + '</span><span>Application générée avec STUDIO IA</span></footer>' +
    '</body></html>';
}
window.buildStudioHtml = buildHtml;
})();
