const {useState,useEffect}=React;
const html=htm.bind(React.createElement);
const TABS={schedule:'Schedule',reminders:'Reminders',facts:'Facts',chat:'Assistant'};
const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const fail=e=>toast(e.message,true);

function useLoad(fn,deps){
  const[d,setD]=useState(null);
  const load=()=>fn().then(setD).catch(fail);
  useEffect(()=>{setD(null);load()},deps);
  return[d,load];
}
const Skeleton=()=>html`<div aria-busy="true"><div class="skel"/><div class="skel"/><div class="skel"/></div>`;
const Empty=({children})=>html`<li class="empty">${children}</li>`;

function Schedule(){
  const[date,setDate]=useState(today());
  const[items]=useLoad(()=>api('/schedule?date='+date),[date]);
  return html`<div>
    <h2>Daily schedule</h2><p class="sub">This is what the patient sees for the chosen day.</p>
    <div class="row"><input type="date" value=${date} onChange=${e=>setDate(e.target.value)} aria-label="Date"/>
      <a class="btn ghost" href="patient.html" target="_blank">Open patient view</a></div>
    ${!items?html`<${Skeleton}/>`:html`<ul class="list">${items.length?items.map(i=>html`
      <li class="item" key=${i.event_id+i.due_at}><span class="time">${hhmm(i.due_at)}</span>
        <div class="body"><div dir="auto">${i.title}</div><div class="meta" dir="auto">${i.message}</div></div>
        <span class=${'tag '+i.type}>${i.type}</span></li>`):html`<${Empty}>Nothing scheduled on this day. Add a reminder in the Reminders tab.<//>`}</ul>`}
  </div>`;
}

const describe=e=>e.recurrence==='none'?'Once on '+e.start_date:e.recurrence==='daily'?'Every day from '+e.start_date:
  'Every '+(e.days_of_week||'').split(',').filter(Boolean).map(d=>DAYS[d]).join(', ')+' from '+e.start_date;

function EventForm({event,onDone}){
  const[f,setF]=useState({type:'medication',title:'',message:'',start_date:today(),time_of_day:'08:00',recurrence:'none',end_date:'',...event,
    time_of_day:(event.time_of_day||'08:00').slice(0,5),end_date:event.end_date||'',days:new Set((event.days_of_week||'').split(',').filter(Boolean))});
  const set=k=>e=>setF({...f,[k]:e.target.value});
  const toggle=i=>{const s=new Set(f.days);s.has(String(i))?s.delete(String(i)):s.add(String(i));setF({...f,days:s})};
  const save=async e=>{e.preventDefault();
    const body={type:f.type,title:f.title,message:f.message,start_date:f.start_date,time_of_day:f.time_of_day,recurrence:f.recurrence,
      end_date:f.end_date||null,days_of_week:f.recurrence==='weekly'?[...f.days].sort().join(','):null};
    try{await api(event.id?'/events/'+event.id:'/events',{method:event.id?'PUT':'POST',body});toast('Saved');onDone(true)}catch(x){fail(x)}};
  return html`<form class="panel" onSubmit=${save}>
    <h2>${event.id?'Edit reminder':'New reminder'}</h2>
    <div class="grid">
      <label>Type<select value=${f.type} onChange=${set('type')}><option value="medication">Medication</option><option value="appointment">Appointment</option><option value="activity">Activity</option></select></label>
      <label>Repeats<select value=${f.recurrence} onChange=${set('recurrence')}><option value="none">Once</option><option value="daily">Every day</option><option value="weekly">Certain weekdays</option></select></label>
      <label>Title<input value=${f.title} onChange=${set('title')} required maxLength="100" dir="auto" placeholder="e.g. Blood pressure pill"/></label>
      <label>Message shown to the patient<input value=${f.message} onChange=${set('message')} required maxLength="200" dir="auto" placeholder="e.g. Time for your blood pressure pill"/></label>
      <label>Start date<input type="date" value=${f.start_date} onChange=${set('start_date')} required/></label>
      <label>Time<input type="time" value=${f.time_of_day} onChange=${set('time_of_day')} required/></label>
      <label>End date (optional)<input type="date" value=${f.end_date} onChange=${set('end_date')}/></label>
    </div>
    ${f.recurrence==='weekly'&&html`<div class="days">${DAYS.map((d,i)=>html`<label key=${d}><input type="checkbox" checked=${f.days.has(String(i))} onChange=${()=>toggle(i)}/>${d}</label>`)}</div>`}
    <div class="row"><button class="btn">Save</button><button type="button" class="btn ghost" onClick=${()=>onDone(false)}>Cancel</button></div>
  </form>`;
}

