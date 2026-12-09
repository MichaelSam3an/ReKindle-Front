const {useState,useEffect}=React;
const html=htm.bind(React.createElement);
const fmt=s=>new Date(s).toLocaleTimeString('en',{hour:'numeric',minute:'2-digit'});
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};

function Patient(){
  const[now,setNow]=useState(new Date());
  const[items,setItems]=useState(null);
  const[alertItem,setAlert]=useState(null);
  const[canSetup,setCanSetup]=useState(false);
  const poll=async()=>{
    try{const s=await api('/schedule/today');setItems(s);
      const a=await api('/reminders/active');setAlert((Array.isArray(a)?a[0]:a)||null)}
    catch(e){setItems(x=>x||[])}
  };
  useEffect(()=>{poll();const a=setInterval(poll,30e3),b=setInterval(()=>setNow(new Date()),15e3);
    if('serviceWorker'in navigator&&'PushManager'in window){
      navigator.serviceWorker.addEventListener('message',poll);
      navigator.serviceWorker.getRegistration().then(async r=>{const s=r&&await r.pushManager.getSubscription();if(!s)setCanSetup(true)});
    }
    return()=>{clearInterval(a);clearInterval(b)}},[]);
  /* hide the alert when its time is up */
  useEffect(()=>{if(!alertItem)return;
    const ms=alertItem.expires_at?new Date(alertItem.expires_at)-Date.now():3e5;
    const t=setTimeout(()=>setAlert(null),Math.max(ms,0));return()=>clearTimeout(t)},[alertItem]);
  const enable=async()=>{try{
    const reg=await navigator.serviceWorker.register('sw.js');
    if(await Notification.requestPermission()!=='granted')throw new Error('Notifications are blocked in this browser');
    const k=await api('/push/vapid-public-key');
    const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(k.public_key||k.key||k.publicKey)});
    await api('/push/subscribe',{method:'POST',body:sub.toJSON()});setCanSetup(false);toast('Alerts are on')}catch(e){toast(e.message,true)}};
  const nextIdx=items?items.findIndex(i=>new Date(i.due_at)>now):-1;
  return html`<div>
    <main>
      <div id="clock">${now.toLocaleTimeString('en',{hour:'numeric',minute:'2-digit'})}</div>
      <div id="date">${now.toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'})}</div>
      ${!items?html`<div aria-busy="true"><div class="skel"/><div class="skel"/><div class="skel"/></div>`:
        html`<ul class="list">${items.length?items.map((i,k)=>html`<li key=${i.event_id+i.due_at} class=${'item'+(new Date(i.due_at)<=now?' past':'')+(k===nextIdx?' next':'')}>
          <span class="time">${fmt(i.due_at)}</span><div class="body" dir="auto">${i.title}</div></li>`):html`<li class="empty">Nothing planned for today.</li>`}</ul>`}
    </main>
    ${alertItem&&html`<div id="alert" class="on" role="alertdialog" aria-live="assertive">
      <div class="t" dir="auto">${alertItem.title}</div><div class="m" dir="auto">${alertItem.message}</div>
      <div class="at">${alertItem.due_at?fmt(alertItem.due_at):''}</div></div>`}
    ${canSetup&&html`<button class="btn ghost sm" id="setup" onClick=${enable}>Turn on alerts</button>`}
  </div>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${Patient}/>`);
