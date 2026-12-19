const $=id=>document.getElementById(id), num=id=>+$(id).value, esc=v=>String(v??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';'),money=v=>v.toFixed(2)+' $',fmt=(t)=>new Date(t+10800000).toISOString().slice(0,19).replace('T',' '), opt=(v,l)=>'<option value="'+v+'">'+l+'</option>'
let S=JSON.parse(localStorage.replay1||'null')||{sym:'EURUSD',month:'2026-12',start:10000,lev:100,fee:0,slip:0,mode:'Свободный',date:'2026-12-07T11:00',lines:[],log:[],events:[],layers:['Сетка'],balance:10000},D,N,base,scale,pip,unit,run=false,offset=0,count=innerWidth<700?52:108,anchor,cursor,map,loaded=false
if(localStorage.theme?.includes('dark'))document.body.className='dark'
$('tf').innerHTML=[1,3,5,10,15,30,60,120,180,300,600,900,1800,2700,3600,7200,10800,14400,21600,28800,43200,86400,604800].map(v=>opt(v,v<60?v+'с':v<3600?v/60+'м':v<86400?v/3600+'ч':v===86400?'1Д':'1Н')).join('')
$('tf').value=S.tf||300
$('speed').innerHTML=[.25,.5,1,2,5,10,30,60,100,500].map(v=>opt(v,v+'×')).join('');$('speed').value=60
const T=i=>base+D.getUint32(i*10,true),B=i=>D.getUint32(i*10+4,true)/scale,A=i=>B(i)+D.getUint16(i*10+8,true)/scale,P=v=>v.toFixed(Math.log10(scale))
function find(t){let l=0,h=N;while(l<h){let m=(l+h)>>1;if(T(m)<t)l=m+1;else h=m}return Math.min(l,N-1)}
function save(){if(!loaded||window.testing)return;S.tf=num('tf');try{localStorage.replay1=JSON.stringify(S)}catch{$('hint').textContent='Хранилище заполнено. Экспортируйте JSON'}}
async function load(s){
 pause();if(window.busy)return;window.busy=true;let old=loaded;loaded=false;$('hint').textContent='Распаковка тиков…'
 try{
 let data;if(s.month==='2026-12'&&s.sym==='EURUSD'){let r=await fetch('EURUSD2026-12.bin')
 if(!r.ok)throw Error('Нет локального архива')
 data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }else data=await archive(s)
 if(!data.byteLength||data.byteLength%10)throw Error('Формат')
 D=new DataView(data);N=data.byteLength/10;S=s;base=Date.parse(S.month+'-01T00:00Z');scale=factor(S.sym);pip=10/scale;unit=scale===100000?100000:({XAUUSD:100,XAGUSD:5000,BTCUSD:1,ETHUSD:1}[S.sym]||1000)
 S.i??=S.random?Math.floor(N*(.1+Math.random()*.7)):find(Date.parse(S.date+'+03:00'))
 S.i=Math.min(S.i,N-1);S.begin??=T(S.i);S.peak??=S.start;S.dd??=0;offset=0;anchor=cursor=null;loaded=true;$('symbol').textContent=S.sym;$('tf').value=S.tf||300;for(let id of ['sl','tp','price']){$(id).value='';$(id).placeholder=P(B(S.i))};render()
 }catch(e){loaded=old;$('hint').textContent='Ошибка загрузки. '+e.message;alert('Не удалось открыть '+s.sym+' '+s.month+'. Проверьте доступность архива и подключение. '+e.message)}finally{window.busy=false}
}
function popup(html){pause();$('content').innerHTML=html;$('modal').showModal()}
function field(id,l,v,type='number'){return '<label>'+l+'<input id="'+id+'" type="'+type+'" value="'+esc(v)+'"></label>'}
function setup(){popup('<h2>Сессия</h2><p>В комплекте EUR/USD за 1–19 декабря 2026 по Москве. Другие месяцы и дополнительные рынки загружаются напрямую из Exness. Одна сессия охватывает один календарный месяц UTC.</p><div class="row"><label>Рынок<select id="market">'+markets.map(x=>opt(x,x)).join('')+'</select></label>'+field('dateIn','Старт · МСК',S.date,'datetime-local')+'</div><div class="row">'+field('capital','Баланс $',S.start)+field('lev','Плечо 1 к',S.lev)+'</div><div class="row">'+field('fee','Комиссия $ / лот за круг',S.fee)+field('slip','Скольжение, пипсы',S.slip)+'</div><label>Режим<select id="mode"><option>Свободный</option><option>Экзамен</option><option>Проп</option></select></label><small>Экзамен требует обоснование. Проп — цель +10%, лимит дня 5%, общий 10% от старта. Случайный старт скрывает дату на графике.</small><p class="row"><button class="primary" onclick="fresh(false)">Новая сессия</button><button onclick="fresh(true)">Случайный старт</button></p><hr><button onclick="download()">Сохранить JSON</button><label>Восстановить сессию из JSON<input type="file" accept=".json" onchange="restore(this)"></label>');$('market').value=S.sym;$('mode').value=S.mode}
function fresh(random){let start=num('capital'),date=$('dateIn').value,lev=num('lev'),fee=num('fee'),slip=num('slip')
if(date<'2024-01-01'||date>'2026-12-19T00:55'||!date||!(start>0&&lev>=1&&fee>=0&&slip>=0))return alert('Проверьте параметры')
if((S.log.length||S.o)&&!confirm('Заменить текущую сессию? Сначала сохраните JSON.'))return
$('modal').close();load({start,balance:start,sym:$('market').value,date,month:date.slice(0,7),lev,fee,slip,mode:$('mode').value,random,lines:[],log:[],events:[],layers:S.layers})}
async function restore(el){try{let s=JSON.parse(await el.files[0].text()).session;if(!['EURUSD','GBPUSD','USOIL','XAUUSD'].includes(s.sym)||!/^\d{4}-\d{2}$/.test(s.month)||!Number.isInteger(s.i)||s.i<0||!Array.isArray(s.log))throw Error();if(confirm('Заменить сессию данными JSON?')){$('modal').close();load(s)}}catch{alert('Неверный JSON')}}
function pause(){run=false;$('play').textContent='▶︎ Старт'}
let target,prev
function toggle(){if(run)return pause();if(!loaded||S.end)return;run=true;prev=performance.now();target=T(S.i);$('play').textContent='Ⅱ Пауза';loop(prev)}
function loop(t){if(!run)return;if(t-prev>=80){target+=Math.min(t-prev,500)*num('speed');prev=t;if(S.i<N-1&&T(S.i+1)-T(S.i)>1800000)target=T(S.i+1);advance(target)}if(run)requestAnimationFrame(loop)}
function step(bar){pause();if(!loaded)return;let f=num('tf')*1000;advance(bar?Math.max((Math.floor(T(S.i)/f)+1)*f,T(Math.min(N-1,S.i+1))):T(Math.min(N-1,S.i+1)),!bar)}
function jump(){pause();let m=+prompt('На сколько минут вперёд?',60);if(m>0)advance(T(S.i)+m*60000)}
function advance(t,one=false){if(S.end)return;offset=0;while(S.i<N-1&&T(S.i+1)<=t){S.i++;if(check()||one)break}if(S.i===N-1){pause();S.end='Конец архива'}render()}
const decimal=v=>/^\d+(?:[.,]\d+)?$/.test(String(v).trim())?Number(String(v).trim().replace(',','.')):NaN
function readPrice(v){let x=decimal(v);return Math.abs(x*scale-Math.round(x*scale))<1e-6?x:NaN}
function plan(d){
 let kind=$('kind').value,q=d===1?A(S.i):B(S.i),entry=kind==='Market'?q:readPrice($('price').value),risk=decimal($('risk').value)
 let fill=entry+(kind==='Limit'?0:d*S.slip*pip)
 let stop=window.testing?fill-d*num('autoSL')*pip:readPrice($('sl').value),take=window.testing?fill+d*num('autoTP')*pip:readPrice($('tp').value)
 if(!(risk>0&&risk<=100&&stop>0&&take>0&&entry>0))return {error:'Введите цены с точностью до '+Math.log10(scale)+' знаков и риск до 100%'}
 if((entry-stop)*d<=0||(take-fill)*d<=0)return {error:d===1?'Long требует SL ниже входа и TP выше входа':'Short требует SL выше входа и TP ниже входа'}
 if(kind==='Market'&&((d===1?B(S.i):A(S.i))-stop)*d<=0)return {error:'Стоп уже достигнут с учётом спреда'}
 if(kind!=='Market'&&(entry-q)*d*(kind==='Stop'?1:-1)<=0)return {error:'Проверьте цену входа для '+kind}
 let cost=unit*((fill-stop)*d+S.slip*pip)+S.fee,qty=Math.floor(S.balance*risk/cost+1e-8)/100
 if(!(qty>0))return {error:'Сумма риска слишком мала для такого стопа'}
 let margin=qty*unit*fill/S.lev
 if(margin>S.balance)return {error:'Недостаточно маржи. Уменьшите риск'}
 return {qty,kind,entry,stop,take,risk,margin,loss:qty*cost,profit:qty*(unit*((take-fill)*d-S.slip*pip)-S.fee)}
}
const pnl=o=>o.active?((o.d===1?B(S.i):A(S.i))-o.entry)*o.d*unit*o.qty-o.qty*S.fee:0
function eventLog(action){S.events.push({action,time:T(S.i),bid:B(S.i),ask:A(S.i),order:{...S.o}})}
function order(d){if(!loaded||S.o||S.end)return
let {qty,kind,entry,stop,take,risk,error}=plan(d),why=$('why').value.trim()
if(error)return window.testing?null:alert(error)
if(S.mode==='Экзамен'&&!why)return alert('Укажите обоснование')
S.o={qty,d,kind,entry,why,strategy:$('strategy').value,stop,take,risk,sl:Math.abs(entry-stop)/pip,tp:Math.abs(entry-take)/pip,tf:num('tf'),placed:T(S.i),id:S.events.length+1};eventLog('Заявка');check();render()}
function check(){
let o=S.o,t=T(S.i),day=Math.floor((t+10800000)/86400000)
if(day!==S.day){S.day=day;S.openDay=S.balance}
if(!o)return false
let q=o.d===1?A(S.i):B(S.i),hit=false
if(!o.active){
 if(o.kind!=='Market'&&(q-o.entry)*o.d*(o.kind==='Stop'?1:-1)<0)return false
 let p=q+o.d*S.slip*pip;o.entry=o.kind==='Limit'?(o.d===1?Math.min(o.entry,p):Math.max(o.entry,p)):p
 if(o.qty*unit*o.entry/S.lev>S.balance){eventLog('Нет маржи');delete S.o;pause();return true}
 Object.assign(o,{active:true,time:t,stop:o.stop??(o.entry-o.d*o.sl*pip),take:o.take??(o.entry+o.d*o.tp*pip),mae:0,mfe:0,bid:B(S.i),ask:A(S.i),balance:S.balance});eventLog('Вход');hit=true;pause()
}
if(o.trail){let p=(o.d===1?B(S.i):A(S.i))-o.d*o.trail*pip;if((p-o.stop)*o.d>0)o.stop=p}
let v=pnl(o),eq=S.balance+v,price=o.d===1?B(S.i):A(S.i)
o.mae=Math.min(o.mae,v);o.mfe=Math.max(o.mfe,v);S.peak=Math.max(S.peak,eq);S.dd=Math.max(S.dd,1-eq/S.peak)
let reason=eq<=o.qty*unit*o.entry/S.lev*.5?'Stop Out':(price-o.stop)*o.d<=1e-10?'SL':(price-o.take)*o.d>=-1e-10?'TP':''
if(S.mode==='Проп'&&(eq<=S.openDay-S.start*.05||eq<=S.start*.9))reason=S.end='Лимит проп-счёта'
if(reason){exitTrade(reason);return true}return hit}
function exitTrade(reason='Ручное',fraction=1){
 pause();let o=S.o;if(!o)return
 if(o.active){let qty=o.qty*fraction,exit=(o.d===1?B(S.i):A(S.i))-o.d*S.slip*pip,net=(pnl(o)-S.slip*pip*unit*o.qty)*fraction
 S.balance+=net;S.log.push({...o,qty,exit,closed:T(S.i),net,reason,after:S.balance,exitBid:B(S.i),exitAsk:A(S.i),commission:S.fee*qty})
 S.peak=Math.max(S.peak,S.balance);if(fraction===1)S.dd=Math.max(S.dd,1-S.balance/S.peak)
 if(S.mode==='Проп'&&S.balance>=S.start*1.1&&fraction===1)S.end='Цель достигнута'}
 eventLog(reason);if(fraction===1)delete S.o;else o.qty*=1-fraction;render()}
