// Ảnh riêng nằm ngoài sổ. Chỉ giữ ảnh nén của phòng đang mở trong bộ nhớ.
function roomPhotos(onChange,onError){
  const images=new Map();
  let active=null;
  function stop(){
    active?.unsubscribe();
    active=null;
    images.clear();
  }
  function watch(room,createdAt){
    if(active?.room===room&&active.createdAt===createdAt)return;
    stop();
    const session={room,createdAt};
    active=session;
    session.unsubscribe=room.collection('photos').onSnapshot(snapshot=>{
      if(session!==active)return;
      const changed=[];
      for(const change of snapshot.docChanges()){
        const i=Number(change.doc.id),photo=change.doc.data();
        const data=change.type!=='removed'&&photo.createdAt===createdAt&&validPhoto(photo.data)?photo.data:null;
        if(data===(images.get(i)||null))continue;
        if(data)images.set(i,data);
        else images.delete(i);
        changed.push(i);
      }
      if(changed.length)onChange(changed);
    },()=>{
      if(session===active)onError();
    });
  }
  async function save(i,data){
    if(!active||!navigator.onLine)throw new Error('offline');
    const target=active.room.collection('photos').doc(String(i));
    if(data===null)return target.delete();
    if(!validPhoto(data))throw new Error('invalid-photo');
    return target.set({data,createdAt:active.createdAt,at:firebase.firestore.FieldValue.serverTimestamp()});
  }
  // Chơi lại bỏ các ghế đã rời và đánh lại số ghế liên tiếp.
  async function reseat(oldIds){
    const session=active;
    if(!session||!navigator.onLine)throw new Error('offline');
    const collection=session.room.collection('photos');
    const snapshot=await collection.get({source:'server'});
    if(session!==active)throw new Error('room-changed');
    const before=new Map(),after=new Map();
    snapshot.forEach(doc=>{
      const photo=doc.data();
      if(photo.createdAt!==session.createdAt)return;
      const old=Number(doc.id),next=oldIds.indexOf(old);
      before.set(old,photo.data);
      if(next!==-1)after.set(next,photo.data);
    });
    const batch=session.room.firestore.batch();
    let changed=false;
    for(const id of new Set([...before.keys(),...after.keys()])){
      if(before.get(id)===after.get(id))continue;
      const ref=collection.doc(String(id));
      if(after.has(id))batch.set(ref,{data:after.get(id),createdAt:session.createdAt,at:firebase.firestore.FieldValue.serverTimestamp()});
      else batch.delete(ref);
      changed=true;
    }
    if(changed)await batch.commit();
  }
  return {watch,stop,save,reseat,get:i=>images.get(i)};
}
function validPhoto(data){
  return typeof data==='string'&&data.length<80000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data);
}

// Vị trí và kích thước vùng cắt tính bằng pixel của ảnh đã giải mã.
function cropPhoto(form){
  const canvas=form.querySelector('.photoCrop'),ctx=canvas.getContext('2d');
  const zoom=form.querySelector('[data-zoom]');
  let img=null,left=0,top=0,side=0,drag=null;
  form.closest('dialog').addEventListener('close',()=>{
    img=null;
    drag=null;
    ctx.clearRect(0,0,canvas.width,canvas.height);
  },{once:true});
  const clamp=(v,max)=>Math.max(0,Math.min(max,v));
  function paint(){
    left=clamp(left,img.naturalWidth-side);
    top=clamp(top,img.naturalHeight-side);
    render(ctx,canvas.width);
  }
  function render(context,size){
    context.fillStyle='#fff';
    context.fillRect(0,0,size,size);
    context.imageSmoothingQuality='high';
    context.drawImage(img,left,top,side,side,0,0,size,size);
  }
  zoom.oninput=()=>{
    const next=Math.min(img.naturalWidth,img.naturalHeight)/Number(zoom.value);
    left+=(side-next)/2;
    top+=(side-next)/2;
    side=next;
    paint();
  };
  canvas.onpointerdown=e=>{
    if(drag||!img)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const scale=side/canvas.getBoundingClientRect().width;
    left-=(e.clientX-drag.x)*scale;
    top-=(e.clientY-drag.y)*scale;
    drag.x=e.clientX;drag.y=e.clientY;
    paint();
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(!delta||!img)return;
    e.preventDefault();
    left+=delta[0]*side/20;
    top+=delta[1]*side/20;
    paint();
  };
  async function load(file){
    const url=URL.createObjectURL(file),source=new Image();
    let timer;
    try{
      await new Promise((resolve,reject)=>{
        timer=setTimeout(reject,15000);
        source.onload=resolve;
        source.onerror=reject;
        source.src=url;
      });
      if(!source.naturalWidth||!source.naturalHeight)throw new Error('invalid-photo');
      if(!form.isConnected||!form.closest('dialog').open)return;
      img=source;
      zoom.value='1';
      side=Math.min(img.naturalWidth,img.naturalHeight);
      left=(img.naturalWidth-side)/2;
      top=(img.naturalHeight-side)/2;
      paint();
    }finally{
      clearTimeout(timer);
      URL.revokeObjectURL(url);
    }
  }
  function jpeg(){
    const output=document.createElement('canvas');
    output.width=output.height=160;
    render(output.getContext('2d'),160);
    const data=output.toDataURL('image/jpeg',.82);
    if(!validPhoto(data))throw new Error('invalid-photo');
    return data;
  }
  return {load,jpeg};
}