function Reminders(){
  const[events,load]=useLoad(()=>api('/events'),[]);
  const[editing,setEditing]=useState(null);
  const del=async e=>{if(!confirm('Delete "'+e.title+'"?'))return;try{await api('/events/'+e.id,{method:'DELETE'});toast('Deleted');load()}catch(x){fail(x)}};
  return html`<div>
    <div class="row"><div style="flex:1"><h2>Reminders</h2><p class="sub">Medications, appointments and activities.</p></div>
      <button class="btn" onClick=${()=>setEditing({})}>Add reminder</button></div>
    ${editing&&html`<${EventForm} key=${editing.id||'new'} event=${editing} onDone=${ch=>{setEditing(null);ch&&load()}}/>`}
    ${!events?html`<${Skeleton}/>`:html`<ul class="list">${events.length?events.map(e=>html`
      <li class="item" key=${e.id}><span class="time">${e.time_of_day.slice(0,5)}</span>
        <div class="body"><div dir="auto">${e.title}</div><div class="meta">${describe(e)}</div></div>
        <span class=${'tag '+e.type}>${e.type}</span>
        <button class="btn ghost sm" onClick=${()=>setEditing(e)}>Edit</button>
        <button class="btn danger sm" onClick=${()=>del(e)}>Delete</button></li>`):html`<${Empty}>No reminders yet. Select Add reminder to create the first one.<//>`}</ul>`}
  </div>`;
}

function Facts(){
  const[facts,load]=useLoad(()=>api('/facts'),[]);
  const[text,setText]=useState('');
  const add=async e=>{e.preventDefault();try{await api('/facts',{method:'POST',body:{text:text.trim()}});setText('');load()}catch(x){fail(x)}};
  const edit=async f=>{const t=prompt('Edit fact',f.text);if(t&&t.trim()){try{await api('/facts/'+f.id,{method:'PUT',body:{text:t.trim()}});load()}catch(x){fail(x)}}};
  const rm=async f=>{if(!confirm('Remove this fact?'))return;try{await api('/facts/'+f.id+'/deactivate',{method:'PATCH'});load()}catch(x){fail(x)}};
  const list=facts&&facts.filter(f=>f.is_active!==false);
  return html`<div>
    <h2>Approved facts</h2><p class="sub">The assistant answers only from these facts, the reminders and the registered people.</p>
    <form class="row" onSubmit=${add}><div style="flex:1;min-width:220px"><input value=${text} onChange=${e=>setText(e.target.value)} required dir="auto" placeholder="e.g. His eldest daughter is Mona and lives in Alexandria"/></div><button class="btn">Add fact</button></form>
    ${!list?html`<${Skeleton}/>`:html`<ul class="list">${list.length?list.map(f=>html`
      <li class="item" key=${f.id}><div class="body" dir="auto">${f.text}</div>
        <button class="btn ghost sm" onClick=${()=>edit(f)}>Edit</button><button class="btn danger sm" onClick=${()=>rm(f)}>Remove</button></li>`):html`<${Empty}>No facts yet. Add something the assistant may share, such as family names or routines.<//>`}</ul>`}
  </div>`;
}

