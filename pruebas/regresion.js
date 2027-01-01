/* Pruebas de regresión de soma.  Uso:  node pruebas/regresion.js   (requiere Playwright) */
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const ROOT=path.join(__dirname,'..'),K='vive-bienestar-v2';
const TYPES={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
let slow=0,version='';
const server=http.createServer((q,r)=>{let f=decodeURIComponent(new URL(q.url,'http://x').pathname);if(f==='/')f='/index.html';
 fs.readFile(path.join(ROOT,f),(e,d)=>{if(e){r.writeHead(404);return r.end()}if(version&&f==='/index.html')d=Buffer.from(d.toString().replace('<title>soma',`<title>${version} soma`));
  setTimeout(()=>{r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(d)},slow)})});
let passed=0;const failed=[];
const check=(name,ok,detail='')=>{if(ok)passed++;else failed.push(name+(detail?' → '+JSON.stringify(detail):''));console.log((ok?'  ok  ':'FALLA ')+name)};
(async()=>{await new Promise(r=>server.listen(0,r));const URL_=`http://localhost:${server.address().port}/`;const browser=await chromium.launch();const all=[];
/* Datos de prueba y una sesión simulada: soma no se abre sin cuenta. Nada sale a la red. */
/* Los ejemplos son de diciembre de 2026: se corren al mes en que se prueba. */
const alMes=t=>{const h=new Date(),n=(h.getFullYear()-2026)*12+h.getMonth()-11;return t.replace(/"(\d{4})-(\d\d)-(\d\d)"/g,(_,y,m,d)=>{const x=new Date(y,m-1+n,1),f=new Date(y,m+n,0).getDate();return `"${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(Math.min(d,f)).padStart(2,'0')}"`})};
const EJEMPLOS=fs.readFileSync(path.join(__dirname,'ejemplos.json'),'utf8'),SESION=JSON.stringify({uid:'prueba',email:'prueba@x.do',token:'t',refresh:'r',until:4e12});
const ESTE_MES=alMes(EJEMPLOS);
async function open({seed,device='iPhone 13'}={}){const c=await browser.newContext({...devices[device],acceptDownloads:true});await c.route('https://*.supabase.co/**',r=>r.abort());
 seed={[K]:ESTE_MES,'soma-nube':SESION,...seed};
 await c.addInitScript(s=>{if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');for(const k in s)localStorage.setItem(k,s[k])}},seed);
 const p=await c.newPage();p.errors=[];all.push(p);p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>{if(/Content Security Policy/.test(m.text()))p.errors.push(m.text())});p.on('dialog',d=>d.accept());
 await p.goto(URL_);await p.waitForTimeout(600);return p}
const submit=async(p,values={},form='modalForm')=>{await p.evaluate(([values,form])=>{const f=document.getElementById(form);for(const k in values)f.elements[k].value=values[k];f.requestSubmit()},[values,form]);await p.waitForTimeout(250)};
const today=p=>p.evaluate(()=>new Date().toLocaleDateString('en-CA'));
const empty={categories:[],movements:[],events:[],goals:[],checkups:[],tech:0,saving:0};
let p;

// Datos y seguridad
p=await open({seed:{[K]:'{"movements":[{"id":1,"name":"MIO"'}});await p.evaluate(()=>persist());
check('H02 datos dañados: el original se conserva',await p.evaluate(()=>(localStorage.getItem('soma-recuperacion')||'').includes('MIO')));
check('H02 datos dañados: no se mezclan ejemplos',await p.evaluate(()=>state.movements.length+state.events.length+state.goals.length+state.checkups.length)===0);


p=await open({seed:{[K]:JSON.stringify({...empty,movements:[{id:1,cat:'health',name:'x',amount:5},null,{id:'abc',name:'y',date:'2026-01-02',amount:'7',extra:'se conserva'}],events:[null,{}]})}});
check('H03 registros mal formados no rompen la app',p.errors.length===0&&await p.locator('#intelTitle').textContent()!=='',p.errors);
check('H03 se reparan sin perder registros ni campos',await p.evaluate(()=>state.movements.length===2&&state.movements[1].amount===7&&state.movements[1].extra==='se conserva'&&!!localStorage.getItem('soma-recuperacion')));

const bad=n=>`1"><img src=x onerror="window.pwned='${n}'">`;
p=await open({seed:{[K]:JSON.stringify({...empty,categories:[{id:'health',color:bad('color'),name:bad('cat'),goal:10}],events:[{id:bad('ev'),cat:'health',name:bad('name'),kind:bad('kind'),date:new Date().toLocaleDateString('en-CA'),time:bad('time'),remind:bad('r')}],
 goals:[{id:bad('goal'),title:bad('title'),why:bad('why'),icon:bad('i'),origin:bad('o'),target:bad('t'),visionKey:bad('v')}],checkups:[{id:bad('ck'),zone:bad('zone'),name:bad('ckn'),date:bad('d'),amount:bad('a')}],movements:[{id:bad('mov'),cat:bad('c'),name:bad('mn'),date:bad('md'),fromGenerosity:bad('fg')}]}),
 'vive-el-hoy-integral-v7':JSON.stringify({give:[{id:bad('gid'),title:bad('gt'),type:bad('gty'),date:bad('gd'),hours:bad('gh'),sourceMovementId:bad('gs'),recurrence:bad('gr')}]})}});
for(const v of ['hoy','salud','metas','inicio','generosidad'])await p.evaluate(x=>show(x),v);await p.evaluate(()=>{switchHealthTab('mapa')});await p.waitForTimeout(500);
check('H01 datos maliciosos no ejecutan código',await p.evaluate(()=>window.pwned===undefined),await p.evaluate(()=>window.pwned));
check('H07 el color guardado no sustituye al de la marca',await p.evaluate(()=>state.categories[0].color==='#39806a'&&state.categories[0].goal===10));

p=await open();const p2=await p.context().newPage();p2.on('pageerror',e=>p.errors.push(e.message));await p2.goto(URL_);await p2.waitForTimeout(600);
await p.evaluate(()=>{state.movements.push({id:7001,cat:'live',name:'TAB1',amount:1,date:'2026-12-01'});persist()});await p2.waitForTimeout(400);
await p2.evaluate(()=>{state.movements.push({id:7002,cat:'live',name:'TAB2',amount:1,date:'2026-12-01'});persist()});await p.waitForTimeout(300);
check('H04 dos ventanas conservan ambos registros',await p.evaluate(()=>['TAB1','TAB2'].every(n=>state.movements.some(m=>m.name===n))));

// Flujos y cálculos
p=await open();await p.evaluate(()=>eventModal(3));await submit(p,{status:'done'});
check('H05 «Realizado» pide confirmación',await p.locator('#modalTitle').textContent()==='Registrar actividad realizada');await submit(p);
check('H05 anota inversión y siguiente repetición',await p.evaluate(()=>state.movements.filter(m=>m.eventId===3).length===1&&state.events.filter(e=>e.originId===3).length===1));
await p.evaluate(()=>eventModal(3));await submit(p,{status:'planned'});await p.evaluate(()=>completeEvent(3));await submit(p);
check('H05 completar otra vez no duplica',await p.evaluate(()=>state.movements.filter(m=>m.eventId===3).length===1&&state.events.filter(e=>e.originId===3).length===1));
await p.evaluate(()=>{invest(state.movements.find(m=>m.eventId===3).id);document.getElementById('deleteMovement').click()});await p.waitForTimeout(250);
check('H10 deshacer retira la repetición generada',await p.evaluate(()=>state.events.filter(e=>e.originId===3).length===0&&state.events.find(e=>e.id===3).status==='planned'));

p=await open();const eyes=()=>p.evaluate(()=>state.checkups.filter(c=>c.zone==='eyes').length);const before=await eyes();await p.evaluate(()=>completeEvent(1));await submit(p);
check('H09 la cita de vista cuenta como chequeo de ojos',await eyes()===before+1);
await p.evaluate(()=>{state.events.find(e=>e.id===5).date='2030-03-01';completeEvent(5)});
check('H11 no propone fecha futura',await p.evaluate(()=>{const i=document.querySelector('#modalForm [name=date]');return i.value===i.max&&i.max===new Date().toLocaleDateString('en-CA')}));
const n=await p.evaluate(()=>state.movements.length);await p.evaluate(()=>{closeDialog();invest()});await p.evaluate(()=>{const f=document.getElementById('modalForm');f.elements.date.removeAttribute('max')});await submit(p,{name:'futuro',amount:'5',date:'2031-01-01'});
check('H11 rechaza «hecho» con fecha futura',await p.evaluate(()=>state.movements.length)===n);

p=await open();await p.click('#quickAdd');await p.click('[data-quick=check]');await p.waitForTimeout(200);await p.evaluate(()=>{const a=document.querySelector('#modalForm [name=zone]');a.value='knees'});await submit(p,{amount:'300'});
check('H08 el chequeo rápido permite elegir la zona',await p.evaluate(()=>{const c=state.checkups.at(-1);return c.zone==='knees'&&c.name==='Chequeo · Rodillas'}));

await p.evaluate(()=>invest(null,'live'));await submit(p,{name:'ZZZ',amount:'1250'});await p.evaluate(()=>show('inicio'));await p.waitForTimeout(400);await p.click('#monthMoves summary');
check('H06 la inversión aparece en la lista del mes',await p.locator('.move-row',{hasText:'ZZZ'}).count()===1);
await p.locator('.move-row',{hasText:'ZZZ'}).locator('button').click();await submit(p,{amount:'900'});
check('H06 se puede corregir el monto',await p.evaluate(()=>state.movements.find(m=>m.name==='ZZZ').amount===900));
check('Totales: el mes suma lo anotado',await p.evaluate(()=>{const m=thisMonth(),sum=state.movements.filter(x=>x.date.startsWith(m)).reduce((a,x)=>a+x.amount,0);return spent(null,m)===sum}));
await p.evaluate(()=>{invest(state.movements.find(m=>m.checkId).id)});await submit(p,{amount:'450'});
check('El chequeo y su inversión se mantienen iguales',await p.evaluate(()=>state.checkups.at(-1).amount===450));

await p.evaluate(()=>v7Open());await submit(p,{title:'Comida',amount:'200'},'v7Form');await p.evaluate(()=>{v7Open(v7.give.at(-1).id);document.querySelector('#v7Form [name=recordFinancial]').checked=true});await submit(p,{},'v7Form');
check('Ayuda enlazada cuenta una sola vez',await p.evaluate(()=>state.movements.filter(m=>m.name==='Comida').length===1));
await p.reload();await p.waitForTimeout(600);
check('Persistencia tras recargar',await p.evaluate(()=>state.movements.some(m=>m.name==='ZZZ'&&m.amount===900)&&state.checkups.some(c=>c.zone==='knees')&&v7.give.some(g=>g.title==='Comida')));
check('Sin fallos al recargar datos propios',await p.evaluate(()=>!localStorage.getItem('soma-recuperacion')&&!localStorage.getItem('soma-errores')),await p.evaluate(()=>[localStorage.getItem('soma-errores'),(localStorage.getItem('soma-recuperacion')||'').slice(0,200)]));

// Historial y casos límite
p=await open();await p.evaluate(()=>completeEvent(1));await submit(p,{date:'2026-11-20'});
await p.evaluate(()=>eventModal(1));await submit(p,{status:'planned'});await p.evaluate(()=>completeEvent(1));await submit(p,{date:'2026-12-01'});
check('Historial: repetir una cita reprogramada no borra la anterior',await p.evaluate(()=>state.movements.filter(m=>m.eventId===1).length===2&&state.checkups.filter(c=>c.eventId===1).length===2));
await p.evaluate(()=>{invest(state.movements.find(m=>m.eventId===1&&m.date==='2026-12-01').id);document.getElementById('deleteMovement').click()});await p.waitForTimeout(250);
check('Historial: borrar una anotación conserva la otra',await p.evaluate(()=>state.movements.filter(m=>m.eventId===1).length===1&&state.checkups.filter(c=>c.eventId===1).length===1&&state.events.find(e=>e.id===1).status==='done'));
await p.evaluate(()=>eventModal(2));await submit(p,{status:'cancelled'});await p.evaluate(()=>eventModal(2));await submit(p,{status:'done'});
check('Cancelada marcada como realizada pide confirmación',await p.locator('#modalTitle').textContent()==='Confirmar chequeo'&&await p.locator('#modal').isVisible());
p=await open({seed:{[K]:JSON.stringify({...empty,movements:[{id:1,cat:'health',name:'sinfecha',amount:5}]})}});
check('Registro sin fecha: se repara guardando el original',p.errors.length===0&&await p.evaluate(()=>(localStorage.getItem('soma-recuperacion')||'').includes('sinfecha')));

// Indicadores, textos, accesibilidad
p=await open();
check('H12 sin aviso visual ficticio',await p.evaluate(()=>{show('inicio');state.events=[{id:3,cat:'health',name:'a',date:'2030-05-10',status:'planned',time:'',amount:0,remind:3}];calMonth='2030-05';selectedDay=null;renderAgenda();const t=document.getElementById('agendaEvents').textContent;return !t.includes('Aviso visual')}));
check('H15 pregunta sin responder para la IA',await p.evaluate(async()=>{let t='';navigator.clipboard.writeText=async s=>{t=s};state.goals=[{id:5,title:'t',why:'porque sí quiero',origin:'yes',audience:''}];copyGoalForAI(5);return t.includes('la viera?: Sin responder')}));
await p.evaluate(()=>show('hoy'));await p.click('#profileBtn');check('H17 el fondo queda inerte',await p.evaluate(()=>document.querySelector('.app').inert));await p.click('#modalClose');await p.waitForTimeout(200);
check('H17 el foco vuelve al botón',await p.evaluate(()=>!document.querySelector('.app').inert&&document.activeElement.id==='profileBtn'));
check('H20 mapa accesible',await p.evaluate(()=>{show('salud');switchHealthTab('mapa');return document.querySelector('.body-svg').getAttribute('role')==='group'}));
check('H21 zona ovalada marca lo agendado',await p.evaluate(()=>{state.events=[{id:2,cat:'health',name:'o',zone:'head',date:'2030-01-01',status:'planned',time:'',amount:0}];renderBody();return document.querySelector('ellipse[data-body-zone=head]').classList.contains('is-planned')}));
p=await open();await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('quota')};v7Open()});await submit(p,{title:'x'},'v7Form');
check('H13 un guardado fallido se ve',(await p.locator('#toast').textContent()).startsWith('No se pudo guardar'));
p=await open();await p.evaluate(()=>{invest()});await submit(p,{name:'   ',amount:'1'});check('H24 nombre vacío avisa',await p.locator('#toast').textContent()==='Escribe qué hiciste');

// Plantilla, perfil y píldora
p=await open({seed:{[K]:JSON.stringify({})}});
check('Una cuenta nueva empieza limpia',await p.evaluate(()=>!state.events.length&&!state.movements.length&&!state.goals.length&&!state.checkups.length&&!v7.give.length));
check('Las plantillas de metas se quedan',await p.evaluate(()=>{show('metas');return document.querySelectorAll('#visionGrid [data-vision-key]').length>3&&!!document.querySelector('[data-new-goal]')}));
check('Sin textos de ejemplo ni menú de datos',await p.evaluate(()=>!document.body.innerText.includes('Datos de ejemplo')&&!document.getElementById('dataBtn')));
const tpl={...JSON.parse(EJEMPLOS).events[0]};delete tpl.prueba;const tocada={...JSON.parse(EJEMPLOS).goals[0],title:'La hice mía'};delete tocada.prueba;
p=await open({seed:{[K]:JSON.stringify({...empty,events:[tpl,{id:60,cat:'live',name:'MIA',date:'2026-12-28',status:'planned'}],goals:[tocada]})}});
check('El ejemplo sin tocar se retira; lo tuyo y lo que editaste se queda',await p.evaluate(()=>state.events.length===1&&state.events[0].name==='MIA'&&state.goals.length===1&&state.goals[0].title==='La hice mía'));
p=await open({seed:{[K]:JSON.stringify(empty)}});
check('Sin nada: un solo aviso y la píldora lleva al cuerpo',(await p.locator('#smartPill b').textContent())==='Nada agendado'&&!await p.locator('#agendaFilters').isVisible()&&(await p.locator('#agendaEvents').innerText()).includes('Sin actividades este mes.'));
await p.click('#smartPill');await p.waitForTimeout(400);check('La píldora vacía lleva al cuerpo',await p.evaluate(()=>currentView==='salud'));await p.evaluate(()=>show('hoy'));await p.waitForTimeout(300);
await p.evaluate(()=>{state.events.push({id:50,cat:'health',name:'Cita de prueba',date:localToday(),time:'10:00',status:'planned',amount:0});state.checkups.push({id:51,zone:'eyes',name:'Vista',date:'2020-03-01',amount:0});persist()});
check('La píldora muestra lo de hoy',(await p.locator('#smartPill b').textContent())==='Cita de prueba');
await p.click('#profileBtn');await submit(p,{birth:'1996-05-10'});await p.click('#profileBtn');
check('El perfil calcula la edad y la de cada chequeo',await p.evaluate(()=>{const t=document.getElementById('modalForm').innerText,n=new Date(),a=n.getFullYear()-1996-((n.getMonth()+1)*100+n.getDate()<510?1:0);return t.includes(a+' años')&&t.includes('a los 23')}));
await p.click('#modalClose');

// Sin conexión y teléfono
p=await open();await p.evaluate(()=>navigator.serviceWorker.ready);await p.goto(URL_+'?a=1');await p.goto(URL_+'?a=2');await p.waitForTimeout(600);
check('H23 la caché no acumula parámetros',await p.evaluate(async()=>(await (await caches.open('soma-v2')).keys()).every(r=>!r.url.includes('?'))));
await p.context().setOffline(true);await p.goto(URL_);await p.waitForTimeout(600);check('Abre sin internet',await p.locator('#intelTitle').textContent()!=='');await p.context().setOffline(false);
for(const device of ['iPhone SE','Pixel 7','iPhone 13 landscape','Desktop Chrome']){p=await open({device});const wide=[];for(const v of ['hoy','salud','metas','inicio','generosidad']){await p.evaluate(x=>show(x),v);await p.waitForTimeout(300);if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))wide.push(v)}
 check(`Sin desbordes en ${device}`,!wide.length,wide)}

