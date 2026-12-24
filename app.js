// Sổ Ngân hàng Tàu Xuyên Á. Xúc xắc, lượt, giờ và rút thẻ nằm ở bàn thật; app chỉ ghi tiền, đất và tra thông tin.
"use strict";
const B='B';let S=null;
const clone=o=>JSON.parse(JSON.stringify(o)),pad=n=>String(n).padStart(2,'0');
const money=x=>(x<0?'−':'')+String(Math.abs(x)).replace(/\B(?=(\d{3})+$)/g,'.')+'$';
const sgn=x=>(x>0?'+':'')+money(x);
const LV=['Đất trống','1 Hotel','2 Hotel','3 Hotel','4 Hotel','Resort'];
const nm=i=>i===B?'Ngân hàng':S.players[i].name,act=()=>S.players.filter(p=>!p.out).map(p=>p.id);
const tn=n=>(TILES[n].k==='G'?'Ga ':'')+TILES[n].n,PROP=Object.keys(TILES).map(Number).filter(n=>'LGS'.includes(TILES[n].k));
const mine=i=>PROP.filter(n=>S.own[n]?.o===i),cnt=(i,k)=>mine(i).filter(n=>TILES[n].k===k).length;
const full=(i,g)=>PROP.filter(n=>TILES[n].g===g).every(n=>S.own[n]?.o===i);
const val=n=>TILES[n].p+(TILES[n].b||0)*(S.own[n]?.l||0);               // giá đất + tiền xây
const resale=(n,l=S.own[n]?.l||0)=>TILES[n].k==='L'?TILES[n].s[l]:180;
const land=i=>mine(i).reduce((s,n)=>s+resale(n),0),total=i=>S.players[i].cash+land(i);
function rent(n){const T=TILES[n],o=S.own[n];if(T.k==='G')return[50,100,150,200,300,500][cnt(o.o,'G')-1];if(T.k==='S')return 5*cnt(o.o,'S');return T.r[o.l]*(!o.l&&full(o.o,T.g)?2:1)}
const MAX=10;
function newBook(...args){S=makeBook(...args)}
function makeBook(ps,cards,bank='x',dep=null,bname=''){return {v:2,players:ps.map((p,i)=>({id:i,name:p.name,cover:p.cover,init:p.cash,cash:p.cash,hold:[],out:false})),own:{},led:[],n:0,cards:clone(cards),bank:{who:bank,name:bname.trim(),dep,term:1}}}
// Mỗi dòng sổ: d = tiền thay đổi từng người, x = đất (trước, sau), t = thẻ giữ (trước, sau), out = người rời bàn. Ngân hàng là phần bù.
const holder=c=>S.players.find(p=>p.hold.includes(c))?.id??null;
function write(w,d={},x=[],o={}){
  for(const i in d)S.players[i].cash+=d[i];
  for(const c of x){if(c.a)S.own[c.n]=clone(c.a);else delete S.own[c.n]}
  for(const c of o.t||[]){S.players.forEach(p=>p.hold=p.hold.filter(h=>h!==c.c));if(c.a!==null)S.players[c.a].hold.push(c.c)}
  if(o.out!==undefined)S.players[o.out].out=true;
  const e={i:++S.n,h:Date.now(),w,d:Object.fromEntries(Object.entries(d).filter(([,v])=>v)),x,...o};
  e.c=Object.fromEntries(Object.keys(e.d).map(i=>[i,S.players[i].cash]));S.led.push(e);
  if(S.led.length>600)for(const q of S.led.splice(0,100))for(const i in q.d)S.players[i].init+=q.d[i]; // gộp dòng cũ vào vốn đầu
  return e;
}
const same=(a,b)=>(a?.o===b?.o)&&(a?.l===b?.l);
function revoke(i,w){
  const e=S.led.find(e=>e.i===i);if(!e||e.v||e.r)return'Dòng này không thu hồi được.';
  for(const c of e.x)if(!same(S.own[c.n],c.a))return`${tn(c.n)} đã thay đổi sau dòng này. Hãy thu hồi dòng mới hơn trước.`;
  for(const c of e.t||[])if(holder(c.c)!==c.a)return`Thẻ ${c.c} đã đổi người giữ sau dòng này.`;
  if(e.out===undefined){
    const participants=[...Object.keys(e.d).map(Number),...e.x.flatMap(c=>[c.b?.o,c.a?.o]),...(e.t||[]).flatMap(c=>[c.b,c.a])];
    if(participants.some(id=>id!=null&&S.players[id]?.out))return'Người liên quan đã rời bàn.';
  }else if(!S.players[e.out].out||S.led.some(row=>row.i>e.i&&!row.v&&row.out===e.out)){
    return'Người chơi đã vào lại hoặc có lần rời bàn mới hơn.';
  }
  if(e.out!==undefined)S.players[e.out].out=false;
  if(e.bankChange&&JSON.stringify(S.bank)===JSON.stringify(e.bankChange.after)){
    S.bank={...e.bankChange.before,term:S.bank.term+1};
  }
  e.v=1;const f=c=>({...c,b:c.a,a:c.b});write(w||`Thu hồi dòng ${i}`,Object.fromEntries(Object.entries(e.d).map(([k,v])=>[k,-v])),e.x.map(f),{r:i,...(e.t?{t:e.t.map(f)}:{})});return'';
}
const give=(cs,to)=>cs.map(c=>({c,b:holder(c),a:to}));
const ok=()=>S.players.every(p=>p.cash===p.init+S.led.reduce((s,e)=>s+(e.d[p.id]||0),0));
const setOwn=(n,o,l=0)=>({n,b:S.own[n]?clone(S.own[n]):null,a:o===null?null:{o,l}});
// Máy tính: nhân chia trước, cộng trừ sau.
function calc(s){
  const t=s.match(/\d+(\.\d+)?|[+\-×÷]/g)||[];while(t.length&&/^[+\-×÷]$/.test(t[t.length-1]))t.pop();if(!t.length)return 0;
  const a=[+t[0]];for(let i=1;i<t.length;i+=2){const v=+t[i+1];if(t[i]==='×')a.push(a.pop()*v);else if(t[i]==='÷')a.push(v?a.pop()/v:NaN);else a.push(t[i]==='-'?-v:v)}
  return Math.round(a.reduce((x,y)=>x+y,0));
}
{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const COL=['#3066d8','#c34d29','#008473','#8553c4','#a8650a','#a32c72','#485567','#8a4b2a','#0f7f6b','#c2407e','#3a55b4','#6b6f1d'],KEY='tau-xuyen-a-2';
const DECK={CH:['Cơ hội','#bd3c23'],KV:['Khí vận','#007563'],'ĐM':['Định mệnh','#473573']};
const PRE=[['Tiền thuê'],['Thẻ'],['Qua ô 01','300'],['Vé tàu','300'],['Viện phí','200'],['Vé máy bay','200'],['Voucher','100']];
let LIB=clone(CARDS0),role='bank',me=null,fold=matchMedia('(max-width:699px)').matches,tab='tien',ex='',st={},why='',note='',edit=0,demo=false,fp='',ln=60,dk='CH',cq='';
const opt=(v,t,s)=>`<option value="${esc(v)}"${String(v)===String(s)?' selected':''}>${esc(t)}</option>`;
const tag=T=>T.g===undefined?'':`<span class="tag" style="background:${GROUPS[T.g].c}"></span>`;
const pack=()=>({S,LIB,role,me,fold,mode,route,tab,ex,st,why,note,edit,demo,...(roomId?{roomCreatedAt,syncBase:lastSent,pendingState:inFlight}:{})});
const save=()=>{try{(!roomId||ready)&&localStorage.setItem(roomId?roomKey():KEY,JSON.stringify(pack()))}catch{}send()};
let tt;const tel=$('#toast');function toast(m,undo){(dlg.open?dlg:transferSheet.open?transferSheet:document.body).append(tel);tel.innerHTML=`<span>${esc(m)}</span>${undo?`<button data-a="undo" data-v="${undo}">Hoàn tác</button>`:''}`;animateNotice(tel);clearTimeout(tt);tt=setTimeout(()=>tel.textContent='',undo?7000:3500)}
// ---- Tiền ----
const bankD=()=>-Object.values(st).reduce((s,v)=>s+v,0);
// Stable scenery per seat, independent of the land currently held.
const scenic=[18,20,3,17,36,47,9,2,50,13,54,32];
const covers=[...new Set([...scenic,...PROP,1,10,19,28,46])].filter(n=>ART[n]);
const defaultCover=i=>scenic[i%scenic.length];
const personalKey=i=>roomKey()+'-look-'+i;
function look(i){
 const p=S.players[i],local=mode==='watch'&&me===i?get(personalKey(i)):null;
 const mine=local?.original===p.name?local:null;
 const cover=mine?.cover??p.cover;
 return {name:mine?.name||p.name,cover:covers.includes(cover)?cover:defaultCover(i)};
}
function coverSelect(i,n,field){
 return `<select name="${field}" aria-label="Ảnh bìa ghế ${i+1}">${covers.map(c=>opt(c,tn(c),n)).join('')}</select>`;
}
function coverPicker(i,n){
 return `<div class="coverPicker" role="group" aria-label="Ảnh bìa">${covers.map(c=>`<button type="button" data-cover="${c}" aria-label="${esc(tn(c))}" aria-pressed="${c===n}"><img src="art/${c}.jpg" alt="" loading="lazy"><span>${esc(tn(c))}</span></button>`).join('')}</div>`;
}
const photos=roomPhotos(refreshPhotos,()=>toast('Chưa tải được ảnh cả bàn. Kiểm tra kết nối và quyền đọc ảnh.'));
function seatPhoto(i){
  return photos.get(i)||'art/'+look(i).cover+'.jpg';
}
function refreshPhotos(ids){
  for(const i of ids){
    if(!S.players[i])continue;
    const src=seatPhoto(i);
    document.querySelectorAll(`[data-photo-seat="${i}"]`).forEach(el=>{
      el.classList.toggle('hasPhoto',!!photos.get(i));
      if(el.tagName==='IMG')el.src=src;
      else el.style.setProperty('--art',`url("${src}")`);
    });
  }
  const profile=dlg.querySelector('[data-profile]');
  if(profile&&ids.includes(+profile.dataset.profile))profile.dispatchEvent(new Event('photochange'));
}
function editProfile(i){
 if(!act().includes(i)||(ro()&&me!==i))return;
 const initial=look(i),host=mode==='bank',key=personalKey(i),original=S.players[i].name;
 const target=ref,creation=roomCreatedAt,online=!!(roomId&&ready&&target);
 let selected=initial.cover,change='keep',loading=false;
 const upload=online?`<div class="row photoTools">
    <input id="photo-file" type="file" accept="image/*" hidden>
    <button type="button" id="upload-photo">${ico('plus')} Tải ảnh lên</button>
    <button type="button" id="remove-photo" class="removePlayer" hidden>Xoá ảnh riêng</button>
   </div>
   <p class="soft" id="photo-status" role="status"></p>
   <div class="cropBox" hidden>
     <canvas class="photoCrop" width="480" height="480" tabindex="0" aria-label="Kéo ảnh hoặc dùng phím mũi tên để chọn vùng ảnh"></canvas>
     <label>Thu phóng<input data-zoom type="range" min="1" max="4" step="0.02" value="1"></label>
     <p class="soft">Kéo ảnh để chọn vùng vuông. Bấm Lưu thay đổi để cả bàn thấy ảnh.</p>
   </div>`:'<p class="soft">Vào phòng trực tuyến để tải ảnh từ máy và chia sẻ với cả bàn.</p>';
 ask('Tên và ảnh bìa',`<div class="coverPreview"><b></b></div>
 <label>Tên hiển thị<input name="n" maxlength="24" required value="${esc(initial.name)}"></label>
 <h3>Chọn ảnh bìa</h3>${upload}${coverPicker(i,selected)}
 <p class="soft">${host?'Cả bàn sẽ thấy tên và ảnh bìa này. Tài sản của ghế được giữ nguyên.':'Ảnh tải lên và thao tác xoá ảnh áp dụng cho cả bàn. Tên và ảnh minh hoạ bạn chọn chỉ hiện trên máy này.'}</p>`,
 'Lưu thay đổi',async f=>{
  const name=f.n.trim();
  if(!name)return 'Nhập tên hiển thị.';
  if(loading)return 'Đang đọc ảnh. Vui lòng chờ.';
  function validSeat(){
    return act().includes(i)&&S.players[i].name===original&&host===(mode==='bank')
      &&(host||me===i)&&ref===target&&creation===roomCreatedAt;
  }
  if(!validSeat())return 'Ghế vừa thay đổi. Hãy mở lại hồ sơ.';
  if(online&&change!=='keep'){
    if(!ready||!navigator.onLine)return 'Cần kết nối mạng để lưu ảnh cho cả bàn.';
    try{await photos.save(i,change==='upload'?crop.jpeg():null)}
    catch{return 'Chưa lưu được ảnh. Kiểm tra mạng và quyền ghi ảnh của phòng rồi thử lại.'}
    if(!validSeat())return 'Ghế vừa thay đổi. Hãy mở lại hồ sơ.';
  }
  if(!host){
    if(name!==initial.name||selected!==initial.cover)localStorage.setItem(key,JSON.stringify({name,cover:selected,original}));
    return;
  }
  const p=S.players[i];
  if(selected!==initial.cover)p.cover=selected;
  if(name!==original){p.name=name;write(`${original} đổi tên thành ${name}`)}
 });
 const form=$('#df'),preview=form.querySelector('.coverPreview');
 form.dataset.profile=String(i);
 const crop=online?cropPhoto(form):null;
 function refresh(){
  const custom=change==='keep'&&photos.get(i);
  const cropping=change==='upload';
  preview.hidden=cropping;
  preview.classList.toggle('hasPhoto',!!custom);
  preview.style.backgroundImage=`linear-gradient(90deg,#0e244ae6,transparent),url("${custom||'art/'+selected+'.jpg'}")`;
  preview.firstChild.textContent=form.elements.n.value.trim()||'Tên hiển thị';
  if(online){
    form.querySelector('.cropBox').hidden=!cropping;
    $('#remove-photo').hidden=!custom&&!cropping;
  }
  form.querySelectorAll('[data-cover]').forEach(b=>b.setAttribute('aria-pressed',!custom&&!cropping&&+b.dataset.cover===selected));
 }
 function illustrate(){
   change=photos.get(i)?'remove':'keep';
   if(online)$('#photo-status').textContent=change==='remove'?'Khi lưu, ảnh riêng sẽ được xoá cho cả bàn.':'';
   refresh();
 }
 form.elements.n.oninput=refresh;
 form.addEventListener('photochange',refresh);
 form.querySelector('.coverPicker').onclick=e=>{
   const b=e.target.closest('[data-cover]');
   if(b&&!loading){selected=+b.dataset.cover;illustrate()}
 };
 if(online){
   const input=$('#photo-file'),status=$('#photo-status');
   $('#remove-photo').onclick=illustrate;
   $('#upload-photo').onclick=()=>input.click();
   input.onchange=async()=>{
     const file=input.files[0];if(!file)return;
     input.value='';loading=true;
     status.textContent='Đang đọc ảnh…';
     const buttons=form.querySelectorAll('.photoTools button,.coverPicker button,.go');
     buttons.forEach(b=>b.disabled=true);
     try{
       await crop.load(file);
       if(!form.isConnected||!dlg.open)return;
       status.textContent='';change='upload';refresh();
       form.querySelector('.cropBox').scrollIntoView({block:'nearest'});
     }catch{status.textContent='Ảnh này không dùng được. Hãy thử ảnh khác.'}
     finally{loading=false;buttons.forEach(b=>b.disabled=false)}
   };
 }
 refresh();
}
function pcard(i,readonly=false){
  const p=S.players[i],propertyValue=land(i),pending=st[i],view=look(i),name=esc(view.name);
  const cash=Math.max(0,p.cash),assets=cash+propertyValue;
  const share=n=>assets?n/assets*100:0;
  return `<section class="p playerCard${photos.get(i)?' hasPhoto':''}${pending?' st':''}" data-photo-seat="${i}" style="--pc:${COL[i%12]};--art:url('${seatPhoto(i)}')" aria-label="${name}">
    <button class="profile" data-a="who" data-v="${i}" aria-label="Xem hồ sơ ${name}">
      <span class="identity"><i class="seatDot" aria-hidden="true"></i><b>${name}${readonly&&i===me?' (bạn)':''}</b>${S.bank.who===i?`<span class="bankMark" title="Ngân hàng">${ico('bank')}</span>`:''}</span>
      <strong class="playerTotal num${total(i)<0?' neg':''}" aria-label="Tổng tài sản ${money(total(i))}">${money(total(i))}</strong>
    </button>
    <div class="playerBalances num">
      <div class="playerStat playerCash" data-player="${i}" data-cash="${p.cash}"><span>Tiền mặt</span><strong class="${p.cash<0?'neg':''}">${money(p.cash)}</strong></div>
      <div class="playerStat playerLand"><span>Giá trị đất</span><strong>${money(propertyValue)}</strong></div>
    </div>
    <span class="bar" aria-hidden="true"><i style="width:${share(cash)}%;background:var(--gold)"></i><i style="width:${share(propertyValue)}%;background:var(--ok)"></i></span>
    <div class="playerFoot">
      <button data-a="who" data-v="${i}" aria-label="${name}: ${mine(i).length} đất, ${p.hold.length} thẻ">${ico('pin')}${mine(i).length} ${ico('the')}${p.hold.length}</button>
      ${readonly?'':balanceActions(i,name)}
    </div>
  </section>`;
}
function balanceActions(i,name){
  const pending=st[i];
  return `<div class="pm">${pending?`<button class="d num" data-a="clr" data-v="${i}" aria-label="Bỏ ${sgn(pending)} của ${name}">${sgn(pending)} ✕</button>`:
    `<button class="m" data-a="sub" data-v="${i}" aria-label="Trừ tiền ${name}">${ico('minus')}</button><button class="a" data-a="add" data-v="${i}" aria-label="Cộng tiền ${name}">${ico('plus')}</button>`}</div>`;
}
function seatAvatar(i){
  return `<img class="seatAvatar${photos.get(i)?' hasPhoto':''}" data-photo-seat="${i}" src="${seatPhoto(i)}" alt="" width="32" height="32" style="--pc:${COL[i%12]}">`;
}
function roster(ids,readonly=false){
  return `<div class="roster"><table class="num${readonly?'':' withActions'}"><thead><tr><th scope="col">Ghế</th><th scope="col">Tiền mặt</th><th scope="col">Đất</th><th scope="col">Tổng</th>${readonly?'':'<th scope="col" class="balanceColumn"><span class="srOnly">Cộng hoặc trừ tiền</span></th>'}</tr></thead><tbody>
    ${ids.map(i=>{
      const name=esc(look(i).name),p=S.players[i];
      return `<tr><th scope="row"><button class="seatName" data-a="who" data-v="${i}" title="${name}">${seatAvatar(i)}<span>${name}${readonly&&me===i?' (bạn)':''}</span></button></th>
        <td data-player="${i}" data-cash="${p.cash}"><strong class="${p.cash<0?'neg':''}">${money(p.cash)}</strong></td><td>${money(land(i))}</td><td><b>${money(total(i))}</b></td>${readonly?'':`<td class="balanceColumn">${balanceActions(i,name)}</td>`}</tr>`;
    }).join('')}</tbody></table></div>`;
}
const pretty=s=>s.replace(/-/g,'−').replace(/[+−×÷]/g,' $& ');
function sumTxt(){
  const n=Object.keys(st).length,b=bankD();if(!n)return ex?'Chọn − hoặc + cho từng người chơi.':'Chuyển tiền giữa nhiều người? Nhập số tiền trước, rồi chọn − và +.';
  return Object.keys(st).map(i=>`${esc(nm(i))} ${sgn(st[i])}`).join(', ')+(b?`, Ngân hàng ${sgn(b)}`:'');
}
const freshRoute=()=>({from:B,to:'all',manual:false,open:false,omit:[]});
let route=freshRoute();
function plan(){
 const {from,to,omit}=route,ids=act().map(String),group=from==='all'||to==='all';
 const other=from==='all'?to:from;
 const eligible=ids.filter(i=>i!==other),peers=eligible.filter(i=>!omit.includes(i));
 const count=group?peers.length:1;
 const a=calc(ex),sum=count*a,d={};
 const valid=from!==to&&[from,to].every(i=>[B,'all',...ids].includes(i))&&count>0&&a>0&&a<=9999999&&Number.isSafeInteger(sum)&&/\d$/.test(ex);
 if(valid){
   for(const [id,sign] of [[from,-1],[to,1]]){
    if(id==='all')peers.forEach(i=>d[i]=sign*a);
    else if(id!==B)d[id]=sign*sum;
   }
 }
 const label=id=>id==='all'?count+' người':id===B?'Ngân hàng':ids.includes(id)?nm(+id):'Chọn người';
 const desc=label(from)+' → '+label(to);
 return {valid,a,sum,group,count,eligible,peers,d,desc};
}
const phoneTransfer=matchMedia('(max-width:699px)');
const transferSheet=$('#transferSheet');
let transferCollapsed=true;
let compact=false;
try{compact=localStorage.getItem('txa-compact')==='true'}catch{}
function transfer(){
 const p=plan(),r=route;
 const field=(k,label)=>`<label>${label}<select id="${k}">${opt(B,'Ngân hàng',r[k])+opt('all',r.omit.length?'Nhóm đã chọn':'Cả bàn',r[k])+act().map(i=>opt(i,nm(i),r[k])).join('')}</select></label>`;
 const value=Number.isFinite(p.a)?money(p.a):'Lỗi';
 const keys=['7','8','9','÷','⌫','4','5','6','×','C','1','2','3','-','=','0','00','+'];
 return `<section class="transfer card"><div class="sectionTitle">
 <h2 id="transfer-title">${ico('swap')}Chuyển tiền</h2>
 <button data-a="manual">${ico('calc')} Máy tính</button>
 ${phoneTransfer.matches?`<button class="iconButton" data-a="toggleTransfer" aria-label="Đóng chuyển tiền">${ico('close')}</button>`:''}</div>
 <div class="routes">${field('from','Từ')}<button data-a="swapRoute" aria-label="Đảo chiều chuyển tiền">${ico('swap')}</button>${field('to','Đến')}</div>
 ${p.group?`<div class="peers" aria-label="Người tham gia giao dịch">${p.eligible.map(i=>`<button data-a="peer" data-v="${i}" aria-pressed="${p.peers.includes(i)}">${ico(p.peers.includes(i)?'check':'plus')}${esc(nm(i))}</button>`).join('')}</div>`:''}
 <button id="amount" class="num" data-a="numbers" aria-expanded="${r.open}"><span>${ico('calc')} ${p.group?'Mỗi người':'Số tiền'}<small>${/[+×÷-]/.test(ex)?esc(pretty(ex)):(r.open?'Thu gọn':'Chạm để nhập')}</small></span><strong>${value}</strong></button>
 <div class="quickrow">${[50,100,200,300].map(a=>`<button data-a="amount" data-v="${a}" aria-pressed="${ex===String(a)}">${money(a)}</button>`).join('')}</div>
 ${r.open?`<div id="keys">${keys.map(k=>`<button data-a="key" data-v="${k}" class="${/^[0-9]/.test(k)?'':'op'}">${k==='-'?'−':k}</button>`).join('')}</div>`:''}
 <div class="recap" aria-live="polite" ${!ex&&p.count?'hidden':''}><b>${esc(p.desc)}</b><span>${!p.count?'Chọn ít nhất một người':p.valid?(p.group?p.count+' × '+value+' = ':'')+money(p.sum):ex?'Kiểm tra lại phép tính':'Chọn hoặc nhập số tiền'}</span></div>
 <details ${note||why?'open':''}><summary>${ico('note')}${why?esc(why):'Thêm ghi chú'}</summary><input id="note" maxlength="60" aria-label="Nội dung giao dịch" placeholder="Nội dung giao dịch" value="${esc(note)}"></details>
 <div class="actions"><button data-a="clear">${ico('reset')} Đặt lại</button><button class="go" data-a="sendGroup" ${p.valid?'':'disabled'}>${p.valid?'Chuyển '+money(p.sum):'Chuyển tiền'}</button></div>

 </section>`
}
function transferLauncher(){
  const p=plan();
  return `<button class="go transferLauncher" data-a="toggleTransfer" aria-haspopup="dialog" aria-controls="transferSheet">${ico('swap')} <b>Chuyển tiền</b>${ex?`<span>${esc(p.desc)} · ${money(p.a)}</span>`:''}${ico('next')}</button>`;
}
function drawTransferSheet(){
  const open=phoneTransfer.matches&&!transferCollapsed&&tab==='tien'&&!ro()&&!route.manual&&(!roomId||ready);
  if(open){
    const first=!transferSheet.open;
    const toastInside=transferSheet.contains(tel);
    if(toastInside)document.body.append(tel);
    transferSheet.innerHTML=transfer();
    if(toastInside)transferSheet.append(tel);
    if(first){transferSheet.showModal();transferSheet.scrollTop=0}
  }else if(transferSheet.open){
    transferSheet.close();
    if(transferSheet.contains(tel))document.body.append(tel);
  }
}
document.addEventListener("click",e=>{if(e.target.closest(".transfer, .pm")&&tel.textContent)tel.textContent=""},true);
function sendGroup(){
 const p=plan();if(!p.valid||ro()||route.manual||edit||Object.keys(st).length)return;
 const low=Object.keys(p.d).filter(i=>p.d[i]<0&&S.players[i].cash+p.d[i]<0);
 const book=()=>{
  if(ro()||!p.valid||JSON.stringify(plan().d)!==JSON.stringify(p.d))return 'Giao dịch đã thay đổi.';
  const w=[p.desc+(p.group?' · '+money(p.a)+'/người':''),why,note.trim()].filter(Boolean).join(' · ');
  const e=write(w,p.d);
  reset();transferCollapsed=true;draw();toast('Đã chuyển '+money(p.sum),e.i)
 };
 if(low.length)return ask('Không đủ tiền mặt',low.map(i=>`<p>${esc(nm(i))} sẽ còn <b class="neg">${money(S.players[i].cash+p.d[i])}</b></p>`).join(''),'Vẫn ghi',book);
 book()
}
document.addEventListener('change',e=>{
 const k=e.target.id;if(ro()||!['from','to'].includes(k))return;
 const other=k==='from'?'to':'from';
 if(e.target.value===route[other])route[other]=route[k];
 route[k]=e.target.value;route.omit=[];draw()
});
function vTien(){
 if(edit||Object.keys(st).length)route.manual=true;
 const allowed=[B,'all',...act().map(String)];
 if(!allowed.includes(route.from)||!allowed.includes(route.to))reset();

  const K=[7,8,9,['÷','÷','op'],['⌫','⌫','op'],4,5,6,['×','×','op'],['C','C','op'],1,2,3,['-','−','op'],['all','Cả bàn','op'],['0','0','w2'],['00','00'],['+','+','op'],['=','=','op']];
  const ids=act(),dense=ids.length>=8;
  return`<div class="money${fold?' fold':''}"><div class="players">
    <div class="sectionTitle"><h2>Người chơi <em>${act().length}</em></h2>
      <div class="playerTools">
        ${dense?'':`<button data-a="compact" aria-label="${compact?'Xem dạng thẻ':'Xem danh sách gọn'}" title="${compact?'Xem dạng thẻ':'Xem danh sách gọn'}">${ico(compact?'grid':'list')}</button>`}
        <button class="removePlayer" data-a="removeList" aria-label="Xóa người chơi" title="Xóa người chơi"${act().length?'':' disabled'}>${ico('minus')}<span>Xóa</span></button>
        <button data-a="padd" aria-label="Thêm người chơi"${act().length<MAX&&S.players.length<30?'':' disabled'}>${ico('plus')} Thêm</button>
      </div>
    </div>
    ${ids.length?(dense||compact?roster(ids):`<div id="ps">${ids.map(i=>pcard(i)).join('')}</div>`):'<p class="card soft">Chưa có người chơi. Bấm Thêm để tiếp tục.</p>'}</div>
  ${route.manual?`<section id="calc" aria-label="Máy tính"><h2>${ico('calc')}Máy tính</h2><div id="scr"  class="num"><span id="ex">${/[+\-×÷]/.test(ex)?esc(pretty(ex)):'Số tiền'}</span><output id="val">${money(calc(ex)||0)}</output><button id="fd" data-a="fold">${fold?'Mở bàn phím':'Thu gọn'}</button></div>
  <div class="pre">${PRE.map(([t,a])=>`<button data-a="pre" data-v="${t}" aria-pressed="${why===t}">${t}${a?' '+a+'$':''}</button>`).join('')}</div>
  <div id="keys">${K.map(k=>{const[v,t,c]=Array.isArray(k)?k:[k,k];return`<button data-a="key" data-v="${v}" class="${c||''}"${v==='⌫'?' aria-label="Xóa một số"':''}${v==='all'?' style="font-size:0.875rem;line-height:1.15"':''}>${t}</button>`}).join('')}</div>
  <p id="sum" class="num">${edit?`<b>Sửa dòng ${edit}.</b> `:''}${sumTxt()}</p>
  <div class="cm"><button data-a="clear"${Object.keys(st).length||ex||edit?'':' disabled'}>Hủy</button><input id="note" maxlength="60" placeholder="Ghi chú" aria-label="Ghi chú" value="${esc(note)}"><button class="go" data-a="commit"${Object.keys(st).length?'':' disabled'}>${edit?'Ghi lại':'Ghi vào sổ'}</button></div><button data-a="autoGroup">Quay lại chuyển tiền</button></section>`:phoneTransfer.matches?transferLauncher():transfer()}</div>`;
}
function stage(i,s){
  const a=calc(ex);
  if(dlg.open)dlg.close();
  if(!route.manual&&ex){transferCollapsed=false;route.from=s>0?B:String(i);route.to=s>0?String(i):B;route.omit=[];draw();if(!transferSheet.open)$('.transfer')?.scrollIntoView({block:'nearest'});return}if(route.manual&&a>0){st[i]=s*a;draw();return}
  const batch=!!(edit||Object.keys(st).length),p=S.players[i],sign=s>0?'+':'−';
  let digits='';
  show(`<div class="quick ${s>0?'quickCredit':'quickDebit'}"><div class="pl"><h2>${s>0?'Cộng':'Trừ'} tiền · ${esc(p.name)}</h2><button data-a="close" aria-label="Đóng">✕</button></div>
    <div class="balance"><output>${sign}0$</output><p id="after"></p></div>
    <p class="soft">${batch?'Thêm vào giao dịch đang soạn':'Ghi ngay vào sổ'}</p>
    <div class="quickrow">${[50,100,200,300].map(n=>`<button data-fast="${n}">${sign}${n}$</button>`).join('')}</div>
    <div class="pad">${['1','2','3','4','5','6','7','8','9','00','0','⌫'].map(d=>`<button data-digit="${d}">${d}</button>`).join('')}</div>
    <button class="go" id="pay" disabled></button></div>`);
  const panel=$('.quick'),pay=$('#pay');
  function update(){
    const delta=s*Number(digits),left=p.cash+delta;
    panel.querySelector('output').textContent=sign+money(+digits);
    $('#after').textContent='Tiền mặt  '+money(p.cash)+' → '+money(left);
    $('#after').className=left<0?'neg':'soft';
    pay.disabled=!delta;
    pay.textContent=(batch?'Thêm vào giao dịch':s>0?'Cộng tiền':'Trừ tiền')+(delta?' · '+money(+digits):'');
  }
  function finish(amount){
    if(!amount||ro()||p.out||creating||S.players[i]!==p||!dlg.open||!panel.isConnected)return;
    const delta=s*amount;
    if(batch){st[i]=delta;dlg.close();draw();return}
    function record(){
      if(ro()||p.out||S.players[i]!==p)return;
      const w=[why,note.trim()].filter(Boolean).join(': ')||((s>0?'Cộng tiền cho ':'Trừ tiền của ')+p.name);
      const e=write(w,{[i]:delta});reset();dlg.close();draw();toast(p.name+' '+sgn(delta),e.i)
    }
    if(p.cash+delta<0)return ask('Không đủ tiền mặt',`<p>${esc(p.name)} sẽ còn <b class="neg">${money(p.cash+delta)}</b>.</p>`,'Vẫn ghi',record);
    record()
  }
  function type(d){digits=d==='⌫'?digits.slice(0,-1):(digits+d).replace(/^0+/,'').slice(0,7);update()}
  panel.onclick=e=>{const d=e.target.dataset;if(d.fast)finish(+d.fast);else if(d.digit)type(d.digit)};
  panel.onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(/^[0-9]$/.test(e.key)||e.key==='Backspace'){e.preventDefault();type(e.key==='Backspace'?'⌫':e.key)}else if(e.key==='Enter'&&digits){e.preventDefault();finish(+digits)}};
  pay.onclick=()=>finish(+digits);update()
}
function reset(){route=freshRoute();ex='';st={};why='';note='';edit=0}
function commit(force){
  const w=[why,note.trim()].filter(Boolean).join(': ')||'Thay đổi tiền',old=edit&&S.led.find(e=>e.i===edit);
  const low=Object.keys(st).filter(i=>st[i]<0&&S.players[i].cash+st[i]-(old?.d?.[i]||0)<0);
  if(low.length&&!force)return ask('Không đủ tiền mặt',`<p>${low.map(i=>`${esc(nm(i))} sẽ còn <b class="neg">${money(S.players[i].cash+st[i]-(old?.d?.[i]||0))}</b>`).join('<br>')}</p><p>Ghi luôn để theo dõi khoản thiếu, hoặc quay lại bán bớt đất trước.</p>`,'Vẫn ghi',()=>{commit(1)});
  if(old){const r=revoke(edit);if(r)return toast(r)}
  const e=write(w+(old?` (thay dòng ${edit})`:''),st);reset();draw();toast('Đã ghi vào sổ',e.i);
}
function key(k){
  if(k==='C'){ex=''}else if(k==='⌫')ex=ex.slice(0,-1);else if(k==='='){ex=String(Math.max(0,calc(ex)||0));if(ex==='0')ex=''}
  else if(k==='all')return allDlg();
  else if(/[+\-×÷]/.test(k)){if(!ex)return;ex=/[+\-×÷]$/.test(ex)?ex.slice(0,-1)+k:ex+k}
  else if(ex.length<24){const c=ex.match(/\d*$/)[0];if(c.length+k.length>7||(!c&&/^0/.test(k)))return;ex+=k}
  draw();
}
function allDlg(){const a=calc(ex);if(!(a>0))return toast('Bấm số tiền mỗi người trước');
  ask(`Cả bàn, mỗi người ${money(a)}`,`<label>Người chơi<select name="i">${act().map(i=>opt(i,nm(i))).join('')}</select></label><label>Việc<select name="k">${opt('in','Nhận từ mỗi người khác')+opt('out','Trả cho mỗi người khác')+opt('bank','Mọi người nhận từ Ngân hàng')+opt('bpay','Mọi người trả Ngân hàng')}</select></label>`,'Điền vào bảng',f=>{
    const o=act().filter(j=>j!==+f.i);st={};if(f.k==='bank'||f.k==='bpay')act().forEach(j=>st[j]=f.k==='bank'?a:-a);else{const s=f.k==='in'?1:-1;o.forEach(j=>st[j]=-s*a);if(o.length)st[f.i]=s*a*o.length}why=why||'Thẻ'})}
