const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+{
bank:'M2 9h20L12 3zM2 21h20M4 18h16M6 12v5m6-5v5m6-5v5',
login:'M14 3h5q2 0 2 2v14q0 2-2 2h-5M3 12h12M10 7l5 5-5 5',
plus:'M12 5v14M5 12h14',
minus:'M5 12h14',
pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
note:'M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7M9 15l1-4 9-9 3 3-9 9z',
reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',
check:'M4 12l5 5L20 6',
search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',
close:'M6 6l12 12M6 18L18 6',
tien:'M20 8H5a2 2 0 0 1 0-4h12v4M3 6v12q0 2 2 2h15V8M20 12h-5v4h5',
map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
the:'M6 6L3 7l4 14 4-1M9 3h12v15H9zM13 10l2-2 2 2-2 3z',
so:'M5 5q0-2 3-2h11v18H8q-3 0-3-3zM5 18q0-2 3-2h11M9 7h6M9 10h4',
ban:'M4 7h6m4 0h6M4 17h10m4 0h2M10 5h4v4h-4zM14 15h4v4h-4z',
ca:'M2 20v-1q0-5 6-5t6 5v1M8 4a4 4 0 1 0 .01 0M16 5q6 3 0 6M17 14q5 1 5 6',
toi:'M5 20q0-6 7-6t7 6M12 4a4 4 0 1 0 .01 0',
eye:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
more:'M5 12h.1m7 0h.1m7 0h.1',
moon:'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z',
sun:'M12 7a5 5 0 1 0 .01 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
swap:'M3 7h17l-4-4M21 17H4l4 4',
calc:'M5 3h14v18H5zM9 7h6M9 11h.2m3 0h.2m3 0h.2M9 14h.2m3 0h.2m3 0v3M9 17h.2m3 0h.2',
next:'M9 6l6 6-6 6'
}[k]+'"/></svg>';
const el=id=>document.getElementById(id);
let storedDisplay;
try{storedDisplay=JSON.parse(localStorage.getItem('txa-display'))}catch{}
const prefs={
 theme:storedDisplay?.theme==='light'?'light':'dark',
 size:storedDisplay?.size===20?18:[14,16,18].includes(storedDisplay?.size)?storedDisplay.size:16
};
const display=el('display');
const fontChoices=el('sizes').querySelectorAll('[data-size]');
const themeChoices=el('themes').querySelectorAll('[data-theme-choice]');
function applyDisplay(){
 const dark=prefs.theme==='dark';
 document.documentElement.dataset.theme=prefs.theme;
 document.documentElement.dataset.textSize=prefs.size;
 el('theme').innerHTML=ico(dark?'moon':'sun');
 fontChoices.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.size===prefs.size));
 themeChoices.forEach(b=>b.setAttribute('aria-pressed',b.dataset.themeChoice===prefs.theme));
 try{localStorage.setItem('txa-display',JSON.stringify(prefs))}catch{}
}
function openDisplay(isSize){
 el('sizes').hidden=!isSize;
 el('themes').hidden=isSize;
 el('display-title').textContent=isSize?'Cỡ chữ':'Giao diện';
 display.showModal();
 display.querySelector(':not([hidden]) > [aria-pressed=true]').focus();
}
el('close-display').innerHTML=ico('close');
el('theme').onclick=()=>openDisplay(false);
el('type').onclick=()=>openDisplay(true);
display.addEventListener('click',e=>{
 const button=e.target.closest('[data-size],[data-theme-choice]');
 if(!button)return;
 if(button.dataset.size)prefs.size=+button.dataset.size;
 else prefs.theme=button.dataset.themeChoice;
 applyDisplay();
});
applyDisplay();
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const easeOut='cubic-bezier(.2,.8,.25,1)';
let lastPanel, lastPage='', lastRoom, balances=new Map();

function slideTab(origin,button){
 if(!origin||reducedMotion.matches)return;
 const target=button.getBoundingClientRect();
 if(!target.width||Math.abs(origin.top-target.top)>10)return;
 button.style.setProperty('--offset',(origin.left-target.left)+'px');
 button.style.setProperty('--ratio',origin.width/target.width);
 button.classList.add('moving');
}

function animateNotice(notice){
 if(reducedMotion.matches)return;
 notice.getAnimations().forEach(animation=>animation.cancel());
 notice.animate([
  {opacity:0,transform:'translateY(-12px) scale(.96)'},
  {opacity:1,transform:'none'}
 ],{duration:250,easing:easeOut});
}

function enterPage(){
 const panels=el('v').querySelectorAll('#ps > .p, .all > .p, .two > *, .money .transfer, #calc, .roster, .ledger > *, .atlas > *');
 const items=panels.length?panels:el('v').children;
 Array.from(items).forEach((item,index)=>{
  item.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],
   {duration:280,delay:Math.min(index,5)*30,easing:easeOut,fill:'backwards'});
 });
 el('v').querySelectorAll('.bar').forEach(bar=>{
  bar.animate([{scale:'0 1'},{scale:'1 1'}],{duration:480,easing:easeOut});
 });
}

function highlightBalances(changedPage){
 const next=new Map();
 for(const block of el('v').querySelectorAll('[data-cash]')){
  const id=block.dataset.player;
  const value=Number(block.dataset.cash);
  next.set(id,value);
  const delta=value-balances.get(id);
  if(!delta||changedPage||reducedMotion.matches)continue;
  const card=block.closest('.p,.card,tr,.wallet');
  const amount=block.querySelector('strong,dd:last-child');
  const accent=delta>0?'var(--ok)':'var(--bad)';
  card.animate([{boxShadow:'0 0 0 2px '+accent},{boxShadow:'var(--shadow)'}],
   {duration:850,easing:'ease-out'});
  amount.animate([{translate:delta>0?'0 5px':'0 -5px',opacity:.55},{translate:'0 0',opacity:1}],
   {duration:300,easing:easeOut});
 }
 balances=next;
}
function decorate(page,count,demo,room){
 const locationLabel=room?'Phòng '+room:demo?'Bàn mẫu':matchMedia('(max-width:480px)').matches?'Trên máy':'Bàn trên máy';
 el('pcount').textContent=locationLabel+' · '+count+' người';
 const panel=el('v').querySelector('#calc,.transfer');
 const changedPage=lastPage!==page||lastRoom!==room;
 if(changedPage&&!reducedMotion.matches)enterPage();
 const panelState=panel && [panel.id, panel.querySelector('#keys')!==null, panel.parentElement.classList.contains('fold')].join('/');
 if(panel&&!changedPage&&lastPanel!==panelState&&!reducedMotion.matches){
  (panel.querySelector('#keys')||panel).animate([{opacity:.45,translate:'0 -6px'},{opacity:1,translate:'0 0'}],
   {duration:190,easing:easeOut});
 }
 lastPanel=panelState;
 highlightBalances(changedPage);
 lastPage=page;
 lastRoom=room;
}

// Keep sticky controls below the actual header, including large text and iPad Split View.
new ResizeObserver(([entry])=>{
 document.documentElement.style.setProperty('--top',entry.target.offsetHeight+'px');
}).observe(document.querySelector('header'));