// Galería de metas
p=await open();await p.evaluate(()=>show('hoy'));
check('Metas ya no está en el menú',await p.locator('.soma-nav [data-view=metas]').count()===0);
await p.locator('.hoy-goal').first().click();await p.waitForTimeout(400);
check('Desde Hoy se abre la galería completa',await p.evaluate(()=>currentView==='metas'&&document.querySelectorAll('#visionGrid [data-vision-key]').length===visionThemes.length&&document.querySelectorAll('#visionGrid [data-own-goal]').length===state.goals.length&&!document.querySelector('.goal-inspector').offsetParent));
check('Mis metas salen antes que la inspiración',await p.evaluate(()=>{const c=[...document.getElementById('visionGrid').children];return c[0].textContent==='Mis metas'&&c.findIndex(x=>x.dataset.ownGoal)<c.findIndex(x=>x.textContent==='Inspiración')}));
await p.locator('[data-own-goal]').first().click();await p.waitForTimeout(300);
check('Al tocar una meta se ve su detalle',await p.locator('#goalInspector').isVisible()&&!await p.locator('#visionGrid').isVisible());
const goals=await p.evaluate(()=>state.goals.length);await p.click('[data-goal-delete]');await p.waitForTimeout(300);
check('Al eliminarla se vuelve a la galería',await p.evaluate(()=>state.goals.length)===goals-1&&await p.locator('#visionGrid').isVisible());
await p.click('#view-metas .gallery-back[data-view=hoy]');await p.waitForTimeout(300);check('La galería vuelve a Hoy',await p.evaluate(()=>currentView==='hoy'));

p=await open();await p.evaluate(()=>show('metas'));await p.locator('[data-own-goal]').first().click();await p.waitForTimeout(300);await p.goBack();await p.waitForTimeout(400);
check('«Atrás» desde una meta vuelve a la galería',await p.evaluate(()=>currentView==='metas')&&await p.locator('#visionGrid').isVisible());
await p.goBack();await p.waitForTimeout(400);check('Otro «atrás» vuelve a Hoy',await p.evaluate(()=>currentView==='hoy'));
await p.evaluate(()=>show('metas'));await p.locator('[data-own-goal]').first().click();await p.click('[data-goal-edit]');await p.waitForTimeout(300);await p.click('#modalClose');await p.waitForTimeout(400);
check('Cerrar el formulario conserva el detalle abierto',await p.locator('#goalInspector').isVisible());
await p.click('[data-gallery]');await p.waitForTimeout(400);check('El botón Galería regresa',await p.locator('#visionGrid').isVisible()&&await p.evaluate(()=>!history.state?.detail));
await p.evaluate(()=>goalModal(null,{title:visionThemes[1].title,visionKey:'health'}));await submit(p,{origin:'yes',why:'porque quiero cuidarme'});
check('Una inspiración creada pasa a Mis metas',await p.evaluate(()=>{const c=[...document.getElementById('visionGrid').children];return c.findIndex(x=>x.dataset.visionKey==='health')<c.findIndex(x=>x.textContent==='Inspiración')}));

// Vida sin titular grande ni sección de generosidad
p=await open();await p.evaluate(()=>show('inicio'));await p.waitForTimeout(300);
check('Vida: sin pregunta grande, queda en pequeño',await p.evaluate(()=>!document.getElementById('view-inicio').textContent.includes('Una pregunta importante')&&!!document.querySelector('#view-hoy .vida-question')));
check('Generosidad ya no es una sección',await p.evaluate(()=>!document.getElementById('view-generosidad')&&!document.querySelector('[data-view=generosidad]')));
check('Ayudar no muestra meta ni barra',await p.evaluate(()=>{const r=document.querySelector('[data-addcat=give]');return !r.querySelector('.bar')&&!r.textContent.includes('de RD$')&&!!document.querySelector('[data-addcat=live] .bar')}));
const gave=await p.evaluate(()=>v7.give.length);await p.click('[data-addcat=give]');await submit(p,{name:'Comida a un vecino',amount:'500'});
check('Dar se anota y ya',(await p.locator('#toast').textContent()).startsWith('Ayuda anotada')&&await p.evaluate(()=>state.movements.some(m=>m.cat==='give'&&m.amount===500)));
await p.click('#quickAdd');await p.click('[data-quick=give]');await p.waitForTimeout(200);
check('El botón + anota la ayuda con el formulario sencillo',await p.evaluate(()=>document.querySelector('#modalForm [name=cat]').value==='give'));
check('Las ayudas guardadas antes no se borran',await p.evaluate(()=>v7.give.length)===gave);

p=await open();await p.evaluate(()=>show('inicio'));
check('Vida: sin el indicador grande de invertido',await p.evaluate(()=>!document.getElementById('view-inicio').textContent.includes('Invertido en tu bienestar')&&!document.querySelector('#view-inicio .hero')&&!document.querySelector('#view-inicio .summary-row')&&!!document.getElementById('planList').offsetParent));

p=await open();await p.evaluate(()=>show('inicio'));
check('Vida dice de qué mes son los montos',await p.evaluate(()=>document.getElementById('planMonth').textContent.toLowerCase()===monthName(state.referenceMonth).toLowerCase()));
await p.click('.plan-links [data-vx-calendar-jump]');await p.waitForTimeout(2500);
check('«Ver agenda» lleva al calendario',await p.evaluate(()=>{const r=document.getElementById('wellbeing-calendar').getBoundingClientRect();return r.top<innerHeight*0.5}));
await p.evaluate(()=>show('hoy'));await p.waitForTimeout(300);
check('Los nombres de metas en Hoy se leen completos',await p.evaluate(()=>[...document.querySelectorAll('.hoy-goal span')].every(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1)));

p=await open();await p.evaluate(()=>{state.events=[{id:1,cat:'health',name:'vieja',date:'2020-01-05',status:'planned',time:'',amount:0}];show('inicio');calMonth='2020-01';renderAgenda()});
check('Agenda marca lo atrasado',await p.evaluate(()=>document.querySelector('#agendaEvents .late')?.textContent==='Atrasada'));
p=await open();await p.evaluate(()=>show('salud'));await p.waitForTimeout(500);
check('Cuerpo: solo el resumen, sin figura ni pestañas',!await p.locator('.health-tabs').isVisible()&&!await p.locator('#health-panel-mapa .body-stage').isVisible()&&await p.locator('#vxBodyAreaList').isVisible());
await p.locator('#vxBodyAreaList .vx-body-group-title').first().click();await p.locator('#vxBodyAreaList [data-vx-open-zone]').first().click();await p.waitForTimeout(600);
check('Cuerpo: al tocar una zona se ve su ficha',await p.locator('#bodyZoneTitle').isVisible()&&!await p.locator('#vxBodyAreaList').isVisible());
await p.click('#backMap');await p.waitForTimeout(500);check('Cuerpo: se vuelve al resumen',await p.locator('#vxBodyAreaList').isVisible());