// ---- Hồ sơ một người ----
const HOLD=['CH13','CH15','CH25','KV15','ĐM02','ĐM13','ĐM14','ĐM15','ĐM25','CH20','CH21','CH22','CH26','CH27','KV20','KV27','ĐM19','ĐM22','ĐM26','ĐM27'];
function whoDlg(i){
  const p=S.players[i],m=mine(i),R=ro(),by=k=>m.filter(n=>TILES[n].k===k).reduce((s,n)=>s+resale(n),0),h=S.led.filter(e=>!e.v&&!e.r&&e.d[i]);
  const fl=PROP.filter(n=>!S.own[n]),fc=S.cards.filter(c=>!c.off&&holder(c.id)===null),co=c=>opt(c.id,`${c.id} ${c.n}`);
  show(`<div style="display:flex;gap:10px;align-items:center">${seatAvatar(i)}<h2>${esc(look(i).name)}</h2></div>
  ${!R||me===i?`<button data-a="profile" data-v="${i}">${ico('note')} Tên và ảnh bìa</button>`:''}
  <div class="kv num"><span><b>Tổng tài sản</b></span><b style="font-size:1.375rem">${money(total(i))}</b><span>Địa danh và khách sạn</span><b>${money(by('L'))}</b><span>Ga tàu</span><b>${money(by('G'))}</b><span>Cửa hàng</span><b>${money(by('S'))}</b><span>Tiền mặt</span><b class="${p.cash<0?'neg':''}">${money(p.cash)}</b><span class="soft">Đã thu / đã chi</span><b class="soft">${money(h.reduce((s,e)=>s+Math.max(0,e.d[i]),0))} / ${money(-h.reduce((s,e)=>s+Math.min(0,e.d[i]),0))}</b></div>
  <h3>Đất đang có (${m.length})</h3><div class="list">${m.map(n=>prow(n)).join('')||'<p class="soft">Chưa có.</p>'}</div>
  ${R||p.out||!fl.length?'':`<details class="drawer"><summary>＋ Thêm đất</summary><div class="add"><div class="addLandPick">${ART[artKey(fl[0])]?`<img id="alArt" src="${ART[artKey(fl[0])]}" alt="">`:''}<div class="f2"><label>Chọn đất<select id="al">${fl.map(n=>opt(n,`${pad(n)} ${tn(n)}, ${money(TILES[n].p)}`)).join('')}</select></label><label>Giá mua<input id="ap" type="number" inputmode="numeric" min="0" step="5" value="${TILES[fl[0]].p}"></label></div></div><div class="row"><button class="go" data-a="addl" data-v="${i}">Mua, trừ tiền</button><button data-a="addf" data-v="${i}">Nhận miễn phí</button></div></div></details>`}
  <h3>Thẻ đang giữ (${p.hold.length})</h3>${p.hold.map(c=>S.cards.find(x=>x.id===c)).filter(Boolean).map(c=>`<div class="hd">${cchip(c)}${R?'':`<button data-a="back" data-v="${esc(c.id)}">Thu hồi</button>`}</div>`).join('')||'<p class="soft">Không có.</p>'}
  ${R||p.out?'':`<details class="drawer"><summary>＋ Thêm thẻ</summary><div class="add"><div class="choices">${Object.entries(DECK).map(([k,[n]])=>`<button type="button" data-group="${k}">${n}</button>`).join('')}</div><div id="pick"></div></div></details>${p.hold.length>1?`<button data-a="backp" data-v="${i}">Thu hồi cả ${p.hold.length} thẻ</button>`:''}`}
  <p class="err" id="de"></p><div class="row"><button data-a="hist" data-v="${i}">Lịch sử thu chi</button>${R||p.out?'':`<button class="removePlayer" data-a="removePlayer" data-v="${i}">Xóa người chơi</button>`}<button data-a="close">Đóng</button></div>`);
  dlg.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{
    if(ro())return;
    dlg.querySelectorAll('[data-group]').forEach(t=>t.setAttribute('aria-pressed',t===b));
    const list=fc.filter(c=>c.id.startsWith(b.dataset.group)).sort((x,y)=>Number(HOLD.includes(y.id))-Number(HOLD.includes(x.id)));
    $('#pick').innerHTML='<label>Chọn thẻ để giao ngay<input type="search" placeholder="Tìm mã hoặc tên thẻ"></label><div class="pickList"></div>';
    const input=$('#pick input');
    (input.oninput=()=>{$('.pickList').innerHTML=list.filter(c=>(c.id+' '+c.n).toLowerCase().includes(input.value.trim().toLowerCase())).map(c=>`<button data-a="addc" data-v="${i}" data-card="${esc(c.id)}"><b>${esc(c.id)}</b> ${esc(c.n)}</button>`).join('')||'Không có thẻ phù hợp.'})();
    $('#pick').scrollIntoView({block:'nearest'});
  });

}
const artKey=n=>TILES[n].d||(+n===45?5:n);
const prow=n=>{const T=TILES[n],o=S.own[n];return`<button class="li atlasRow" data-a="tile" data-v="${n}">${ART[artKey(n)]?`<img src="${ART[artKey(n)]}" alt="" loading="lazy">`:''}<span>${tag(T)}<b>${esc(tn(n))}</b><br><span class="soft">Ô ${pad(n)}${T.k==='L'&&o?' · '+LV[o.l]:''}${o?` · thuê ${T.k==='S'?rent(n)+' x xúc xắc':money(rent(n))}`:''}</span></span><span class="r num">${o?`<b>${money(val(n))}</b><br><span class="soft">${esc(nm(o.o))}</span>`:`<b>${money(T.p)}</b><br><span class="soft">Chưa có chủ</span>`}</span></button>`};
// ---- Đất ----
const XY={1:[545,1610],10:[140,866],19:[540,118],28:[1460,118],37:[1860,866],46:[1455,1610]};
{const g=(a,b,p,q)=>{const k=b-a;for(let i=0;i<=k;i++)XY[a+i]=[p[0]+(q[0]-p[0])*i/k,p[1]+(q[1]-p[1])*i/k]};
 g(2,9,[499,1530],[173,968]);g(11,18,[173,764],[499,201]);g(20,27,[675,99],[1325,99]);g(29,36,[1501,201],[1827,764]);g(38,45,[1827,968],[1501,1530]);g(47,54,[1325,1633],[675,1633])}
