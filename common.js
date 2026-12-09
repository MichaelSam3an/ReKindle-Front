const qs=new URLSearchParams(location.search);
if(qs.get('api'))localStorage.setItem('rk_api',qs.get('api'));
const API=(localStorage.getItem('rk_api')||(location.protocol==='file:'?'http://localhost:8000':location.origin)).replace(/\/$/,'');
const tok=()=>localStorage.getItem('rk_token');
async function api(path,opt={}){
  const headers={...(opt.body?{'Content-Type':'application/json'}:{}),...(tok()?{Authorization:'Bearer '+tok()}:{})};
  let r;
  try{r=await fetch(API+path,{...opt,headers,body:opt.body?JSON.stringify(opt.body):undefined})}
  catch{throw new Error('Cannot reach the backend at '+API+'. Use the Server button to set its address.')}
  if(r.status===401){document.dispatchEvent(new Event('rk-auth'));throw new Error('Please sign in')}
  if(!r.ok&&r.status===404&&/github\.io$/.test(location.hostname)&&API===location.origin)throw new Error('No backend set. Use the Server button.');
  if(!r.ok){let m=r.statusText;try{const j=await r.json();m=typeof j.detail==='string'?j.detail:JSON.stringify(j.detail||j)}catch{}throw new Error(m)}
  return r.status===204?null:r.json();
}
function h(tag,attrs,...kids){
  const e=document.createElement(tag);
  for(const[k,v]of Object.entries(attrs||{})){
    if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}
  for(const c of kids.flat())if(c!=null)e.append(c.nodeType?c:document.createTextNode(c));
  return e;
}
function toast(msg,err){const t=document.getElementById('toast');t.textContent=msg;t.className=err?'err':'';t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',err?5000:2500)}
const hhmm=s=>s.slice(11,16);
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