p=await open();await p.waitForTimeout(300);
check('Agenda: filtros en una sola fila',await p.evaluate(()=>new Set([...document.querySelectorAll('#agendaFilters .filter')].map(f=>Math.round(f.offsetTop))).size===1));
check('Agenda: la página no se ensancha',await p.evaluate(()=>document.documentElement.scrollWidth<=390&&innerWidth<=390),await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]));

p=await open();const orphan=[];for(const f of ['invest()','eventModal()','goalModal()','registerCheck()','editPlan()','completeEvent(1)']){await p.evaluate(x=>{closeDialog();eval(x)},f);await p.waitForTimeout(150);orphan.push(...await p.evaluate(x=>[...document.querySelectorAll('#modalForm input,#modalForm select,#modalForm textarea')].filter(e=>!e.labels.length&&!e.ariaLabel).map(e=>x+' '+e.name),f))}
check('Formularios: cada campo tiene su nombre',!orphan.length,orphan);

// Señal débil
p=await open();await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForTimeout(800);
slow=6000;version='NUEVA';let t0=Date.now();await p.reload();const took=Date.now()-t0;
check('Señal débil: abre con la copia guardada sin esperar',took<5000&&!(await p.title()).startsWith('NUEVA')&&await p.locator('#intelTitle').textContent()!=='',took);
await p.waitForTimeout(5000);slow=0;await p.context().setOffline(true);await p.reload();await p.waitForTimeout(500);
check('Señal débil: la versión nueva queda guardada para la próxima',(await p.title()).startsWith('NUEVA'),await p.title());await p.context().setOffline(false);
await p.reload();version='OTRA';await p.reload();await p.waitForTimeout(500);check('Con buena señal se ve la versión nueva de inmediato',(await p.title()).startsWith('OTRA'),await p.title());version='';

p=await open();await p.waitForTimeout(300);
check('Barra: el + va al final a la derecha',await p.evaluate(()=>{const b=[...document.querySelectorAll('.soma-nav button')].filter(x=>x.getClientRects().length).sort((x,y)=>x.getBoundingClientRect().left-y.getBoundingClientRect().left);return b.at(-1).id==='quickAdd'&&b.length===3}));
check('Barra: queda pegada abajo',await p.evaluate(()=>innerHeight-document.querySelector('.soma-nav').getBoundingClientRect().bottom<=10));

p=await open();await p.evaluate(()=>show('inicio'));await p.waitForTimeout(300);
check('Vida: sin espejo financiero',await p.evaluate(()=>!document.getElementById('view-inicio').textContent.includes('espejo')&&!document.getElementById('mirrorBars')&&!!document.getElementById('planList').offsetParent));
const kept=await p.evaluate(()=>{state.tech=18900;state.saving=25000;return [state.tech,state.saving]});await p.evaluate(()=>editPlan());await submit(p);
check('Editar el plan conserva las cifras guardadas',await p.evaluate(k=>state.tech===k[0]&&state.saving===k[1]&&k[0]>0,kept));

p=await open();await p.waitForTimeout(300);
check('Vida ya no está en el menú',await p.locator('.soma-nav [data-view=inicio]').count()===0);
check('Calendario y actividades están en Hoy',await p.locator('#view-hoy #calendarDays').isVisible()&&await p.locator('#view-hoy #agendaEvents').isVisible());
await p.click('#profileBtn');await p.waitForTimeout(400);
check('El perfil ya no ofrece prioridades y montos',await p.evaluate(()=>!document.getElementById('mePlan')&&!document.getElementById('modalForm').textContent.includes('prioridades y montos')));
await p.click('#modalClose');await p.waitForTimeout(400);
await p.evaluate(()=>{state.events.push({id:61,cat:'health',name:'Futura',date:'2030-05-01',time:'',status:'planned',amount:0});persist()});await p.waitForTimeout(200);await p.evaluate(()=>{state.events=state.events.filter(e=>e.id===61);persist()});await p.waitForTimeout(200);await p.click('#smartPill');await p.waitForTimeout(1500);
check('La píldora baja al calendario',await p.evaluate(()=>document.getElementById('wellbeing-calendar').getBoundingClientRect().top<innerHeight*0.5));

p=await open();await p.waitForTimeout(500);
check('Teléfono: el calendario va antes que las actividades',await p.evaluate(()=>document.querySelector('#wellbeing-calendar .calendar-panel').getBoundingClientRect().top<document.querySelector('#wellbeing-calendar .agenda-list-panel').getBoundingClientRect().top));
check('«Ver mes completo» solo sale con un día elegido',!(await p.locator('#clearDay').isVisible()));
await p.locator('#calendarDays .day:not(.muted):not(.other)').nth(4).click();await p.waitForTimeout(300);
check('Y al elegir un día aparece y regresa al mes',await p.locator('#clearDay').isVisible()&&(await p.click('#clearDay'),await p.waitForTimeout(300),!(await p.locator('#clearDay').isVisible())));

p=await open();await p.waitForTimeout(500);
check('Teléfono: la barra es compacta',await p.evaluate(()=>{const r=[...document.querySelectorAll('.soma-nav button')].filter(x=>x.getClientRects().length).map(x=>x.getBoundingClientRect());return r.length===3&&r.every(x=>x.height<=48)&&Math.max(...r.map(x=>x.right))-Math.min(...r.map(x=>x.left))<=320}));
p=await open({device:'Desktop Chrome'});await p.waitForTimeout(500);
check('Computadora: la barra sigue arriba, sin píldora',await p.evaluate(()=>{const n=document.querySelector('.soma-nav').getBoundingClientRect();return n.top<80&&!document.getElementById('smartPill').getClientRects().length&&!!document.getElementById('topAdd').getClientRects().length&&document.querySelectorAll('.soma-nav [data-view]').length===2}));

p=await open();await p.waitForTimeout(400);await p.click('#quickAdd');
check('El menú + trae un icono en cada opción',await p.locator('.quick-icons [data-quick] svg').count()===6);
await p.click('[data-quick=check]');await p.waitForTimeout(400);await p.focus('#modalForm [name=amount]');
check('El 0 del monto no hay que borrarlo',await p.evaluate(()=>{const i=document.querySelector('#modalForm [name=amount]');return i.value===''&&i.inputMode==='decimal'}));
await p.focus('#modalForm [name=dx]');check('Y vuelve si no escribes nada',await p.evaluate(()=>document.querySelector('#modalForm [name=amount]').value==='0'));

p=await open();await p.waitForTimeout(600);
const roll=async y=>{await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(450)};
const gone=()=>p.evaluate(()=>document.querySelector('.soma-nav').classList.contains('away'));
await roll(150);await roll(420);check('La barra se aparta al bajar',await gone());
await roll(340);check('Y vuelve al subir',!(await gone()));
await roll(100000);check('Al final de la página está a la vista',!(await gone()));
await roll(150);await roll(420);await p.evaluate(()=>show('salud'));await p.waitForTimeout(500);check('Al cambiar de vista vuelve',!(await gone()));
await p.evaluate(()=>show('hoy'));await p.waitForTimeout(400);await p.locator('#calendarDays .day:not(.outside)[data-calday$="-28"]').click();await p.waitForTimeout(200);
await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(400);await p.click('#quickAdd');await p.click('[data-quick=event]');await p.waitForTimeout(300);
check('El + usa el día elegido en el calendario',(await p.locator('#modalForm [name=date]').inputValue()).endsWith('-28'));

p=await open();await p.waitForTimeout(800);
check('Teléfono: filtros y acciones de cada actividad se tocan con comodidad',await p.evaluate(()=>{const b=[...document.querySelectorAll('#wellbeing-calendar .filter,#wellbeing-calendar .agenda-entry button')].filter(x=>x.getClientRects().length);return b.length>5&&b.every(x=>x.getBoundingClientRect().height>=39)}));

p=await open({seed:{[K]:JSON.stringify(empty)}});await p.waitForTimeout(600);
check('Tarjeta principal vacía: un solo mensaje y botón ancho',await p.evaluate(()=>{const c=document.querySelector('.focus'),b=c.querySelector('[data-intel-new]');return !c.querySelector('.intel-action b').offsetParent&&b.getBoundingClientRect().width>c.clientWidth*0.8}));
check('Cuerpo sin el botón de agenda',await p.evaluate(()=>![...document.querySelectorAll('#view-salud button')].some(b=>b.textContent.includes('Agenda ↗'))));

for(const device of ['iPhone 13','iPhone SE']){p=await open({device});await p.waitForTimeout(600);
check('Calendario: mes y botones en una línea en '+device,await p.evaluate(()=>{const h=document.querySelector('#wellbeing-calendar .calendar-head h3').getBoundingClientRect(),c=document.querySelector('#wellbeing-calendar .cal-controls').getBoundingClientRect();return c.top<h.bottom&&c.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth}))}

p=await open();await p.waitForTimeout(500);await p.click('#smartPill');await p.waitForTimeout(400);
check('La píldora de vencidos los enseña todos, de cualquier mes',await p.evaluate(()=>{const n=planned().filter(e=>e.date<localToday()&&e.cat==='health').length;return n>0&&document.querySelectorAll('#modalForm .late-row').length===n&&document.getElementById('modalTitle').textContent.startsWith(String(n))}));
await p.locator('#modalForm [data-complete]').first().click();await p.waitForTimeout(300);
check('Desde ahí se confirma lo hecho',await p.locator('#modalTitle').textContent()==='Confirmar chequeo');await submit(p);await p.waitForTimeout(300);
check('Y el contador baja',await p.evaluate(()=>document.querySelector('#smartPill b').textContent.startsWith(String(planned().filter(e=>e.date<localToday()&&e.cat==='health').length))));
p=await open({seed:{[K]:JSON.stringify({...empty,events:[{id:70,cat:'health',name:'Lejana',date:'2030-03-09',status:'planned'}]})}});await p.waitForTimeout(500);await p.click('#smartPill');await p.waitForTimeout(600);
check('La píldora de una cita futura abre su mes y su día',await p.evaluate(()=>calMonth==='2030-03'&&selectedDay==='2030-03-09'&&document.getElementById('agendaEvents').textContent.includes('Lejana')));

p=await open();await p.waitForTimeout(500);const lastGoal=await p.evaluate(()=>[...document.querySelectorAll('.hoy-goal')].at(-1).dataset.hoyTheme);
await p.locator('.hoy-goal').last().click();await p.waitForTimeout(700);
check('Desde Hoy se llega a la meta tocada',await p.evaluate(k=>{const c=document.querySelector(`#visionGrid [data-vision-key="${k}"]`),r=c.getBoundingClientRect();return currentView==='metas'&&r.top>=0&&r.bottom<=innerHeight&&c.classList.contains('pick')},lastGoal),lastGoal);

p=await open();await p.waitForTimeout(500);await p.click('.soma-nav [data-view=salud]');await p.waitForTimeout(500);
const grp=p.locator('#vxBodyAreaList .vx-body-group').nth(3);await grp.locator('.vx-body-group-title').click();await p.waitForTimeout(250);
const zn=grp.locator('[data-vx-open-zone]').last();await zn.scrollIntoViewIfNeeded();const was=await p.evaluate(()=>scrollY);
const at=()=>p.evaluate(()=>({v:currentView,t:healthTab,y:scrollY}));
await zn.click();await p.waitForTimeout(500);await p.click('#backMap');await p.waitForTimeout(600);let r=await at();
check('Ficha: «‹ Resumen» te deja donde estabas',r.t==='resumen'&&was>100&&Math.abs(r.y-was)<30,[was,r]);
await zn.click();await p.waitForTimeout(500);await p.goBack();await p.waitForTimeout(600);r=await at();
check('Ficha: el gesto de atrás vuelve al resumen, no sale de Cuerpo',r.v==='salud'&&r.t==='resumen'&&Math.abs(r.y-was)<30,r);
await zn.click();await p.waitForTimeout(500);await p.click('.soma-nav [data-view=hoy]');await p.waitForTimeout(600);
check('Ficha: desde ella se vuelve a Hoy de un toque',await p.evaluate(()=>currentView==='hoy'&&history.state?.view==='hoy'));
await p.click('.soma-nav [data-view=salud]');await p.waitForTimeout(500);await zn.scrollIntoViewIfNeeded();await zn.click();await p.waitForTimeout(500);await p.locator('#health-panel-mapa .body-inspector button',{hasText:'Registrar chequeo'}).click();await p.waitForTimeout(400);await p.click('#modalClose');await p.waitForTimeout(600);
check('Ficha: cerrar un formulario te deja en la ficha',await p.evaluate(()=>currentView==='salud'&&healthTab==='mapa'));