function trail(){let v=+prompt('Трейлинг, пипсы (0 выключает)',S.o.sl);if(v>=0){S.o.trail=v;eventLog('Трейлинг');render()}}
function edit(k){let o=S.o,v=k==='be'?o.entry:readPrice(prompt('Новая цена',P(o[k])))
if(!(v>0))return
if((v-(o.d===1?B(S.i):A(S.i)))*o.d*(k==='take'?1:-1)<=0)return alert('Уровень уже достигнут. Проверьте цену.')
o[k==='be'?'stop':k]=v;eventLog(k);check();render()}
function render(){if(!loaded||window.testing)return;let i=S.i,o=S.o,v=o?pnl(o):0
$('cash').textContent='Баланс '+money(S.balance)+'   ·   Капитал '+money(S.balance+v)
$('quote').textContent=P(B(i));$('time').textContent=(S.random?fmt(T(i)).slice(11):fmt(T(i)))+' МСК'
$('spread').textContent='Спред '+((A(i)-B(i))/pip).toFixed(1)
let risk=decimal($('risk').value)
$('budget').textContent=risk>0&&risk<=100?money(S.balance*risk/100):'—'
let d=decimal($('sl').value)<decimal($('tp').value)?1:-1,preview=plan(d)
$('calc').textContent=!$('sl').value||!$('tp').value?'Bid '+P(B(i))+' · Ask '+P(A(i)):preview.error||((d===1?'Long':'Short')+' · SL −'+money(preview.loss)+' · TP '+money(preview.profit)+' · Маржа '+money(preview.margin))
$('pos').innerHTML=(S.end?'<b>'+esc(S.end)+'</b><br>':'')+(o?'<b>'+(o.d===1?'Long':'Short')+' @ '+P(o.entry)+'</b><br>'+(o.active?money(v)+'<div class="row"><button onclick="edit(\'stop\')">SL '+P(o.stop)+'</button><button onclick="edit(\'take\')">TP '+P(o.take)+'</button></div><p class="row"><button onclick="edit(\'be\')">Б/У</button><button onclick="exitTrade(\'Часть\',.5)">−50%</button></p><button onclick="trail()">Трейлинг</button> ':'Ожидает исполнения · ')+'<button onclick="exitTrade()">'+(o.active?'Закрыть':'Отменить')+'</button>':'Нет открытых позиций')
draw();save()}
document.querySelector('aside').oninput=render;window.addEventListener('pagehide',save)
const cv=$('chart'),c=cv.getContext('2d'),has=k=>S.layers.includes(k)
let cache,cacheD,cacheF,last
function candles(f){
 if(cacheD!==D||cacheF!==f||last>S.i){cache=[];last=-1;cacheD=D;cacheF=f}
 for(let i=last+1;i<=S.i;i++){let t=Math.floor(T(i)/f)*f,p=B(i),b=cache.at(-1)
 if(!b||b.t!==t)cache.push({t,o:p,c:p,l:p,h:p,v:1})
 else{b.h=Math.max(p,b.h);b.l=Math.min(p,b.l);b.c=p;b.v++}}
 last=S.i;return cache}
