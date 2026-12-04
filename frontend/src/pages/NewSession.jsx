import { useState } from 'react';
import { useNavigate,useSearchParams } from 'react-router-dom';
import { Code2, Shapes, ArrowRight } from 'lucide-react';
import api from '../api/client';
import { Layout,ErrorText,button,message } from '../components/RoundLayout';
export function NewSession() {
  const navigate=useNavigate(),[params]=useSearchParams(),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const tracks=[['CODING','Coding','6 problems','90 minutes','Write and run your solution on samples. Submit when you are ready for the hidden tests.',Code2],['APTITUDE','Aptitude','20 questions','30 minutes','Work through logical, quantitative and verbal reasoning questions at an adaptive pace.',Shapes]];
  if(params.get('track')==='aptitude') tracks.reverse();
  async function start(type) {
    setBusy(true);setError('');
    try { const {data}=await api.post('/sessions',{type});navigate('/session/'+data.id); }
    catch(e){setError(message(e));} finally{setBusy(false);}
  }
  return <Layout title="Choose your round"><ErrorText>{error}</ErrorText><div className="dr-tracks">{tracks.map(([type,title,count,time,detail,Icon])=>
    <article key={type} className={'dr-choice '+type.toLowerCase()}><span className="dr-track-icon"><Icon/></span><h2>{title}</h2><small>{count} · {time}</small>
    <p>{detail}</p><button disabled={busy} className={button} onClick={()=>start(type)}>Start {title.toLowerCase()}<ArrowRight size={16}/></button></article>)}</div></Layout>;
}