p=await open({device:'Desktop Chrome'});await p.waitForTimeout(700);
check('PC: la tarjeta principal es compacta y en dos columnas',await p.evaluate(()=>{const f=document.querySelector('.focus').getBoundingClientRect(),t=document.querySelector('.focus-top').getBoundingClientRect(),a=document.getElementById('intelActions').getBoundingClientRect();return a.left>=t.right&&f.height<230}));
check('PC: se ven todas las actividades del mes',await p.evaluate(()=>{const e=document.getElementById('agendaEvents'),n=e.querySelectorAll('.agenda-entry').length;return n===3&&e.scrollHeight<=e.clientHeight+2}));

p=await open({device:'Desktop Chrome'});await p.waitForTimeout(700);
check('PC: la lista no monta lo que sigue',await p.evaluate(()=>[...document.querySelectorAll('.agenda-entry')].at(-1).getBoundingClientRect().bottom<=document.querySelector('.vida-question').getBoundingClientRect().top));

p=await open({device:'Desktop Chrome'});await p.waitForTimeout(700);
const hs=()=>p.evaluate(()=>['.calendar-panel','.agenda-list-panel'].map(q=>Math.round(document.querySelector('#wellbeing-calendar '+q).getBoundingClientRect().height)));
let h=await hs();check('PC: el calendario mide lo mismo que las actividades',Math.abs(h[0]-h[1])<=2,h);
await p.evaluate(()=>{for(let i=0;i<12;i++)state.events.push({id:900+i,cat:'live',name:'Muchas '+i,date:thisMonth()+'-10',time:'',status:'planned',amount:0});persist()});await p.waitForTimeout(500);h=await hs();
check('PC: con muchas actividades no crece sin fin',Math.abs(h[0]-h[1])<=2&&h[0]<900&&await p.evaluate(()=>{const e=document.getElementById('agendaEvents');return e.scrollHeight>e.clientHeight&&getComputedStyle(e).overflowY==='auto'}),h);
await p.evaluate(()=>{state.events=[];persist()});await p.waitForTimeout(500);h=await hs();check('PC: sin actividades quedan parejos',Math.abs(h[0]-h[1])<=2&&h[0]>300,h);

p=await open();await p.waitForTimeout(500);await p.evaluate(()=>{show('salud');switchHealthTab('mapa');zoneSelect('eyes')});await p.waitForTimeout(500);
check('Chequeos: la cita vencida se dice atrasada',await p.evaluate(()=>document.querySelector('#bodyNextCheck').parentElement.textContent.includes('Cita atrasada')));
await p.locator('#bodyRegister').click();await p.waitForTimeout(300);await p.locator('[data-when="6"]').click();
check('Chequeos: «En 6 meses» pone la fecha',await p.evaluate(()=>{const f=document.getElementById('modalForm');return f.elements.next.value===addMonths(f.elements.date.value,6)&&document.getElementById('modalTitle').textContent==='Registrar chequeo'}));
await submit(p,{amount:'700'});await p.waitForTimeout(500);
const made=await p.evaluate(()=>state.checkups.at(-1).id);await p.locator(`#bodyCheckHistory [data-check-view="${made}"]`).click();await p.locator('#modalForm [data-check-edit]').click();await p.waitForTimeout(300);await submit(p,{dx:'Revisión corregida',amount:'950'});await p.waitForTimeout(400);
check('Chequeos: corregir uno cambia también su monto en el mes',await p.evaluate(id=>{const c=state.checkups.find(x=>x.id===id),m=state.movements.filter(x=>x.checkId===id);return c.dx==='Revisión corregida'&&c.amount===950&&m.length===1&&m[0].amount===950&&m[0].name===c.name},made));
check('Chequeos: la lista por áreas marca lo atrasado',await p.evaluate(()=>{switchHealthTab('resumen');return document.querySelector('#vxBodyAreaList').textContent.includes('Atrasado')}));

p=await open();await p.waitForTimeout(500);await p.evaluate(()=>{show('salud');switchHealthTab('mapa');zoneSelect('eyes')});await p.waitForTimeout(500);
await p.locator('#bodySchedule').click();await p.waitForTimeout(400);await p.locator('[data-visit]').nth(1).click();
check('Visitas: el formulario es de chequeo y «En 1 mes» pone la fecha',await p.evaluate(()=>{const f=document.getElementById('modalForm');return document.getElementById('modalTitle').textContent==='Agendar chequeo'&&f.elements.date.value===addMonths(localToday(),1)&&f.elements.cat.closest('.field').hidden}));
const nEv=await p.evaluate(()=>state.events.length);await submit(p,{});await p.waitForTimeout(500);
check('Visitas: se guarda en salud y en la zona',await p.evaluate(n=>{const e=state.events.at(-1);return state.events.length===n+1&&e.cat==='health'&&e.zone==='eyes'&&e.date===addMonths(localToday(),1)},nEv));
const eid=await p.evaluate(()=>state.events.at(-1).id);await p.evaluate(id=>completeEvent(id),eid);await p.waitForTimeout(400);
check('Visitas: confirmar un chequeo enseña todo',await p.evaluate(()=>{const f=document.getElementById('modalForm');return document.getElementById('modalTitle').textContent==='Confirmar chequeo'&&!f.querySelector('details')&&!!f.elements.note.offsetParent&&!!f.elements.mood.offsetParent&&f.textContent.includes('¿Cuánto gastaste?')}));
await submit(p,{});await p.waitForTimeout(500);
check('Visitas: al confirmar queda en el historial de la zona',await p.evaluate(id=>state.checkups.some(c=>c.eventId===id&&c.zone==='eyes'),eid));

for(const device of ['iPhone 13','iPhone SE']){p=await open({device});await p.waitForTimeout(500);await p.click('.soma-nav [data-view=salud]',{force:true});await p.waitForTimeout(400);await p.locator('#vxBodyAreaList .vx-body-group-title').first().click();await p.waitForTimeout(400);
check('Cuerpo: zonas compactas en '+device,await p.evaluate(()=>{const r=[...document.querySelectorAll('#vxBodyAreaList .vx-zone-summary-row')].filter(e=>e.offsetParent);return r.length>=5&&r.every(e=>e.getBoundingClientRect().height<=80&&e.scrollWidth<=e.clientWidth+1)&&document.documentElement.scrollWidth<=innerWidth}))}

for(const device of ['iPhone 13','Desktop Chrome']){p=await open({device});await p.waitForTimeout(500);
const nav=()=>p.evaluate(()=>[...document.querySelectorAll('.soma-nav [data-view]')].map(b=>[b.getAttribute('aria-label'),b.getAttribute('aria-current'),b.hasAttribute('aria-selected')]));
let n=await nav();await p.evaluate(()=>show('salud'));const m=await nav();
check('Barra: botones con nombre y página actual en '+device,JSON.stringify(n)==='[["Hoy","page",false],["Cuerpo",null,false]]'&&JSON.stringify(m)==='[["Hoy",null,false],["Cuerpo","page",false]]',[n,m])}

for(const device of ['iPhone 13 landscape','iPhone SE landscape']){p=await open({device});await p.waitForTimeout(700);
check('Acostado: «Ya lo hice» se ve sin bajar, en '+device,await p.evaluate(()=>{const n=document.querySelector('.soma-nav').getBoundingClientRect();return [...document.querySelector('#view-hoy .intel-action').querySelectorAll('button')].every(b=>b.getBoundingClientRect().bottom<=n.top+1)&&document.documentElement.scrollWidth<=innerWidth}));
await p.evaluate(()=>registerCheck('eyes'));await p.waitForTimeout(700);
check('Acostado: el formulario enseña dos campos o más, en '+device,await p.evaluate(()=>[...document.querySelectorAll('#modalForm input,#modalForm select')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom<=innerHeight}).length>=2&&document.querySelector('#modal .dialog').scrollWidth<=innerWidth))}

