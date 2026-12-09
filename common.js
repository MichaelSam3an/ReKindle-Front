const qs=new URLSearchParams(location.search);
if(qs.get('api'))localStorage.setItem('rk_api',qs.get('api'));
const API=(localStorage.getItem('rk_api')||(location.protocol==='file:'?'http://localhost:8000':location.origin)).replace(/\/$/,'');
const tok=()=>localStorage.getItem('rk_token');
const hhmm=s=>s.slice(11,16);
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
function toast(msg,err){const t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.className=err?'err':'';t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',err?5000:2500)}

async function api(path,opt={}){
  const headers={...(opt.body?{'Content-Type':'application/json'}:{}),...(tok()?{Authorization:'Bearer '+tok()}:{})};
  let r;
  try{r=await fetch(API+path,{...opt,headers,body:opt.body?JSON.stringify(opt.body):undefined})}
  catch{return demoApi(path,opt)}
  if(r.status===404&&API===location.origin&&/github\.io$/.test(location.hostname))return demoApi(path,opt);
  if(r.status===401){document.dispatchEvent(new Event('rk-auth'));throw new Error('Please sign in')}
  if(!r.ok){let m=r.statusText;try{const j=await r.json();m=typeof j.detail==='string'?j.detail:JSON.stringify(j.detail||j)}catch{}throw new Error(m)}
  return r.status===204?null:r.json();
}

/* ---- Sample data: used only when the backend cannot be reached ---- */
let DEMO=false;
const D={nid:10,events:[
 {id:1,type:'medication',title:'Blood pressure pill',message:'Time for your blood pressure pill',start_date:addDays(-5),time_of_day:'20:00:00',recurrence:'daily',days_of_week:null,end_date:null},
 {id:2,type:'medication',title:'Morning vitamin',message:'Time for your morning vitamin',start_date:addDays(-5),time_of_day:'08:00:00',recurrence:'daily',days_of_week:null,end_date:null},
 {id:3,type:'appointment',title:'Dr. Sami, cardiology',message:'Appointment with Dr. Sami at the downtown clinic',start_date:addDays(3),time_of_day:'11:00:00',recurrence:'none',days_of_week:null,end_date:null},
 {id:4,type:'activity',title:'Family visit',message:'Your family is visiting today',start_date:addDays(-20),time_of_day:'17:00:00',recurrence:'weekly',days_of_week:'4',end_date:null}],
 facts:[{id:1,text:'His eldest daughter is Mona and she lives in Alexandria.',is_active:true},{id:2,text:'He worked as a math teacher for 30 years.',is_active:true},{id:3,text:'He likes mint tea in the late afternoon.',is_active:true}]};
const occ=(e,d)=>{if(d<e.start_date||(e.end_date&&d>e.end_date))return false;if(e.recurrence==='none')return d===e.start_date;if(e.recurrence==='daily')return true;return(e.days_of_week||'').split(',').includes(String((new Date(d+'T00:00').getDay()+6)%7))};
const dayItems=d=>D.events.filter(e=>occ(e,d)).map(e=>({event_id:e.id,type:e.type,title:e.title,message:e.message,due_at:d+'T'+e.time_of_day.slice(0,5)+':00'})).sort((a,b)=>a.due_at<b.due_at?-1:1);
function demoApi(path,o){
  if(!DEMO){DEMO=true;document.dispatchEvent(new Event('rk-demo'))}
  const m=o.method||'GET',b=o.body,[p,q]=path.split('?'),id=+p.split('/')[2];
  if(p==='/schedule/today')return dayItems(today());
  if(p==='/schedule')return dayItems(new URLSearchParams(q).get('date'));
  if(p==='/reminders/active')return dayItems(today()).filter(i=>{const t=new Date(i.due_at).getTime();return t<=Date.now()&&Date.now()<t+3e5}).map(i=>({...i,expires_at:new Date(new Date(i.due_at).getTime()+3e5).toISOString()}));
  if(p==='/events'){if(m==='POST'){D.events.push({...b,id:D.nid++});return b}return D.events}
  if(p.startsWith('/events/')){D.events=m==='DELETE'?D.events.filter(e=>e.id!==id):D.events.map(e=>e.id===id?{...e,...b}:e);return null}
  if(p==='/facts'){if(m==='POST'){D.facts.push({id:D.nid++,text:b.text,is_active:true});return null}return D.facts}
  if(p.startsWith('/facts/')){D.facts=p.endsWith('deactivate')?D.facts.filter(f=>f.id!==id):D.facts.map(f=>f.id===id?{...f,...b}:f);return null}
  if(p==='/chat')return{status:'no_info',answer:'This is sample mode. Connect the backend to get real answers.',sources:[]};
  return null;
}
