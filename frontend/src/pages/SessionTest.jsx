import { lazy,Suspense,useCallback,useEffect,useRef,useState } from 'react';
import { useNavigate,useParams } from 'react-router-dom';
import api from '../api/client';
import { Layout,Card,ErrorText,button,field,message } from '../components/RoundLayout';

const Editor=lazy(()=>import('../components/CodeEditor'));
const starters={python:'# Read input from stdin and print the result.\n',java:'public class Main {\n    public static void main(String[] args) {\n    }\n}\n',cpp:'#include <iostream>\nint main() {\n}\n'};
export function SessionTest() {
  const {id}=useParams(), navigate=useNavigate();
  const [round,setRound]=useState(null),[option,setOption]=useState(null),[language,setLanguage]=useState('python');
  const [source,setSource]=useState(''),[notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [remaining,setRemaining]=useState(0);
  const busyRef=useRef(false);
  const path='/sessions/'+id;
  const load=useCallback(async()=>{
    const {data}=await api.get(path+'/next');
    if(data.status!=='IN_PROGRESS') { navigate('/session/'+id+'/report',{replace:true}); return; }
    data.receivedAt=Date.now(); setRound(data); setOption(null); setError('');
  },[path,id,navigate]);
  useEffect(()=>{ load().catch(e=>setError(message(e))); },[load]);
  const q=round?.question;
  const draftKey='devready:'+id+':'+q?.id+':'+language;
  useEffect(()=>{setSource(sessionStorage.getItem(draftKey)??starters[language]);},[draftKey,language]);
  useEffect(()=>{
    if(!round) return;
    const end=round.receivedAt+Date.parse(round.deadline)-Date.parse(round.serverTime);
    const tick=()=>setRemaining(Math.max(0,Math.ceil((end-Date.now())/1000)));
    tick();
    const timer=setInterval(tick,1000);
    return ()=>clearInterval(timer);
  },[round]);
  useEffect(()=>{
    if(!round) return;
    function event(type,length=0) {api.post(path+'/events',{type,length}).catch(()=>{});}
    function visibility(){if(document.hidden) event('TAB_SWITCH');}
    function paste(e){event('PASTE',e.clipboardData?.getData('text').length??0);}
    function fullscreen(){if(!document.fullscreenElement) event('FULLSCREEN_EXIT');}
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('paste',paste);
    document.addEventListener('fullscreenchange',fullscreen);
    return ()=>{document.removeEventListener('visibilitychange',visibility);document.removeEventListener('paste',paste);document.removeEventListener('fullscreenchange',fullscreen);};
  },[round,path]);
  async function act(action) {
    if(busyRef.current) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      if(action==='finish') {
        await api.post(path+'/finish');navigate('/session/'+id+'/report');return;
      }
      const payload={sessionId:Number(id),questionId:q.id,...(round.type==='CODING'?{language,source}:{option})};
      const {data}=await api.post(action==='run'?'/code/run':path+'/answers',payload);
      setNotice(data.description+' · '+data.passed+' / '+data.total+(action==='run'?' samples':' checks'));
      if(action==='answer') { sessionStorage.removeItem(draftKey); await load(); }
    } catch(e){setError(message(e));} finally{busyRef.current=false;setBusy(false);}
  }
  return <Layout title={round?.type==='CODING'?'Coding round':'Assessment round'}><ErrorText>{error}</ErrorText>{q && error && <button className={button} onClick={()=>load().catch(e=>setError(message(e)))}>Refresh session</button>}
    {!q && <button className={button} onClick={()=>load().catch(e=>setError(message(e)))}>Reload question</button>}
    {q && <><div className="dr-round-meta"><span>Question {round.number} of {round.limit} · {round.phase==='BURST'?'Calibration':'Adaptive'}</span>
    <span>{Math.floor(remaining/60)}m {remaining%60}s remaining</span></div>
    <progress className="dr-progress" aria-label="Round progress" value={round.number} max={round.limit}/><Card><p className="dr-topic">{q.topic} · Band {q.band}</p><h2 className="text-xl font-bold">{q.title}</h2><p>{q.statement}</p>
    {q.samples.map((s,i)=><pre className="rounded bg-slate-950 p-3" key={i}>Sample input{'\n'}{s.stdin}Expected output{'\n'}{s.expected_output}</pre>)}
    {round.type==='APTITUDE'?<fieldset disabled={busy}><legend>Choose one answer</legend>{q.options.map((v,i)=><label className={"dr-option"+(option===i?" selected":"")} key={i}>
    <input type="radio" checked={option===i} onChange={()=>setOption(i)} name="choice"/><span className="dr-letter" aria-hidden="true">{String.fromCharCode(65+i)}</span> {v}</label>)}</fieldset>:
    <><label>Language<select className={field} disabled={busy} value={language} onChange={e=>setLanguage(e.target.value)}>{Object.keys(starters).map(l=><option key={l}>{l}</option>)}</select></label>
    <Suspense fallback={<p>Loading editor…</p>}><Editor height="320px" language={language} theme="vs-dark" value={source} onChange={v=>{setSource(v??'');sessionStorage.setItem(draftKey,v??'');}} options={{readOnly:busy,minimap:{enabled:false},automaticLayout:true}}/></Suspense></>}
    <div className="flex flex-wrap gap-3">{round.type==='CODING' && <button className={button} disabled={busy || !remaining} onClick={()=>act('run')}>Run samples</button>}
    <button className={button} disabled={busy || !remaining || (round.type==='APTITUDE' && option===null)} onClick={()=>act('answer')}>Submit answer</button>
    <button className="dr-secondary" disabled={busy} onClick={()=>{if(!remaining || window.confirm('Finish now and save your report?')) act('finish');}}>Finish round</button></div>
    <p role="status">{busy?'Processing…':notice}</p></Card></>}</Layout>;
}