p=await open({device:'iPhone SE'});await p.setViewportSize({width:320,height:568});await p.waitForTimeout(600);
const lines=q=>p.evaluate(q=>[...document.querySelectorAll(q)].map(e=>Math.round(e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight==='normal'?parseFloat(getComputedStyle(e).fontSize)*1.3:getComputedStyle(e).lineHeight))),q);
let l=await lines('#view-hoy .focus h2, #view-hoy .focus h3');check('320 px: el título principal cabe en dos líneas',l.length>0&&l[0]<=2,l);
await p.evaluate(()=>{show('salud');switchHealthTab('mapa');zoneSelect('mouth')});await p.waitForTimeout(600);l=await lines('#bodyLastCheck, #bodyNextCheck');
check('320 px: las fechas de la ficha van en una línea',l.every(n=>n===1)&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.ficha-hero .body-kpi b')].every(e=>e.scrollWidth<=e.clientWidth+1||getComputedStyle(e).display==='inline')),l);

p=await open({device:'iPhone 13'});await p.waitForTimeout(600);
const tapOut=()=>p.evaluate(()=>document.getElementById('modal').dispatchEvent(new MouseEvent('click',{bubbles:true}))),abierto=()=>p.evaluate(()=>!document.getElementById('modal').hidden);
await p.evaluate(()=>registerCheck('eyes'));await p.waitForTimeout(400);await tapOut();await p.waitForTimeout(500);
check('Formulario sin tocar: un toque fuera lo cierra',!(await abierto()));
await p.evaluate(()=>registerCheck('eyes'));await p.waitForTimeout(400);await p.fill('#modalForm [name=dx]','Algo escrito');await tapOut();await p.waitForTimeout(500);
check('Formulario con texto: un toque fuera no lo borra',await abierto()&&await p.inputValue('#modalForm [name=dx]')==='Algo escrito');
await p.click('#modalClose');await p.waitForTimeout(500);check('Y con × se cierra',!(await abierto()));

for(const device of ['iPhone 13','iPhone SE','Desktop Chrome']){p=await open({device});await p.waitForTimeout(600);await p.evaluate(()=>eventModal());await p.waitForTimeout(400);
check('Actividad: todos los campos a la vista en '+device,await p.evaluate(()=>{const f=document.getElementById('modalForm'),d=document.querySelector('#modal .dialog');return !f.querySelector('details')&&['name','date','time','amount','tipo','zone','cat','status','frequency','remind','place','note'].every(n=>f.elements[n].offsetParent)&&d.scrollWidth<=d.clientWidth+1&&f.textContent.includes('¿Cuánto vas a gastar?')}));
await p.selectOption('#modalForm [name=status]','done');check('Actividad: si ya pasó pregunta cuánto gastaste, en '+device,await p.evaluate(()=>document.getElementById('modalForm').textContent.includes('¿Cuánto gastaste?')))}

p=await open({device:'iPhone 13'});await p.waitForTimeout(600);
const abre=async k=>{await p.evaluate(()=>closeDialog());await p.waitForTimeout(400);await p.evaluate(()=>quickSheet());await p.waitForTimeout(300);await p.locator(`[data-quick=${k}]`).click();await p.waitForTimeout(600);
 return p.evaluate(()=>{const f=document.getElementById('modalForm');return {t:document.getElementById('modalTitle').textContent,plegado:!!f.querySelector('details'),dinero:f.elements.amount?.closest('.field').querySelector('label').textContent||'',boton:f.querySelector('[type=submit]').textContent}})};
let u=await abre('check');check('Uniforme: chequeo pregunta cuánto gastaste',u.dinero.startsWith('¿Cuánto gastaste?'),u);
u=await abre('event');check('Uniforme: «Una cita» abre como cita',u.t==='Agendar una cita'&&u.boton==='Agendar cita'&&!u.plegado&&u.dinero.startsWith('¿Cuánto vas a gastar?'),u);
u=await abre('invest');check('Uniforme: inversión pregunta cuánto gastaste',u.t==='Registrar una experiencia'&&u.dinero.startsWith('¿Cuánto gastaste?'),u);
u=await abre('give');check('Uniforme: «Una ayuda» abre como ayuda',u.t==='Registrar una ayuda'&&u.boton==='Registrar ayuda'&&u.dinero.startsWith('¿Cuánto gastaste?'),u);
u=await abre('goal');check('Uniforme: la meta enseña todo',!u.plegado&&await p.evaluate(()=>['impact','tradeoff','target','saved','horizon'].every(n=>document.getElementById('modalForm').elements[n]?.offsetParent)),u);

p=await open({seed:{[K]:JSON.stringify({...empty,movements:[{id:5,cat:'grow',name:'Curso',amount:900,date:'2026-12-02'}],events:[{id:6,cat:'grow',name:'Lectura',date:'2026-12-28',status:'planned'}]})}});await p.waitForTimeout(500);
check('Sin «Invertir en mí»: no aparece en ninguna parte visible',await p.evaluate(()=>{eventModal();const t=document.body.innerText+document.getElementById('modalForm').textContent;closeDialog();return !t.includes('Invertir en mí')&&state.categories.length===3}));
check('Lo que estaba allí pasa a experiencias, sin perder datos',await p.evaluate(()=>{const m=state.movements[0],e=state.events[0];return state.movements.length===1&&state.events.length===1&&m.cat==='live'&&m.amount===900&&m.catAntes==='grow'&&e.cat==='live'&&e.name==='Lectura'&&(localStorage.getItem('soma-antes-sin-invertir')||'').includes('"cat":"grow"')}));
check('Arriba solo dice soma, sin dibujo',await p.evaluate(()=>{const b=document.querySelector('.top .brand');return b.textContent.trim()==='soma'&&!b.querySelector('svg,img')}));

p=await open({device:'Desktop Chrome'});await p.waitForTimeout(600);
check('Teclado: el calendario es una sola parada de Tab',await p.evaluate(()=>document.querySelectorAll('#calendarDays [data-calday][tabindex="0"]').length===1&&document.querySelectorAll('#calendarDays [data-calday][tabindex="-1"]').length>27));
const day=()=>p.evaluate(()=>document.activeElement.dataset.calday);await p.focus('#calendarDays [tabindex="0"]');const d0=await day();await p.keyboard.press('ArrowRight');const d1=await day();await p.keyboard.press('ArrowDown');const d2=await day();await p.keyboard.press('ArrowUp');const d3=await day();
check('Teclado: las flechas mueven por días y semanas',d1>d0&&d2>d1&&d3===d1,[d0,d1,d2,d3]);
check('Cada pantalla tiene su título principal',await p.evaluate(()=>['view-hoy','view-salud','view-metas','view-inicio'].every(v=>document.getElementById(v).querySelector('h1'))));

// Caza de errores: cada uno se comprobó antes de corregirlo
const envia=async v=>{await p.evaluate(v=>{const f=document.getElementById('modalForm');for(const k in v)f.elements[k].value=v[k];f.requestSubmit()},v);await p.waitForTimeout(600)};
const donde=()=>p.evaluate(()=>currentView+'/'+healthTab+(history.state?.ficha?'/ficha':''));
const hace=n=>p.evaluate(n=>plusDays(localToday(),-n),n);
const cita=(o={})=>({[K]:JSON.stringify({...empty,events:[{id:41,name:'Vista anual',cat:'health',kind:'Vista',date:'2026-01-10',status:'planned',amount:1000,frequency:'Una vez',...o}]})});
for(const device of ['iPhone 13','Desktop Chrome']){p=await open({device,seed:{[K]:JSON.stringify({...empty,checkups:[{id:31,zone:'ears',name:'Audición',date:'2026-01-05',amount:0}]})}});await p.waitForTimeout(500);
 await p.click('#profileBtn');await p.waitForTimeout(400);const antesDe=await p.evaluate(()=>currentView);await p.locator('#modalForm .me-row').first().click();await p.waitForTimeout(500);check('Perfil: tocar un chequeo abre ese registro, en '+device,await p.locator('.line-view').isVisible());await p.click('#modalClose');await p.waitForTimeout(500);check('Perfil: al cerrarlo sigues donde estabas, en '+device,await p.evaluate(v=>currentView===v&&document.getElementById('modal').hidden,antesDe));
 await p.evaluate(()=>show('salud'));await p.waitForTimeout(300);await p.evaluate(()=>{switchHealthTab('mapa');zoneSelect('eyes')});await p.waitForTimeout(500);check('Ficha: se abre, en '+device,await donde()==='salud/mapa/ficha',await donde());
 await p.click('#backMap');await p.waitForTimeout(600);check('Ficha: «‹ Resumen» vuelve, en '+device,await donde()==='salud/resumen',await donde());
 await p.evaluate(()=>show('hoy'));await p.waitForTimeout(500);await p.evaluate(()=>quickSheet());await p.waitForTimeout(400);await p.click('[data-quick=check]');await p.waitForTimeout(500);await p.click('#modalClose');await p.waitForTimeout(700);check('«+ Un chequeo» y cancelar te deja donde estabas, en '+device,(await donde()).startsWith('hoy'),await donde());
 await p.evaluate(()=>quickSheet());await p.waitForTimeout(400);await p.click('[data-quick=check]');await p.waitForTimeout(500);await envia({zone:'heart',dx:'Presión',amount:'50'});await p.waitForTimeout(400);
 check('«+ Un chequeo» y guardar enseña su ficha, en '+device,await donde()==='salud/mapa/ficha'&&await p.locator('#bodyZoneTitle').textContent()==='Corazón',await donde())}
await p.click('.soma-nav [data-view=salud]');await p.waitForTimeout(600);check('Tocar «Cuerpo» dentro de una ficha vuelve al resumen',await donde()==='salud/resumen',await donde());

p=await open({seed:cita()});await p.waitForTimeout(500);await p.evaluate(()=>completeEvent(41));await p.waitForTimeout(300);await envia({date:await hace(3),amount:'1200'});
check('Cita hecha: el calendario enseña lo que se gastó',await p.evaluate(()=>{calMonth='2026-01';renderAgenda();return document.getElementById('agendaEvents').textContent.includes('1,200')}));
await p.evaluate(()=>eventModal(41));await p.waitForTimeout(300);await envia({amount:'1500'});check('Cita hecha: corregir el monto corrige el gasto y el chequeo',await p.evaluate(()=>state.movements[0].amount===1500&&state.checkups[0].amount===1500));
await p.evaluate(()=>{show('salud');switchHealthTab('mapa');zoneSelect('eyes')});await p.locator('#bodyCheckHistory [data-check-view]').click();await p.locator('#modalForm [data-check-edit]').click();await p.waitForTimeout(300);await envia({amount:'900'});check('Chequeo de una cita: corregirlo corrige el gasto',await p.evaluate(()=>state.movements[0].amount===900));
await p.evaluate(()=>{window.confirm=()=>true;document.querySelector('#view-salud [data-check-view]').click();document.querySelector('.line-del').click()});await p.waitForTimeout(300);check('Chequeo de una cita: borrarlo no deja el gasto suelto',await p.evaluate(()=>!state.checkups.length&&!state.movements.length&&state.events.length===1));

p=await open({seed:cita({kind:'General',frequency:'Semanal'})});await p.waitForTimeout(500);await p.evaluate(()=>completeEvent(41));await p.waitForTimeout(300);await envia({date:await hace(3),zone:'heart'});
check('Chequeo general: se elige el área y cuenta en Cuerpo',await p.evaluate(()=>state.checkups[0]?.zone==='heart'));
check('Repetición atrasada: la siguiente no nace vencida',await p.evaluate(()=>state.events.length===2&&state.events[1].date>=localToday()));

p=await open({device:'iPhone 13',seed:{[K]:JSON.stringify(empty)}});await p.waitForTimeout(500);await p.evaluate(()=>invest(null,'give'));await p.waitForTimeout(300);await envia({name:'Ayuda visible',amount:'300'});
check('Una ayuda guardada se ve en el calendario',(await p.locator('#agendaEvents').innerText()).includes('Ayuda visible')&&await p.locator('#agendaListCount').textContent()==='1 actividad',await p.locator('#agendaEvents').innerText());
await p.locator('#agendaEvents [data-editmove]').click();await p.waitForTimeout(300);check('Y se puede corregir',await p.locator('#modalTitle').textContent()==='Editar ayuda');await p.evaluate(()=>{window.confirm=()=>true});await p.click('#deleteMovement');await p.waitForTimeout(500);check('Y se puede eliminar',await p.evaluate(()=>state.movements.length===0));
await p.evaluate(()=>registerCheck('ears'));await p.waitForTimeout(300);await envia({next:await hace(9)});check('Próxima visita antes del chequeo: avisa y no cierra',await p.evaluate(()=>!document.getElementById('modal').hidden&&!state.checkups.length&&document.getElementById('toast').textContent.includes('próxima visita')));
check('«Sin aviso» no pone aviso y los de todo el día suenan a las 9',await p.evaluate(()=>{const f=o=>calendarFile({id:1,name:'x',date:'2027-01-10',time:'',...o});return !f({remind:0}).includes('VALARM')&&f({remind:3}).includes('TRIGGER:-PT63H')&&f({remind:3,time:'10:00'}).includes('TRIGGER:-P3D')}));

for(const device of ['iPhone 13','Desktop Chrome']){p=await open({device});await p.waitForTimeout(500);
check('Hoy: las imágenes de las metas empiezan a la misma altura, en '+device,await p.evaluate(()=>new Set([...document.querySelectorAll('.hoy-goal')].map(b=>Math.round(b.querySelector('svg').getBoundingClientRect().top-b.getBoundingClientRect().top))).size===1))}

// Recorrido de interfaz: legibilidad y composición
for(const device of ['iPhone 13','Desktop Chrome']){p=await open({device});await p.waitForTimeout(500);const chicos=[];
for(const paso of [()=>show('hoy'),()=>show('salud'),()=>{switchHealthTab('mapa');zoneSelect('eyes')},()=>show('metas'),()=>document.querySelector('[data-own-goal]').click(),()=>eventModal(1),()=>registerCheck('eyes'),()=>quickSheet()]){await p.evaluate(paso);await p.waitForTimeout(250);
 chicos.push(...await p.evaluate(()=>[...document.querySelectorAll('.view.active *,#modal:not([hidden]) *')].filter(e=>e.checkVisibility()&&!e.closest('svg,#hoyRing')&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<12).map(e=>e.tagName+'.'+e.className+':'+e.textContent.trim().slice(0,20))))}
check('Ningún texto por debajo de 12 px, en '+device,!chicos.length,[...new Set(chicos)].slice(0,8));
await p.evaluate(()=>eventModal(1));await p.waitForTimeout(250);check('Editar: los botones caben en una fila, en '+device,await p.evaluate(()=>new Set([...document.querySelectorAll('#modalForm .dialog-buttons .btn')].map(b=>b.offsetTop)).size===1))}
await p.evaluate(()=>{closeDialog();show('hoy')});await p.waitForTimeout(500);await p.evaluate(()=>show('metas'));await p.waitForTimeout(400);await p.locator('[data-own-goal]').first().click();await p.waitForTimeout(400);
check('PC: el detalle de una meta está centrado',await p.evaluate(()=>{const r=document.getElementById('goalInspector').getBoundingClientRect();return r.width>600&&Math.abs(r.left-(document.documentElement.clientWidth-r.right))<3}));

// Experiencia de uso
for(const device of ['iPhone 13','Desktop Chrome']){p=await open({device,seed:cita({date:await p.evaluate(()=>plusDays(localToday(),-5))})});await p.waitForTimeout(500);
await p.locator('#view-hoy [data-reprogram]').first().click();await p.waitForTimeout(300);check('Reprogramar pide solo día y hora, en '+device,await p.locator('#modalForm input:visible').count()===2);
await p.locator('#modalForm [data-visit]').nth(1).click();await p.locator('#modalForm [type=submit]').click();await p.waitForTimeout(600);check('Reprogramar: tres toques y listo, en '+device,await p.evaluate(()=>state.events[0].date===plusDays(localToday(),7)&&document.getElementById('modal').hidden));
await p.locator('#toast button').click();await p.waitForTimeout(400);check('Deshacer la reprogramación, en '+device,await p.evaluate(()=>state.events[0].date===plusDays(localToday(),-5)&&JSON.parse(localStorage.getItem('vive-bienestar-v2')).events[0].date===state.events[0].date));
await p.evaluate(()=>completeEvent(41));await p.waitForTimeout(300);await envia({});await p.locator('#toast button').click();await p.waitForTimeout(400);check('Deshacer un «Ya lo hice», en '+device,await p.evaluate(()=>state.events[0].status==='planned'&&!state.movements.length&&!state.checkups.length));
await p.evaluate(()=>{const d=isoDay(new Date()).slice(0,8)+'15';selectedDay=null;document.querySelector(`[data-calday="${d}"]`).click()});await p.waitForTimeout(700);check('Tocar un día deja ver su lista, en '+device,await p.evaluate(()=>document.querySelector('.agenda-list-panel').getBoundingClientRect().top<innerHeight*.6))}
{const pos=()=>p.evaluate(()=>[...document.querySelectorAll('[data-calday]')].map(b=>Math.round(b.getBoundingClientRect().top+scrollY)).join());await p.evaluate(()=>{selectedDay=null;renderAgenda()});await p.waitForTimeout(200);const a=await pos();await p.locator('[data-calday]').nth(12).click();await p.waitForTimeout(300);check('PC: elegir un día no mueve el calendario',a===await pos(),[a.slice(0,30),(await pos()).slice(0,30)])}
await p.evaluate(()=>{state.events=[];selectedDay=null;renderAgenda();const d=isoDay(new Date()).slice(0,8)+'16';document.querySelector(`[data-calday="${d}"]`).click()});await p.locator('[data-day-add]').click();await p.waitForTimeout(300);check('Día vacío: se añade algo a ese día',(await p.inputValue('#modalForm [name=date]')).endsWith('-16'));
await p.fill('#modalForm [name=name]','A medias');await p.keyboard.press('Escape');await p.waitForTimeout(300);check('Esc no borra lo que estabas escribiendo',await p.inputValue('#modalForm [name=name]')==='A medias'&&await abierto());
await p.evaluate(()=>{persist();document.getElementById('modal').hidden});await p.click('#modalClose');await p.waitForTimeout(400);
await p.evaluate(()=>{state.goals.push({id:77,title:'Meta de prueba',why:'',saved:0,target:0,origin:'',icon:'',type:'custom',status:'explorando'});persist();show('metas')});await p.waitForTimeout(400);await p.locator('[data-own-goal="77"]').click();await p.waitForTimeout(300);await p.locator('[data-goal-delete]').click();await p.waitForTimeout(300);await p.locator('#toast button').click();await p.waitForTimeout(300);check('Deshacer una meta eliminada',await p.evaluate(()=>state.goals.some(g=>g.id===77)));

// Esquema de salud: tipos cerrados, diagnóstico e historial
p=await open({seed:{[K]:JSON.stringify({...empty,checkups:[{id:1,zone:'eyes',name:'Consulta visual',date:'2025-03-01',amount:5}],movements:[{id:2,checkId:1,cat:'health',name:'Consulta visual',date:'2025-03-01',amount:5}]})}});
check('Historial: un registro antiguo sigue igual, sin tipo inventado',await p.evaluate(()=>{const c=state.checkups[0];return c.name==='Consulta visual'&&!('tipo' in c)&&document.getElementById('healthHistory').textContent.includes('Consulta visual')}));
await p.evaluate(()=>registerCheck('knees'));await p.waitForTimeout(200);
check('Tipo: es una lista cerrada',await p.evaluate(()=>{const f=document.getElementById('modalForm');return f.elements.tipo.tagName==='SELECT'&&f.elements.tipo.options.length===TIPOS.length&&!f.elements.name}));
await submit(p,{tipo:'cirugia',date:'2025-05-14',amount:'100',dx:'<b>Menisco</b>',info:'Reposo'});
check('Registro: guarda tipo, diagnóstico y referencia',await p.evaluate(()=>{const c=state.checkups.at(-1);return c.tipo==='cirugia'&&c.dx==='<b>Menisco</b>'&&c.info==='Reposo'&&c.name==='Cirugía · Rodillas'&&!document.querySelector('.check-dx b')}));
await p.evaluate(()=>registerCheck('general'));await p.waitForTimeout(200);await submit(p,{tipo:'vacuna'});
check('Todo el cuerpo no cuenta como área',await p.evaluate(()=>document.getElementById('vxHealthStats').textContent.includes('2 / 18')));
await p.reload();await p.waitForTimeout(600);
check('Historial: por años y conserva todo al recargar',await p.evaluate(()=>{const y=[...document.querySelectorAll('[data-hist-year]')];return y.length===2&&y[0].open&&!y[1].open&&y[0].dataset.histYear>y[1].dataset.histYear&&state.checkups[1].dx==='<b>Menisco</b>'}));
await p.evaluate(()=>{show('salud');switchHealthTab('resumen');openHistory()});await p.selectOption('#histTipo','cirugia');
check('Historial: filtra por tipo',await p.evaluate(()=>document.querySelectorAll('#healthHistory .body-history-row').length===1));
await p.selectOption('#histTipo','all');await p.locator('[data-hist-year="2025"] summary').click();await p.locator('#healthHistory [data-check-view="1"]').click();await p.locator('#modalForm [data-check-edit]').click();await p.waitForTimeout(200);await submit(p,{tipo:'consulta',zone:'head'});
check('Corregir: clasifica lo antiguo sin cambiarle el nombre',await p.evaluate(()=>{const c=state.checkups[0];return c.tipo==='consulta'&&c.zone==='head'&&c.name==='Consulta visual'&&state.movements[0].zone==='head'}));
await p.evaluate(()=>scheduleCheck('eyes'));await p.waitForTimeout(200);await p.selectOption('#modalForm [name=tipo]','procedimiento');
check('Agendar: el nombre sigue al tipo',await p.inputValue('#modalForm [name=name]')==='Procedimiento · Ojos y visión');
await submit(p,{date:await today(p),place:'Clínica'});await p.evaluate(()=>completeEvent(state.events.at(-1).id));await p.waitForTimeout(200);
check('Confirmar: no repite lo que ya se sabe',await p.evaluate(()=>{const f=document.getElementById('modalForm').elements;return !f.tipo&&!f.zone&&!!f.dx}));await submit(p,{dx:'Todo bien'});
check('Confirmar: pasa al historial con su tipo',await p.evaluate(()=>{const c=state.checkups.at(-1);return c.tipo==='procedimiento'&&c.dx==='Todo bien'&&c.info==='Clínica'&&c.zone==='eyes'}));
check('El diagnóstico no aparece en Hoy ni en el calendario exportado',await p.evaluate(()=>{show('hoy');selectedDay=localToday();renderAgenda();return !document.getElementById('view-hoy').textContent.includes('Todo bien')&&!calendarFile(state.events.at(-1)).includes('Todo bien')}));

// Línea de tiempo y archivos
p=await open({seed:{[K]:JSON.stringify({...empty,checkups:[1,2,3].map(i=>({id:i,zone:'mouth',tipo:'consulta',name:'Consulta · Boca y dientes',dx:'Diagnóstico '+i,date:`202${i+2}-05-0${i}`,amount:0}))})}});
await p.evaluate(()=>registerCheck('mouth'));await p.waitForTimeout(200);
const png=Buffer.from(await p.evaluate(()=>{const c=document.createElement('canvas');c.width=2400;c.height=1200;c.getContext('2d').fillRect(0,0,2400,1200);return c.toDataURL().split(',')[1]}),'base64');
await p.setInputFiles('#fileInput',[{name:'placa.png',mimeType:'image/png',buffer:png},{name:'informe.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')},{name:'falso.pdf',mimeType:'application/pdf',buffer:Buffer.from('hola')}]);await p.waitForTimeout(900);
check('Archivos: acepta imagen y PDF, y rechaza un PDF falso',await p.locator('.file-chip').count()===2);
await submit(p,{tipo:'imagen',date:'2026-01-10',dx:'Caries'});await p.reload();await p.waitForTimeout(600);await p.evaluate(()=>{show('salud');switchHealthTab('mapa');zoneSelect('mouth')});await p.waitForTimeout(500);
check('Línea de tiempo: en orden, con sus cuadritos iguales',await p.evaluate(()=>{const l=[...document.querySelectorAll('.line-card')],b=[...l[0].querySelectorAll('.file-box')].map(x=>x.getBoundingClientRect());return l.length===4&&l[0].textContent.includes('Caries')&&l[3].textContent.includes('Diagnóstico 1')&&b.length===2&&Math.abs(b[0].height-b[1].height)<1&&document.documentElement.scrollWidth<=innerWidth}));
check('Archivos: la imagen sigue al recargar, reducida a 1600 px',await p.evaluate(()=>document.querySelector('.line-card img').naturalWidth)===1600);
await p.locator('.line-card').first().click();await p.waitForTimeout(300);await p.locator('[data-line-move="-1"]').click();
check('Línea de tiempo: izquierda va a lo anterior',(await p.locator('.line-view').innerText()).includes('Diagnóstico 3'));
await p.keyboard.press('ArrowRight');check('Línea de tiempo: derecha vuelve a lo reciente y ahí termina',(await p.locator('.line-view').innerText()).includes('Caries')&&await p.locator('[data-line-move="1"]').isDisabled());
await p.waitForTimeout(200);check('Archivos: el PDF se puede abrir',await p.evaluate(()=>[...document.querySelectorAll('.line-view [data-file-link]')].every(a=>a.href.startsWith('blob:'))));
await p.locator('.line-view [data-photo]').click();await p.waitForTimeout(400);
check('Imagen: se abre a pantalla completa y se acerca al tocarla',await p.evaluate(()=>{const v=document.getElementById('photoView'),i=document.getElementById('photoImg'),a=i.getBoundingClientRect().width;document.getElementById('photoZoom').click();return v.open&&i.naturalWidth===1600&&i.getBoundingClientRect().width>a*2}));
await p.goBack();await p.waitForTimeout(300);check('Imagen: atrás vuelve al registro, no lo cierra',await p.evaluate(()=>!document.getElementById('photoView').open&&!document.getElementById('modal').hidden&&!!document.querySelector('.line-view')));
await p.locator('.line-view [data-photo]').click();await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.waitForTimeout(300);check('Imagen: Esc también vuelve al registro',await p.evaluate(()=>!document.getElementById('photoView').open&&!document.getElementById('modal').hidden));
{const bajadas=[];p.on('download',d=>bajadas.push(d.suggestedFilename()));await p.locator('[data-share]').click();await p.waitForTimeout(700);check('Archivos: se pueden sacar de soma con su fecha',bajadas.length===2&&bajadas.every(n=>n.startsWith('2026-01-10'))&&bajadas.some(n=>n.endsWith('.pdf')),bajadas)}
await p.click('#modalClose');const guardados=()=>p.evaluate(()=>fileDo('readonly',o=>o.count()));
await p.locator('#bodyCheckHistory [data-check-view]').first().click();await p.locator('.line-del').click();await p.waitForTimeout(300);const antes=await guardados();await p.locator('#toast button').click();await p.waitForTimeout(400);
check('Archivos: «Deshacer» los recupera',antes===2&&await p.locator('.line-card img').count()===1);
await p.reload();await p.waitForTimeout(600);const sigue=await guardados();await p.evaluate(()=>{show('salud');switchHealthTab('mapa');zoneSelect('mouth')});await p.locator('#bodyCheckHistory [data-check-view]').first().click();await p.locator('.line-del').click();await p.waitForTimeout(300);await p.reload();await p.waitForTimeout(700);
check('Archivos: lo borrado se elimina del teléfono, lo guardado no',sigue===2&&await guardados()===0,[sigue,await guardados()]);

