/* Pruebas de la conexión con Vive, con una base simulada y datos inventados.  Uso:  node pruebas/conexion.js */
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),K='vive-bienestar-v2',HOST='https://sghlpmhiihmnaulibcja.supabase.co';
const server=http.createServer((q,r)=>{const f=q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0];fs.readFile(path.join(ROOT,f),(e,d)=>{r.writeHead(e?404:200,{'content-type':{'.html':'text/html','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});
let passed=0;const failed=[],check=(n,ok,d='')=>{ok?passed++:failed.push(n);console.log((ok?'  ok  ':'FALLA ')+n+(ok||d===''?'':' → '+JSON.stringify(d)))};
/* Base simulada: cuentas, llaves de un solo uso y campos devueltos en otro orden, como hace la real. */
const db={rows:new Map(),files:new Map(),subidas:0,sinEspacio:false,access:new Map(),refresh:new Map(),users:{'ana@x.do':['uno','clave1'],'leo@x.do':['dos','clave2']},n:0,down:false,google:{listo:false,de:'',pesos:[],pedidos:[],cae:false},posts:0,reject:null};
const flip=v=>Array.isArray(v)?v.map(flip):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort((a,b)=>a.length-b.length||(a<b?-1:1)).map(k=>[k,flip(v[k])])):v;
const grant=(uid,email)=>{const a='a'+ ++db.n,r='r'+db.n;db.access.set(a,uid);db.refresh.set(r,[uid,email]);return {access_token:a,refresh_token:r,expires_in:3600,user:{id:uid,email}}};
async function api(route){const q=route.request(),u=new URL(q.url()),h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
 if(q.method()==='OPTIONS')return route.fulfill({status:204,headers:h});if(db.down)return route.abort();
 const send=(status,body)=>route.fulfill({status,headers:h,contentType:'application/json',body:body===undefined?'':JSON.stringify(body)}),b=(q.headers()['content-type']||'').includes('json')&&q.postData()?JSON.parse(q.postData()):null;
 if(u.pathname==='/auth/v1/token'){if(u.searchParams.get('grant_type')==='password'){const x=db.users[b.email];return x&&x[1]===b.password?send(200,grant(x[0],b.email)):send(400,{error_code:'invalid_credentials'})}
  const x=db.refresh.get(b.refresh_token);db.refresh.delete(b.refresh_token);return x?send(200,grant(...x)):send(400,{error_code:'refresh_token_not_found'})}
 if(u.pathname==='/auth/v1/logout')return send(204);
 const uid=db.access.get((q.headers().authorization||'').slice(7));if(!uid)return u.pathname.startsWith('/storage')?send(400,{statusCode:'403',message:'"exp" claim timestamp check failed'}):send(401,{code:'PGRST301'});
 if(u.pathname.startsWith('/storage/v1/object')){const p=u.pathname.slice(18).replace('/authenticated',''),m=p.match(/^\/soma-archivos\/([^/]+)\/([^/]+)$/);
  if(p==='/list/soma-archivos')return send(200,b.prefix===uid?[...db.files].filter(([k])=>k.startsWith(uid+'/')).map(([k,f])=>({name:k.split('/')[1],id:k,created_at:f.at})).slice(b.offset,b.offset+b.limit):[]);
  if(!m||m[1]!==uid)return send(400,{statusCode:'403',message:'new row violates row-level security policy'});const k=uid+'/'+m[2];
  if(q.method()==='POST'){if(db.sinEspacio)return send(400,{statusCode:'413'});if(db.files.has(k))return send(400,{statusCode:'409',error:'Duplicate'});db.subidas++;const body=q.postDataBuffer();db.files.set(k,{type:q.headers()['content-type'],body,at:new Date().toISOString()});return send(200,{Key:k})}
  const f=db.files.get(k);if(!f)return send(400,{statusCode:'404'});if(q.method()==='DELETE'){db.files.delete(k);return send(200,{})}return route.fulfill({status:200,headers:h,contentType:f.type,body:f.body})}
 if(u.pathname==='/functions/v1/google-peso'){const g=db.google;g.pedidos.push(b);if(g.cae)return send(502,{code:'google'});if(!g.listo)return send(200,{listo:false,conectado:false});
  if(b.accion==='conectar')return send(200,{url:URL_+'?state=e1&code=c1&scope=x'});if(b.accion==='terminar'){if(b.estado!=='e1'||b.codigo!=='c1')return send(400,{code:'estado_invalido'});g.de=uid;return send(200,{listo:true,conectado:true})}
  if(b.accion==='quitar'){g.de='';return send(200,{listo:true,conectado:false})}return send(200,g.de===uid?{listo:true,conectado:true,pesos:g.pesos.filter(x=>!db.rows.get(uid+'/weights/'+x.id)?.borrado)}:{listo:true,conectado:false})}
 if(q.method()==='POST'){db.posts++;if(db.reject&&b.some(r=>r.id===db.reject))return send(400,{code:'23514'});for(const r of b){if(r.user_id!==uid)return send(403,{code:'42501'});db.rows.set(uid+'/'+r.tipo+'/'+r.id,{tipo:r.tipo,id:r.id,datos:flip(r.datos),borrado:r.borrado})}return send(201)}
 const all=[...db.rows].filter(([k])=>k.startsWith(uid+'/')).map(x=>x[1]).sort((a,b)=>(a.tipo+a.id<b.tipo+b.id?-1:1)),o=+u.searchParams.get('offset');return send(200,all.slice(o,o+Number(u.searchParams.get('limit'))))}
const of=(uid,t)=>[...db.rows].filter(([k])=>k.startsWith(uid+'/'+t+'/')).map(x=>x[1]);
let URL_='';
(async()=>{await new Promise(r=>server.listen(0,r));URL_=`http://localhost:${server.address().port}/`;const browser=await chromium.launch(),errors=[];
 const open=async(seed,device='iPhone 13')=>{const c=await browser.newContext({...(devices[device]||{viewport:{width:1550,height:900}}),serviceWorkers:'block'});await c.route(HOST+'/**',api);
  if(seed)await c.addInitScript(s=>{if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');for(const k in s)localStorage.setItem(k,s[k])}},seed);
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Content Security/.test(m.text()))errors.push(m.text())});p.on('dialog',d=>p.no?d.dismiss():d.accept());await p.goto(URL_);await p.waitForTimeout(400);return p};
 const login=async(p,email='ana@x.do',pass='clave1')=>{await p.fill('#gateEmail',email);await p.fill('#gatePass',pass);await p.click('#gateForm [type=submit]');await p.waitForTimeout(1300)},locked=p=>p.evaluate(()=>!document.querySelector('.app').offsetParent&&!!document.getElementById('gateForm').offsetParent),salir=async p=>{await p.click('#profileBtn');await p.click('[data-cloud]');await p.click('[data-cloud-off]');await p.waitForTimeout(1300)};
 const sync=async p=>{await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(500)};
 const ev=(p,f,a)=>p.evaluate(f,a),kg=p=>ev(p,()=>weightList().map(w=>w.kg));
 const empty={categories:[],movements:[],events:[],goals:[],checkups:[],tech:0,saving:0},W=(id,date,kg)=>({id,date,kg});

 // Sin conectar, nada sale
 let calls=0;const tel=await open({[K]:JSON.stringify({...empty,weightUnit:'lb',weights:[W(11,'2026-10-05',82),W(12,'2026-11-05',81)],checkups:[{id:21,zone:'eyes',name:'Vista mía',date:'2026-11-03',amount:900}]}),'soma-nacimiento':'1990-05-05'});
 tel.on('request',r=>{if(r.url().startsWith(HOST))calls++});await ev(tel,()=>persist());await tel.waitForTimeout(1000);check('Sin conectar no sale ningún dato',calls===0&&db.rows.size===0);
 check('Sin sesión no se ve nada de la app',await locked(tel)&&!(await tel.evaluate(()=>document.body.innerText)).includes('Hoy'));
 await login(tel,'ana@x.do','');check('Sin contraseña lo dice claro',(await tel.textContent('#gate .cloud-error')).includes('contraseña'));
 await login(tel,'ana@x.do','mala');check('Contraseña equivocada: lo dice claro y no entra',(await tel.textContent('#gate .cloud-error')).includes('no coinciden')&&await locked(tel)&&!await ev(tel,()=>localStorage.getItem('soma-nube')));
 db.down=true;await login(tel);check('Sin conexión no entra y lo explica',(await tel.textContent('#gate .cloud-error')).includes('No hay conexión')&&await locked(tel));db.down=false;
 await login(tel);check('Con la clave de Vive se abre',!await locked(tel));
 check('Conecta y sube lo del teléfono',of('uno','weights').length===2&&of('uno','checkups').length===1&&of('uno','ajustes').some(r=>r.id==='nacimiento'));
 check('La contraseña no se guarda',!await ev(tel,()=>JSON.stringify(localStorage).includes('clave1')));
 let n=db.posts;await sync(tel);check('Sin cambios no vuelve a escribir',db.posts===n,db.posts-n);

 // Computadora con lo suyo y los ejemplos de versiones anteriores
 const EJ=JSON.parse(fs.readFileSync(path.join(__dirname,'ejemplos.json'),'utf8'));for(const k in EJ)EJ[k].forEach(x=>delete x.prueba);
 const pc=await open({[K]:JSON.stringify(EJ)},'pc');const ex=await ev(pc,()=>[state.movements.length,state.events.length,state.goals.length,state.checkups.length]);
 await ev(pc,()=>{state.weights=[{id:31,date:'2026-12-05',kg:80}];state.goals.push({id:41,title:'Meta mía'});persist()});await login(pc);
 check('La PC recibe lo del teléfono y conserva lo suyo',JSON.stringify(await kg(pc))==='[82,81,80]'&&await ev(pc,()=>state.checkups.some(c=>c.id===21)&&state.goals.some(g=>g.id===41)));
 check('Llegan la fecha de nacimiento y la unidad',await ev(pc,()=>localStorage.getItem('soma-nacimiento')==='1990-05-05'&&state.weightUnit==='lb'));
 check('Los ejemplos se retiran y no suben',ex.join()==='0,0,0,0'&&(await ev(pc,()=>[state.movements.length,state.events.length,state.goals.length,state.checkups.length])).join()==='0,0,1,1'&&!of('uno','movements').length&&!of('uno','events').length&&of('uno','goals').length===1,ex);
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
 db.access.clear();db.refresh.clear();await ev(tel,()=>{state.weights.push({id:14,date:'2026-12-24',kg:78});persist()});await tel.waitForTimeout(1500);
 check('Sesión terminada: se cierra la vista y no pierde nada',await locked(tel)&&(await kg(tel)).includes(78));await tel.reload();await tel.waitForTimeout(700);check('Y sigue cerrada al recargar, con tu correo puesto',await locked(tel)&&await tel.inputValue('#gateEmail')==='ana@x.do');
 await login(tel);check('Al entrar sube lo pendiente',!await locked(tel)&&of('uno','weights').some(r=>r.id==='14'));
 await sync(pc);await login(pc);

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

 // Lo ahorrado lo escribe Vive: soma lo muestra y no lo toca
 const meta={id:41,title:'Meta mía',target:10000,saved:500};await ev(tel,m=>{Object.assign(state.goals.find(g=>g.id===41),m);persist()},meta);await tel.waitForTimeout(1500);
 db.rows.set('uno/ajustes/ahorro-41',{tipo:'ajustes',id:'ahorro-41',datos:{v:2500.5},borrado:false});await sync(tel);
 check('Muestra lo ahorrado en Vive',await ev(tel,()=>{show('metas');selectedGoal=41;renderGoals();return document.getElementById('goalInspector').textContent})
  .then(t=>t.includes('Ahorrado en Vive')&&/RD\$2,50[01] de RD\$10,000/.test(t)));
 await ev(tel,()=>goalModal(41));check('Y no se edita aquí',await ev(tel,()=>{const i=document.querySelector('#modalForm [name=saved]');return i.readOnly&&i.checkValidity()}));
 await ev(tel,()=>{const f=document.getElementById('modalForm');f.elements.why.value='Porque la quiero yo';f.elements.origin.value='yes';f.requestSubmit()});await tel.waitForTimeout(1500);
 check('Editar la meta no pisa lo de Vive',of('uno','goals').find(r=>r.id==='41').datos.saved===500&&of('uno','ajustes').find(r=>r.id==='ahorro-41').datos.v===2500.5);
 db.rows.get('uno/ajustes/ahorro-41').borrado=true;await sync(tel);check('Si Vive lo suelta, vuelve lo anotado',await ev(tel,()=>ahorrado(goalMeta(41)))===500);

 // Fotos y PDF: también en la cuenta
 const foto=(p,id,txt='foto',type='image/jpeg')=>ev(p,async([id,txt,type])=>{await fileDo('readwrite',o=>o.put(new Blob([txt],{type}),id));trashFiles([id])},[id,txt,type]),local=(p,id)=>ev(p,async id=>!!await fileDo('readonly',o=>o.get(id)),id),ver=(p,id)=>ev(p,async id=>{try{await fileUrl(id);return await fileBlobs.get(id).text()}catch{return ''}},id);
 await foto(tel,'foto1','imagen');await foto(tel,'pdf1','%PDF','application/pdf');await ev(tel,()=>{state.checkups[0].files=[{id:'foto1',type:'image',name:'a'},{id:'pdf1',type:'pdf',name:'b'}];persist()});await tel.waitForTimeout(1900);
 check('La foto y el PDF suben a la cuenta',db.files.get('uno/foto1')?.type==='image/jpeg'&&db.files.get('uno/pdf1')?.type==='application/pdf');
 /* El navegador de pruebas no entrega el contenido de un archivo binario: se pone a mano para comprobar la bajada. */
 db.files.get('uno/foto1').body=Buffer.from('imagen');db.files.get('uno/pdf1').body=Buffer.from('%PDF');
 let sub=db.subidas;await sync(tel);await tel.reload();await tel.waitForTimeout(1500);check('No se suben dos veces',db.subidas===sub);
 await sync(pc);check('En el otro dispositivo se ven y quedan guardadas',await ver(pc,'foto1')==='imagen'&&await local(pc,'foto1'));
 db.access.clear();check('Con el pase vencido se renueva y se ve',await ver(pc,'pdf1')==='%PDF');
 await foto(tel,'foto2');db.sinEspacio=true;await ev(tel,()=>{state.checkups[0].files.push({id:'foto2',type:'image',name:'c'});persist()});await tel.waitForTimeout(1900);await tel.click('#profileBtn');
 check('Si una no sube, lo dice y se queda aquí',(await tel.textContent('[data-cloud] small')).includes('Falta subir')&&await local(tel,'foto2'));await ev(tel,()=>closeDialog());db.sinEspacio=false;await sync(tel);await tel.waitForTimeout(400);check('Y se reintenta sola',db.files.has('uno/foto2'));
 await ev(tel,()=>{state.checkups[0].files=state.checkups[0].files.filter(f=>f.id!=='foto2');persist()});await tel.waitForTimeout(1500);await tel.reload();await tel.waitForTimeout(1500);check('Quitar una reciente no la borra aún de la cuenta',db.files.has('uno/foto2'));
 for(const k of ['foto1','pdf1','foto2'])db.files.get('uno/'+k).at='2020-01-01T00:00:00Z';db.files.set('dos/ajena',{type:'image/jpeg',body:Buffer.from('x'),at:'2020-01-01T00:00:00Z'});
 await tel.reload();await tel.waitForTimeout(1600);check('Pasado un día se borra solo la que ya no usas',!db.files.has('uno/foto2')&&db.files.has('uno/foto1')&&db.files.has('uno/pdf1')&&db.files.has('dos/ajena'));
 // Peso de Google
 const caja=p=>p.evaluate(()=>{const e=document.getElementById('googlePeso');return e.hidden?'':e.innerText}),peso=async p=>{await ev(p,()=>{show('salud');switchHealthTab('resumen');openPane('peso')});await p.waitForTimeout(300)},gp=async(p,a)=>{await p.click(`[data-gp=${a}]`);await p.waitForTimeout(1500)},hora=p=>ev(p,()=>{const g=JSON.parse(localStorage.getItem('soma-peso-google'));localStorage.setItem('soma-peso-google',JSON.stringify({...g,tried:0}))});
 check('Google sin configurar: no se ve nada',await caja(tel)==='');const G=(d,kg)=>({id:+d.replaceAll('-',''),date:d,kg});
 db.google.listo=true;db.google.pesos=[G('2026-11-20',77.5),G('2026-12-05',99),G('2026-12-10',76.2)];await hora(tel);await sync(tel);await peso(tel);check('Configurado: ofrece conectar',(await caja(tel)).includes('Conectar'));
 const antesG=(await kg(tel)).length;await gp(tel,'conectar');await tel.waitForTimeout(900);
 check('Al volver de Google entran los pesos y la dirección queda limpia',(await kg(tel)).length===antesG+2&&(await kg(tel)).includes(76.2)&&!tel.url().includes('code'),[await kg(tel),tel.url()]);
 check('Lo anotado a mano no se cambia',(await kg(tel)).includes(80)&&!(await kg(tel)).includes(99));check('Lo dice en Mi peso',(await caja(tel)).includes('Google Health'));
 await tel.waitForTimeout(1200);check('Quedan en la cuenta',of('uno','weights').some(r=>r.id==='20261120'&&r.datos.kg===77.5));await sync(pc);check('Y en la PC sin repetirse',(await kg(pc)).join()===(await kg(tel)).join(),[await kg(pc),await kg(tel)]);
 db.google.pesos[2].kg=76.8;await gp(tel,'traer');check('Si Google corrige un día, se corrige',(await kg(tel)).includes(76.8)&&!(await kg(tel)).includes(76.2));check('Después pide solo lo reciente',/^\d{4}-/.test(db.google.pedidos.at(-1).desde));
 let pg=db.google.pedidos.length;await sync(tel);check('No pregunta a Google a cada rato',db.google.pedidos.length===pg);
 await ev(tel,()=>weightModal(20261210));await tel.fill('#modalForm [name=weight]','170');await tel.click('#modalForm [type=submit]');await tel.waitForTimeout(1300);const mio=await ev(tel,()=>state.weights.find(w=>w.date==='2026-12-10').kg);await gp(tel,'traer');check('El que corriges tú se respeta',mio!==76.8&&await ev(tel,()=>state.weights.find(w=>w.date==='2026-12-10').kg)===mio);
 await ev(tel,()=>{state.weights=state.weights.filter(w=>w.id!==20261120);persist()});await tel.waitForTimeout(1400);await gp(tel,'traer');check('El que borras no vuelve',!(await kg(tel)).includes(77.5));
 db.google.cae=true;const q0=(await kg(tel)).join();await gp(tel,'traer');check('Si Google falla, nada cambia y sigue conectado',(await kg(tel)).join()===q0&&(await caja(tel)).includes('Desconectar'));db.google.cae=false;
 await gp(tel,'quitar');check('Desconectar deja los pesos',(await kg(tel)).join()===q0&&(await caja(tel)).includes('Conectar')&&!(await caja(tel)).includes('Desconectar'));
 // Cerrar sesión y otra cuenta
 const antes=await kg(tel);await salir(tel);
 check('Cerrar sesión no deja tus registros ni fotos en el dispositivo',await locked(tel)&&!await local(tel,'foto1')&&!await ev(tel,()=>/vive-bienestar-v2|soma-nube/.test(Object.keys(localStorage).join())));
 await login(tel,'leo@x.do','clave2');check('Otra cuenta entra limpia y no recibe nada ajeno',!await locked(tel)&&(await kg(tel)).length===0&&!of('dos','weights').length&&!of('dos','checkups').length);
 await ev(tel,()=>{state.weights=[{id:900,date:'2026-12-01',kg:60}];persist()});await tel.waitForTimeout(1500);await salir(tel);await login(tel);
 check('Al volver con la tuya está todo, y las fotos también',(await kg(tel)).join()===antes.join()&&!(await kg(tel)).includes(60)&&await ver(tel,'foto1')==='imagen'&&await ver(tel,'pdf1')==='%PDF');
 db.down=true;await ev(tel,()=>{state.weights.push({id:950,date:'2026-12-29',kg:74});persist()});await tel.waitForTimeout(1200);tel.no=true;await salir(tel);
 check('Con algo sin guardar avisa antes de salir',!await locked(tel)&&(await kg(tel)).includes(74));tel.no=false;
 await ev(tel,()=>localStorage.setItem('soma-nube',JSON.stringify({...JSON.parse(localStorage.getItem('soma-nube')),expired:true})));await tel.reload();await tel.waitForTimeout(700);db.down=false;
 await login(tel,'leo@x.do','clave2');check('Otra cuenta no pisa cambios sin guardar',await locked(tel)&&(await tel.textContent('#gate .cloud-error')).includes('Entra primero'));
 await login(tel);check('Y con la tuya se guardan',!await locked(tel)&&of('uno','weights').some(r=>r.id==='950'));
 check('Sin errores ni bloqueos',!errors.length,[...new Set(errors)]);
 console.log(`\n${passed} pasan, ${failed.length} fallan`);await browser.close();server.close();process.exit(failed.length?1:0)})().catch(e=>{console.error(e);process.exit(2)});