const SUGGEST=['What medications does he have today?','When is the next doctor appointment?','Who is Mona?'];
function Chat(){
  const[msgs,setMsgs]=useState([]);
  const[q,setQ]=useState('');
  const[busy,setBusy]=useState(false);
  const patch=(i,p)=>setMsgs(m=>m.map((x,k)=>k===i?{...x,...p}:x));
  const ask=async question=>{
    if(!question.trim()||busy)return;setQ('');setBusy(true);
    setMsgs(m=>[...m,{me:true,text:question}]);
    try{const r=await api('/chat',{method:'POST',body:{question}});setMsgs(m=>[...m,{status:r.status,text:r.answer,sources:r.sources||[],proposal:r.proposed_event}])}
    catch(x){setMsgs(m=>[...m,{status:'refused',text:x.message}])}
    setBusy(false);
  };
  const confirmP=async(i,p)=>{try{await api('/events',{method:'POST',body:p});toast('Reminder added');patch(i,{done:'Added.'})}catch(x){fail(x)}};
  useEffect(()=>{window.scrollTo(0,document.body.scrollHeight)},[msgs]);
  return html`<div>
    <h2>Assistant</h2><p class="sub">Answers come only from stored records. It does not give medical advice and cannot tell whether a medication was taken.</p>
    <div class="msgs" role="log" aria-live="polite">
      ${!msgs.length&&html`<div class="empty">Ask a question to start. For example:<div class="row" style="margin-top:10px">${SUGGEST.map(s=>html`<button key=${s} class="btn ghost sm" onClick=${()=>ask(s)}>${s}</button>`)}</div></div>`}
      ${msgs.map((m,i)=>html`<div key=${i} class=${'msg '+(m.me?'me':m.status||'')} dir="auto">${m.text}
        ${m.sources&&m.sources.length>0&&html`<div>${m.sources.map(s=>html`<span class="src" key=${s.type+s.id}>${s.label||s.type+':'+s.id}</span>`)}</div>`}
        ${m.proposal&&html`<div class="row" style="margin-top:10px">${m.done||html`<button class="btn sm" onClick=${()=>confirmP(i,m.proposal)}>Confirm and add</button><button class="btn ghost sm" onClick=${()=>patch(i,{done:'Not added.'})}>Cancel</button>`}</div>`}</div>`)}
      ${busy&&html`<div class="msg skel" style="width:40%" aria-label="Thinking"/>`}
    </div>
    <form class="row" onSubmit=${e=>{e.preventDefault();ask(q)}}><div style="flex:1;min-width:220px"><input value=${q} onChange=${e=>setQ(e.target.value)} dir="auto" aria-label="Question" placeholder="Ask about appointments, medications or people"/></div><button class="btn" disabled=${busy}>Ask</button></form>
  </div>`;
}

function Login({onDone}){
  const[u,setU]=useState(''),[p,setP]=useState('');
  const go=async e=>{e.preventDefault();try{const r=await api('/auth/login',{method:'POST',body:{username:u,password:p}});localStorage.setItem('rk_token',r.access_token);onDone()}catch(x){fail(x)}};
  return html`<div class="overlay"><form class="panel" style="width:min(380px,92vw)" onSubmit=${go}><h2>Sign in</h2>
    <label>Username<input value=${u} onChange=${e=>setU(e.target.value)} required autoComplete="username" placeholder="Caregiver username"/></label>
    <label>Password<input type="password" value=${p} onChange=${e=>setP(e.target.value)} required autoComplete="current-password" placeholder="Password"/></label>
    <button class="btn">Sign in</button></form></div>`;
}

function App(){
  const[tab,setTab]=useState(TABS[location.hash.slice(1)]?location.hash.slice(1):'schedule');
  const[demo,setDemo]=useState(false);
  const[login,setLogin]=useState(false);
  const[,bump]=useState(0);
  useEffect(()=>{
    const d=()=>setDemo(true),a=()=>{localStorage.removeItem('rk_token');setLogin(true)};
    document.addEventListener('rk-demo',d);document.addEventListener('rk-auth',a);
    return()=>{document.removeEventListener('rk-demo',d);document.removeEventListener('rk-auth',a)};
  },[]);
  const go=k=>{setTab(k);location.hash=k};
  const server=()=>{const v=prompt('Backend address (for example https://xxxx.trycloudflare.com or http://localhost:8000)',API);if(v&&v.trim()){localStorage.setItem('rk_api',v.trim().replace(/\/$/,''));location.reload()}};
  const View={schedule:Schedule,reminders:Reminders,facts:Facts,chat:Chat}[tab];
  return html`<div>
    <header class="top"><span class="brand">Rekindle</span>
      <nav role="tablist">${Object.entries(TABS).map(([k,v])=>html`<button key=${k} role="tab" aria-selected=${tab===k} onClick=${()=>go(k)}>${v}</button>`)}</nav>
      <button class="btn ghost sm" onClick=${server}>Server</button>
      ${tok()&&html`<button class="btn ghost sm" onClick=${()=>{localStorage.removeItem('rk_token');bump(n=>n+1);toast('Signed out')}}>Sign out</button>`}
    </header>
    ${demo&&html`<div class="banner">Showing sample data because the backend can't be reached. Changes here are not saved. Use Server to connect.</div>`}
    <main><${View} key=${tab+(login?'l':'')}/></main>
    ${login&&html`<${Login} onDone=${()=>setLogin(false)}/>`}
  </div>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