// Confirmar una cita con su resultado
p=await open({seed:{[K]:JSON.stringify({...empty,events:[{id:6,cat:'health',tipo:'analisis',zone:'heart',name:'Laboratorio · Corazón',date:'2026-01-02',status:'planned',amount:0}]})}});
await p.evaluate(()=>completeEvent(6));await p.waitForTimeout(300);await p.setInputFiles('#fileInput',{name:'resultado.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4')});await p.waitForTimeout(400);await submit(p,{dx:'Colesterol normal'});
check('Confirmar una cita guarda también su PDF',await p.evaluate(()=>{const c=state.checkups[0];return c.files.length===1&&c.files[0].type==='pdf'&&c.dx==='Colesterol normal'}));

// Hoy: lo de hoy va primero
p=await open({seed:{[K]:JSON.stringify(empty)}});
await p.evaluate(()=>{const t=localToday(),ev=(id,name,date,time='',status='planned')=>({id,cat:'health',tipo:'consulta',zone:'skin',name,date,time,status,amount:0,kind:'',place:'',note:'',frequency:'Una vez',remind:3});state.events=[ev(1,'Vieja',plusDays(t,-40)),ev(2,'La de hoy',t,'13:05'),ev(3,'Lejana',plusDays(t,40),'09:00')];hoyOpen=false;selectedDay=null;agendaCat='all';calMonth=t.slice(0,7);persist()});await p.waitForTimeout(200);
check('Hoy: la cita de hoy manda sobre la atrasada',await p.evaluate(()=>document.getElementById('intelTitle').textContent==='Hoy tienes una cita'&&document.querySelector('.intel-action').textContent.includes('La de hoy')&&document.querySelector('.intel-action').textContent.includes('a la 1:05 p. m.')&&document.getElementById('hoyMore').textContent.startsWith('Ver ')));
check('Hoy: las atrasadas y la siguiente siguen a un toque',await p.evaluate(()=>{document.getElementById('hoyMore').click();const t=document.getElementById('intelActions').textContent;return t.includes('Vieja')&&t.includes('Lejana')}));
check('Actividades: grupos en orden, sin perder ninguna',await p.evaluate(()=>{const t=localToday(),b=state.events[1];state.events=[{...b,id:1,name:'Hecha',status:'done'},{...b,id:2,name:'De hoy'},{...b,id:3,name:'Otra de hoy',time:'08:00'}];renderAgenda();const g=[...document.querySelectorAll('.agenda-group')].map(x=>x.textContent),n=[...document.querySelectorAll('#agendaEvents .name')].map(x=>x.textContent);return g.join()==='Hoy,Ya pasó'&&n.join()==='Otra de hoy,De hoy,Hecha'}));
check('La hora se lee en 12 horas',await p.evaluate(()=>[hora('00:05'),hora('12:00'),hora('16:30'),hora('')].join('|')==='12:05 a. m.|12:00 p. m.|4:30 p. m.|'));

