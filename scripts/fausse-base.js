// Essayer l'appli dans un navigateur, au format téléphone, avec une FAUSSE base (personnes inventées, aucun réseau).
// 1. EXPO_PUBLIC_SUPABASE_URL=https://exemple.supabase.co EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_test npx expo export -p web
// 2. node scripts/fausse-base.js   (vérifie que les écrans s'ouvrent sans erreur)
// Dans un script : const { servir, ouvrir, journal } = require('./fausse-base'). Playwright n'est pas une dépendance du projet.
/* eslint-env node */
/* eslint-disable import/no-unresolved */
const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const D=path.join(__dirname,'../dist');
const servir=(port=8099)=>new Promise(ok=>{const srv=http.createServer((q,r)=>{let p=path.join(D,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(p)||fs.statSync(p).isDirectory())p=D+'/index.html';
 r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.ttf':'font/ttf','.png':'image/png'}[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(r)}).listen(port,()=>ok(srv))});
const uid='00000000-0000-4000-8000-000000000001',J=(n)=>new Date(Date.now()-n*864e5).toISOString();
const V={id:1,nom:'Montréal',region:'Quebec',pays:'CA'};
const F=[{id:'f1',nom:'Camille Exemple',insta:'camille.exemple',region:null,owner_id:'x',ville:V},{id:'f2',nom:'Sacha Fictif',insta:null,region:null,owner_id:null,ville:V},{id:'f3',nom:'Alex Démo',insta:'alex.demo',region:null,owner_id:uid,dans_le_top:false,ville:V}];
const av=(id,note,role,q,t,j,u,p,f='f1')=>({id,note,texte:t,created_at:J(j),visible_le:J(j),author_id:p==='moi'?uid:'a'+id,fiche_id:f,masque:false,auteur:{pseudo:p},role,relation:'coloc',qualites:q,nb_utiles:u,mon_utile:false,compte_recent:id==='3',reponse:id==='2'?{texte:'Merci, bonne chance dans ton nouvel appart !'}:null,fiche:F.find(x=>x.id===f)});
const A=[av('1',5,'coloc',['propre','paie_a_temps'],'Deux ans de coloc sans accroc. Le loyer toujours payé le 1er.',3,7,'marie_test'),av('2',4,'coloc',['fiable'],'Range bien la cuisine, un peu de bruit le vendredi.',12,2,'sam_test'),av('3',4.5,'vendeur',['conforme_annonce'],'Vélo conforme à l’annonce, remise à l’heure.',5,1,'lou_test')];
const mine=[av('9',4.5,'prestataire',['ponctuel'],'Déménagement rapide et soigné.',8,3,'moi','f2')];
const rpc=(n,b,vide)=>({chercher_villes:[V],a_la_une:vide?[]:[{id:'1',note:5,texte:A[0].texte,role:'coloc',relation:'coloc',qualites:['propre'],created_at:J(3),pseudo:'marie_test',fiche_id:'f1',nom:F[0].nom,insta:F[0].insta,ville:'Montréal'}],
 top_du_mois:vide||!['coloc','prestataire'].includes(b.p_role)?[]:F.map((f,i)=>({rang:i+1,fiche_id:f.id,nom:f.nom,insta:f.insta,ville:'Montréal',role:b.p_role,moyenne:4.8-i*.2,nb:9-i,score:4,qualites:['fiable'],meilleur_avis:null})),
 stats_par_role:vide?[]:[{role:'coloc',moyenne:4.5,nb:2},{role:'vendeur',moyenne:4.5,nb:1}],qualites_de:[{qualite:'propre',nb:1},{qualite:'fiable',nb:1}],repartition_de:[...Array(10)].map((_,i)=>({note:(i+1)/2,nb:i===9||i===7?1:0})),noter_v4:'f2',a_surveiller:[]}[n]??null);
const journal=[];
async function ouvrir(b,{connecte:co=false,vide=false,appareil='iPhone 13'}={}){const c=await b.newContext({...devices[appareil],defaultBrowserType:undefined,locale:'fr-CA'});
 if(co)await c.addInitScript(([uid])=>localStorage.setItem('sb-exemple-auth-token',JSON.stringify({access_token:'e30.e30.x',refresh_token:'r',token_type:'bearer',expires_in:99999,expires_at:Math.floor(Date.now()/1000)+99999,user:{id:uid,email:'demo@example.com'}})),[uid]);
 await c.route('https://exemple.supabase.co/**',r=>{const q=r.request(),u=new URL(q.url()),n=u.pathname.split('/').pop(),one=(q.headers().accept||'').includes('pgrst.object');let d;
  const h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'};
  if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:h});
  if(u.pathname.includes('/rpc/')){const body=q.postDataJSON()||{};if(n==='noter_v4')journal.push('noter_v4 '+JSON.stringify(body));d=rpc(n,body,vide)}
  else if(n==='profiles')d=[{id:uid,pseudo:'alex_demo',is_admin:true}];
  else if(n==='fiches'){const g=k=>u.searchParams.get(k);d=vide?[]:F;if(g('id')?.startsWith('eq.'))d=F.filter(f=>'eq.'+f.id===g('id'));if(g('owner_id')?.startsWith('eq.'))d=vide?[]:[F[2]];for(const k of['nom','insta'])if(g(k)?.startsWith('ilike.')){const m=g(k).slice(6).replace(/[%*\\]/g,'').toLowerCase();d=d.filter(f=>(f[k]||'').toLowerCase().includes(m))}}
  else if(n==='avis'){const a=u.searchParams;d=vide||a.get('role')==='is.null'?[]:a.get('author_id')?(a.get('fiche_id')?[]:mine):A.filter(x=>'eq.'+x.fiche_id===a.get('fiche_id'))}
  else if(n==='fiche_stats')d=[{fiche_id:'f1',moyenne:4.5,nb:3},{fiche_id:'f2',moyenne:4.5,nb:1}];
  else d=[];
  r.fulfill({status:200,headers:{...h,'content-range':`0-0/${d?.length??0}`},contentType:'application/json',body:JSON.stringify(one?(d[0]??null):d)})});
 const p=await c.newPage();p.on('pageerror',e=>journal.push('ERR '+p.url()+' '+e.message));p.on('console',m=>m.type()==='error'&&journal.push('console '+p.url()+' '+m.text().slice(0,200)));return p}

module.exports={servir,ouvrir,journal};
if(require.main===module)(async()=>{const srv=await servir(),b=await chromium.launch();
 for(const [nom,o] of [['sans compte, base vide',{vide:true}],['connecté',{connecte:true}]]){const p=await ouvrir(b,o);
  for(const u of ['/','/top','/chercher','/moi','/fiche/f1','/noter','/connexion','/admin','/charte']){await p.goto('http://localhost:8099'+u);await p.waitForTimeout(700);
   if(!(await p.locator('body').innerText()).trim())journal.push('VIDE '+nom+' '+u)}}
 await b.close();srv.close();console.log(journal.join('\n')||'Tous les écrans s\'ouvrent sans erreur.');process.exitCode=journal.length?1:0})();