function settings(){popup('<h2>Слои графика</h2>'+['Сетка','EMA 20','SMA 50','Тиковый объём','Сессии','BSL / SSL','FVG','Сделки'].map(k=>'<p><input type="checkbox" '+(has(k)?'checked':'')+' onchange="layer(this)"> '+k+'</p>').join('')+'<small>BSL и SSL — максимум и минимум 20 предыдущих свечей. FVG — разрыв между первой и третьей закрытыми свечами. Это разметка по цене. Сессии — ориентиры по UTC: Азия 0–8, Лондон 8–13, Нью-Йорк 13–21.</small>')}
function layer(e){let k=e.parentNode.textContent.trim();S.layers=S.layers.filter(x=>x!==k);if(e.checked)S.layers.push(k);render()}
function zoom(k){count=Math.max(15,Math.min(450,Math.round(count*k)));draw()}
function draw(){
 if(!loaded)return
 contexts();let W=cv.clientWidth,H=cv.clientHeight,r=devicePixelRatio,style=getComputedStyle(document.body),col=k=>style.getPropertyValue('--'+k).trim(),w=W-72,h=H-26
 cv.width=W*r;cv.height=H*r;c.scale(r,r);c.font='11px Arial'
 let f=num('tf')*1000,all=candles(f);offset=Math.max(0,Math.min(offset,all.length-1))
 let end=all.length-offset,start=Math.max(0,end-count),a=all.slice(start,end),n=a.length,dx=w/(n+3),x=i=>(i+1)*dx,hi=Math.max(...a.map(b=>b.h)),lo=Math.min(...a.map(b=>b.l)),range=Math.max(hi-lo,pip*4)
 hi+=range*.14;lo-=range*(has('Тиковый объём')?.32:.14)
 let y=p=>h*(hi-p)/(hi-lo),idx=t=>{let l=0,u=n;while(l<u){let m=(l+u)>>1;if(a[m].t+f<=t)l=m+1;else u=m}return t<a[0].t?-1:l}
 map=(u,v)=>({t:a[Math.min(n-1,Math.max(0,Math.round(u/dx)-1))].t,p:hi-v/h*(hi-lo),dx})
 function line(u,v,j,k,color,d=[]){c.strokeStyle=color;c.setLineDash(d);c.beginPath();c.moveTo(u,v);c.lineTo(j,k);c.stroke();c.setLineDash([])}
 function txt(t,u,v,color=col('mut')){c.fillStyle=color;c.fillText(t,u,v)}
 function level(p,label,color){let v=y(p);if(v<0||v>h)return;line(0,v,w,v,color,[4,3]);c.fillStyle=color;c.fillRect(w,v-9,72,18);txt(P(p),w+5,v+4,'white');txt(label,6,v-4,color)}
 for(let j=1;j<8;j++){let v=h*j/8;if(has('Сетка'))line(0,v,w,v,col('line'));txt(P(hi-j/8*(hi-lo)),w+5,v+4)}
 let vmax=Math.max(...a.map(b=>b.v))
 a.forEach((b,i)=>{let u=x(i),color=col(b.c>=b.o?'up':'dn'),hour=new Date(b.t).getUTCHours()
 if(has('Сессии')){c.fillStyle=hour<8?'#9649fe0c':hour<13?'#007aff10':hour<21?'#fc950010':'transparent';c.fillRect(u-dx/2,0,dx,h)}
 if(i%Math.ceil(79/dx)===0){if(has('Сетка'))line(u,0,u,h,col('line'));txt(fmt(b.t).slice(f>=3600000&&!S.random?5:11,f>=3600000&&!S.random?10:f<60000?19:16),u-5,H-8)}
 if(has('FVG')&&i>1&&i<n-1){let z=a[i-2];if(z.h<b.l||z.l>b.h){c.fillStyle='#6189ed35';c.fillRect(u-dx,y(z.h<b.l?z.h:z.l),dx*4,y(z.h<b.l?b.l:b.h)-y(z.h<b.l?z.h:z.l))}}
 line(u,y(b.h),u,y(b.l),color);c.fillStyle=color;c.fillRect(u-dx*.34,y(Math.max(b.o,b.c)),Math.max(1,dx*.68),Math.max(1,Math.abs(y(b.c)-y(b.o))))
 if(has('Тиковый объём')){c.globalAlpha=.35;c.fillRect(u-dx*.35,h,dx*.7,-h*.12*b.v/vmax);c.globalAlpha=1}})
 for(let len of [20,50])if(has(len===20?'EMA 20':'SMA 50')){let avg,prev;for(let j=Math.max(0,start-120);j<end;j++){avg=len===20?(avg??all[j].c)*19/21+all[j].c*2/21:all.slice(Math.max(0,j-49),j+1).reduce((s,b)=>s+b.c,0)/Math.min(50,j+1);if(j>start&&j>=len-1)line(x(j-start-1),y(prev),x(j-start),y(avg),len===20?'#ff9426':'#8865f9');prev=avg}}
 if(has('BSL / SSL')&&end>20){let z=all.slice(end-21,end-1);level(Math.max(...z.map(b=>b.h)),'BSL','#8464df');level(Math.min(...z.map(b=>b.l)),'SSL','#8464df')}
 if(has('Сделки'))for(let o of S.log){if(idx(o.closed)>=0&&idx(o.time)<n)line(x(idx(o.time)),y(o.entry),x(idx(o.closed)),y(o.exit),col(o.net>0?'up':'dn'),[3,2])}
 for(let l of S.lines.concat(anchor&&cursor?[{...anchor,b:map(...cursor)}]:[])){
 let {a:p,b:q,k,color}=l,u=x(idx(p.t)),v=y(p.p),j=x(idx(q.t)),z=y(q.p)
 if(k==='Уровень')level(p.p,'',color)
 else if(k==='Вертикаль')line(u,0,u,h,color)
 else if(k==='Текст')txt(l.text,u,v,color)
 else if(k==='Фибоначчи')for(let t of [0,.236,.382,.5,.618,.705,.79,1]){line(u,v+(z-v)*t,j,v+(z-v)*t,color);txt(t,j,v+(z-v)*t,color)}
 else if(['Тренд','Луч','Линейка'].includes(k)){if(k==='Луч'&&j!==u){z=v+(z-v)*(w-u)/(j-u);j=w}line(u,v,j,z,color);if(k==='Линейка')txt(((q.p-p.p)/pip).toFixed(1)+' pip · '+Math.round((q.t-p.t)/1000)+'s',u,v-5,color)}
 else if(k.endsWith('RR')){let d=Math.abs(z-v)*(k==='Long RR'?1:-1);c.fillStyle='#dc49613b';c.fillRect(u,v,j-u,d);c.fillStyle='#00897138';c.fillRect(u,v,j-u,-2*d);txt('1 : 2',u,v,color)}
 else{c.fillStyle=color+'26';c.fillRect(u,v,j-u,z-v);c.strokeStyle=color;c.strokeRect(u,v,j-u,z-v);txt(k,u,v-4,color)}
 }
 if(S.o&&!offset){let o=S.o;level(o.entry,'Вход',col('blue'));if(o.active){level(o.stop,'SL',col('dn'));level(o.take,'TP',col('up'))}}
 level(a.at(-1).c,'',col(a.at(-1).c>=a.at(-1).o?'up':'dn'))
 let b=a.at(-1)
 if(cursor){let [u,v]=cursor,m=map(u,v);b=a[idx(m.t)]||b;line(u,0,u,h,col('mut'),[3,3]);level(m.p,'',col('mut'))}
 $('hint').textContent=($('tool').value==='Курсор'?'':anchor?'Вторая точка · ':'Первая точка · ')+fmt(b.t).slice(11)+'   O '+P(b.o)+'   H '+P(b.h)+'   L '+P(b.l)+'   C '+P(b.c)+'   · '+b.v+' тиков'}