// Historial: registrar desde arriba
p=await open({});await p.evaluate(()=>{show('salud')});await p.waitForTimeout(300);
check('Historial: no ocupa el resumen',!await p.locator('#healthHistory').isVisible()&&await p.locator('#vxBodyAreaList').isVisible());
await p.click('#histOpen',{timeout:5000});await p.waitForTimeout(200);check('Historial: el botón de arriba lo abre solo a él',await p.locator('#healthHistory').isVisible()&&!await p.locator('#vxBodyAreaList').isVisible()&&!await p.locator('#healthNewCheck').isVisible());
await p.locator('#healthHistory [data-check-view]').first().click();await p.waitForTimeout(300);await p.click('#modalClose');await p.waitForTimeout(400);check('Historial: cerrar un registro te deja en el historial',await p.locator('#healthHistory').isVisible());
await p.goBack();await p.waitForTimeout(300);check('Historial: atrás vuelve al resumen',!await p.locator('#healthHistory').isVisible()&&await p.evaluate(()=>currentView==='salud'));
await p.click('#histOpen');await p.click('#histBack');await p.waitForTimeout(300);check('Historial: «Resumen» también',await p.locator('#vxBodyAreaList').isVisible());
await p.click('#histOpen');await p.waitForTimeout(200);await p.evaluate(()=>show('hoy'));await p.waitForTimeout(500);await p.evaluate(()=>show('salud'));await p.waitForTimeout(400);check('Historial: al ir a Hoy y volver, Cuerpo abre en el resumen',await p.locator('#vxBodyAreaList').isVisible());
await p.click('#histOpen');await p.waitForTimeout(200);await p.click('#histNew',{timeout:5000});await p.waitForTimeout(300);
check('Historial: el botón de arriba abre el registro',await p.locator('#modalTitle').textContent()==='Registrar chequeo');

// Registrar: el área se elige y una cita pendiente no se anota dos veces
p=await open({seed:{[K]:JSON.stringify({...empty,events:[{id:8,cat:'health',tipo:'consulta',zone:'mouth',name:'Consulta · Boca y dientes',date:'2026-01-05',status:'planned',amount:0}]})}});
await p.evaluate(()=>show('salud'));await p.waitForTimeout(200);await p.click('#healthNewCheck');await p.waitForTimeout(300);await submit(p,{amount:'10'});
check('Registrar: sin elegir área no se guarda en una al azar',await p.evaluate(()=>!state.checkups.length&&!document.getElementById('modal').hidden&&document.querySelector('#modalForm [name=zone]').value===''));
await p.selectOption('#modalForm [name=zone]','heart');const sinCita=await p.locator('.cita-pendiente').isVisible();await p.selectOption('#modalForm [name=zone]','mouth');
check('Registrar: avisa de la cita pendiente solo en su área',!sinCita&&await p.locator('.cita-pendiente').isVisible());
await p.locator('.cita-pendiente button').click();await p.waitForTimeout(300);await submit(p,{amount:'500'});
check('Registrar: «Es esta» confirma la cita, sin duplicar',await p.evaluate(()=>state.events[0].status==='done'&&state.checkups.length===1&&state.checkups[0].zone==='mouth'));
await p.evaluate(()=>{switchHealthTab('mapa');zoneSelect('mouth');registerCheck(zoneInView())});await p.waitForTimeout(200);check('Registrar: desde una ficha ya viene su área',await p.evaluate(()=>document.querySelector('#modalForm [name=zone]').value==='mouth'));

// Mi peso
p=await open({seed:{[K]:JSON.stringify(empty)}});await p.evaluate(()=>show('salud'));await p.waitForTimeout(200);await p.click('#pesoOpen');await p.waitForTimeout(200);
check('Peso: vacío invita a anotar',await p.locator('#weightBox .line-empty').isVisible()&&!await p.locator('#vxBodyAreaList').isVisible());
await p.click('#weightBox .line-empty');await p.waitForTimeout(200);await submit(p,{weight:'180',date:'2026-01-10'});await p.waitForTimeout(300);
await p.click('#pesoNew');await p.waitForTimeout(200);await submit(p,{weight:'177.5',date:'2026-02-10'});await p.waitForTimeout(300);
check('Peso: guarda libras exactas, dibuja la evolución y dice el cambio',await p.evaluate(()=>{const t=document.getElementById('weightBox').innerText;return !!document.querySelector('#weightChart polyline')&&t.includes('177.5')&&t.includes('180 lb')&&t.includes('−2.5 lb')&&state.weights[0].kg===81.647}));
await p.click('#pesoNew');await p.waitForTimeout(200);await submit(p,{weight:'0.2'});check('Peso: un valor imposible no se guarda',await p.evaluate(()=>state.weights.length===2&&!document.getElementById('modal').hidden));
await submit(p,{weight:'176',date:'2026-02-10'});await p.waitForTimeout(300);check('Peso: el mismo día se cambia, no se repite',await p.evaluate(()=>state.weights.length===2&&toUnit(state.weights[1].kg)===176));
await p.locator('#toast button').click();await p.waitForTimeout(300);check('Peso: y se puede deshacer',await p.evaluate(()=>toUnit(state.weights[1].kg)===177.5));
await p.locator('[data-weight]').first().click();await p.waitForTimeout(200);await submit(p,{weight:'80',unit:'kg'});await p.waitForTimeout(300);check('Peso: en kilos se convierte todo',(await p.locator('#weightBox').innerText()).includes('81.6 kg')&&(await p.locator('.weight-now').innerText()).includes('80'));
await p.reload();await p.waitForTimeout(600);await p.evaluate(()=>{show('salud');openPane('peso')});await p.waitForTimeout(300);check('Peso: sigue ahí al recargar',await p.locator('[data-weight]').count()===2);
await p.evaluate(()=>{window.confirm=()=>true});await p.locator('[data-weight]').first().click();await p.waitForTimeout(200);await p.click('[data-weight-delete]');await p.waitForTimeout(400);check('Peso: se puede borrar y sigues en Mi peso',await p.evaluate(()=>state.weights.length===1&&paneOn()==='peso'));
await p.goBack();await p.waitForTimeout(300);check('Peso: atrás vuelve al resumen',await p.locator('#vxBodyAreaList').isVisible());
await p.evaluate(()=>show('hoy'));await p.waitForTimeout(300);await p.evaluate(()=>quickSheet());await p.waitForTimeout(300);await p.click('[data-quick=weight]');await p.waitForTimeout(400);await submit(p,{weight:'79',unit:'kg'});await p.waitForTimeout(500);await p.locator('#toast button').click();await p.waitForTimeout(500);check('Peso: desde «+» se guarda y «Ver» lo abre',await p.locator('.weight-now').isVisible()&&await p.evaluate(()=>state.weights.length===2));
await p.evaluate(()=>show('hoy'));await p.waitForTimeout(400);await p.click('#profileBtn');await p.waitForTimeout(300);await p.click('[data-me-weight]');await p.waitForTimeout(700);check('Perfil: el peso lleva a Mi peso',await p.locator('.weight-now').isVisible());await p.goBack();await p.waitForTimeout(400);check('Perfil: y atrás vuelve al resumen de Cuerpo',await p.locator('#vxBodyAreaList').isVisible());
p=await open({seed:{[K]:JSON.stringify(empty)}});await p.evaluate(()=>{show('salud');openHistory()});await p.waitForTimeout(200);await p.click('[data-hist-first]');await p.waitForTimeout(200);check('Historial vacío: invita a registrar',await p.locator('#modalTitle').textContent()==='Registrar chequeo');
p=await open({seed:{[K]:JSON.stringify(empty)}});await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{const t=localToday();state.events.push({id:71,cat:'health',tipo:'consulta',zone:'mouth',name:'Sin costo',date:t,time:'',status:'planned',amount:0,frequency:'Una vez',place:'',kind:'General'},{id:72,cat:'health',tipo:'consulta',zone:'eyes',name:'Con costo',date:t,time:'',status:'planned',amount:2500,frequency:'Una vez',place:'Clínica',kind:'General'});persist();show('hoy')});await p.waitForTimeout(400);
{const t=await p.locator('#view-hoy').innerText();check('Actividades: sin costo no muestra RD$0',!/RD\$0(?![\d,.])/.test(t),t.slice(0,300));check('Actividades: con costo lo muestra junto al lugar',t.includes('Clínica · RD$2,500'));
const chicos=await p.evaluate(()=>['profileBtn','themeBtn','agendaToday','agendaAdd'].filter(i=>{const q=document.getElementById(i).getBoundingClientRect();return q.height<44||q.width<44}));check('Teléfono: los botones de arriba y del calendario miden al menos 44 px',!chicos.length,chicos.join())}
p=await open({seed:{[K]:JSON.stringify(empty)}});await p.evaluate(()=>{const d=new Date();d.setMonth(d.getMonth()+2,5);const iso=d.toISOString().slice(0,10);state.events.push({id:81,cat:'health',tipo:'consulta',zone:'mouth',name:'Consulta dental',date:iso,time:'10:00',status:'planned',amount:0,frequency:'Una vez',place:'',kind:'General'});state.checkups.push({id:82,zone:'eyes',tipo:'consulta',name:'Consulta visual',date:plusDays(localToday(),-62),dx:'',amount:0,files:[]});persist();show('hoy')});await p.waitForTimeout(400);
{const t=await p.locator('#view-hoy').innerText();check('Hoy: la hora no termina en dos puntos',/a las 10:00 a\. m\./.test(t)&&!/m\.\./.test(t));await p.click('.next-month');await p.waitForTimeout(400);check('Mes vacío: lleva a la próxima cita',(await p.locator('#agendaEvents').innerText()).includes('Consulta dental'));
await p.evaluate(()=>{show('salud');switchHealthTab('resumen')});await p.waitForTimeout(300);check('Cuerpo: el grupo cerrado dice qué áreas tienen registros',(await p.locator('.group-names:visible').allTextContents()).join('|').startsWith('Ojos y visión|Sin chequeos'));
await p.evaluate(()=>{switchHealthTab('mapa');zoneSelect('eyes');toast('Guardado en tu línea de tiempo')});await p.waitForTimeout(300);const pisa=await p.evaluate(()=>{const t=document.getElementById('toast').getBoundingClientRect(),hit=q=>{const r=document.querySelector(q).getBoundingClientRect();return r.width&&t.top<r.bottom&&t.bottom>r.top&&t.left<r.right&&t.right>r.left};return [t.height<60,!hit('#backMap'),!hit('#smartPill')]});check('Aviso: en una línea, sin tapar volver ni la barra',pisa.every(Boolean),pisa.join())}
p=await open({seed:{[K]:JSON.stringify(empty)}});await p.evaluate(()=>registerCheck(''));await p.waitForTimeout(300);await p.click('#modalForm button[type=submit]');await p.waitForTimeout(200);
{const e=()=>p.locator('.field-error').allTextContents(),sel='#modalForm select[name=zone]';check('Avisos: el campo que falta lo dice debajo y en español',(await e()).join()==='Elige una opción.',(await e()).join());
check('Avisos: el foco va al campo que falta y queda unido al aviso',await p.evaluate(q=>{const x=document.querySelector(q);return document.activeElement===x&&x.getAttribute('aria-invalid')==='true'&&!!document.getElementById(x.getAttribute('aria-describedby').split(' ').pop())},sel));
await p.selectOption(sel,'eyes');check('Avisos: al completarlo desaparece',!(await e()).length&&!await p.locator(sel+'[aria-invalid]').count());
await p.click('#modalForm button[type=submit]');await p.waitForTimeout(400);check('Avisos: y entonces guarda',await p.evaluate(()=>state.checkups.length===1));
await p.evaluate(()=>{closeDialog();weightModal()});await p.waitForTimeout(500);await p.fill('#modalForm [name=weight]','0');await p.fill('#modalForm [name=date]','2999-01-01');await p.click('#modalForm button[type=submit]');await p.waitForTimeout(200);const t=(await e()).join('|');check('Avisos: marca todos los campos a la vez',/1 o más/.test(t)&&/no puede pasar del/.test(t),t);
await p.locator('#modalForm [name=weight]').tap();await p.keyboard.press('Backspace');await p.keyboard.type('18');await p.waitForTimeout(250);await p.keyboard.type('0');await p.waitForTimeout(250);check('Avisos: corregir en el teléfono no cierra el teclado',await p.evaluate(()=>{const w=document.querySelector('#modalForm [name=weight]');return document.activeElement===w&&w.value.endsWith('180')&&!w.hasAttribute('aria-invalid')}))}
p=await open({seed:{[K]:JSON.stringify(empty)}});{const mal=await p.evaluate(()=>[...ZONES.map(z=>z.id),'general'].filter(z=>!ZONE_ART[z]||!zoneIcon(z).includes('<path d="M')));check('Iconos: cada área tiene el suyo',!mal.length,mal.join());
await p.evaluate(()=>{show('salud');switchHealthTab('resumen')});await p.waitForTimeout(300);check('Iconos: los 18 del resumen son dibujos propios',await p.locator('#vxBodyAreaList .vx-zone-icon svg').count()===18);
await p.evaluate(()=>{state.goals.push({id:78,title:'Rara',why:'',saved:0,target:0,origin:'',icon:'<b>',type:'toString',status:'explorando'});show('metas');renderGoals()});check('Iconos: una meta de tipo desconocido usa el general',await p.locator('#view-metas .goal-icon svg path[d^="M"]').count()>0)}
p=await open({seed:{[K]:JSON.stringify({...empty,weights:[{id:1,date:'2026-01-01',kg:'<img src=x>'},{id:2,date:'2026-01-02',kg:70},null]})}});check('Peso: un dato dañado se aparta y queda copia',await p.evaluate(()=>state.weights.length===1&&JSON.parse(localStorage.getItem('soma-recuperacion')).length===1));

