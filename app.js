
const SUPA_URL = 'https://tfncbzasnjkmslfykzyj.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmbmNiemFzbmprbXNsZnlrenlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxOTY4NzcsImV4cCI6MjExMTc3Mjg3N30.SeILC-pwmxXtNqVRS31idmtp0Ed9ujfik17EIFer-Os';
const sb = window.supabase.createClient(SUPA_URL, SUPA_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

const el = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const eur = (c) => (c/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
const dateFr = (iso) => iso ? new Date(iso).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'}) : '—';

let session = null, profile = null, wallet = null, sub = null, plans = [], costs = {};

function toast(msg){ const t = el('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(()=>t.classList.remove('on'), 3200); }

async function loadContext(){
  session = (await sb.auth.getSession()).data.session;
  if (!session) { profile = wallet = sub = null; return; }
  const uid = session.user.id;
  const [p, w, s] = await Promise.all([
    sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
    sb.from('wallets').select('*').eq('user_id', uid).maybeSingle(),
    sb.from('subscriptions').select('*').eq('user_id', uid).maybeSingle()
  ]);
  profile = p.data || null;
  wallet = w.data || null;
  sub = s.data || null;
  if (!wallet) {
    try { await sb.rpc('ensure_account'); } catch (e) {}
    const again = await Promise.all([
      sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
      sb.from('wallets').select('*').eq('user_id', uid).maybeSingle()
    ]);
    profile = again[0].data || profile;
    wallet = again[1].data || wallet;
  }
}

function topbar(route){
  const bar = el('topbar');
  if (!bar) return;
  if (!session){ bar.hidden = true; return; }
  bar.hidden = false;
  const bal = wallet ? wallet.balance : 0;
  const email = (session.user && session.user.email) || 'A';
  const name = (profile && profile.full_name) || email;
  const initial = String(name).trim().charAt(0).toUpperCase() || 'A';
  bar.innerHTML =
    '<button class="ws" id="ws-btn"><span class="ws-ic">&#10022;</span><span>Mon espace</span><span class="ws-chev">&#8964;</span></button>'+
    '<div class="row"><span class="credit-pill"><b>'+bal+'</b></span><button class="avatar" id="op-sheet">'+esc(initial)+'</button></div>';
  el('op-sheet').onclick = function(){ openSheet('menu'); };
  el('ws-btn').onclick = function(){ openSheet('menu'); };
}

function landing(){
  const cards = plans.map(p => {
    const best = p.code === 'pro_year';
    const price = p.price_cents === 0 ? '0 €' : eur(p.price_cents);
    const per = p.code === 'free' ? '/ mois' : (p.interval === 'year' ? '/ an' : '/ mois');
    const feats = (p.features||[]).map(f=>'<li>'+esc(f)+'</li>').join('');
    const cta = p.code === 'free'
      ? '<a class="btn block" href="#/auth">Commencer gratuitement</a>'
      : '<button class="btn block '+(best?'gold':'primary')+'" data-buy="'+p.code+'">Choisir cette offre</button>';
    return '<div class="card plan '+(best?'best':'')+'">'+(best?'<span class="tag">Meilleur prix</span>':'')+
      '<div class="small">'+esc(p.name)+'</div><div class="price">'+price+' <small>'+per+'</small></div>'+
      '<ul>'+feats+'</ul><div style="flex:1"></div>'+cta+'</div>';
  }).join('');
  return '<section class="hero"><span class="badge">Créateur d\'applications IA</span>'+
    '<h1>Décrivez votre idée.<br><span>L\'application se construit.</span></h1>'+
    '<p>STUDIO IA transforme une phrase en application web complète : pages, design, contenu. Vous éditez, vous prévisualisez, vous publiez. Chaque action IA coûte des crédits affichés avant exécution.</p>'+
    '<div class="row" style="justify-content:center;margin-top:26px"><a class="btn primary" href="#/auth">Créer un compte</a><a class="btn ghost" href="#/pricing">Voir les tarifs</a></div></section>'+
    '<h2 style="text-align:center;margin-top:26px">Des offres claires</h2>'+
    '<div class="grid pricing">'+cards+'</div>'+
    '<p class="foot">Paiements sécurisés par Stripe. Crédits gérés côté serveur, jamais dans le navigateur.</p>';
}

function pricingPage(){
  return '<h2>Tarifs</h2><p class="muted">Les crédits sont distribués chaque mois. Les crédits non utilisés expirent au renouvellement.</p><div class="grid pricing">'+
    plans.map(p=>{
      const best=p.code==='pro_year';
      return '<div class="card plan '+(best?'best':'')+'">'+(best?'<span class="tag">Meilleur prix</span>':'')+
        '<div class="small">'+esc(p.name)+'</div><div class="price">'+(p.price_cents?eur(p.price_cents):'0 €')+' <small>'+(p.interval==='year'?'/ an':'/ mois')+'</small></div>'+
        '<ul>'+(p.features||[]).map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul><div style="flex:1"></div>'+
        (p.code==='free'?'<a class="btn block" href="#/auth">Commencer</a>':'<button class="btn block '+(best?'gold':'primary')+'" data-buy="'+p.code+'">Choisir cette offre</button>')+
        '</div>';
    }).join('')+'</div>';
}

function authPage(){
  return '<div class="auth-wrap"><div class="card">'+
    '<h2 style="margin-bottom:4px">STUDIO IA</h2><p class="small">100 crédits offerts à la création du compte.</p>'+
    '<div class="tabs" style="margin-top:16px"><button id="tab-in" class="on">Se connecter</button><button id="tab-up">Créer un compte</button></div>'+
    '<form id="auth-form">'+
      '<div id="name-wrap" hidden><label>Nom complet</label><input class="field" id="f-name" autocomplete="name" /></div>'+
      '<label>Adresse e-mail</label><input class="field" id="f-email" type="email" autocomplete="email" required />'+
      '<label>Mot de passe</label><input class="field" id="f-pass" type="password" autocomplete="current-password" required minlength="6" />'+
      '<p class="error" id="auth-err"></p>'+
      '<button class="btn primary block" id="auth-go" type="submit">Se connecter</button>'+
    '</form></div></div>';
}

function bindAuth(){
  let mode = 'in';
  const setMode = (m) => { mode = m; el('tab-in').classList.toggle('on', m==='in'); el('tab-up').classList.toggle('on', m==='up'); el('name-wrap').hidden = m!=='up'; el('auth-go').textContent = m==='up' ? 'Créer mon compte' : 'Se connecter'; el('f-pass').autocomplete = m==='up'?'new-password':'current-password'; };
  el('tab-in').onclick = ()=>setMode('in'); el('tab-up').onclick = ()=>setMode('up');
  el('auth-form').onsubmit = async (e) => {
    e.preventDefault();
    const email = el('f-email').value.trim(), pass = el('f-pass').value;
    const err = el('auth-err'); err.textContent = '';
    el('auth-go').disabled = true;
    try {
      if (mode === 'up') {
        const { error } = await sb.auth.signUp({ email, password: pass, options: { data: { full_name: el('f-name').value.trim() } } });
        if (error) throw error;
        const { error: e2 } = await sb.auth.signInWithPassword({ email, password: pass });
        if (e2) { err.textContent = 'Compte créé. Vérifiez votre e-mail pour confirmer, puis connectez-vous.'; return; }
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
      }
      await loadContext();
      const pending = sessionStorage.getItem('pending_plan');
      if (pending) { sessionStorage.removeItem('pending_plan'); await buy(pending); return; }
      location.hash = '#/app';
    } catch (ex) { err.textContent = ex.message || 'Connexion impossible.'; }
    finally { el('auth-go').disabled = false; }
  };
}

async function buy(planCode){
  if (!session) { sessionStorage.setItem('pending_plan', planCode); location.hash = '#/auth'; return; }
  try {
    const r = await fetch('/api/checkout', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer '+session.access_token }, body: JSON.stringify({ plan_code: planCode }) });
    const j = await r.json();
    if (!r.ok || !j.url) throw new Error(j.error || 'Paiement indisponible');
    location.href = j.url;
  } catch (e) { toast(e.message); }
}

function studioPage(){
  const bal = wallet ? wallet.balance : 0;
  const cost = costs.create_app ? costs.create_app.cost : 100;
  const first = ((profile && profile.full_name) || '').trim().split(' ')[0];
  return '<section class="home">'+
    '<div class="chip">Connectez tous vos outils <span>&#8594;</span></div>'+
    '<h1 class="hello">&#202;tes-vous pr&#234;t &#224; cr&#233;er'+(first ? ', '+esc(first) : '')+' ?</h1>'+
    '<div class="composer">'+
      '<textarea id="g-prompt" rows="2" placeholder="Cr&#233;e"></textarea>'+
      '<input class="field" id="g-name" placeholder="Nom du projet (optionnel)" hidden />'+
      '<div class="composer-bar">'+
        '<button class="icon-btn" id="c-plus" type="button">+</button>'+
        '<button class="mode" id="mode-btn" type="button">Build <span>&#8964;</span></button>'+
        '<span class="cost">'+cost+' cr&#233;dits</span>'+
        '<button class="icon-btn" id="c-mic" type="button">&#9673;</button>'+
        '<button class="send" id="g-go" type="button">&#8593;</button>'+
      '</div>'+
    '</div>'+
    '<div class="suggest">'+
      '<button type="button" data-prompt="Une boutique en ligne de cosm&#233;tiques naturels avec catalogue, panier et page contact">Boutique</button>'+
      '<button type="button" data-prompt="Un portfolio de photographe avec galerie et formulaire de contact">Portfolio</button>'+
      '<button type="button" data-prompt="Un site de r&#233;servation pour un restaurant avec menu et horaires">R&#233;servation</button>'+
    '</div>'+
    '<div id="g-result"></div>'+
    '<div id="chat-box" hidden><div id="chat-log" class="chat-log"></div>'+
      '<form id="chat-form" class="chat-form"><input class="field" id="chat-in" placeholder="Une question sur STUDIO IA" autocomplete="off" /><button class="btn primary" type="submit">Envoyer</button></form></div>'+
    '<div class="section-head" id="projects"><h3>Mes projets</h3><a class="small" href="#/billing">'+bal+' cr&#233;dits</a></div>'+
    '<div id="proj-list" class="proj-grid"></div>'+
  '</section>';
}

function bindHome(){
  const go = el('g-go'); if (go) go.onclick = generate;
  const plus = el('c-plus');
  if (plus) plus.onclick = function(){ const n = el('g-name'); n.hidden = !n.hidden; if (!n.hidden) n.focus(); };
  document.querySelectorAll('.suggest [data-prompt]').forEach(function(b){
    b.onclick = function(){ const t = el('g-prompt'); if (!t) return; t.value = b.dataset.prompt; t.focus(); };
  });
  const mode = el('mode-btn');
  if (mode) mode.onclick = function(){
    const chat = mode.textContent.indexOf('Chat') < 0;
    mode.innerHTML = (chat ? 'Chat' : 'Build') + ' <span>&#8964;</span>';
    el('chat-box').hidden = !chat;
    const c = document.querySelector('.composer'); if (c) c.style.display = chat ? 'none' : '';
  };
  const form = el('chat-form');
  if (form) form.onsubmit = function(e){
    e.preventDefault();
    const input = el('chat-in');
    const q = input.value.trim();
    if (!q) return;
    const log = el('chat-log');
    log.insertAdjacentHTML('beforeend', '<div class="bubble me">'+esc(q)+'</div>');
    input.value = '';
    const cost = costs.create_app ? costs.create_app.cost : 100;
    const bal = wallet ? wallet.balance : 0;
    const answer = /prix|tarif|abonnement/i.test(q)
      ? 'FREE : 100 cr&#233;dits offerts. PRO MENSUEL : 44 &#8364; par mois, 350 cr&#233;dits. PRO ANNUEL : 100 &#8364; par an, 350 cr&#233;dits chaque mois. Une g&#233;n&#233;ration co&#251;te '+cost+' cr&#233;dits.'
      : 'Votre solde est de '+bal+' cr&#233;dits. Une g&#233;n&#233;ration en co&#251;te '+cost+'.';
    setTimeout(function(){ log.insertAdjacentHTML('beforeend', '<div class="bubble bot">'+answer+'</div>'); }, 160);
  };
}

async function renderProjects(){
  const host = el('proj-list'); if (!host) return;
  const { data } = await sb.from('projects').select('id,name,kind,created_at').order('created_at',{ascending:false}).limit(20);
  if (!data || !data.length) {
    host.innerHTML = '<div class="empty">Aucun projet pour le moment. Décrivez votre première application ci-dessus.</div>';
    return;
  }
  host.innerHTML = data.map(p =>
    '<div class="proj"><div class="thumb"></div><h4>'+esc(p.name)+'</h4>'+
    '<span class="small">'+esc(p.kind)+' · '+dateFr(p.created_at)+'</span>'+
    '<button class="btn sm" data-open="'+p.id+'" style="margin-top:auto">Ouvrir</button></div>'
  ).join('');
}

async function generate(){
  const name = el('g-name').value.trim() || 'Mon application';
  const prompt = el('g-prompt').value.trim();
  if (prompt.length < 12) { toast('Décrivez votre application en une phrase.'); return; }
  const btn = el('g-go'); btn.disabled = true; btn.textContent = 'Génération…';
  try {
    const rpc = await sb.rpc('consume_credits', { p_action: 'create_app', p_units: 1 });
    if (rpc.error) throw new Error(/INSUFFICIENT/i.test(rpc.error.message || '') ? 'Crédits insuffisants. Choisissez une offre.' : 'Service momentanément indisponible. Réessayez dans un instant.');
    const row = Array.isArray(rpc.data) ? rpc.data[0] : rpc.data;
    const code = window.buildStudioHtml(name, prompt);
    const ins = await sb.from('projects').insert({ user_id: session.user.id, name: name, prompt: prompt, kind: 'landing', code: code }).select('id,name,code').single();
    if (ins.error) throw new Error('Enregistrement impossible : ' + ins.error.message);
    const j = { project: ins.data, cost: row ? row.cost : null, balance: row ? row.balance : null };
    await loadContext(); paint();
    const res = el('g-result');
    res.innerHTML = '<div class="card"><div class="spread"><h3>'+esc(j.project.name)+'</h3><span class="small">'+j.cost+' crédits · solde '+j.balance+'</span></div>'+
      '<iframe class="app-preview" id="prev" sandbox="allow-scripts allow-forms"></iframe>'+
      '<div class="row" style="margin-top:12px"><button class="btn" id="dl">Télécharger le code</button><button class="btn ghost" id="pub">Publier</button></div></div>';
    el('prev').srcdoc = j.project.code;
    el('dl').onclick = () => { const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([j.project.code],{type:'text/html'})); a.download=j.project.name.replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.html'; a.click(); };
    el('pub').onclick = async () => { await sb.from('projects').update({published:true}).eq('id', j.project.id); toast('Projet publié'); };
    toast('Application générée · '+j.cost+' crédits débités');
  } catch(e){ toast(e.message); }
  finally { btn.disabled=false; btn.textContent='\u2191'; }
}

async function billingPage(){
  const total = sub && sub.plan_code !== 'free' ? 350 : 100;
  const bal = wallet ? wallet.balance : 0;
  const planName = sub ? ((plans.find(p=>p.code===sub.plan_code)||{}).name || sub.plan_code) : 'FREE';
  const [{ data: pays }, { data: ledger }] = await Promise.all([
    sb.from('payments').select('*').order('created_at',{ascending:false}).limit(24),
    sb.from('credit_ledger').select('*').order('created_at',{ascending:false}).limit(40)
  ]);
  setTimeout(()=>{
    const portal = el('b-portal'); if (portal) portal.onclick = openPortal;
  },0);
  return '<h2>Mon abonnement</h2>'+
    '<div class="grid" style="grid-template-columns:1fr 1fr;margin-top:14px">'+
      '<div class="card"><div class="small">Offre actuelle</div><div class="credits-big" style="font-size:26px">'+esc(planName)+'</div>'+
        '<p class="small">Statut : '+esc(sub?sub.status:'inactive')+(sub&&sub.cancel_at_period_end?' · annulation programmée':'')+'</p>'+
        '<p class="small">Renouvellement : '+dateFr(sub&&sub.current_period_end)+'</p>'+
        '<div class="row" style="margin-top:12px"><button class="btn" id="b-portal">Gérer le paiement</button><a class="btn ghost" href="#/pricing">Changer d\'offre</a></div></div>'+
      '<div class="card"><div class="small">Crédits disponibles</div><div class="credits-big">'+bal+' / '+total+'</div>'+
        '<div class="bar"><i style="width:'+Math.min(100, Math.round(bal/Math.max(1,total)*100))+'%"></i></div>'+
        '<p class="small" style="margin-top:10px">Les crédits non utilisés expirent au renouvellement mensuel.</p></div>'+
    '</div>'+
    '<div class="card" style="margin-top:16px"><h3>Historique des paiements</h3>'+
      (!pays||!pays.length ? '<p class="small">Aucun paiement.</p>' :
      '<table><thead><tr><th>Date</th><th>Montant</th><th>Statut</th><th>Facture</th></tr></thead><tbody>'+
      pays.map(p=>'<tr><td>'+dateFr(p.created_at)+'</td><td>'+eur(p.amount_cents)+'</td><td><span class="pill '+(p.status==='paid'?'on':'')+'">'+esc(p.status)+'</span></td><td>'+(p.invoice_pdf?'<a href="'+esc(p.invoice_pdf)+'" target="_blank" rel="noopener">PDF</a>':'—')+'</td></tr>').join('')+
      '</tbody></table>')+'</div>'+
    '<div class="card" style="margin-top:16px"><h3>Historique des crédits</h3>'+
      (!ledger||!ledger.length ? '<p class="small">Aucun mouvement.</p>' :
      '<table><thead><tr><th>Date</th><th>Type</th><th>Variation</th><th>Solde</th></tr></thead><tbody>'+
      ledger.map(l=>'<tr><td>'+dateFr(l.created_at)+'</td><td>'+esc(l.kind)+'</td><td style="color:'+(l.delta>0?'var(--ok)':'var(--err)')+'">'+(l.delta>0?'+':'')+l.delta+'</td><td>'+l.balance_after+'</td></tr>').join('')+
      '</tbody></table>')+'</div>';
}

async function openPortal(){
  try {
    const r = await fetch('/api/portal', { method:'POST', headers:{ Authorization:'Bearer '+session.access_token } });
    const j = await r.json();
    if (j.url) location.href = j.url; else toast(j.error || 'Portail indisponible');
  } catch(e){ toast('Portail indisponible'); }
}

async function adminPage(){
  const [{ data: stats }, { data: costRows }, { data: users }] = await Promise.all([
    sb.rpc('admin_stats'),
    sb.from('credit_costs').select('*').order('action'),
    sb.from('profiles').select('id,email,role,created_at').order('created_at',{ascending:false}).limit(50)
  ]);
  const s = stats || {};
  setTimeout(()=>{
    document.querySelectorAll('[data-cost]').forEach(inp=>{
      inp.onchange = async () => {
        const { error } = await sb.rpc('admin_set_cost', { p_action: inp.dataset.cost, p_label: inp.dataset.label, p_cost: Number(inp.value) });
        if (error) toast(error.message); else { toast('Coût enregistré'); loadCosts(); }
      };
    });
    document.querySelectorAll('[data-adjust]').forEach(b=>{
      b.onclick = async () => {
        const uid = b.dataset.adjust;
        const amount = Number(prompt('Crédits à ajouter (négatif pour retirer) :','10'));
        if (!amount) return;
        const reason = prompt('Motif (enregistré au journal) :','Correction');
        if (!reason) return;
        const { error } = await sb.rpc('admin_adjust_credits', { p_user: uid, p_amount: amount, p_reason: reason });
        if (error) toast(error.message); else { toast('Crédits ajustés'); paint(); }
      };
    });
  },0);
  return '<h2>Administration</h2>'+
    '<div class="kpi" style="margin-top:14px">'+
      '<div class="card"><span class="small">Comptes</span><b>'+(s.users||0)+'</b></div>'+
      '<div class="card"><span class="small">Crédits distribués</span><b>'+(s.granted||0)+'</b></div>'+
      '<div class="card"><span class="small">Crédits consommés</span><b>'+(s.consumed||0)+'</b></div>'+
      '<div class="card"><span class="small">Revenus</span><b>'+eur(s.revenue_cents||0)+'</b></div>'+
    '</div>'+
    '<div class="card" style="margin-top:16px"><h3>Coûts des opérations IA</h3><table><thead><tr><th>Opération</th><th>Libellé</th><th>Coût</th></tr></thead><tbody>'+
      (costRows||[]).map(c=>'<tr><td>'+esc(c.action)+'</td><td>'+esc(c.label)+'</td><td><input class="field" style="margin:0;width:90px" type="number" min="1" value="'+c.cost+'" data-cost="'+esc(c.action)+'" data-label="'+esc(c.label)+'" /></td></tr>').join('')+
    '</tbody></table></div>'+
    '<div class="card" style="margin-top:16px"><h3>Comptes</h3><table><thead><tr><th>E-mail</th><th>Rôle</th><th>Créé le</th><th></th></tr></thead><tbody>'+
      (users||[]).map(u=>'<tr><td>'+esc(u.email)+'</td><td>'+esc(u.role)+'</td><td>'+dateFr(u.created_at)+'</td><td><button class="btn sm" data-adjust="'+u.id+'">Crédits</button></td></tr>').join('')+
    '</tbody></table></div>';
}

function tabbar(route){
  const t = el('tabbar');
  if (!t) return;
  if (!session){ t.hidden = true; return; }
  t.hidden = false;
  const home = '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.8V21h14V9.8"/></svg>';
  const grid = '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>';
  const chat = '<svg viewBox="0 0 24 24"><path d="M4 5.5h16v10H9l-5 4z"/></svg>';
  t.innerHTML =
    '<a href="#/app" class="tab '+(route==='app'?'on':'')+'">'+home+'</a>'+
    '<a href="#/app" data-scroll="projects" class="tab">'+grid+'</a>'+
    '<a href="#/chat" class="tab '+(route==='chat'?'on':'')+'">'+chat+'</a>';
}

function chatScreen(){
  return '<section class="chat-page">'+
    '<div class="chat-head"><h1>Discussions</h1><span class="small">&#9776;</span></div>'+
    '<div class="disc-empty"><p>Aucune conversation pour l&#39;instant</p>'+
      '<p class="small">Demandez ce que vous voulez &#224; STUDIO IA pour d&#233;marrer votre premi&#232;re conversation.</p></div>'+
    '<a class="btn primary block" href="#/app">Nouvelle discussion</a>'+
  '</section>';
}

function openSheet(page){
  const box = el('sheet');
  if (!box || !session) return;
  box.className = 'panel';
  box.hidden = false;
  renderPanel(page || 'menu');
}

function renderPanel(page){
  const box = el('sheet');
  const email = (session.user && session.user.email) || '';
  const name = (profile && profile.full_name) || email || 'Mon compte';
  const bal = wallet ? wallet.balance : 0;
  const planName = sub ? ((plans.find(function(p){ return p.code === sub.plan_code; }) || {}).name || sub.plan_code) : 'FREE';
  const initial = String(name).trim().charAt(0).toUpperCase();

  if (page === 'appearance'){
    box.innerHTML = '<div class="panel-inner">'+
      '<button class="back" id="p-back">&#8249; Apparence</button>'+
      '<h3 class="panel-title">Apparence</h3>'+
      '<p class="small">Th&#232;me</p>'+
      '<div class="theme-row"><button class="theme on" data-theme="systeme">Syst&#232;me</button><button class="theme" data-theme="clair">Clair</button><button class="theme" data-theme="sombre">Sombre</button></div>'+
      '<p class="small" style="margin-top:20px">Arri&#232;re-plan du tableau de bord</p>'+
      '<div class="swatches">'+
        '<button class="swatch on" data-bg="pink" style="background:linear-gradient(135deg,#1B1024,#EC4899)"></button>'+
        '<button class="swatch" data-bg="blue" style="background:linear-gradient(135deg,#0B1220,#3B82F6)"></button>'+
        '<button class="swatch" data-bg="multi" style="background:linear-gradient(135deg,#8B5CF6,#EC4899,#22D3EE)"></button>'+
      '</div></div>';
    el('p-back').onclick = function(){ renderPanel('menu'); };
    box.querySelectorAll('.theme').forEach(function(b){
      b.onclick = function(){
        box.querySelectorAll('.theme').forEach(function(x){ x.classList.remove('on'); });
        b.classList.add('on');
        document.documentElement.setAttribute('data-theme', b.dataset.theme);
      };
    });
    box.querySelectorAll('.swatch').forEach(function(b){
      b.onclick = function(){
        box.querySelectorAll('.swatch').forEach(function(x){ x.classList.remove('on'); });
        b.classList.add('on');
        const map = { pink: 'radial-gradient(120% 70% at 50% -10%, rgba(236,72,153,.45), transparent 62%), radial-gradient(90% 60% at 95% 0%, rgba(139,92,246,.35), transparent 58%), #0A0B0F',
          blue: 'radial-gradient(120% 70% at 50% -10%, rgba(59,130,246,.45), transparent 62%), #0A0B0F',
          multi: 'radial-gradient(120% 70% at 50% -10%, rgba(139,92,246,.5), transparent 62%), radial-gradient(90% 60% at 95% 0%, rgba(34,211,238,.35), transparent 58%), #0A0B0F' };
        document.body.style.background = map[b.dataset.bg];
        try { localStorage.setItem('studio_bg', b.dataset.bg); } catch (e) {}
      };
    });
    return;
  }

  if (page === 'notif'){
    box.innerHTML = '<div class="panel-inner">'+
      '<button class="back" id="p-back">&#8249; Notifications</button>'+
      '<h3 class="panel-title">Param&#232;tres de notification</h3>'+
      '<div class="toggle-row"><div><div>Action de l&#39;agent</div><div class="small">Soyez inform&#233; lorsque la g&#233;n&#233;ration est termin&#233;e</div></div><button class="switch on" data-t="a"><i></i></button></div>'+
      '<div class="toggle-row"><div><div>Conseils et actualit&#233;s</div><div class="small">Id&#233;es, rappels et nouveaut&#233;s produit</div></div><button class="switch" data-t="b"><i></i></button></div>'+
      '</div>';
    el('p-back').onclick = function(){ renderPanel('menu'); };
    box.querySelectorAll('.switch').forEach(function(s){ s.onclick = function(){ s.classList.toggle('on'); }; });
    return;
  }

  box.innerHTML = '<div class="panel-inner">'+
    '<div class="panel-head"><div class="avatar">'+esc(initial)+'</div>'+
      '<div><div style="font-weight:600">'+esc(name)+'</div><div class="small">'+esc(email)+'</div></div>'+
      '<button class="sheet-close" id="p-close">&#215;</button></div>'+
    '<button class="menu-row" data-go="#/billing"><span class="ic">&#9636;</span><span>Mon abonnement<small>'+esc(planName)+' &#183; '+bal+' cr&#233;dits</small></span><span class="chev">&#8250;</span></button>'+
    '<button class="menu-row" data-go="#/pricing"><span class="ic">&#43;</span><span>Acheter des cr&#233;dits</span><span class="chev">&#8250;</span></button>'+
    '<button class="menu-row" data-go="#/billing"><span class="ic">&#9881;</span><span>Param&#232;tres du compte</span><span class="chev">&#8250;</span></button>'+
    '<button class="menu-row" id="p-app"><span class="ic">&#9680;</span><span>Apparence</span><span class="chev">&#8250;</span></button>'+
    '<button class="menu-row" id="p-notif"><span class="ic">&#9684;</span><span>Param&#232;tres de notification</span><span class="chev">&#8250;</span></button>'+
    '<a class="menu-row" href="mailto:abdalkyal421@gmail.com"><span class="ic">?</span><span>Assistance</span><span class="chev">&#8250;</span></a>'+
    '<a class="menu-row" href="#/pricing"><span class="ic">&#9638;</span><span>Documentation</span><span class="chev">&#8250;</span></a>'+
    '<button class="menu-row" id="p-out"><span class="ic">&#9211;</span><span>Se d&#233;connecter</span></button>'+
    '</div>';

  el('p-close').onclick = closeSheet;
  el('p-app').onclick = function(){ renderPanel('appearance'); };
  el('p-notif').onclick = function(){ renderPanel('notif'); };
  box.querySelectorAll('[data-go]').forEach(function(b){ b.onclick = function(){ closeSheet(); location.hash = b.dataset.go; }; });
  el('p-out').onclick = async function(){ closeSheet(); await sb.auth.signOut(); session=null; profile=wallet=sub=null; location.hash='#/home'; paint(); };
  box.onclick = function(e){ if (e.target === box) closeSheet(); };
}

function closeSheet(){ const s = el('sheet'); if (!s) return; s.hidden = true; s.innerHTML = ''; }

function paint(){
  const hash = location.hash.replace('#/','') || 'home';
  const route = hash.split('?')[0];
  topbar(route);
  tabbar(route);
  const view = el('view');
  if (!session && route !== 'auth' && route !== 'home') { location.hash = '#/auth'; return; }
  if (route === 'home' || route === 'pricing') {
    view.innerHTML = route === 'pricing' ? pricingPage() : landing();
  } else if (route === 'auth') {
    if (session) { location.hash = '#/app'; return; }
    view.innerHTML = authPage(); bindAuth();
  } else if (route === 'chat') {
    view.innerHTML = chatScreen();
  } else if (route === 'app') {
    view.innerHTML = studioPage(); bindHome(); renderProjects();
  } else if (route === 'billing') {
    view.innerHTML = '<div class="small">Chargement…</div>';
    billingPage().then(html => { view.innerHTML = html; const p = el('b-portal'); if (p) p.onclick = openPortal; });
  } else if (route === 'admin') {
    view.innerHTML = '<div class="small">Chargement…</div>';
    adminPage().then(html => { view.innerHTML = html; });
  }
}

async function loadCosts(){
  const { data } = await sb.from('credit_costs').select('*');
  costs = {}; (data||[]).forEach(c => costs[c.action] = c);
  const { data: pl } = await sb.from('plans').select('*').order('price_cents');
  plans = pl || [];
}

document.addEventListener('click', (e) => {
  const sc = e.target.closest('[data-scroll]');
  if (sc) { e.preventDefault(); const t = el(sc.dataset.scroll); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const buyBtn = e.target.closest('[data-buy]');
  if (buyBtn) { buy(buyBtn.dataset.buy); return; }
  const openBtn = e.target.closest('[data-open]');
  if (openBtn) {
    sb.from('projects').select('*').eq('id', openBtn.dataset.open).maybeSingle().then(({data})=>{
      if (!data) return;
      el('g-result').innerHTML = '<div class="card"><h3>'+esc(data.name)+'</h3><iframe class="app-preview" sandbox="allow-scripts allow-forms" srcdoc="'+esc(data.code)+'"></iframe></div>';
    });
  }
});

window.addEventListener('hashchange', paint);

(async function boot(){
  try { const a = localStorage.getItem('studio_accent'); if (a) document.documentElement.style.setProperty('--accent', a); } catch (e) {}
  await loadCosts();
  await loadContext();
  if (session && (location.hash === '' || location.hash === '#/' )) location.hash = '#/app';
  paint();
  sb.auth.onAuthStateChange(async (evt) => { if (evt === 'SIGNED_OUT') { session=null; profile=wallet=sub=null; paint(); } });
})();