let drag,points=new Map(),dist
cv.onpointerdown=e=>{if(!map)return;cv.setPointerCapture(e.pointerId);points.set(e.pointerId,e.clientX);drag=[e.offsetX,offset,e.offsetY];if(points.size===2){dist=Math.abs([...points.values()][0]-e.clientX);drag=null}}
cv.onpointermove=e=>{if(!map)return;cursor=[e.offsetX,e.offsetY];if(points.has(e.pointerId))points.set(e.pointerId,e.clientX)
if(points.size===2){let [a,b]=points.values(),d=Math.abs(a-b);if(d>5&&Math.abs(d-dist)>6){zoom(dist/d);dist=d}return}
if(drag&&$('tool').value==='Курсор')offset=drag[1]+Math.round((e.offsetX-drag[0])/map(0,0).dx);draw()}
cv.onpointerup=e=>{points.delete(e.pointerId);let k=$('tool').value;if(drag&&k!=='Курсор'){let b=map(e.offsetX,e.offsetY);anchor??={a:map(drag[0],drag[2]),color:$('color').value,k}
 if(['Уровень','Вертикаль','Текст'].includes(k)||Math.abs(b.t-anchor.a.t)>0||Math.abs(e.offsetY-drag[2])>4||anchor.wait){S.lines.push({...anchor,b,text:k==='Текст'?prompt('Заметка')||'':''});anchor=null;$('tool').selectedIndex=0}else anchor.wait=true}
 drag=null;cursor=null;render()}