// Ficha: lo tuyo primero y todo se toca
p=await open({seed:{[K]:JSON.stringify({...empty,events:[{id:5,cat:'health',zone:'mouth',name:'Limpieza',date:'2026-01-02',status:'planned',amount:0}]})}});
await p.evaluate(()=>{show('salud');switchHealthTab('mapa');zoneSelect('mouth')});await p.waitForTimeout(400);
check('Ficha vacía: invita a empezar, antes que los consejos',await p.evaluate(()=>{const a=document.querySelector('#bodyCheckHistory .line-empty'),b=document.querySelector('.body-talk');return !!a&&a.getBoundingClientRect().top<b.getBoundingClientRect().top}));
await p.click('[data-kpi=next]');await p.waitForTimeout(300);check('Ficha: la cita atrasada se toca y se resuelve ahí',await p.locator('#modalForm [data-complete="5"]').isVisible()&&await p.locator('#modalForm [data-reprogram="5"]').isVisible());
await p.click('#modalClose');await p.waitForTimeout(300);await p.click('#bodyCheckHistory .line-empty');await p.waitForTimeout(300);await submit(p,{dx:'Todo bien'});await p.waitForTimeout(500);
check('Ficha: lo recién guardado se señala en la línea',await p.locator('.line-card.is-new').count()===1);
await p.click('[data-kpi=last]');await p.waitForTimeout(300);check('Ficha: el último chequeo se abre al tocarlo',(await p.locator('.line-view').innerText()).includes('Todo bien')&&await p.evaluate(()=>document.getElementById('modal').contains(document.activeElement)));

// Adaptable: historial y ficha en cada tamaño
p=await open({device:'Desktop Chrome',seed:{[K]:JSON.stringify({...empty,checkups:[{id:1,zone:'mouth',tipo:'imagen',name:'Imagen · Boca y dientes',dx:'Caries en dos piezas del lado derecho',date:'2026-05-01',amount:25000}]})}});
for(const [w,h] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){await p.setViewportSize({width:w,height:h});await p.evaluate(()=>{show('salud');switchHealthTab('resumen')});await p.waitForTimeout(250);
const r=await p.evaluate(()=>{const hp=document.getElementById('health-panel-resumen').classList;hp.add('ver-historial');const row=document.querySelector('#healthHistory .check-open').getBoundingClientRect(),box=document.getElementById('healthHistory').getBoundingClientRect();hp.remove('ver-historial');const g=[...document.querySelectorAll('.vx-body-group')].map(e=>e.getBoundingClientRect()),n=document.querySelector('.soma-nav').getBoundingClientRect();return {texto:row.width/box.width,hueco:Math.round(Math.max(...g.map(x=>x.right))-g.at(-1).right),menu:n.top,centro:Math.abs(n.left+n.width/2-innerWidth/2),desborde:document.documentElement.scrollWidth-innerWidth}});
check('Adaptable: Cuerpo aprovecha el ancho a '+w+' px',r.texto>.65&&r.hueco<=1&&r.desborde<=0&&(w<761||(r.menu<40&&r.centro<12)),r);
await p.evaluate(()=>{switchHealthTab('mapa');zoneSelect('mouth')});await p.waitForTimeout(250);
const f=await p.evaluate(()=>{const a=document.querySelector('.ficha-hero').getBoundingClientRect(),l=document.getElementById('bodyCheckHistory').getBoundingClientRect();return {lado:l.left>=a.right,desborde:document.documentElement.scrollWidth-innerWidth}});
check('Adaptable: la línea de tiempo va '+(w>960?'al lado':'debajo')+' a '+w+' px',f.lado===(w>960)&&f.desborde<=0,f)}

// Repetición personalizada y gasto previsto
p=await open({seed:{[K]:JSON.stringify(empty)}});await p.evaluate(()=>eventModal(null,{date:'2026-01-31'}));
check('Cita: pregunta cuánto vas a gastar',await p.evaluate(()=>{const a=document.querySelector('#modalForm [name=amount]');return a.offsetParent&&a.closest('.field').textContent.includes('¿Cuánto vas a gastar?')&&a.value===''}));
check('Repetición: el número solo aparece si la personalizas',!await p.locator('[name=everyN]').isVisible());
await p.selectOption('[name=frequency]','otra');check('Personalizada propone cada 2 meses',await p.locator('[name=everyN]').isVisible()&&await p.inputValue('[name=everyN]')==='2'&&await p.inputValue('[name=everyUnit]')==='meses');
await p.fill('[name=everyN]','0');await submit(p,{name:'Dentista'});check('No acepta repetir cada 0',await p.evaluate(()=>state.events.length===0));
await p.fill('[name=everyN]','2');await submit(p,{name:'Dentista',amount:'2500'});check('Guarda la repetición y el gasto previsto',await p.evaluate(()=>state.events[0].frequency==='Cada 2 meses'&&state.events[0].amount===2500));
await p.evaluate(()=>eventModal(state.events[0].id));check('Al editar la recuerda',await p.inputValue('[name=frequency]')==='otra'&&await p.inputValue('[name=everyN]')==='2');await p.selectOption('[name=frequency]','Una vez');await submit(p);check('Y se puede quitar',await p.evaluate(()=>state.events[0].frequency==='Una vez'));
check('Las fechas caen bien, también a fin de mes',await p.evaluate(()=>[repeatDate('2026-01-31','Cada 1 mes',1),repeatDate('2026-01-31','Cada 2 meses',1),repeatDate('2026-01-31','Cada 10 días',1),repeatDate('2026-01-31','Cada 3 semanas',2),repeatDate('2024-02-29','Cada 1 año',1),repeatDate('2026-01-31','Trimestral',1),repeatDate('2026-01-31','Semanal',1),repeatDate('2026-01-31','Una vez',1),repeatDate('2026-01-31','Cada x',1)].join())==='2026-02-28,2026-03-31,2026-02-10,2026-03-14,2025-02-28,2026-04-30,2026-02-07,,');
await p.evaluate(()=>{const d=plusDays(localToday(),-1);state.events=[{...state.events[0],date:d,frequency:'Cada 45 días'}];persist();completeEvent(state.events[0].id)});await submit(p);check('Al completarla nace la siguiente',await p.evaluate(()=>{const n=state.events.find(e=>e.status==='planned');return n.date===plusDays(localToday(),44)&&n.frequency==='Cada 45 días'&&n.amount===2500}));

// Carga con internet lento: sin saltos
for(const device of ['iPhone 13','Desktop Chrome'])for(const dentro of [true,false]){const c=await browser.newContext({...devices[device],serviceWorkers:'block'}),l=await c.newPage();await l.route('https://*.supabase.co/**',r=>r.abort());if(dentro)await l.addInitScript(s=>localStorage.setItem('soma-nube',s),SESION);await l.addInitScript(()=>{window.__s=0;new PerformanceObserver(x=>x.getEntries().forEach(e=>{if(!e.hadRecentInput)__s+=e.value})).observe({type:'layout-shift',buffered:true})});
const n=await c.newCDPSession(l);await n.send('Network.enable');await n.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:90000});await l.goto(URL_);await l.waitForTimeout(1200);const salto=await l.evaluate(()=>__s);
check(`Carga lenta: ${dentro?'la app':'la entrada'} no salta, en `+device,salto<=.1&&await l.locator(dentro?'#intelTitle':'#gateForm').isVisible(),salto);await c.close()}

// Cambio de día y registro de fallos (al final: el fallo se provoca a propósito)
const ctx=await browser.newContext(devices['iPhone 13']);await ctx.clock.install({time:new Date('2030-01-31T23:00:00')});const q=await ctx.newPage();await q.goto(URL_);await q.clock.runFor(800);
await ctx.clock.setSystemTime(new Date('2030-02-01T08:00:00'));await q.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
check('H16 al volver otro día se actualiza el mes',await q.evaluate(()=>state.referenceMonth==='2030-02'&&calMonth==='2030-02'));
await q.evaluate(()=>{document.body.addEventListener('fallo',()=>{throw new Error('prueba')},{once:true});document.body.dispatchEvent(new Event('fallo'))});
check('H25 un fallo queda registrado y avisado',await q.evaluate(()=>localStorage.getItem('soma-errores').includes('prueba')&&document.getElementById('toast').textContent.startsWith('Algo falló')));
await ctx.close();

const errors=[...new Set(all.flatMap(p=>p.errors))];check('Sin errores de ejecución ni bloqueos de la política de contenido',!errors.length,errors);
console.log(`\n${passed} pasan, ${failed.length} fallan`);failed.forEach(f=>console.log(' - '+f));await browser.close();server.close();process.exit(failed.length?1:0)})().catch(e=>{console.error(e);process.exit(2)});
