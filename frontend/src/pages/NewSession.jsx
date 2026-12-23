import { useState } from 'react';
import { useNavigate,useSearchParams } from 'react-router-dom';
import { Code2, Shapes, ArrowRight, ShieldCheck, BookOpen } from 'lucide-react';
import api from '../api/client';
import { Layout,ErrorText,button,message } from '../components/RoundLayout';
import './proctoring.css';
export function NewSession() {
  const navigate=useNavigate(),[params]=useSearchParams(),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [proctored,setProctored]=useState(false);
  const tracks=[['CODING','Coding','6 problems','90 minutes','Write and run your solution on samples. Submit when you are ready for the hidden tests.',Code2],['APTITUDE','Aptitude','20 questions','30 minutes','Work through logical, quantitative and verbal reasoning questions at an adaptive pace.',Shapes]];
  if(params.get('track')==='aptitude') tracks.reverse();
  async function start(type) {
    setBusy(true);setError('');
    try { const {data}=await api.post('/sessions',{type,proctored});navigate('/session/'+data.id); }
    catch(e){setError(message(e));} finally{setBusy(false);}
  }
  return <Layout title="Choose your round"><ErrorText>{error}</ErrorText>
    <section className="pc-mode-card" aria-labelledby="mode-heading">
      <h2 id="mode-heading">Assessment mode</h2>
      <div className="pc-mode-options">
        <label className={'pc-mode-option'+(!proctored?' selected':'')}>
          <input type="radio" name="mode" checked={!proctored} onChange={()=>setProctored(false)}/>
          <span><strong><BookOpen size={16}/> Practice mode</strong><small>Standard timed round with passive activity logging. No camera or fullscreen needed.</small></span>
        </label>
        <label className={'pc-mode-option'+(proctored?' selected':'')}>
          <input type="radio" name="mode" checked={proctored} onChange={()=>setProctored(true)}/>
          <span><strong><ShieldCheck size={16}/> Proctored mode</strong><small>Camera, microphone, and fullscreen required. Browser-only checks with a 10s warning (3 strikes max).</small></span>
        </label>
      </div>
    </section>
    <div className="dr-tracks">{tracks.map(([type,title,count,time,detail,Icon])=>
      <article key={type} className={'dr-choice '+type.toLowerCase()}><span className="dr-track-icon"><Icon/></span><h2>{title}</h2><small>{count} · {time}{proctored?' · Proctored':''}</small>
      <p>{detail}</p><button disabled={busy} className={button} onClick={()=>start(type)}>Start {proctored?'proctored ':''}{title.toLowerCase()}<ArrowRight size={16}/></button></article>)}</div></Layout>;
}