cv.onpointercancel=()=>{points.clear();drag=null};cv.onpointerleave=()=>{cursor=null;draw()};cv.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.12:.9)}
new ResizeObserver(draw).observe(cv)
function summary(){let a=S.log,w=a.filter(o=>o.net>0),g=w.reduce((s,o)=>s+o.net,0),l=g-S.balance+S.start
return {'Результат':money(S.balance-S.start),'Доходность':((S.balance/S.start-1)*100).toFixed(2)+'%','Просадка':(100*S.dd).toFixed(2)+'%','Закрытий':a.length,'Прибыльных':a.length?(100*w.length/a.length).toFixed(1)+'%':'—','Profit factor':l>.00001?(g/l).toFixed(2):'—'}}
function journal(){if(!loaded)return;let a=S.log,b=[S.start,...a.map(o=>o.after)],min=Math.min(...b),max=Math.max(...b),groups=new Map()
for(let o of a)for(let k of [o.strategy,o.d===1?'Long':'Short',fmt(o.time).slice(11,13)+' ч МСК',fmt(o.closed).slice(0,10)])groups.set(k,(groups.get(k)||0)+o.net)
popup('<h2>Журнал · '+esc(S.sym)+'</h2><div class="stats">'+Object.entries(summary()).map(([k,v])=>'<div><small>'+k+'</small><h3>'+v+'</h3></div>').join('')+'</div><p>Баланс · частичные выходы учитываются отдельно</p><svg viewBox="0 0 500 90" width="100%"><polyline fill="none" stroke="#3479ef" stroke-width="2" points="'+b.map((v,i)=>[5+i*490/Math.max(1,b.length-1),82-74*(v-min)/(max-min||1)].join(',')).join(' ')+'"/></svg><div class="row"><button class="primary" onclick="download()">↓ Разбор JSON</button><button onclick="download(true)">↓ CSV</button></div><table><tr><th>МСК</th><th>Вход / выход</th><th>Итог</th><th>Заметка</th></tr>'+a.map((o,i)=>'<tr><td>'+fmt(o.time).slice(5)+'<br>'+esc(o.strategy)+'</td><td>'+(o.d===1?'Long':'Short')+' '+P(o.entry)+'<br>'+esc(o.reason)+' '+P(o.exit)+'</td><td>'+money(o.net)+'</td><td><button onclick="note('+i+')">'+esc(o.note||'＋')+'</button></td></tr>').reverse().join('')+'</table><h3>По стратегии, направлению, часу входа и дню выхода</h3>'+[...groups].map(([k,v])=>'<p>'+esc(k)+' · '+money(v)+'</p>').join(''))}
function note(i){let o=S.log[i],t=prompt('Эмоции, ошибки, выводы',o.note||'');if(t!==null)o.note=t;save();journal()}
function download(csv=false){if(!loaded)return;save();let keys=['id','strategy','why','d','tf','time','entry','bid','ask','qty','stop','take','closed','exit','exitBid','exitAsk','commission','net','after','mae','mfe','reason','note']
let text=csv?'\ufeff'+[keys,...S.log.map(o=>keys.map(k=>['time','closed'].includes(k)?fmt(o[k]):o[k]))].map(row=>row.map(x=>'"'+(typeof x==='string'&&/^\s*[=+@-]/.test(x)?"'":'')+String(x??'').replaceAll('"','""')+'"').join(';')).join('\r\n'):JSON.stringify({version:1,source:'Exness ticks',timezone:'epoch ms UTC, display Moscow',now:T(S.i),contract:unit,pip,summary:summary(),session:S},null,2)
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:csv?'text/csv':'application/json'}));a.download='Replay-'+S.sym+'-'+Date.now()+(csv?'.csv':'.json');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
document.onkeydown=e=>{if($('modal').open||/INPUT|SELECT|BUTTON/.test(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key==='ArrowRight')step(1)}
load(S)
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
let tracks=[],trackD
function contexts(){
 let el=$('mini');el.style.display=S.multi?'flex':'none';if(!S.multi)return
 if(trackD!==D||tracks[0].last>S.i){trackD=D;el.replaceChildren();tracks=[60,900,14400].map(f=>{let v=document.createElement('canvas');v.style='position:relative;width:33.333%;height:100%;touch-action:auto';el.append(v);return {v,f,last:-1,bars:[]}})}
 for(let z of tracks){
 let {v,f,bars}=z
 for(let i=z.last+1;i<=S.i;i++){let p=B(i),t=Math.floor(T(i)/(f*1000)),b=bars.at(-1);if(b?.t!==t)bars.push({t,o:p,c:p,l:p,h:p});else{b.c=p;b.h=Math.max(b.h,p);b.l=Math.min(b.l,p)}}
 z.last=S.i;let a=bars.slice(-36),r=devicePixelRatio,w=v.clientWidth;v.width=w*r;v.height=128*r
 let g=v.getContext('2d');g.scale(r,r);g.fillStyle='#8090a9';g.fillText(f===60?'1 мин':f===900?'15 мин':'4 ч',9,15)
 let lo=Math.min(...a.map(b=>b.l)),hi=Math.max(...a.map(b=>b.h)),y=p=>117-(p-lo)*90/(hi-lo||1),d=(w-14)/a.length
 a.forEach((b,i)=>{g.fillStyle=b.c>=b.o?'#00987a':'#df4761';g.fillRect(7+i*d,y(b.h),1,y(b.l)-y(b.h)+1);g.fillRect(7+i*d-d*.3,y(Math.max(b.c,b.o)),d*.65,Math.max(1,Math.abs(y(b.c)-y(b.o))))})
 }}
function robot(){
 if(!loaded||S.o||S.end||S.mode!=='Свободный')return alert('Нужна свободная сессия без открытых позиций')
 popup('<h2>Автотест SMA</h2><p>На пересечении двух средних по закрытым свечам открывается позиция по первому тику новой свечи. Выход по SL или TP. Одна позиция одновременно. Используются текущий таймфрейм, риск и отдельные расстояния от каждого входа.</p><div class="row">'+field('autoSL','Стоп, пипсы',12)+field('autoTP','Цель, пипсы',24)+'</div><div class="row">'+field('fast','Быстрая',10)+field('slow','Медленная',30)+field('limit','Макс. входов',30)+'</div><p>Тест продолжит текущую сессию до лимита входов или конца месяца.</p><button onclick="testMA()" class="primary">Запустить</button>')
}
function testMA(){
 let a=num('fast'),b=num('slow'),cap=num('limit'),f=num('tf')*1000
 if(![a,b,cap].every(Number.isInteger)||a<1||b<=a||b>500||cap<1||cap>300||!(decimal($('risk').value)>0&&decimal($('risk').value)<=100&&num('autoSL')>0&&num('autoTP')>0))return alert('Проверьте параметры теста и объём')
 $('modal').close();window.testing=true
 let arr=candles(f).slice(-b-1,-1).map(z=>z.c),total=0
 function diff(){return arr.length<b?null:arr.slice(-a).reduce((s,v)=>s+v,0)/a-arr.reduce((s,v)=>s+v,0)/b}
 let prev=diff();$('kind').value='Market';$('price').hidden=true;$('strategy').value='SMA '+a+'/'+b
 try{
 while(S.i<N-1&&!S.end){
 let i=S.i++;check()
 if(!S.o&&total>=cap)break
 if(Math.floor(T(i)/f)===Math.floor(T(i+1)/f))continue
 arr.push(B(i));if(arr.length>b)arr.shift();let d=diff()
 if(!S.o&&prev!==null&&d!==null&&((prev<=0&&d>0)||(prev>=0&&d<0))){
 $('why').value='Авто · пересечение SMA';let n=S.events.length;order(Math.sign(d));if(S.events.length>n)total++}
 prev=d
 }
 if(S.i===N-1)S.end='Конец архива'
 }finally{window.testing=false;offset=0;render();journal()}
}
