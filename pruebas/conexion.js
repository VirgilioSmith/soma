/* Pruebas de la conexión con Vive, con una base simulada y datos inventados.  Uso:  node pruebas/conexion.js */
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),K='vive-bienestar-v2',HOST='https://sghlpmhiihmnaulibcja.supabase.co';
const server=http.createServer((q,r)=>{const f=q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0];fs.readFile(path.join(ROOT,f),(e,d)=>{r.writeHead(e?404:200,{'content-type':{'.html':'text/html','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});
let passed=0;const failed=[],check=(n,ok,d='')=>{ok?passed++:failed.push(n);console.log((ok?'  ok  ':'FALLA ')+n+(ok||d===''?'':' → '+JSON.stringify(d)))};
/* Base simulada: cuentas, llaves de un solo uso y campos devueltos en otro orden, como hace la real. */
const db={rows:new Map(),access:new Map(),refresh:new Map(),users:{'ana@x.do':['uno','clave1'],'leo@x.do':['dos','clave2']},n:0,down:false,posts:0,reject:null};
const flip=v=>Array.isArray(v)?v.map(flip):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort((a,b)=>a.length-b.length||(a<b?-1:1)).map(k=>[k,flip(v[k])])):v;
const grant=(uid,email)=>{const a='a'+ ++db.n,r='r'+db.n;db.access.set(a,uid);db.refresh.set(r,[uid,email]);return {access_token:a,refresh_token:r,expires_in:3600,user:{id:uid,email}}};
async function api(route){const q=route.request(),u=new URL(q.url()),h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
 if(q.method()==='OPTIONS')return route.fulfill({status:204,headers:h});if(db.down)return route.abort();
 const send=(status,body)=>route.fulfill({status,headers:h,contentType:'application/json',body:body===undefined?'':JSON.stringify(body)}),b=q.postData()?JSON.parse(q.postData()):null;
 if(u.pathname==='/auth/v1/token'){if(u.searchParams.get('grant_type')==='password'){const x=db.users[b.email];return x&&x[1]===b.password?send(200,grant(x[0],b.email)):send(400,{error_code:'invalid_credentials'})}
  const x=db.refresh.get(b.refresh_token);db.refresh.delete(b.refresh_token);return x?send(200,grant(...x)):send(400,{error_code:'refresh_token_not_found'})}
 if(u.pathname==='/auth/v1/logout')return send(204);
 const uid=db.access.get((q.headers().authorization||'').slice(7));if(!uid)return send(401,{code:'PGRST301'});
 if(q.method()==='POST'){db.posts++;if(db.reject&&b.some(r=>r.id===db.reject))return send(400,{code:'23514'});for(const r of b){if(r.user_id!==uid)return send(403,{code:'42501'});db.rows.set(uid+'/'+r.tipo+'/'+r.id,{tipo:r.tipo,id:r.id,datos:flip(r.datos),borrado:r.borrado})}return send(201)}
 const all=[...db.rows].filter(([k])=>k.startsWith(uid+'/')).map(x=>x[1]).sort((a,b)=>(a.tipo+a.id<b.tipo+b.id?-1:1)),o=+u.searchParams.get('offset');return send(200,all.slice(o,o+Number(u.searchParams.get('limit'))))}
const of=(uid,t)=>[...db.rows].filter(([k])=>k.startsWith(uid+'/'+t+'/')).map(x=>x[1]);
(async()=>{await new Promise(r=>server.listen(0,r));const URL_=`http://localhost:${server.address().port}/`,browser=await chromium.launch(),errors=[];
 const open=async(seed,device='iPhone 13')=>{const c=await browser.newContext({...(devices[device]||{viewport:{width:1550,height:900}}),serviceWorkers:'block'});await c.route(HOST+'/**',api);
  if(seed)await c.addInitScript(s=>{if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');for(const k in s)localStorage.setItem(k,s[k])}},seed);
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Content Security/.test(m.text()))errors.push(m.text())});p.on('dialog',d=>p.no?d.dismiss():d.accept());await p.goto(URL_);await p.waitForTimeout(400);return p};
 const login=async(p,email='ana@x.do',pass='clave1')=>{await p.click('#profileBtn');await p.click('[data-cloud]');await p.fill('#modalForm [name=email]',email);await p.fill('#modalForm [name=password]',pass);await p.click('#modalForm [type=submit]');await p.waitForTimeout(700)};
 const sync=async p=>{await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(500)};
 const ev=(p,f,a)=>p.evaluate(f,a),kg=p=>ev(p,()=>weightList().map(w=>w.kg));
 const empty={categories:[],movements:[],events:[],goals:[],checkups:[],tech:0,saving:0},W=(id,date,kg)=>({id,date,kg});

 // Sin conectar, nada sale
 let calls=0;const tel=await open({[K]:JSON.stringify({...empty,weightUnit:'lb',weights:[W(11,'2026-10-05',82),W(12,'2026-11-05',81)],checkups:[{id:21,zone:'eyes',name:'Vista mía',date:'2026-11-03',amount:900}]}),'soma-nacimiento':'1990-05-05'});
 tel.on('request',r=>{if(r.url().startsWith(HOST))calls++});await ev(tel,()=>persist());await tel.waitForTimeout(1000);check('Sin conectar no sale ningún dato',calls===0&&db.rows.size===0);
 check('Avisa que se guarda solo aquí',(await tel.textContent('#savedWhere')).includes('solo en este dispositivo'));
 await login(tel,'ana@x.do','mala');check('Contraseña equivocada: lo dice claro y no conecta',(await tel.textContent('.cloud-error')).includes('no coinciden')&&!await ev(tel,()=>localStorage.getItem('soma-nube')));
 await tel.fill('#modalForm [name=password]','clave1');await tel.click('#modalForm [type=submit]');await tel.waitForTimeout(700);
 check('Conecta y sube lo del teléfono',of('uno','weights').length===2&&of('uno','checkups').length===1&&of('uno','ajustes').some(r=>r.id==='nacimiento'));
 check('La contraseña no se guarda',!await ev(tel,()=>JSON.stringify(localStorage).includes('clave1')));
 let n=db.posts;await sync(tel);check('Sin cambios no vuelve a escribir',db.posts===n,db.posts-n);

 // Computadora con lo suyo y los ejemplos
 const pc=await open(null,'pc');const ex=await ev(pc,()=>[state.movements.length,state.events.length,state.goals.length,state.checkups.length]);
 await ev(pc,()=>{state.weights=[{id:31,date:'2026-12-05',kg:80}];state.goals.push({id:41,title:'Meta mía'});persist()});await login(pc);
 check('La PC recibe lo del teléfono y conserva lo suyo',JSON.stringify(await kg(pc))==='[82,81,80]'&&await ev(pc,()=>state.checkups.some(c=>c.id===21)&&state.goals.some(g=>g.id===41)));
 check('Llegan la fecha de nacimiento y la unidad',await ev(pc,()=>localStorage.getItem('soma-nacimiento')==='1990-05-05'&&state.weightUnit==='lb'));
 check('Los ejemplos se quedan en la PC y no suben',(await ev(pc,()=>[state.movements.length,state.events.length,state.goals.length,state.checkups.length])).join()===[ex[0],ex[1],ex[2]+1,ex[3]+1].join()&&!of('uno','movements').length&&!of('uno','events').length&&of('uno','goals').length===1,ex);
 check('Antes de unir guarda una copia de lo que había',await ev(pc,()=>JSON.parse(JSON.parse(localStorage.getItem('soma-antes-de-conectar')).salud).goals.some(g=>g.id===41)));
 await pc.reload();await pc.waitForTimeout(1200);/* la meta mínima de arriba se completa una vez */n=db.posts;await pc.reload();await pc.waitForTimeout(1200);await sync(pc);check('Reabrir no vuelve a subir lo mismo',db.posts===n,db.posts-n);
 await sync(tel);check('El teléfono recibe lo de la PC',JSON.stringify(await kg(tel))==='[82,81,80]');

 // Cambios, borrados y sin conexión
 await ev(tel,()=>{state.weights=state.weights.filter(w=>w.id!==11);persist()});await tel.waitForTimeout(1400);await sync(pc);check('Borrar en uno borra en el otro',JSON.stringify(await kg(pc))==='[81,80]');
 check('En la base queda marcado, no perdido',of('uno','weights').find(r=>r.id==='11')?.borrado===true);
 db.down=true;await ev(tel,()=>{state.weights.push({id:13,date:'2026-12-20',kg:79});persist()});await tel.waitForTimeout(1400);check('Sin conexión se guarda en el teléfono',(await kg(tel)).includes(79)&&!of('uno','weights').some(r=>r.id==='13'));
 await tel.reload();await tel.waitForTimeout(800);await tel.click('#profileBtn');check('Y el perfil lo explica',(await tel.textContent('[data-cloud] small')).includes('Sin conexión'));await ev(tel,()=>closeDialog());
 db.down=false;await sync(tel);await sync(pc);check('Al volver la señal llega solo',(await kg(pc)).includes(79));
 await ev(tel,()=>{state.weights.find(w=>w.id===12).kg=70});await ev(pc,()=>{state.weights=state.weights.filter(w=>w.id!==12);persist()});await pc.waitForTimeout(1400);await ev(tel,()=>persist());await tel.waitForTimeout(1500);await sync(pc);
 check('Uno edita y otro borra: gana la edición',(await kg(pc)).includes(70)&&(await kg(tel)).includes(70));
 await ev(tel,()=>registerCheck('eyes'));await ev(pc,()=>{state.weights.find(w=>w.id===12).kg=71;persist()});await pc.waitForTimeout(1400);await sync(tel);
 check('Con un formulario abierto no lo cierra',await ev(tel,()=>!document.getElementById('modal').hidden));await ev(tel,()=>closeDialog());await tel.waitForTimeout(3800);check('Y al cerrarlo recibe el cambio',(await kg(tel)).includes(71));

 // Sesión
 db.access.clear();await sync(tel);check('Pase vencido: se renueva solo',await ev(tel,()=>!JSON.parse(localStorage.getItem('soma-nube')).expired)&&db.access.size===1);
 db.access.clear();db.refresh.clear();await ev(tel,()=>{state.weights.push({id:14,date:'2026-12-24',kg:78});persist()});await tel.waitForTimeout(1500);await tel.click('#profileBtn');
 check('Sesión terminada: pide entrar y no pierde nada',(await tel.textContent('[data-cloud] small')).includes('volver a entrar')&&(await kg(tel)).includes(78));
 await ev(tel,()=>closeDialog());await login(tel);check('Al entrar sube lo pendiente',of('uno','weights').some(r=>r.id==='14'));
 await login(pc).catch(()=>{});

 // Datos dañados o borrados: la cuenta los devuelve, nunca se vacía
 const alive=()=>[...db.rows.values()].filter(r=>!r.borrado).length,before=alive();
 await ev(tel,()=>localStorage.setItem('vive-bienestar-v2','{"movements":[{'));await tel.reload();await tel.waitForTimeout(1400);
 check('Datos dañados: se recuperan de la cuenta',(await kg(tel)).length===4&&alive()===before,[await kg(tel),alive(),before]);
 await ev(tel,()=>localStorage.removeItem('vive-bienestar-v2'));await tel.reload();await tel.waitForTimeout(1400);check('Datos borrados del navegador: vuelven',(await kg(tel)).length===4&&alive()===before,[alive(),before]);

 // Un registro rechazado no frena a los demás
 db.reject='91';await ev(tel,()=>{state.weights.push({id:91,date:'2026-12-25',kg:77},{id:92,date:'2026-12-26',kg:76});persist()});await tel.waitForTimeout(1600);
 check('Un registro rechazado no frena a los demás',of('uno','weights').some(r=>r.id==='92')&&!of('uno','weights').some(r=>r.id==='91'));db.reject=null;await sync(tel);check('Y se reintenta después',of('uno','weights').some(r=>r.id==='91'));
 await ev(tel,()=>{state.weights.push({id:93,date:'2026-12-27',kg:75,nota:'x😀'.slice(0,2)});persist()});await tel.waitForTimeout(1500);n=db.posts;await sync(tel);check('Un emoji cortado no se repite sin fin',db.posts===n);

 // Más de una página
 await ev(tel,()=>{for(let i=0;i<1200;i++)state.movements.push({id:5000+i,cat:'health',name:'M'+i,date:'2026-01-01',amount:1});persist()});await tel.waitForTimeout(3000);await ev(pc,()=>sessionStorage.setItem('s','1'));
 const nuevo=await open(null);await login(nuevo);await nuevo.waitForTimeout(1200);check('Trae más de mil registros',await ev(nuevo,()=>state.movements.filter(m=>m.id>=5000).length)===1200);

 // Otra cuenta y desconectar
 await ev(tel,()=>document.getElementById('modal').hidden||closeDialog());await tel.click('#profileBtn');await tel.click('[data-cloud]');await tel.click('[data-cloud-off]');await tel.waitForTimeout(400);
 check('Desconectar deja los datos en el teléfono',(await kg(tel)).length===7&&!await ev(tel,()=>localStorage.getItem('soma-nube')),await kg(tel));
 tel.no=true;await login(tel,'leo@x.do','clave2');check('Otra cuenta: pregunta antes, y si dices no, no mezcla',!of('dos','weights').length&&!await ev(tel,()=>localStorage.getItem('soma-nube')));
 check('Sin errores ni bloqueos',!errors.length,[...new Set(errors)]);
 console.log(`\n${passed} pasan, ${failed.length} fallan`);await browser.close();server.close();process.exit(failed.length?1:0)})().catch(e=>{console.error(e);process.exit(2)});