function mapHit(n){
  const [x,y]=XY[n],deck=TILES[n].d,angle=[60,-60,0][Math.floor((n-1)/9)%3];
  const label=`Ô ${pad(n)} ${esc(tn(n))}`;
  return `<rect class="hit" role="button" tabindex="0" aria-label="${label}" data-a="${deck?'deckhit':'tile'}" data-v="${deck||n}" transform="translate(${x} ${y}) rotate(${angle})" x="-46.5" y="-85" width="93" height="170"><title>${label}</title></rect>`;
}
function vMap(){
  const sold=PROP.filter(n=>S.own[n]),owners=[...new Set(sold.map(n=>S.own[n].o))];
  return`<div class="sectionTitle mapTitle"><h2>Bản đồ</h2><span class="soft num">${sold.length} / ${PROP.length} ô có chủ</span></div>
  <div class="atlas"><div id="map"><svg viewBox="0 0 2000 1733" role="group" aria-label="Bàn cờ 54 ô" font-family="Be,sans-serif"><image href="board.webp" width="2000" height="1733"/>
  <circle cx="1000" cy="866" r="245" fill="var(--map-center)" opacity=".96"/><g text-anchor="middle" fill="var(--ink)"><text x="1000" y="858" font-size="110" font-weight="800">${sold.length}/${PROP.length}</text><text x="1000" y="943" font-size="58" font-weight="600">Có chủ</text></g>
  ${sold.map(n=>{const o=S.own[n],[x,y]=XY[n];return`<g transform="translate(${x} ${y})"><circle r="39" fill="${COL[o.o%12]}" stroke="#fff" stroke-width="6"/>${o.l?`<text text-anchor="middle" y="17" font-size="50" font-weight="800" fill="#fff">${o.l>4?'R':o.l}</text>`:'<circle r="9" fill="#fff"/>'}</g>`}).join('')}
  ${Object.keys(TILES).map(Number).filter(n=>TILES[n].d||PROP.includes(n)).map(mapHit).join('')}</svg>
  ${owners.length?`<ul class="mapLegend" aria-label="Màu của người sở hữu">${owners.map(i=>`<li style="--pc:${COL[i%12]}">${seatAvatar(i)}<i class="seatDot" aria-hidden="true"></i>${esc(nm(i))}</li>`).join('')}</ul>`:''}</div>
  <section class="directory" aria-labelledby="property-title">
    <label class="search">${ico('search')}<input type="search" id="findTile" aria-label="Tìm số ô, địa danh hoặc chủ đất" placeholder="Số ô, địa danh hoặc chủ đất"></label>
    <div class="deckLinks">${Object.keys(DECK).map(k=>`<button data-a="deckhit" data-v="${k}" style="--deck:${DECK[k][1]}">${DECK[k][0]}</button>`).join('')}</div>
    <div class="sectionTitle"><h3 id="property-title">Tài sản trên bàn</h3><span class="soft" id="property-count" aria-live="polite">${PROP.length} tài sản</span></div>
    <div class="list" id="tiles">${PROP.map(prow).join('')}</div>
  </section></div>`;
}
const simplify=t=>t.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
function findTiles(q){
 const term=simplify(q);
 const found=PROP.filter(n=>simplify([pad(n),tn(n),S.own[n]?nm(S.own[n].o):'Chưa có chủ'].join(' ')).includes(term));
 $('#property-title').textContent=term?'Kết quả tìm kiếm':'Tài sản trên bàn';
 $('#property-count').textContent=found.length+(term?' kết quả':' tài sản');
 $('#tiles').innerHTML=found.map(prow).join('')||'<p class="soft">Không tìm thấy ô đất.</p>';
 $('#tiles').scrollTop=0;
}
document.addEventListener('keydown',e=>{
  if(e.target.matches('#map .hit')&&['Enter',' '].includes(e.key)){
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
});
const chips=(a,L)=>`<div class="chips">${L.map(i=>`<button type="button" data-a="${a}" data-v="${i}">${esc(nm(i))}</button>`).join('')}</div>`;
let cur=0;
function propCard(n){
  return `<img class="propCard" src="cards/assets/${pad(n)}.jpg" width="716" height="1012" alt="Thẻ ô ${pad(n)} · ${esc(tn(n))} · Giá mua ${money(TILES[n].p)}">`;
}
const rentAmount=n=>TILES[n].k==='S'?`${rent(n)}$ × tổng điểm xúc xắc`:money(rent(n));
function rentPicker(){
  const owner=S.own[cur]?.o;
  if(owner===undefined)return;
  const players=act().filter(i=>i!==owner);
  show(`<h2>Chọn người trả thuê</h2><p class="soft">${esc(tn(cur))} · ${rentAmount(cur)}</p>
    <div class="seatChoices rentChoices">${players.map(i=>`<button data-a="rent" data-v="${i}">${seatAvatar(i)}<b>${esc(nm(i))}</b><span class="soft num">Tiền mặt ${money(S.players[i].cash)}</span></button>`).join('')||'<p class="soft">Không có người chơi khác trong bàn.</p>'}</div>
    <button data-a="tile" data-v="${cur}">Quay lại tài sản</button>`);
}
function tileDlg(n){
  cur=n;const T=TILES[n],o=S.own[n],card=propCard(n);
  const category={L:'Địa danh',G:'Ga tàu',S:'Cửa hàng'}[T.k];
  const title=`<div class="propertyHeading"><p class="soft">Ô ${pad(n)} · ${category}</p><h2>${esc(tn(n))}</h2></div>`;
  const owner=o?`<div class="propertyOwner">${seatAvatar(o.o)}<span><b>${esc(nm(o.o))}</b>${T.k==='L'?`<small class="soft">${LV[o.l]}${!o.l&&full(o.o,T.g)?' · Đủ bộ màu':''}</small>`:''}</span>
    <span class="num"><small class="soft">Tiền thuê</small><b>${rentAmount(n)}</b></span></div>`:'<p class="soft">Chưa có chủ.</p>';
  if(ro())return show(`${title}<div class="tileView">${card}<div>${owner}<button data-a="close">Đóng</button></div></div>`);
  if(!o)return show(`${title}<div class="tileView">${card}<div><label>Giá mua<input id="px" type="number" inputmode="numeric" min="0" step="5" value="${T.p}"></label><small class="soft">Có thể sửa giá khi được giảm giá.</small><p><b>Ai mua?</b></p>${chips('buy',act())}<p class="err" id="de"></p><button data-a="close">Đóng</button></div></div>`);
  const others=act().filter(i=>i!==o.o),dn=o.l?resale(n)-resale(n,o.l-1):resale(n),canBuild=T.k==='L'&&o.l<3;
  show(`${title}<div class="tileView">${card}<div>${owner}
  <button class="go rentAction" data-a="rentPick"${others.length?'':' disabled'}>Chọn người trả thuê</button>
  <p><b>Xây dựng &amp; bán</b></p>
  ${canBuild?`<div class="add"><label>Số tiền xây dựng (ghi nhận tùy tình trạng)<input id="upPx" type="number" inputmode="numeric" min="0" step="5" value="${T.b}"></label><button data-a="up">Xây Hotel thứ ${o.l+1}</button></div>`:''}
  <div class="add"><label>Số tiền ${o.l?'phá hủy':'bán đất'} (ghi nhận tùy tình trạng)<input id="dnPx" type="number" inputmode="numeric" min="0" step="5" value="${dn}"></label><button data-a="down">${o.l?'Phá hủy Hotel thứ '+o.l:'Bán đất'}</button></div>
  ${T.k==='L'&&(o.l<5||o.l>0)?`<details><summary style="padding:10px 0;font-weight:600;cursor:pointer">Điều chỉnh do thẻ bài</summary><div class="row">${o.l<5?`<button data-a="free" data-v="1">Thêm 1 cấp miễn phí</button>`:''}${o.l?`<button data-a="free" data-v="-1">Mất 1 cấp, không đền</button>`:''}</div></details>`:''}
  <details><summary style="padding:10px 0;font-weight:600;cursor:pointer">Sang tên cho người khác</summary><div style="display:grid;gap:10px"><label>Giá sang tên (0 nếu tặng hoặc đổi đất). Bán lại x2 là ${money(resale(n)*2)}<input id="px" type="number" inputmode="numeric" min="0" step="5" value="${resale(n)*2}"></label>${chips('move',others)}</div></details><p class="err" id="de"></p><button data-a="close">Đóng</button></div></div>`);
}
const price=()=>Math.max(0,Math.round(+$('#px').value||0));
function deal(w,d,x){for(const i in d)if(d[i]<0&&S.players[i].cash+d[i]<0){$('#de').textContent=`${nm(i)} chỉ có ${money(S.players[i].cash)}, không đủ.`;$('#de').scrollIntoView({block:'nearest'});return}const e=write(w,d,x);dlg.close();draw();toast(w,e.i)}
// ---- Thẻ ----
const dcol=id=>DECK[id.match(/^\D+/)[0]]?.[1]||'#184858';
const cardArt=id=>`cards/${id.replace('Đ','D')}.jpg`;
const artFallback=k=>`this.onerror=null;this.src='${ART[k]||'art/CH.jpg'}'`;
const cchip=c=>`<button class="deck chip" style="background:${dcol(c.id)};${c.off?'opacity:.55':''}" data-a="card" data-v="${esc(c.id)}"><b>${esc(c.id)} · ${esc(c.n)}</b></button>`;
function deckRow(c,held=false){
  const k=c.id.match(/^\D+/)[0],owner=holder(c.id);
  return `<button class="cardRow" data-a="card" data-v="${esc(c.id)}">
    <img src="${cardArt(c.id)}" onerror="${artFallback(k)}" alt="" width="44" height="44" loading="lazy">
    <span><b>${esc(c.n)}</b><small class="soft">${esc(c.id)}${c.off?' · Đang ẩn':held?'':owner===null?' · Trong kho':' · '+esc(nm(owner))}</small></span>
    ${ico('next')}</button>`;
}
const heldAll=()=>S.players.flatMap(p=>p.hold);
const clist=()=>{
  const q=simplify(cq);
  return S.cards.filter(c=>!(ro()&&c.off)&&(q?simplify(c.id+' '+c.n+' '+c.d).includes(q):c.id.startsWith(dk)));
};
function renderDeckCards(){
  const cards=clist();
  return cards.map(c=>deckRow(c)).join('')||'<p class="soft">Không tìm thấy thẻ.</p>';
}
function vThe(){
  return `<div class="deckTools">
    <div class="sectionTitle"><h2>Kho thẻ · ${S.cards.filter(c=>!ro()||!c.off).length} thẻ</h2></div>
    <div class="deckLinks">${Object.entries(DECK).map(([k,[n,c]])=>`<button data-a="deck" data-v="${k}" aria-pressed="${dk===k}" style="--deck:${c}">${n}</button>`).join('')}</div>
    <label class="search">${ico('search')}<input id="cq" type="search" aria-label="Tìm thẻ" placeholder="Tìm theo mã, tên hoặc nội dung" value="${esc(cq)}"></label>
  </div>
  <div class="sectionTitle"><h3>${DECK[dk][0]}</h3><span class="soft" id="deck-count" aria-live="polite">${clist().length} thẻ</span></div>
  <div class="cardList" id="cl">${renderDeckCards()}</div>
  ${ro()?'':`<div class="row"><button class="go" data-a="cedit" data-v="">Thêm thẻ mới</button><button data-a="creset">Khôi phục 81 thẻ gốc</button></div>`}
  <button data-a="close">Đóng</button>`;
}
function deckDlg(k){dk=k;cq='';show(vThe())}
function cardDlg(id){const c=S.cards.find(c=>c.id===id),h=holder(id);
  show(`<div class="propertyHeading"><p class="soft">${esc(id)}</p><h2>${esc(c.n)}</h2></div><div class="tileView"><img src="${cardArt(id)}" onerror="${artFallback(id.match(/^\D+/)[0])}" alt="${esc(c.n)}" class="deckArt big"><div>${ro()?`<p>${h===null?'Không ai đang giữ thẻ này.':`<b>${esc(nm(h))}</b> đang giữ thẻ này.`}</p><button data-a="close">Đóng</button>`:`<p><b>Ai đang giữ thẻ này?</b></p><div class="chips"><button data-a="hold" data-v="${esc(id)}|" aria-pressed="${h===null}">Không ai</button>${act().map(i=>`<button data-a="hold" data-v="${esc(id)}|${i}" aria-pressed="${h===i}">${esc(nm(i))}</button>`).join('')}</div><div class="row"><button class="go" data-a="cpay" data-v="${esc(id)}">Ghi tiền theo thẻ</button><button data-a="cedit" data-v="${esc(id)}">Sửa thẻ</button><button data-a="close">Đóng</button></div>`}</div></div>`)}
function cedit(id){const c=id?S.cards.find(c=>c.id===id):null,next=k=>k+pad(Math.max(0,...S.cards.filter(c=>c.id.startsWith(k)).map(c=>+c.id.replace(/\D/g,'')))+1);
  ask(id?`Sửa thẻ ${esc(id)}`:'Thêm thẻ',`${id?'':`<label>Chồng thẻ<select name="k" id="ck">${Object.entries(DECK).map(([k,x])=>opt(k,`${x[0]} (số mới ${next(k)})`,dk)).join('')}</select></label>`}<label>Tên thẻ<input name="n" maxlength="40" required value="${esc(c?.n)}"></label><label>Nội dung<textarea name="d" rows="4" maxlength="300" required>${esc(c?.d)}</textarea></label>`,'Lưu thẻ',f=>{
    if(!f.n.trim()||!f.d.trim())return'Nhập tên và nội dung.';const x={...(c||{id:next(f.k)}),n:f.n.trim(),d:f.d.trim()};for(const L of[S.cards,LIB]){const i=L.findIndex(y=>y.id===x.id);i<0?L.push(clone(x)):L[i]=clone(x)}if(f.k)dk=f.k;cq='';write(`${id?'Sửa':'Thêm'} thẻ ${x.id} ${x.n}`);toast(`Đã lưu ${x.id}`)},
    id?`<button type="button" data-a="coff" data-v="${esc(id)}">${c.off?'Hiện lại':'Ẩn thẻ'}</button>${CARDS0.some(y=>y.id===id)?'':`<button type="button" data-a="cdel" data-v="${esc(id)}">Xóa thẻ</button>`}`:'')}
// ---- Sổ ----
const hm=h=>{const d=new Date(h);return pad(d.getHours())+':'+pad(d.getMinutes())};
const rows=()=>S.led.filter(e=>fp===''||e.d[fp]!==undefined||e.out===+fp).slice().reverse();
function ledgerChanges(entry){
  const bank=-Object.values(entry.d).reduce((sum,value)=>sum+value,0);
  const changes=Object.entries(entry.d);
  if(bank)changes.push([B,bank]);
  return changes;
}
const dtxt=e=>ledgerChanges(e).map(([id,value])=>`${nm(id)} ${sgn(value)}`).join(', ');
let showAssets=false;
function ledgerAmounts(entry){
  return ledgerChanges(entry).map(([id,value])=>`<span class="change ${value<0?'debit':'credit'}">${esc(nm(id))} <b>${sgn(value)}</b></span>`).join('');
}
function assetRanking(){
  const ids=[...act()].sort((a,b)=>total(b)-total(a)),max=Math.max(1,...ids.map(total));
  const cash=ids.reduce((sum,i)=>sum+S.players[i].cash,0),property=ids.reduce((sum,i)=>sum+land(i),0);
  return `<section class="card assetRanking"><div class="sectionTitle"><h2>Tổng tài sản</h2><b class="soft ${ok()?'positive':'neg'}">${ok()?'Sổ khớp':'Sổ lệch'}</b></div>
    <p class="soft assetLegend"><span>Tiền mặt</span><span>Giá trị đất</span></p>
    <div class="list">${ids.map(i=>`<div class="rankLine num">
      <button class="seatName" data-a="who" data-v="${i}">${seatAvatar(i)}<b>${esc(look(i).name)}</b></button><b>${money(total(i))}</b>
      <span class="bar" aria-hidden="true"><i style="width:${Math.max(0,S.players[i].cash)/max*100}%;background:var(--gold)"></i><i style="width:${land(i)/max*100}%;background:var(--ok)"></i></span>
      <span class="soft rankSplit"><span>${money(S.players[i].cash)}</span><span>${money(land(i))}</span></span>
    </div>`).join('')||'<p class="soft">Chưa có người chơi.</p>'}</div>
    <dl class="rankTotals kv num"><dt>Tiền mặt</dt><dd>${money(cash)}</dd><dt>Giá trị đất</dt><dd>${money(property)}</dd><dt>Cả bàn</dt><dd><b>${money(cash+property)}</b></dd></dl></section>`;
}
function ledgerEntry(e){
  const hasMoney=Object.keys(e.d).length>0;
  const editsMoney=hasMoney&&!e.x.length&&!e.t&&e.out===undefined;
  const canRevoke=!ro()&&!e.v&&!e.r&&(hasMoney||e.x.length||e.t?.length||e.out!==undefined);
  return `<article class="ledgerEntry${e.v?' void':''}">
    <div class="entryTitle"><b class="x">${esc(e.w)}</b><span class="soft num">#${e.i} · ${hm(e.h)}</span></div>
    <div class="changes num">${ledgerAmounts(e)}</div>
    <div class="entryFoot"><span class="soft">${e.v?'Đã thu hồi':fp!==''?`Còn ${money(e.c[fp]??0)}`:'Đã ghi sổ'}</span>
      ${canRevoke?`<div class="entryActions">${editsMoney?`<button data-a="redo" data-v="${e.i}" aria-label="Sửa dòng ${e.i}">Sửa</button>`:''}
        <button data-a="fix" data-v="${e.i}" aria-label="Thu hồi dòng ${e.i}">Thu hồi</button></div>`:''}
    </div></article>`;
}
function vSo(){
  const entries=rows();
  return `<div class="ledgerSwitch" role="group" aria-label="Nội dung sổ"><button data-a="ledgerView" data-v="history" aria-pressed="${!showAssets}">Sổ thu chi</button><button data-a="ledgerView" data-v="assets" aria-pressed="${showAssets}">Tổng tài sản</button></div>
  <div class="ledger ${showAssets?'assets':''}"><section class="card history"><div class="sectionTitle"><h2>Giao dịch</h2><select id="fp" aria-label="Lọc theo người chơi">${opt('','Cả bàn',fp)+S.players.map(p=>opt(p.id,p.name,fp)).join('')}</select></div>
  <div class="list" id="led">${entries.slice(0,ln).map(ledgerEntry).join('')||'<p class="soft">Chưa có dòng nào.</p>'}</div>
  ${entries.length>ln?`<button data-a="more">Xem thêm ${entries.length-ln} dòng</button>`:''}</section>
  ${assetRanking()}</div>`;
}
addEventListener('claude:export',e=>e.detail.setRows?.('#led',rows().map(e=>({'Dòng':e.i,'Giờ':hm(e.h),'Nội dung':e.w,'Tiền':dtxt(e),'Trạng thái':e.v?'Đã thu hồi':''}))));
// ---- Bàn ----
const bn=()=>S.bank.who==='x'?(S.bank.name||'Người ngoài'):nm(S.bank.who);
function manageSeatDlg(i){
  const p=S.players[i];
  if(!p)return;
  const canJoin=act().length<MAX;
  show(`<h2>${esc(p.name)} · Ghế ${pad(i+1)}</h2>
    ${p.out?`<button class="go" data-a="rejoin" data-v="${i}"${canJoin?'':' disabled'}>Vào lại</button>`:
      `<button data-a="profile" data-v="${i}">${ico('note')} Tên và ảnh bìa</button>
      <button data-a="pass" data-v="${i}">${ico('swap')} Chuyển tài sản</button>
      <button class="removePlayer" data-a="removePlayer" data-v="${i}">${ico('minus')} Xóa người chơi</button>`}
    <button data-a="close">Đóng</button>`);
}
function vBan(){
  const outsider=S.bank.who==='x',canAdd=act().length<MAX&&S.players.length<30;
  return `<div class="two settings">
    <section class="tablePeople"><div class="sectionTitle"><h2>Người trong bàn <em>${act().length}</em></h2>
      <button class="iconButton themeButton" data-a="padd" aria-label="Thêm người chơi"${canAdd?'':' disabled'}>${ico('plus')}</button></div>
      <div class="card peopleList">${S.players.map(p=>`<div class="personLine">
        ${seatAvatar(p.id)}<span><b>${esc(p.name)}</b><small class="soft">${p.out?'Đã rời bàn':S.bank.who===p.id?'Ngân hàng · ':''}${p.out?'':'Ghế '+pad(p.id+1)}</small></span>
        ${p.out?'':`<b class="num">${money(total(p.id))}</b>`}
        <button class="iconButton" data-a="manageSeat" data-v="${p.id}" aria-label="Quản lý ghế ${esc(p.name)}">${ico('more')}</button>
      </div>`).join('')||'<p class="soft">Chưa có người chơi.</p>'}</div>
      <button data-a="padd"${canAdd?'':' disabled'}>${ico('plus')} Thêm người chơi</button>
    </section>
    <div class="roomOptions">
      <section class="card roomOwner"><div><h2>${ico('bank')} ${esc(bn())}</h2><p class="soft">${outsider?'Giữ Ngân hàng':'Giữ Ngân hàng và chơi ở ghế '+pad(+S.bank.who+1)}</p></div><button class="themeButton" data-a="hand">Đổi vai</button></section>
      <section class="card shareRoom">
        <h2>${roomId?`Phòng ${esc(roomId)} · ${netErr?'Mất kết nối':ready?'Đã đồng bộ':'Đang kết nối'}`:'Đang chơi trên máy'}</h2>
        <p class="soft">${roomId?esc(liveTxt()):'Mời bạn vào phòng để theo dõi ván chơi.'}</p>
        ${roomId?`<button class="go" data-a="invite" ${ready?'':'disabled'}>Mã QR và liên kết mời</button>`:`<button class="go" data-a="online" ${creating?'disabled':''}>Tạo phòng trực tuyến</button>`}
        <button data-a="role" data-v="player">${ico('eye')} Xem thử giao diện người chơi</button>
      </section>
      <section class="card restart"><h2>Chơi lại hoặc tạo bàn mới</h2><div class="row"><button data-a="again">Chơi lại với nhóm hiện tại</button><button class="go" data-a="new">Tạo bàn mới</button></div></section>
    </div>
  </div>`;
}
function newDlg(code,oldPin=null,share=false){
  if(mode!=='bank')return;
  if(role==='player'){role='bank';tab='tien';draw()}
  const L=S.players.filter(p=>!p.out),pin=genPin(oldPin);
  ask('Tạo bàn mới',`<p class="soft">Bàn mới sẽ thay thế bàn hiện tại và sổ thu chi trên máy này.</p>
    ${code?`<p>Phòng <b id="rcode">${code}</b> · PIN mới sẽ hiện khi tạo xong.</p>`:'<p class="soft">Chơi trên máy này khi không có mạng.</p>'}
    ${share?'<button type="button" id="share-current">Dùng bàn hiện tại</button>':''}
    <div class="f2"><label>Số người chơi<select name="np" id="np">${Array.from({length:MAX-1},(_,i)=>opt(i+2,i+2+' người',Math.min(MAX,Math.max(2,L.length)))).join('')}</select></label><label>Vốn ban đầu mỗi người<input name="cap" id="cap" type="number" inputmode="numeric" min="0" step="50" value="1500"></label></div><div style="display:grid;gap:8px">${Array.from({length:MAX},(_,i)=>`<div class="pr" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><input name="n${i}" id="n${i}" maxlength="24" aria-label="Tên ghế ${i+1}" value="${esc(L[i]?.name||'Người '+(i+1))}"><label class="seatCover"><img src="art/${L[i]?.cover||defaultCover(i)}.jpg" alt="">${coverSelect(i,L[i]?.cover||defaultCover(i),'cover'+i)}</label></div>`).join('')}</div><label>Ai giữ ngân hàng?<select name="bk" id="nb"></select></label><label id="bnl">Tên người giữ Ngân hàng<input name="bn" maxlength="24" value="${esc(S.bank.who==='x'?S.bank.name:'')}" placeholder="Ví dụ: Hà"></label>`,'Xác nhận tạo bàn',async f=>{
    const ps=[],cash=Math.round(+f.cap);if(+f.np<2||+f.np>MAX)return 'Chọn từ 2 đến 10 người chơi.';if(!(cash>=0))return 'Vốn ban đầu chưa đúng.';for(let i=0;i<+f.np;i++){const name=f['n'+i].trim();if(!name)return`Ghế ${i+1} chưa có tên.`;ps.push({name,cash,cover:+f['cover'+i]})}
    const book=makeBook(ps,LIB,f.bk==='x'?'x':+f.bk,null,f.bn);
    if(roomId&&!await leaveRoom())return 'Chưa gửi xong sổ của phòng hiện tại. Vui lòng thử lại.';
    if(code)return createRoom(code,pin,book);
    S=book;reset();demo=false;role='bank';me=null;tab='tien';fp='';save();toast('Đã tạo bàn mới trên máy này')
  });
  if(share)$('#share-current').onclick=()=>runChoice($('#df'),()=>createRoom(code,pin));
  const sync=()=>{const n=+$('#np').value,v=$('#nb').value||'x';document.querySelectorAll('.pr').forEach((e,i)=>e.style.display=i<n?'grid':'none');$('#nb').innerHTML=opt('x','Một người không chơi',v)+Array.from({length:n},(_,i)=>opt(i,($('#n'+i).value||'Ghế '+(i+1))+' (vừa chơi)',v)).join('');$('#bnl').hidden=$('#nb').value!=='x'};
  $('#df').onchange=e=>{sync();if(e.target.closest('.seatCover'))e.target.previousElementSibling.src='art/'+e.target.value+'.jpg'};sync()}
function handDlg(){const L=act(),w0=S.bank.who,old=bn();
  ask('Đổi người giữ ngân hàng',`<p>Đang giữ: <b>${esc(old)}</b></p><label>Ai làm Ngân hàng?<select name="w" id="hw">${L.map(i=>opt(i,nm(i),w0)).join('')+opt('x','Một người không chơi',w0)}</select></label>
  <label id="hm">Người này còn chơi không?<select name="m">${opt('both','Có, giữ cả hai vai')+opt('only','Không, chỉ làm Ngân hàng')}</select></label>
  <label id="hs">Ai vào ghế chơi thay?<input name="s" maxlength="24" value="${esc(w0==='x'&&S.bank.name?S.bank.name:'')}" placeholder="Tên người vào chơi"></label><label id="hn">Tên người giữ Ngân hàng<input name="n" maxlength="24" value="${esc(w0==='x'?S.bank.name:'')}"></label><p class="note" id="hx"></p>`,'Đổi',f=>{
    if(f.w==='x'){if(!f.n.trim())return'Nhập tên người giữ Ngân hàng.';S.bank={...S.bank,who:'x',name:f.n.trim(),term:S.bank.term+1}}
    else if(f.m==='both')S.bank={...S.bank,who:+f.w,name:'',term:S.bank.term+1};
    else{if(!f.s.trim())return'Nhập tên người vào ghế chơi thay.';const p=S.players[f.w],n=p.name;p.name=f.s.trim();S.bank={...S.bank,who:'x',name:n,term:S.bank.term+1};write(`${p.name} vào ghế của ${n}, giữ nguyên tiền, đất và thẻ`)}
    write(`Ngân hàng: ${old} sang ${bn()}`);toast(`${bn()} giữ Ngân hàng`)});
  const y=()=>{const f=$('#df'),w=f.w.value,o=f.m.value==='only',nw=w==='x'?'':nm(+w);$('#hm').hidden=w==='x';$('#hs').hidden=w==='x'||!o;$('#hn').hidden=w!=='x';
    $('#hx').textContent=w==='x'?`${f.n.value||'Người này'} chỉ giữ Ngân hàng, không có ghế chơi.${w0!=='x'?` ${old} chỉ còn chơi.`:''}`:o?`${nw} thôi chơi và giữ Ngân hàng. ${f.s.value||'Người thay'} vào ghế của ${nw}, giữ nguyên tiền, đất và thẻ.`:`${nw} giữ cả hai vai.${w0==='x'&&S.bank.name?` ${old} rời Ngân hàng.`:''}`};
  $('#df').oninput=y;y()}
function passDlg(i){const p=S.players[i];show(`<h2>Chuyển tài sản của ${esc(p.name)} qua</h2><p class="num">Tiền ${money(p.cash)}, ${mine(i).length} đất trị giá ${money(land(i))}, ${p.hold.length} thẻ.</p><div class="chips">${act().filter(j=>j!==i).map(j=>`<button data-a="passto" data-v="${i}|${j}">${esc(nm(j))}</button>`).join('')}<button data-a="passto" data-v="${i}|B">Ngân hàng</button></div><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="lv" checked style="width:22px;min-height:22px;margin:0">${esc(p.name)} rời bàn sau khi chuyển</label><p class="err" id="de"></p><button data-a="close">Đóng</button>`)}
function transferPlayerAssets(i,to,leave,description){
  const p=S.players[i],d={[i]:-p.cash};
  if(to!==null)d[to]=p.cash;
  const changes=mine(i).map(n=>setOwn(n,to,to===null?0:S.own[n].l));
  const e=write(description,d,changes,{t:give([...p.hold],to),...(leave?{out:i}:{})});
  if(leave){
    if(edit&&S.led.find(row=>row.i===edit)?.d[i]!==undefined)reset();
    route.omit=route.omit.filter(id=>id!==String(i));
    if(route.from===String(i)||route.to===String(i))reset();
    if(me===i)me=null;
  }
  delete st[i];
  if(leave&&S.bank.who===i)S.bank={...S.bank,who:'x',name:p.name};
  return e;
}
function passTo(v){
  const [a,b]=v.split('|'),i=+a,to=b==='B'?null:+b,p=S.players[i],leave=$('#lv').checked;
  if(!p||p.out||(to!==null&&(!act().includes(to)||to===i)))return;
  if(leave&&to===null&&act().length<2)return;
  const e=transferPlayerAssets(i,to,leave,`${p.name} chuyển tài sản qua ${to===null?'Ngân hàng':nm(to)}${leave?' và rời bàn':''}`);
  dlg.close();draw();toast('Đã chuyển tài sản',e.i);
}
function removeList(){
  show(`<h2>Xóa người chơi</h2><p class="soft">Chọn người đã nghỉ chơi để thu hồi tiền, tài sản và thẻ về Ngân hàng.</p>
    <div class="list removeList">${act().map(i=>`<button class="li" data-a="removePlayer" data-v="${i}"><span class="pl"><b>${esc(nm(i))}</b></span><span class="num">${money(total(i))} ${ico('next')}</span></button>`).join('')}</div>
    <button data-a="close">Đóng</button>`);
}
function removePlayerDlg(i){
  const p=S.players[i];
  if(!p||p.out)return;
  const properties=mine(i),isBank=S.bank.who===i;
  const others=act().filter(id=>id!==i);
  ask(`Cho ${esc(p.name)} rời bàn?`,
    `<p>Ngân hàng sẽ thu hồi toàn bộ tài sản của người chơi này.</p>
    <div class="removeSummary num">
      <div><span>Tiền mặt</span><b>${money(p.cash)}</b></div>
      <div><span>Tài sản và công trình</span><b>${properties.length} · ${money(land(i))}</b></div>
      <div><span>Thẻ đang giữ</span><b>${p.hold.length}</b></div>
    </div>
    ${isBank?`<label>Người giữ ngân hàng tiếp theo<select name="bank">${others.map(id=>opt(id,nm(id))).join('')}${opt('x','Người ngoài bàn')}</select></label>`:''}
    <p class="soft">Tên người chơi sẽ biến mất khỏi bàn đang chơi. Bạn vẫn có thể xem lịch sử hoặc hoàn tác trong Sổ.</p>`,
    'Xóa và thu hồi',f=>{
      if(S.players[i]!==p||p.out)return 'Thông tin người chơi đã thay đổi. Vui lòng mở lại.';
      if(S.bank.who===i&&(!isBank||(f.bank!=='x'&&!act().includes(+f.bank))))return 'Vui lòng chọn lại người giữ ngân hàng.';
      const bankBefore=clone(S.bank);
      const e=transferPlayerAssets(i,null,true,`${p.name} rời bàn, Ngân hàng thu hồi mọi tài sản`);
      if(isBank&&S.bank.who==='x'&&S.bank.name===p.name){
        S.bank={...S.bank,who:f.bank==='x'?'x':+f.bank,name:'',term:S.bank.term+1};
        e.bankChange={before:bankBefore,after:clone(S.bank)};
      }
      toast(`Đã cho ${p.name} rời bàn`,e.i);
    });
  $('#df').classList.add('removeForm');
}
// ---- giao diện người chơi: chỉ xem ----
const ro=()=>mode==='watch'||role==='player';
function recentTransactions(id=null){
  const entries=S.led.filter(e=>!e.v&&!e.r&&(id===null||e.d[id]!==undefined)).slice(id===null?-4:-6).reverse();
  return `<section class="card recent"><div class="sectionTitle"><h2>Giao dịch gần đây</h2><button class="textButton" data-a="hist" data-v="${id??''}">Xem đầy đủ</button></div>
    <div class="list">${entries.map(e=>`<div class="li"><span><b>${esc(e.w)}</b><small class="soft num">${hm(e.h)}</small></span>
    ${id===null?`<span class="changes num">${ledgerAmounts(e)}</span>`:`<b class="num ${e.d[id]<0?'neg':'positive'}">${sgn(e.d[id])}</b>`}</div>`).join('')||'<p class="soft">Chưa có giao dịch.</p>'}</div>
  </section>`;
}
function vToi(){
  if(me===null||!S.players[me]||S.players[me].out)return `<section class="card seatSelect"><h2>Bạn là ai?</h2>${seatChoices('me')}${mode==='watch'?'<button data-a="seat" data-v="watch">Chỉ xem cả bàn</button>':''}</section>`;
  const p=S.players[me],properties=mine(me),cards=p.hold.map(c=>S.cards.find(x=>x.id===c)).filter(Boolean);
  return `<div class="two personal"><div class="personalMain">
    <section class="wallet num${photos.get(me)?' hasPhoto':''}" data-photo-seat="${me}" style="--art:url('${seatPhoto(me)}')" data-player="${me}" data-cash="${p.cash}">
      <div class="sectionTitle"><h2>Tổng tài sản</h2><div class="walletActions">
        ${mode==='bank'?'<button data-a="me" data-v="">Đổi ghế</button>':''}
        <button class="iconButton" data-a="profile" data-v="${me}" aria-label="Tên và ảnh bìa">${ico('note')}</button>
      </div></div>
      <strong>${money(total(me))}</strong>
      <div class="walletSplit"><span>Tiền mặt<b>${money(p.cash)}</b></span><span>Giá trị đất<b>${money(land(me))}</b></span></div>
      <span class="bar" aria-hidden="true"><i style="flex:${Math.max(0,p.cash)}"></i><i style="flex:${land(me)}"></i></span>
    </section>
    <section class="personalCards"><div class="sectionTitle"><h2>Thẻ đang giữ · ${cards.length}</h2>${cards.length?`<button class="textButton" data-a="heldCards" data-v="${me}">Xem thẻ</button>`:''}</div>
      ${cards.length?`<div class="chips">${cards.map(cchip).join('')}</div>`:'<p class="soft">Bạn chưa giữ thẻ nào.</p>'}</section>
    <section><div class="sectionTitle"><h2>Tài sản của tôi · ${properties.length}</h2><button class="textButton" data-a="openMap">Bản đồ</button></div>
      <div class="list">${properties.map(prow).join('')||'<p class="soft">Bạn chưa có đất.</p>'}</div></section>
    </div><div class="personalSide">${recentTransactions(me)}<div class="personalRanking">${assetRanking()}</div></div></div>`;
}
function vCa(){
  const ids=[...act()].sort((a,b)=>total(b)-total(a));
  return `<div class="two tableView"><div class="players">
    <div class="sectionTitle"><h2>Cả bàn</h2><span class="soft">Theo tổng tài sản</span></div>
    ${ids.length>=8?roster(ids,true):`<div class="all">${ids.map(i=>pcard(i,true)).join('')||'<p class="card soft">Chưa có người chơi.</p>'}</div>`}
  </div><div class="tableSide">${recentTransactions()}<div class="tableRanking">${assetRanking()}</div></div></div>`;
}
// ---- đồng bộ: máy Ngân hàng ghi, máy khác chỉ xem ----
let roomCreatedAt=null;
let mode='bank',ref=null,ready=false,canW=null,roomId=null,roomPin=null,unsubscribe=null;
let creating=false,dirty=false,tmr=0,lastSent='',inFlight='',sending=null,netErr='',cachedRoom=null;
const validDigit=v=>typeof v==='string'&&/^[1-9]$/.test(v);
const genCode=()=>String(crypto.getRandomValues(new Uint32Array(1))[0]%9+1);
function genPin(previous){
  let pin=genCode();
  while(pin===previous)pin=genCode();
  return pin;
}
const roomKey=(code=roomId)=>'tau-xuyen-a-room-'+code;
const dev=(()=>{try{let d=localStorage.getItem(KEY+'-may');if(!d)localStorage.setItem(KEY+'-may',d=Math.random().toString(36).slice(2,10));return d}catch{return Math.random().toString(36).slice(2,10)}})();
async function sha256(s){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
async function authUid(){
  if(document.readyState!=='complete'&&(!window.firebase?.firestore||!window.FIREBASE_CONFIG)){
    await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
  }
  if(!window.firebase||!window.FIREBASE_CONFIG)throw new Error('Firebase chưa tải được');
  if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth=firebase.auth();
  await new Promise((resolve,reject)=>{const off=auth.onAuthStateChanged(()=>{off();resolve()},reject)});
  return (auth.currentUser|| (await auth.signInAnonymously()).user).uid;
}
const liveTxt=()=>netErr||(creating?'Đang tạo phòng online…':roomId?(ready?'Đang đồng bộ phòng '+roomId+'. Người chơi mở link mời để xem sổ ngay khi Ngân hàng ghi.':'Đang kết nối phòng '+roomId+'…'):demo?'Bàn mẫu đang lưu trên máy này.':'Chưa kết nối, sổ đang lưu trên máy này.');
function inviteDlg(firstInvite=false){
  if(!roomId||mode!=='bank')return;
  const link=location.origin+location.pathname+'?room='+roomId;
  show(`<h2>Mời người chơi</h2><p class="soft">Mã phòng</p><h2 style="font-size:2.0rem;letter-spacing:4px;text-align:center">${esc(roomId)}</h2><div id="qr" style="text-align:center"></div><label>Link mời<input id="invite-link" readonly value="${esc(link)}"></label><button data-a="copyinvite">Sao chép link</button><h3>Mã PIN Ngân hàng (1 số)</h3>${firstInvite===true&&roomPin?`<h2 class="num" style="font-size:1.75rem;text-align:center">${esc(roomPin)}</h2><p class="soft">Ghi nhớ mã này để lấy lại quyền Ngân hàng nếu đổi máy. Lưu hoặc chụp màn hình mã PIN vì mã chỉ hiện trong lần mời đầu tiên.</p>`:'<p class="soft">Dùng mã PIN đã lưu lúc tạo phòng hoặc khi nhận quyền Ngân hàng.</p>'}<button data-a="close">Đóng</button>`);
  try{const qr=qrcode(0,'M');qr.addData(link);qr.make();$('#qr').innerHTML=qr.createImgTag(5,20,'Mã QR link mời')}catch{$('#qr').textContent='Chưa tạo được QR. Bạn vẫn có thể dùng link mời.'}
  const img=$('#qr img');if(img){img.style.maxWidth='100%';img.style.height='auto'}
}
async function createRoom(code,pin,book=S){
  if(creating||roomId||ro())return 'Không thể tạo phòng trong lúc này.';
  if(!navigator.onLine||!window.crypto?.subtle||location.protocol==='file:'){const m='Cần có mạng và mở app qua HTTPS hoặc localhost để tạo phòng.';toast(m);return m}
  if(!validDigit(code)||!validDigit(pin))return 'Mã phòng và PIN phải từ 1 đến 9.';
  creating=true;netErr='';let err=null;
  try{
    const uid=await authUid(),db=firebase.firestore();
    const target=db.collection('rooms').doc(code),s=JSON.stringify(book);
    async function reserve(){
      const pinHash=await sha256(pin);
      return db.runTransaction(async tx=>{
        if((await tx.get(target)).exists)return false;
        const at=Date.now();
        tx.set(target,{roomId:code,hostUid:uid,dev,at,createdAt:at,s});
        tx.set(target.collection('private').doc('pin'),{pinHash});
        return true;
      });
    }
    // Nếu người xoá đã đóng màn hình tạo bàn, chỉ Rules còn biết PIN cũ.
    // Một lần chọn lại là đủ khi tình cờ sinh trùng PIN đó.
    let made;
    try{made=await reserve()}
    catch(e){
      if(e.code!=='permission-denied')throw e;
      pin=genPin(pin);made=await reserve();
    }
    if(!made)err='Phòng này vừa được tạo. Đóng và chọn lại số để xem phòng.';
    else{
      if(book!==S){S=book;reset();me=null;tab='tien';fp=''}
      clearRoomCache(code);
      roomCreatedAt=null;roomId=code;roomPin=pin;demo=false;ready=false;lastSent=s;canW=true;
      history.replaceState(null,'','?room='+roomId);await connect(uid);inviteDlg(true)}
  }catch(e){err='Chưa tạo được phòng online. Hãy kiểm tra kết nối và cấu hình Firebase rồi thử lại.';toast(err)}
  finally{creating=false;draw()}
  return err;
}
function clearRoomCache(code){
  const key=roomKey(code);
  try{
    localStorage.removeItem(key);
    localStorage.removeItem(key+'-me');
    for(let i=0;i<30;i++)localStorage.removeItem(key+'-look-'+i);
  }catch{}
}
function digits(){
  return `<div class="digitGrid">${Array.from({length:9},(_,i)=>`<button type="button" data-digit-choice="${i+1}">${i+1}</button>`).join('')}</div>`;
}
function choiceDlg(title,content,action){
  show(`<h2>${title}</h2>${content}<p class="err" id="de" role="alert"></p>`);
  const panel=dlg.firstElementChild;
  panel.onclick=e=>{
    const b=e.target.closest('[data-digit-choice],[data-room-choice]');
    if(b)runChoice(panel,()=>action(b.dataset.digitChoice||b.dataset.roomChoice));
  };
}
async function runChoice(panel,action){
  if(!dlg.open||!panel.isConnected||panel.dataset.pending)return;
  const err=panel.querySelector('#de');
  err.textContent='';
  panel.dataset.pending='true';
  const buttons=Array.from(panel.querySelectorAll('button:enabled'));
  buttons.forEach(b=>b.disabled=true);
  try{
    const message=await action();
    if(message&&panel.isConnected)err.textContent=message;
  }catch(e){
    if(!panel.isConnected)return;
    if(e.message==='room-changed')err.textContent='Phòng đã thay đổi. Hãy chọn lại phòng.';
    else if(e.code==='permission-denied'&&panel.dataset.pin)err.textContent='Mã PIN không đúng. Chọn lại PIN.';
    else err.textContent='Không kết nối được. Kiểm tra mạng rồi thử lại.';
  }finally{
    delete panel.dataset.pending;
    buttons.forEach(b=>b.disabled=false);
  }
}
function startDlg(share=false){
  if(mode!=='bank'||creating)return;
  choiceDlg('Chọn phòng',`<p class="soft">Chọn số từ 1 đến 9 để vào phòng hoặc tạo bàn mới.</p>${digits()}`,async code=>{
    if(!validDigit(code))return 'Mã phòng không hợp lệ.';
    if(!navigator.onLine||location.protocol==='file:'){
      if(share)return 'Cần mạng và HTTPS hoặc localhost để tạo phòng trực tuyến.';
      return newDlg(null);
    }
    await authUid();
    const target=firebase.firestore().collection('rooms').doc(code);
    const snap=await target.get({source:'server'});
    if(!snap.exists)return newDlg(code,null,share);
    const createdAt=snap.data().createdAt;
    let count;
    try{count=JSON.parse(snap.data().s).players.filter(p=>!p.out).length}catch{}
    choiceDlg('Phòng '+code,`<p>Phòng đang được sử dụng${count===undefined?'':' · '+count+' người chơi'}.</p>
      <button class="go" data-room-choice="continue">Tiếp tục</button>
      <button class="removePlayer" data-room-choice="delete">Xoá phòng này, tạo ván mới</button>`,async action=>{
      if(action==='delete')return pinDlg(target,createdAt,true);
      if(roomId===code){dlg.close();go('tien');return}
      if(roomId&&!await leaveRoom())return 'Chưa gửi xong sổ của phòng hiện tại.';
      history.replaceState(null,'','?room='+code);
      dlg.close();openRoom(code);
    });
  });
}
function openRoom(code){
  roomCreatedAt=null;roomId=code;cachedRoom=get(roomKey());if(!load(cachedRoom))sample();
  mode='watch';role='player';me=null;tab='ca';reset();draw();connect();
}
function pinDlg(target,createdAt,remove){
  const code=target.id;
  const title=remove?'Xoá phòng '+code:'Giữ Ngân hàng · Phòng '+code;
  const hint=remove?'Chọn đúng PIN sẽ xoá ngay sổ của phòng này và mở bàn mới cùng số.':'Máy đang giữ Ngân hàng sẽ chuyển sang chỉ xem.';
  choiceDlg(title,`<p>${hint}</p><b>Chọn PIN Ngân hàng</b>${digits()}`,async pin=>{
    if(!validDigit(pin))return 'Chọn PIN từ 1 đến 9.';
    if(remove&&roomId===code&&roomPin&&roomPin!==pin)return 'Mã PIN không đúng. Chọn lại PIN.';
    if(!navigator.onLine)return 'Cần kết nối mạng để xác nhận PIN.';
    if(remove&&roomId===code){
      clearTimeout(tmr);await flush();
      if(dirty||sending)return 'Chưa gửi xong sổ. Vui lòng thử lại.';
    }
    const uid=firebase.auth().currentUser.uid,hash=await sha256(pin);
    // Chứng thực và thao tác phải cùng thành công, kể cả trên máy chủ phòng.
    await firebase.firestore().runTransaction(async tx=>{
      const snap=await tx.get(target);
      if(!snap.exists||snap.data().createdAt!==createdAt)throw new Error('room-changed');
      tx.set(target.collection('claims').doc(hash),{uid,at:firebase.firestore.FieldValue.serverTimestamp()});
      if(remove){
        // Firestore không tự xoá tài liệu con. Mỗi bàn chỉ có ID ghế 0–29.
        for(let i=0;i<30;i++)tx.delete(target.collection('photos').doc(String(i)));
        tx.delete(target);
      }
      else tx.update(target,{hostUid:uid});
    });
    if(remove){
      if(roomId===code){
        disconnectRoom();
        if(!load(get(KEY)))sample();
        mode='bank';tab='tien';role='bank';me=null;reset();draw();
      }
      clearRoomCache(code);
      newDlg(code,pin);
    }else if(ref===target){
      roomPin=pin;dlg.close();draw();toast('Đã giữ Ngân hàng');
    }
  });
  dlg.firstElementChild.dataset.pin='true';
}
function send(){
  if(!ref||!ready||mode!=='bank'||!canW)return;
  const j=JSON.stringify(S);if(j===inFlight||j===lastSent&&!sending){dirty=false;return}
  dirty=true;clearTimeout(tmr);tmr=setTimeout(flush,400)
}
async function flush(){
  if(sending)return sending;
  if(!dirty||!ref||!ready||mode!=='bank'||!canW)return;
  dirty=false;inFlight=JSON.stringify(S);const j=inFlight,target=ref;
  sending=(async()=>{
    try{
      const at=Date.now();
      await target.set({dev,at,s:j},{merge:true});
      if(ref===target&&mode==='bank'){lastSent=j;netErr=''}
    }
    catch(e){if(ref!==target)return;if(e?.code==='permission-denied'){mode='watch';canW=false;roomPin=null;reset();dlg.close();netErr='Máy này không còn quyền ghi sổ.';const choose=restoreSeat();draw();if(choose)seatDlg()}
      else{dirty=true;netErr='Mất kết nối, sổ đang lưu trên máy này và sẽ gửi lại.';tmr=setTimeout(flush,5000);if(tab==='ban')draw()}}
    finally{sending=null;inFlight='';if(dirty&&!netErr)flush()}
  })();return sending;
}
async function leaveRoom(){
  clearTimeout(tmr);await flush();if(dirty||sending||mode!=='bank')return false;
  disconnectRoom();return true;
}
function disconnectRoom(){
  photos.stop();
  clearTimeout(tmr);unsubscribe?.();unsubscribe=null;ref=null;ready=false;canW=null;roomId=null;roomPin=null;netErr='';lastSent='';dirty=false;cachedRoom=null;
  history.replaceState(null,'',location.pathname);
}
function rememberSeat(value){if(!roomId||mode!=='watch')return;try{if(value==='')localStorage.removeItem(roomKey()+'-me');else localStorage.setItem(roomKey()+'-me',value)}catch{}}
function restoreSeat(){
  let seat=null;try{seat=localStorage.getItem(roomKey()+'-me')}catch{}
  if(seat==='watch'){me=null;role='bank';tab='ca';return false}
  if(seat!==null&&/^\d+$/.test(seat)&&act().includes(+seat)){me=+seat;role='player';tab='toi';return false}
  me=null;role='player';tab='toi';return true;
}
function seatChoices(action){
  return `<div class="seatChoices">${act().map(i=>`<button data-a="${action}" data-v="${i}">${seatAvatar(i)}<span><b>${esc(look(i).name)}</b><small class="soft">${S.bank.who===i?'Ngân hàng · ':''}Ghế ${pad(i+1)}</small></span>${ico('next')}</button>`).join('')||'<p class="soft">Chưa có người chơi.</p>'}</div>`;
}
function seatDlg(){show(`<h2>Bạn là ai?</h2>${seatChoices('seat')}<button data-a="seat" data-v="watch">Chỉ xem cả bàn</button>`)}
function chooseSeat(v){if(mode!=='watch'||(v!=='watch'&&!act().includes(+v)))return;rememberSeat(v);me=v==='watch'?null:+v;role=v==='watch'?'bank':'player';tab=v==='watch'?'ca':'toi';dlg.close();draw()}
function got(sn,uid){
  // Sau khi tái sử dụng số, cache có thể vẫn báo phòng cũ đã mất.
  if(sn.metadata.hasPendingWrites||(!ready&&sn.metadata.fromCache))return;
  if(!sn.exists){
    photos.stop();
    if(dlg.open&&!dlg.querySelector('[data-pending]'))dlg.close();
    clearTimeout(tmr);dirty=false;roomPin=null;reset();clearRoomCache(roomId);
    ready=false;mode='watch';canW=false;netErr='Không tìm thấy phòng '+roomId+'. Kiểm tra lại link mời.';draw();return}
  const d=sn.data();let n;try{n=JSON.parse(d.s)}catch{return}if(n?.v!==2)return;
  // Phòng cùng số có thể đã được tạo lại trong lúc máy này đóng tab.
  const priorCreation=roomCreatedAt??cachedRoom?.roomCreatedAt;
  if(priorCreation!=null&&priorCreation!==d.createdAt){
    cachedRoom=null;
    clearTimeout(tmr);dirty=false;roomPin=null;reset();clearRoomCache(roomId);ready=false;dlg.close();
  }
  roomCreatedAt=d.createdAt;
  photos.watch(ref,roomCreatedAt);
  const wasReady=ready,wasBank=mode==='bank',isBank=uid===d.hostUid;
  const resume=!wasReady&&isBank&&cachedRoom?.mode==='bank'&&[cachedRoom.syncBase,cachedRoom.pendingState].includes(d.s);
  const keepLocal=wasReady&&wasBank&&isBank&&(dirty||sending)&&(d.s===lastSent||d.s===inFlight);
  if(!keepLocal&&!resume){S=n;demo=false}lastSent=d.s;cachedRoom=null;
  mode=isBank?'bank':'watch';canW=isBank;ready=true;netErr='';
  let choose=false;
  if(!isBank&&(!wasReady||wasBank)){clearTimeout(tmr);dirty=false;roomPin=null;reset();if(dlg.open)dlg.close();choose=restoreSeat()}
  if(isBank&&(!wasReady||!wasBank)){role='bank';me=null;tab='tien';reset();LIB=clone(S.cards)}
  if(!dlg.open||!dlg.querySelector('form')||dlg.querySelector('[data-profile]'))draw();else save();
  if(choose)seatDlg();
}
async function connect(uid){
  if(!roomId)return;
  try{uid=uid||await authUid();ref=firebase.firestore().collection('rooms').doc(roomId);
    unsubscribe=ref.onSnapshot({includeMetadataChanges:true},sn=>got(sn,uid),()=>{photos.stop();netErr='Mất kết nối với bàn chung. Tải lại trang để thử lại.';ready=false;canW=false;mode='watch';dlg.close();draw()});
  }catch{netErr='Chưa kết nối được phòng. Kiểm tra mạng và cấu hình Firebase rồi tải lại trang.';ready=false;canW=false;mode='watch';draw()}
}
function claimDlg(){
  if(!roomId||!ready||mode!=='watch'||!ref)return;
  pinDlg(ref,roomCreatedAt,false);
}
// ---- vẽ ----
const dlg=$('#dlg');let onOk=null;
function labelDialog(){
  const heading=dlg.querySelector('h2');
  if(heading){heading.id='dialog-title';dlg.setAttribute('aria-labelledby',heading.id)}
  else dlg.removeAttribute('aria-labelledby');
}
function show(h){dlg.innerHTML=`<div>${h}</div>`;labelDialog();if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function ask(t,b,okT,fn,extra=''){dlg.innerHTML=`<form id="df"><h2>${t}</h2>${b}<p class="err" id="de"></p><div class="row"><button class="go">${okT}</button><button type="button" data-a="close">Đóng</button>${extra}</div></form>`;onOk=fn;labelDialog();if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
dlg.addEventListener('close',()=>document.body.append(tel));
dlg.addEventListener('cancel',e=>{if(dlg.querySelector('[data-pending]'))e.preventDefault()});
dlg.addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target;if(form.dataset.pending)return;
  if(ro()&&onOk!==null&&!form.dataset.profile)return;
  const values=Object.fromEntries(new FormData(form));let result;
  try{result=onOk(values);if(result?.then){form.dataset.pending='true';form.querySelectorAll('button').forEach(b=>b.disabled=true);result=await result}}
  catch{result='Không thực hiện được. Vui lòng thử lại.'}
  if(!form.isConnected)return;
  delete form.dataset.pending;form.querySelectorAll('button').forEach(b=>b.disabled=false);
  if(result)form.querySelector('#de').textContent=result;else{dlg.close();draw()}
});
const NAV=()=>ro()?[['toi','Của tôi'],['ca','Cả bàn'],['map','Bản đồ'],['so','Sổ thu chi']]:[['tien','Tiền'],['map','Bản đồ'],['so','Sổ thu chi'],['ban','Bàn chơi']];
function drawRole(){
  const watching=mode==='watch',preview=!watching&&ro();
  const selected=act().includes(me)?esc(look(me).name):tab==='ca'?'Cả bàn':'Chọn ghế';
  const noSwitch=watching?!ready:act().length===0;
  document.body.dataset.view=ro()?'player':'bank';
  $('#roomTools').innerHTML=watching
    ?roomId&&ready?'<button data-a="claim" aria-label="Nhận quyền bằng PIN">PIN</button>':''
    :roomId?ready?'<button class="themeButton" data-a="invite" aria-label="Mời người chơi">Mời</button>':''
    :'<button class="themeButton" data-a="join" aria-label="Vào phòng">Vào</button>';
  $('#bk').innerHTML=`<button class="roleBar themeButton" data-a="viewRole"${noSwitch?' disabled':''} aria-label="Đổi vai trò, hiện tại: ${preview?'Người chơi':watching?selected:'Ngân hàng'}">
    ${ico(ro()?'eye':'bank')}<span>${preview?'Người chơi':watching?selected:'Ngân hàng'}</span>
  </button>`;
}
function roleDlg(){
  if(mode==='watch'){if(ready)seatDlg();return}
  if(act().length===0)return;
  role=role==='player'?'bank':'player';
  if(role==='player'&&me===null&&S.bank.who!=='x')me=S.bank.who;
  tab=role==='player'?'toi':'tien';
  draw();scrollTo(0,0);
}
function draw(){
  const notesExpanded=$('.transfer details')?.open, mapQuery=$('#findTile')?.value,tilesTop=$('#tiles')?.scrollTop,transferTop=(transferSheet.open?transferSheet:$('.transfer, #calc'))?.scrollTop;
  const foc=document.activeElement,controlArea=transferSheet.contains(foc)?'#transferSheet':'#v';
  const fk=foc?.dataset?.a&&!dlg.open?`${controlArea} [data-a="${foc.dataset.a}"]${foc.hasAttribute('data-v')?`[data-v="${CSS.escape(foc.dataset.v)}"]`:''}`:null,sx=$('.pre')?.scrollLeft||0;
  if(!NAV().some(x=>x[0]===tab))tab=NAV()[0][0];
  const previousTab=$('nav [aria-selected=true]');
  if(previousTab?.dataset.tab!==tab||$('nav button')?.dataset.tab!==NAV()[0][0]){
    const origin=previousTab?.getBoundingClientRect();
    $('nav').innerHTML=NAV().map(([k,t])=>`<button role="tab" data-tab="${k}" aria-selected="${tab===k}" aria-label="${esc(t)}" title="${esc(t)}">${ico(k)}<span>${t}</span></button>`).join('');
    slideTab(origin,$('nav [aria-selected=true]'));
  }
  drawRole();
  $('#demo').innerHTML=roomId&&netErr?`<div class="warn"><span>${esc(netErr)}</span></div>`:roomId&&!ready?`<div class="warn"><span>${esc(liveTxt())}</span></div>`:mode==='watch'&&demo&&ready?'<div class="warn"><span>Ngân hàng chưa mở bàn. Đây là bàn mẫu.</span></div>':mode==='watch'&&netErr?`<div class="warn"><span>${esc(netErr)}</span></div>`:'';
  $('#v').innerHTML=roomId&&!ready?'<div class="card"><p>Đang chờ dữ liệu phòng.</p></div>':{tien:vTien,map:vMap,so:vSo,ban:vBan,toi:vToi,ca:vCa}[tab]();
  drawTransferSheet();
  if(notesExpanded&&$('.transfer details')&&(ex||note||why))$('.transfer details').open=true;
  if($('#findTile')&&mapQuery){$('#findTile').value=mapQuery;findTiles(mapQuery);if(foc?.id==='findTile')$('#findTile').focus({preventScroll:true})}
  if($('#tiles')&&tilesTop)$('#tiles').scrollTop=tilesTop;
  const transferScroller=transferSheet.open?transferSheet:$('.transfer, #calc');
  if(transferTop&&transferScroller)transferScroller.scrollTop=transferTop;
  decorate(tab,act().length,demo,roomId);if($('.pre'))$('.pre').scrollLeft=sx;if(fk)$(fk)?.focus({preventScroll:true});save();
}
const go=t=>{if(dlg.open){if(dlg.querySelector('[data-pending]'))return;dlg.close()}tab=t;draw();scrollTo(0,0)};
const redoWho=(i,m,e)=>{draw();whoDlg(i);toast(m,e?.i)};
const VIEW=new Set(['viewRole','openMap','heldCards','profile','join','invite','close','who','tile','deck','deckhit','card','hist','ledgerView','more','role','me','claim','seat']);
const A={
  openMap:()=>go('map'),
  viewRole:roleDlg,
  heldCards:v=>{
    if(+v!==me||!act().includes(me))return;
    const cards=S.players[me].hold.map(id=>S.cards.find(c=>c.id===id)).filter(Boolean);
    show(`<h2>Thẻ đang giữ · ${cards.length}</h2><div class="cardList">${cards.map(c=>deckRow(c,true)).join('')}</div><button data-a="close">Đóng</button>`);
  },
  manageSeat:v=>manageSeatDlg(+v),
  join:()=>{if(!roomId&&mode==='bank')startDlg()},
  compact:()=>{compact=!compact;try{localStorage.setItem('txa-compact',String(compact))}catch{}draw()},

  fold:()=>{fold=!fold;draw()},role:v=>{tel.textContent='';if(mode!=='bank')return;if(dlg.open)dlg.close();role=v;if(v==='player'&&me===null&&S.bank.who!=='x')me=S.bank.who;tab=v==='player'?'toi':'tien';draw();scrollTo(0,0)},
  me:v=>{me=v===''?null:+v;if(mode==='watch')role='player';rememberSeat(v);draw();scrollTo(0,0)},seat:chooseSeat,claim:claimDlg,invite:inviteDlg,online:()=>startDlg(true),
  copyinvite:async()=>{const input=$('#invite-link');input.select();try{await navigator.clipboard.writeText(input.value);toast('Đã sao chép link')}catch{toast('Chạm giữ link để sao chép')}},
  addl:v=>{const n=+$('#al').value,a=Math.max(0,Math.round(+$('#ap').value||0)),i=+v;if(S.players[i].cash<a)return $('#de').textContent=`${nm(i)} chỉ có ${money(S.players[i].cash)}, không đủ.`;redoWho(i,`Đã mua ${tn(n)}`,write(`${nm(i)} mua ${tn(n)}`,{[i]:-a},[setOwn(n,i)]))},
  addf:v=>{const n=+$('#al').value,i=+v;redoWho(i,`Đã thêm ${tn(n)}`,write(`${nm(i)} nhận miễn phí ${tn(n)}`,{},[setOwn(n,i)]))},
  addc:(v,b)=>{const c=b.dataset.card,i=+v;if(c&&holder(c)===null)redoWho(i,`Đã giao ${c}`,write(`${nm(i)} giữ thẻ ${c}`,{},[],{t:give([c],i)}))},
  back:v=>{const i=holder(v);if(i!==null)redoWho(i,`Đã thu hồi ${v}`,write(`Thu hồi thẻ ${v} của ${nm(i)}`,{},[],{t:give([v],null)}))},
  backp:v=>{const i=+v;redoWho(i,'Đã thu hồi thẻ',write(`Thu hồi mọi thẻ của ${nm(i)}`,{},[],{t:give([...S.players[i].hold],null)}))},
  backall:()=>{const H=heldAll();if(!H.length)return;const e=write(`Thu hồi toàn bộ ${H.length} thẻ đang giữ`,{},[],{t:give(H,null)});draw();toast(`Đã thu hồi ${H.length} thẻ`,e.i)},
  hold:v=>{const[c,p]=v.split('|'),to=p===''?null:+p,h=holder(c);if(h===to)return dlg.close();const e=write(to===null?`Thu hồi thẻ ${c} của ${nm(h)}`:`${nm(to)} giữ thẻ ${c}`,{},[],{t:give([c],to)});dlg.close();draw();toast(to===null?`Đã thu hồi ${c}`:`${nm(to)} giữ ${c}`,e.i)},
  profile:v=>editProfile(+v),pass:v=>passDlg(+v),passto:passTo,
  removeList,removePlayer:v=>removePlayerDlg(+v),
  rejoin:v=>{if(act().length>=MAX)return toast('Bàn đã đủ người chơi.');return ask(`${esc(nm(+v))} vào lại bàn`,'<label>Vốn khi vào lại<input name="c" type="number" inputmode="numeric" min="0" step="50" value="1500"></label>','Vào lại',f=>{S.players[v].out=false;write(`${nm(+v)} vào lại bàn`,{[v]:Math.max(0,Math.round(+f.c||0))})})},
  again:()=>ask('Chơi lại từ đầu?','<p>Xóa tiền, đất, thẻ đang giữ và sổ của ván này. Giữ nguyên người chơi, Ngân hàng và kho thẻ.</p><label>Vốn ban đầu mỗi người<input name="c" type="number" inputmode="numeric" min="0" step="50" value="1500"></label>','Chơi lại',async f=>{
    const L=S.players.filter(p=>!p.out),b=S.bank,k=L.findIndex(p=>p.id===b.who),c=Math.max(0,Math.round(+f.c||0)),mi=L.findIndex(p=>p.id===me);
    if(roomId&&L.length!==S.players.length){
      try{await photos.reseat(L.map(p=>p.id))}
      catch{return 'Chưa sắp xếp được ảnh của nhóm. Kiểm tra kết nối và thử lại.'}
      if(ro())return 'Quyền Ngân hàng đã thay đổi.';
    }
    newBook(L.map(p=>({name:p.name,cover:p.cover,cash:c})),S.cards,k<0?'x':k,null,b.name||'');me=mi<0?null:mi;demo=false;fp='';reset();tab='tien';toast('Đã chơi lại từ đầu')}),
  toggleTransfer:()=>{
    transferCollapsed=!transferCollapsed;
    draw();
    if(transferCollapsed)$('[data-a="toggleTransfer"]')?.focus({preventScroll:true});
  },
  manual:()=>{route.manual=true;fold=false;draw();$('#calc')?.scrollIntoView({block:'nearest'})},
  autoGroup:()=>{if(Object.keys(st).length||edit)return ask('Bỏ giao dịch đang soạn?','<p>Các khoản chưa ghi sẽ được xóa.</p>','Bỏ bản nháp',reset);route.manual=false;draw()},
  numbers:()=>{route.open=!route.open;draw();if(route.open)(transferSheet.open?$('#keys'):$('.transfer'))?.scrollIntoView({block:'nearest'})},
  swapRoute:()=>{[route.from,route.to]=[route.to,route.from];draw()},
  amount:v=>{ex=v;draw()},sendGroup,
  peer:i=>{route.omit=route.omit.includes(i)?route.omit.filter(j=>j!==i):[...route.omit,i];draw()},
  close:()=>{if(!dlg.querySelector('[data-pending]'))dlg.close()},new:()=>startDlg(),key,add:v=>stage(v,1),sub:v=>stage(v,-1),clr:v=>{delete st[v];draw()},clear:()=>{reset();draw()},commit:()=>commit(),
  pre:v=>{const p=PRE.find(x=>x[0]===v);why=why===v?'':v;if(why&&p[1])ex=p[1];draw()},who:v=>whoDlg(+v),
  undo:v=>{const r=revoke(+v,`Hoàn tác dòng ${v}`);draw();toast(r||'Đã hoàn tác')},
  tile:v=>tileDlg(+v),
  rentPick:rentPicker,
  buy:v=>{const a=price();deal(`${nm(v)} mua ${tn(cur)}`,{[v]:-a},[setOwn(cur,+v)])},
  up:()=>{const o=S.own[cur],amt=Math.max(0,Math.round(+$('#upPx').value||0));deal(`${nm(o.o)} xây Hotel thứ ${o.l+1} ở ${tn(cur)}`,{[o.o]:-amt},[setOwn(cur,o.o,o.l+1)])},
  down:()=>{const o=S.own[cur],amt=Math.max(0,Math.round(+$('#dnPx').value||0));deal(`${nm(o.o)} ${o.l?'phá hủy Hotel thứ '+o.l+' ở':'bán đất'} ${tn(cur)}`,{[o.o]:amt},[setOwn(cur,o.l?o.o:null,o.l-1)])},
  free:v=>{const o=S.own[cur];deal(v>0?`${nm(o.o)} được xây miễn phí ở ${tn(cur)}`:`${tn(cur)} mất 1 cấp`,{},[setOwn(cur,o.o,o.l+ +v)])},
  move:v=>{const o=S.own[cur],a=price();deal(`${tn(cur)} sang tên cho ${nm(v)}`,{[v]:-a,[o.o]:a},[setOwn(cur,+v,o.l)])},
  rent:v=>{const o=S.own[cur],T=TILES[cur];reset();transferCollapsed=false;why='Tiền thuê';note=tn(cur);dlg.close();if(T.k==='S'){route.from=String(v);route.to=String(o.o);route.open=true;ex=rent(cur)+'×';go('tien');toast(`Nhập tổng điểm xúc xắc để tính tiền thuê`)}else{route.from=String(v);route.to=String(o.o);ex=String(rent(cur))};go('tien')},
  deck:v=>{dk=v;cq='';if(dlg.open&&dlg.querySelector('#cl'))show(vThe());else draw()},deckhit:v=>deckDlg(v),card:v=>cardDlg(v),cedit:v=>cedit(v),
  cpay:v=>{const c=S.cards.find(c=>c.id===v);reset();route.manual=true;fold=false;why='Thẻ';note=`${c.id} ${c.n}`.slice(0,60);dlg.close();go('tien')},
  coff:v=>{for(const L of[S.cards,LIB]){const c=L.find(c=>c.id===v);if(c)c.off=!c.off}dlg.close();draw()},
  cdel:v=>ask(`Xóa thẻ ${esc(v)}?`,'<p>Thẻ sẽ mất khỏi kho. Các dòng đã ghi trong sổ vẫn còn.</p>','Xóa thẻ',()=>{S.cards=S.cards.filter(c=>c.id!==v);LIB=LIB.filter(c=>c.id!==v);write(`Xóa thẻ ${v}`,{},[],holder(v)===null?{}:{t:give([v],null)})}),
  creset:()=>ask('Khôi phục 81 thẻ gốc?','<p>Các thẻ bạn thêm hoặc sửa sẽ mất.</p>','Khôi phục',()=>{LIB=clone(CARDS0);S.cards=clone(CARDS0);S.players.forEach(p=>p.hold=p.hold.filter(h=>S.cards.some(c=>c.id===h)));write('Khôi phục 81 thẻ gốc')}),
  ledgerView:v=>{showAssets=v==='assets';draw()},
  hist:v=>{showAssets=false;fp=v;ln=60;dlg.close();go('so')},more:()=>{ln+=60;draw()},
  fix:v=>{
    const e=S.led.find(e=>e.i===+v);
    if(!e||e.v||e.r)return;
    ask(`Thu hồi dòng ${v}?`,`<p><b>${esc(e.w)}</b></p><p>Hoàn lại các thay đổi trong dòng này.${e.out!==undefined?' Người chơi sẽ trở lại bàn.':''}</p>${Object.keys(e.d).length?`<p class="soft">${esc(dtxt(e))}</p>`:''}`,'Thu hồi',()=>{
      const result=revoke(+v);
      if(!result)toast(`Đã thu hồi dòng ${v}`);
      return result;
    });
  },
  redo:v=>{const e=S.led.find(e=>e.i===+v);if(!e||e.v||e.r)return;if(Object.keys(e.d).some(i=>S.players[i].out))return toast('Người liên quan đã rời bàn.');reset();edit=+v;st={...e.d};note=e.w.replace(/ \(thay dòng \d+\)$/,'').slice(0,60);dlg.close();go('tien');toast('Chạm ✕ ở số cần sửa, rồi nhập lại')},
  hand:handDlg,
  padd:()=>{if(act().length>=MAX||S.players.length>=30)return toast('Bàn đã đủ người chơi.');return ask('Thêm người chơi mới',`<div class="f2"><label>Tên<input name="n" maxlength="24" required></label><label>Vốn<input name="c" type="number" inputmode="numeric" min="0" step="50" value="1500"></label></div><label>Ảnh bìa${coverSelect(S.players.length,defaultCover(S.players.length),'cover')}</label>`,'Thêm',f=>{if(!f.n.trim())return'Nhập tên.';const c=Math.max(0,Math.round(+f.c||0));S.players.push({id:S.players.length,name:f.n.trim(),cover:+f.cover,init:c,cash:c,hold:[],out:false});demo=false;write(`${f.n.trim()} vào bàn, vốn ${money(c)}`)})},
};
document.addEventListener('click',e=>{const t=e.target.closest('nav [data-tab]');if(t)return go(t.dataset.tab);
  const b=e.target.closest('[data-a]');if(b&&!b.disabled&&(!creating||b.dataset.a==='close')&&(!ro()||VIEW.has(b.dataset.a)))A[b.dataset.a]?.(b.dataset.v,b)});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='fp'){fp=t.value;ln=60;draw()}
  if(t.id==='al'){$('#ap').value=TILES[t.value].p;const img=$('#alArt');if(img&&ART[artKey(+t.value)])img.src=ART[artKey(+t.value)]}});
