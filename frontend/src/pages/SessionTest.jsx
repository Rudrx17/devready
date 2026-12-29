import { Clock3, Flag, ArrowRight, RotateCcw, Minus, Plus, Eraser, Play } from 'lucide-react';
import './round-workspace.css';
import './proctoring.css';
import { lazy,Suspense,useCallback,useEffect,useRef,useState } from 'react';
import { useNavigate,useParams } from 'react-router-dom';
import api from '../api/client';
import { Layout,ErrorText,button,field,message } from '../components/RoundLayout';
import { useProctoring } from '../hooks/useProctoring';
import { ProctoringBar, ProctoringGate, ProctoringOverlay } from '../components/ProctoringUI';

const Editor=lazy(()=>import('../components/CodeEditor'));
const starters={python:'# Read input from stdin and print the result.\n',java:'public class Main {\n    public static void main(String[] args) {\n    }\n}\n',cpp:'#include <iostream>\nint main() {\n}\n'};
export function SessionTest() {
  const {id}=useParams(), navigate=useNavigate();
  const [round,setRound]=useState(null),[option,setOption]=useState(null),[language,setLanguage]=useState('python');
  const [source,setSource]=useState(''),[notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [sampleOutputs,setSampleOutputs]=useState([]);
  const [customInput,setCustomInput]=useState('');
  const [customOutput,setCustomOutput]=useState(null);
  const [fontSize,setFontSize]=useState(14);
  const [remaining,setRemaining]=useState(0);
  const busyRef=useRef(false);
  const autoFinishedRef=useRef(false);
  const path='/sessions/'+id;
  const sendEvent=useCallback((type,length=0)=>{api.post(path+'/events',{type,length}).catch(()=>{});},[path]);
  const terminate=useCallback((reason)=>{
    if(autoFinishedRef.current) return;
    autoFinishedRef.current=true;
    busyRef.current=true;setBusy(true);setError('');setNotice('Proctoring rule triggered. Ending round…');
    if(document.fullscreenElement) document.exitFullscreen?.().catch(()=>{});
    api.post(path+'/terminate',{reason})
      .then(()=>navigate('/session/'+id+'/report',{replace:true}))
      .catch(e=>{setError(message(e));})
      .finally(()=>{busyRef.current=false;setBusy(false);});
  },[path,id,navigate]);
  const proctored=Boolean(round?.proctored);
  const proctoring=useProctoring({enabled:Boolean(round && proctored),onEvent:sendEvent,onTerminate:terminate});
  const { stopMedia }=proctoring;
  const releaseSessionMedia=useCallback(()=>{
    stopMedia();
    if(document.fullscreenElement) document.exitFullscreen?.().catch(()=>{});
  },[stopMedia]);
  const load=useCallback(async()=>{
    const {data}=await api.get(path+'/next');
    if(data.status!=='IN_PROGRESS') { releaseSessionMedia(); navigate('/session/'+id+'/report',{replace:true}); return; }
    data.receivedAt=Date.now(); setRound(data); setSampleOutputs([]); setCustomOutput(null); setOption(null); setError('');
  },[path,id,navigate,releaseSessionMedia]);
  useEffect(()=>{ load().catch(e=>setError(message(e))); },[load]);
  const q=round?.question;
  const draftKey='devready:'+id+':'+q?.id+':'+language;
  useEffect(()=>{setSource(sessionStorage.getItem(draftKey)??starters[language]);},[draftKey,language]);
  useEffect(()=>{
    if(!round) return;
    let active=true;
    const end=round.receivedAt+Date.parse(round.deadline)-Date.parse(round.serverTime);
    const finishIfExpired=()=>{
      if(autoFinishedRef.current || busyRef.current) return;
      autoFinishedRef.current=true;
      busyRef.current=true;setBusy(true);setError('');setNotice('Time is up. Saving your report…');
      releaseSessionMedia();
      api.post(path+'/finish')
        .then(()=>{if(active) navigate('/session/'+id+'/report',{replace:true});})
        .catch(e=>{if(active) setError(message(e));})
        .finally(()=>{busyRef.current=false;if(active) setBusy(false);});
    };
    const tick=()=>{
      const left=Math.max(0,Math.ceil((end-Date.now())/1000));
      setRemaining(left);
      if(left===0) finishIfExpired();
    };
    tick();
    const timer=setInterval(tick,1000);
    return ()=>{active=false;clearInterval(timer);};
  },[round,path,id,navigate,releaseSessionMedia]);
  useEffect(()=>{
    if(!round) return;
    function visibility(){if(document.hidden) sendEvent('TAB_SWITCH');}
    function paste(e){sendEvent('PASTE',e.clipboardData?.getData('text').length??0);}
    function fullscreen(){if(!document.fullscreenElement) sendEvent('FULLSCREEN_EXIT');}
    document.addEventListener('paste',paste);
    if(!proctored) {
      document.addEventListener('visibilitychange',visibility);
      document.addEventListener('fullscreenchange',fullscreen);
    }
    return ()=>{
      document.removeEventListener('paste',paste);
      if(!proctored) {
        document.removeEventListener('visibilitychange',visibility);
        document.removeEventListener('fullscreenchange',fullscreen);
      }
    };
  },[round,proctored,sendEvent]);
  async function act(action) {
    if(busyRef.current) return;
    busyRef.current=true;setBusy(true);setError('');setSampleOutputs([]);setCustomOutput(null);setNotice('');
    try {
      if(action==='finish') {
        autoFinishedRef.current=true;
        releaseSessionMedia();
        await api.post(path+'/finish');navigate('/session/'+id+'/report');return;
      }
      if(action==='custom') {
        const {data}=await api.post('/code/run-custom',{sessionId:Number(id),questionId:q.id,language,source,stdin:customInput});
        setCustomOutput(data);
        setNotice('Custom input · '+data.verdict);
        return;
      }
      const payload={sessionId:Number(id),questionId:q.id,...(round.type==='CODING'?{language,source}:{option})};
      const {data}=await api.post(action==='run'?'/code/run':path+'/answers',payload);
      if(action==='run') setSampleOutputs(data.samples ?? []);
      setNotice(data.description+' · '+data.passed+' / '+data.total+(action==='run'?' samples':' checks'));
      if(action==='answer') { sessionStorage.removeItem(draftKey); await load(); }
    } catch(e){setError(message(e));} finally{busyRef.current=false;setBusy(false);}
  }
  const coding = round?.type === 'CODING';
  const completed = round ? round.number - 1 : 0;
  return <Layout title={round ? (coding ? 'Coding round' : 'Aptitude round') : 'Assessment round'}>
    <ErrorText>{error}</ErrorText>
    {error && <button className="dr-secondary" onClick={()=>load().catch(e=>setError(message(e)))}>Reload question</button>}
    {!q && !error && <p role="status">Loading question…</p>}
    {q && proctored && !proctoring.ready && <ProctoringGate proctoring={proctoring} onExit={()=>{releaseSessionMedia();navigate('/session/new');}}/>}
    {q && (!proctored || proctoring.ready) && <>
      {proctored && <ProctoringBar proctoring={proctoring}/>}
      <header className="rw-header">
        <div className="rw-progress">
          <div><strong>Question {round.number} of {round.limit}</strong><span>{round.phase==='BURST'?'Calibration':'Adaptive'}</span></div>
          <progress className="dr-progress" aria-label="Answers submitted" value={completed} max={round.limit}/>
        </div>
        <div className="rw-timer"><Clock3 size={20}/><div><small>Time remaining</small>
          <strong>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</strong></div></div>
        <button className="rw-finish" disabled={busy} onClick={()=>{if(!remaining || window.confirm('Finish now and save your report?')) act('finish');}}>
          <Flag size={15}/> Finish round
        </button>
      </header>
      <div className={'rw-grid'+(coding?' rw-coding':'')}>
        <section className="rw-question">
          <div className="rw-topic">{q.topic} <span>Band {q.band}</span></div>
          <h2>{q.title}</h2><p className="rw-statement">{q.statement}</p>
          {q.samples.map((s,i)=><div className="rw-sample" key={i}><h3>Sample {i+1}</h3>
            <dl><div><dt>Input</dt><dd><pre>{s.stdin}</pre></dd></div>
            <div><dt>Expected output</dt><dd><pre>{s.expected_output}</pre></dd></div></dl></div>)}
        </section>
        <section className="rw-answer" aria-label={coding?'Solution editor':'Answer choices'}>
          {coding ? <>
            <div className="rw-editor-head"><h2>Your solution</h2><div className="rw-toolbar">
              <div className="rw-font-controls" role="group" aria-label="Editor font size">
                <button type="button" className="rw-tool-btn" aria-label="Decrease font size" disabled={fontSize<=12} onClick={()=>setFontSize(s=>Math.max(12,s-2))}><Minus size={14}/></button>
                <span>{fontSize}px</span>
                <button type="button" className="rw-tool-btn" aria-label="Increase font size" disabled={fontSize>=22} onClick={()=>setFontSize(s=>Math.min(22,s+2))}><Plus size={14}/></button>
              </div>
              <button type="button" className="rw-tool-btn" disabled={busy} onClick={()=>{if(window.confirm('Reset editor to starter code?')){sessionStorage.removeItem(draftKey);setSource(starters[language]);setSampleOutputs([]);setCustomOutput(null);setNotice('');}}}><RotateCcw size={14}/> Reset</button>
              <label>Language
                <select className={field} disabled={busy} value={language} onChange={e=>{setLanguage(e.target.value);setSampleOutputs([]);setCustomOutput(null);setNotice('');}}>
                  {Object.entries({python:'Python',java:'Java',cpp:'C++'}).map(([value,name])=><option key={value} value={value}>{name}</option>)}
                </select></label>
            </div></div>
            <Suspense fallback={<p>Loading editor…</p>}><Editor height="320px" language={language} theme="vs-dark" value={source}
              onChange={v=>{setSource(v??'');sessionStorage.setItem(draftKey,v??'');}}
              options={{readOnly:busy,fontSize,minimap:{enabled:false},automaticLayout:true}}/></Suspense>
            <div className="rw-custom-input">
              <div className="rw-custom-head"><label htmlFor="custom-stdin">Custom input (optional)</label>
                <button type="button" className="dr-secondary" disabled={busy || !remaining} onClick={()=>act('custom')}><Play size={14}/> Run custom input</button></div>
              <textarea id="custom-stdin" className={field} rows={3} maxLength={16000} disabled={busy} value={customInput} onChange={e=>setCustomInput(e.target.value)} placeholder="Type stdin to test edge cases without counting as a sample run…"/>
            </div>
          </> : <fieldset disabled={busy}><legend>Choose one answer</legend>
            {q.options.map((v,i)=><label className={'dr-option'+(option===i?' selected':'')} key={i}>
              <input type="radio" checked={option===i} onChange={()=>setOption(i)} name="choice"/>
              <span className="dr-letter" aria-hidden="true">{String.fromCharCode(65+i)}</span>{v}
            </label>)}</fieldset>}
          <div className="rw-actions">
            {coding && (sampleOutputs.length>0 || customOutput || notice) && <button type="button" className="rw-tool-btn" disabled={busy} onClick={()=>{setSampleOutputs([]);setCustomOutput(null);setNotice('');}}><Eraser size={14}/> Clear output</button>}
            {coding && <button className="dr-secondary" disabled={busy || !remaining} onClick={()=>act('run')}>Run samples</button>}
            <button className={button} disabled={busy || !remaining || (!coding && option===null)} onClick={()=>act('answer')}>Submit answer <ArrowRight size={16}/></button>
          </div>
          <p className="rw-status" role="status">{busy?'Processing…':notice}</p>
          {customOutput && <section className="rw-output">
            <h3>Custom input · {customOutput.verdict}</h3>
            <dl><dt>Your output</dt><dd><pre>{customOutput.stdout || '(no output)'}</pre></dd>
              {customOutput.stderr && <><dt>Standard error</dt><dd><pre>{customOutput.stderr}</pre></dd></>}
              {customOutput.compilerOutput && <><dt>Compiler output</dt><dd><pre>{customOutput.compilerOutput}</pre></dd></>}
            </dl>
          </section>}
          {sampleOutputs.map((sample,i)=><section className="rw-output" key={i}>
            <h3>Sample {i+1} · {sample.verdict}</h3>
            <dl><dt>Your output</dt><dd><pre>{sample.stdout || '(no output)'}</pre></dd>
              <dt>Expected output</dt><dd><pre>{q.samples[i]?.expected_output || '(empty)'}</pre></dd>
              {sample.stderr && <><dt>Standard error</dt><dd><pre>{sample.stderr}</pre></dd></>}
              {sample.compilerOutput && <><dt>Compiler output</dt><dd><pre>{sample.compilerOutput}</pre></dd></>}
            </dl>
          </section>)}
        </section>
      </div>
      {proctored && <ProctoringOverlay violation={proctoring.violation} strikes={proctoring.strikes}
        onRecover={proctoring.recover}
        onEnd={()=>{releaseSessionMedia();terminate(proctoring.violation?.reason??'STRIKE_LIMIT');}}/>}
    </>}
  </Layout>;
}
