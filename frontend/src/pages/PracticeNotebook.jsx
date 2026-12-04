import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import api from '../api/client';
import { Layout, Card, ErrorText, button, message, useData } from '../components/RoundLayout';

export function PracticeNotebook() {
  const { id } = useParams();
  return id ? <Entry key={id} id={id}/> : <Index/>;
}

function Index() {
  const {data,error}=useData('/practice');
  return <Layout title="Practice notebook"><ErrorText>{error}</ErrorText>
    {!data && !error && <p role="status">Loading notebook…</p>}
    {data?.length===0 && <Card><BookOpen/><h2>Build your notebook</h2>
      <p>Missed percentages, work rates and queue positions questions appear here after you finish an aptitude round.</p>
      <Link className={button} to="/session/new?track=aptitude">Choose a round</Link></Card>}
    {data?.map(e=><Link className="dr-history-row" key={e.id} to={'/notebook/'+e.id}>
      <BookOpen size={20}/><div><strong>{e.skill}</strong><small>{e.statement}</small>
      <small>Round #{e.session_id} · {e.completed} practice attempts completed</small></div>
      <span>{e.pending?'Resume':'Review'} <ArrowRight size={16}/></span></Link>)}
  </Layout>;
}

function Entry({id}) {
  const [entry,setEntry]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [selected,setSelected]=useState(null);
  const path='/practice/'+id;
  useEffect(()=>{
    let active=true;
    api.get(path).then(r=>{if(active)setEntry(r.data);}).catch(e=>{if(active)setError(message(e));});
    return ()=>{active=false;};
  },[path]);
  async function action(suffix,body) {
    setBusy(true);setError('');
    try { const {data}=await api.post(path+suffix,body);setEntry(data);setSelected(null); }
    catch(e){setError(message(e));} finally {setBusy(false);}
  }
  const pending=entry?.attempts.find(a=>a.correct===null);
  const history=entry?.attempts.filter(a=>a.correct!==null)??[];
  return <Layout title={entry?.skill??'Practice notebook'}><Link className="an-back" to="/notebook">← All notebook entries</Link>
    <ErrorText>{error}</ErrorText>{!entry && !error && <p role="status">Loading entry…</p>}
    {entry && <><Card><h2>Original mistake</h2><p>{entry.statement}</p><p>Your answer: <strong>{entry.chosen}</strong></p>
      <details><summary>Worked explanation</summary><p>{entry.worked_solution}</p></details>
      <Link className="an-back" to={'/session/'+entry.session_id+'/report'}>View original report</Link></Card>
      {pending?<Card><h2>{pending.retry?'Retry the original':'Fresh question'}</h2><p>{pending.statement}</p>
        <fieldset disabled={busy}><legend>Choose one answer</legend>{pending.options.map((v,i)=><label key={i} className={'dr-option'+(i===selected?' selected':'')}>
          <input type="radio" name="practice" checked={i===selected} onChange={()=>setSelected(i)}/>{v}</label>)}</fieldset>
        <button className={button} disabled={busy||selected===null} onClick={()=>action('/attempts/'+pending.id+'/answer',{option:selected})}>Check answer</button></Card>:
        <Card><h2>Practise {entry.skill.toLowerCase()}</h2><p>Try an unseen problem, or retry your original question. Once you have seen all three follow-ups, practice returns to a labelled retry.</p>
        <div className="flex flex-wrap gap-3"><button className={button} disabled={busy} onClick={()=>action('/attempts',{retry:false})}>Start fresh practice</button>
        <button className="dr-secondary" disabled={busy} onClick={()=>action('/attempts',{retry:true})}>Retry original</button></div></Card>}
      <Card><h2>Practice history</h2>{!history.length && <p>Your first checked answer will appear here.</p>}
        {history.map((a,i)=><details key={a.id} className="an-row" open={i===0 ? true : undefined}><summary>
          <strong>{a.retry?'Original retry':'Fresh problem'} · {a.correct?'Correct':'Incorrect'}</strong></summary>
          <p>{a.statement}</p><p>Your answer: {a.options[a.selected_option]}</p><p>{a.solution}</p></details>)}
      </Card></>}
  </Layout>;
}