document.addEventListener('input',e=>{
  const {id,value}=e.target;
  if(id==='findTile')findTiles(value);
  if(id==='cq'){
    cq=value;
    $('#cl').innerHTML=renderDeckCards();
    $('#deck-count').textContent=clist().length+' thẻ';
  }
  if(id==='note'){note=value;save()}
});
document.addEventListener('keydown',e=>{
  if(ro()||creating||tab!=='tien'||dlg.open||$('#display').open||(transferSheet.open&&e.key==='Escape')||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  const k={'*':'×',x:'×','/':'÷',Backspace:'⌫',Escape:'C','=':'='}[e.key]||e.key;
  if(/^[0-9+\-×÷=C⌫]$/.test(k)){e.preventDefault();key(k)}
});
function sample(){
  newBook(['An','Bình','Chi','Dũng'].map(name=>({name,cash:1500})),LIB,1,0);const by=(i,n)=>write(`${nm(i)} mua ${tn(n)}`,{[i]:-TILES[n].p},[setOwn(n,i)]),up=n=>{const o=S.own[n];write(`${nm(o.o)} xây ${LV[o.l+1]} ở ${tn(n)}`,{[o.o]:-TILES[n].b},[setOwn(n,o.o,o.l+1)])};
  by(0,9);by(1,13);by(2,6);by(3,14);by(0,17);by(1,29);by(2,33);by(3,24);write('Tiền thuê: Chiang Mai',{2:-15,0:15});by(3,40);up(9);up(29);write('Viện phí',{1:-200});by(0,32);by(2,50);write('Qua ô 01',{0:300});up(9);write('Tiền thuê: Nam Ninh',{3:-100,0:100});write('Thẻ: ĐM16 Tân gia',{0:-50,1:150,2:-50,3:-50});write('Chi giữ thẻ CH15',{},[],{t:give(['CH15'],2)});write('An giữ thẻ ĐM25',{},[],{t:give(['ĐM25'],0)});demo=true}
// Đưa bàn lưu từ bản trước sang sổ mới.
function old1(o){const s=o?.S;if(!s?.players||s.v===2||o.demo)return false;LIB=(o.LIB||CARDS0).map(({id,n,d,off})=>({id,n,d,off}));newBook(s.players.map(p=>({name:p.name,cash:p.cash})),(s.cards||LIB).map(({id,n,d,off})=>({id,n,d,off})),s.bank?.who??'x',s.bank?.dep??null);S.own=s.own||{};s.players.forEach((p,i)=>{S.players[i].out=!!p.bust;S.players[i].hold=(p.hold||[]).map(h=>h.id)});write('Chuyển từ bản trước, giữ nguyên tiền và đất');return true}
function load(o){if(o?.S?.v!==2)return false;({S,LIB=LIB,tab='tien',ex='',st={},why='',note='',edit=0,demo=false,role='bank',me=null,fold=false,mode='bank'}=o);route=o.route||freshRoute();S.bank.name??='';return true}
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
function boot(){
  const qRoom=new URLSearchParams(location.search).get('room');
  if(qRoom!==null){
    if(validDigit(qRoom))return openRoom(qRoom);
    sample();mode='watch';role='player';tab='ca';netErr='Mã phòng không hợp lệ. Chọn một số từ 1 đến 9.';draw();return;
  }
  if(!load(get(KEY))&&!old1(get('tau-xuyen-a-1')))sample();
  mode='bank';
  draw();
}
boot();
phoneTransfer.addEventListener('change',draw);
transferSheet.addEventListener('cancel',e=>{
  e.preventDefault();
  A.toggleTransfer();
});


// Provide a consistent way to dismiss long sheets without scrolling to the end.
function closeControl(){
 if(!dlg.open||dlg.querySelector('.quick,[data-a="seat"],[data-pending],.dismiss'))return;
 const button=document.createElement('button');
 button.type='button';button.className='dismiss';button.dataset.a='close';
 button.setAttribute('aria-label','Đóng hộp thoại');button.innerHTML=ico('close');
 dlg.prepend(button);
}
new MutationObserver(closeControl).observe(dlg,{childList:true,attributes:true,subtree:true,attributeFilter:['open','data-pending']});
}
