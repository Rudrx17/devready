import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { Layout,Card,ErrorText,button,message } from '../components/RoundLayout';
export function NewSession() {
  const navigate=useNavigate(),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function start(type) {
    setBusy(true);setError('');
    try { const {data}=await api.post('/sessions',{type});navigate('/session/'+data.id); }
    catch(e){setError(message(e));} finally{setBusy(false);}
  }
  return <Layout title="Choose your round"><ErrorText>{error}</ErrorText><div className="grid gap-5 sm:grid-cols-2">
    {[['CODING','Coding','6 problems · 90 minutes','Run samples, then submit against hidden tests.'],['APTITUDE','Aptitude','20 questions · 30 minutes','Choose one answer for each question.']].map(([type,title,time,detail])=>
    <Card key={type}><h2 className="text-xl font-bold">{title}</h2><p>{time}</p><p className="text-slate-400">{detail}</p><button disabled={busy} className={button} onClick={()=>start(type)}>Start {title.toLowerCase()}</button></Card>)}</div></Layout>;
}
