import './notebook.css';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Bookmark, Check, RotateCcw, Trash2 } from 'lucide-react';
import api from '../api/client';
import { Layout, Card, ErrorText, button, message, useData } from '../components/RoundLayout';

export function PracticeNotebook() {
  const { id } = useParams();
  return id ? <Entry key={id} id={id}/> : <Index/>;
}

function BookmarksTab() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/bookmarks').then((r) => { if (active) setItems(r.data); }).catch((e) => { if (active) setError(message(e)); });
    return () => { active = false; };
  }, []);
  async function remove(questionId) {
    setError('');
    try {
      await api.delete('/bookmarks/' + questionId);
      setItems((prev) => prev.filter((b) => b.question_id !== questionId));
    } catch (e) { setError(message(e)); }
  }
  return <>
    <ErrorText>{error}</ErrorText>
    {!items && !error && <p role="status">Loading saved bookmarks…</p>}
    {items?.length === 0 && <Card><Bookmark/><h2>No bookmarks yet</h2>
      <p>Open any finished round report and click Bookmark &amp; note on a question to save it here for revision.</p>
      <Link className={button} to="/dashboard">View session history</Link></Card>}
    {items?.length > 0 && <div className="nb-grid">{items.map((b) =>
      <article className="nb-entry" key={b.question_id}>
        <div className="nb-meta"><span><Bookmark size={15}/> {b.topic}</span><small>{b.type} · Band {b.band}</small></div>
        <h3>{b.title !== b.topic ? b.title : b.statement}</h3>
        {b.title !== b.topic && <p style={{fontSize:14,color:'var(--muted)'}}>{b.statement}</p>}
        {b.note && <p className="nb-solution">{b.note}</p>}
        <div className="nb-footer"><small>{b.updated_at ? new Date(b.updated_at).toLocaleDateString() : 'Saved'}</small>
          <button type="button" className="bm-remove" onClick={() => remove(b.question_id)}><Trash2 size={14}/> Remove</button></div>
      </article>)}</div>}
  </>;
}

function Index() {
  const {data,error}=useData('/practice');
  const [tab,setTab]=useState('practice');
  return <Layout title="Practice notebook">
    <div className="nb-tabs" role="tablist" aria-label="Notebook views">
      <button type="button" role="tab" aria-selected={tab==='practice'} className={'nb-tab'+(tab==='practice'?' active':'')} onClick={()=>setTab('practice')}><BookOpen size={15}/> Follow-up practice</button>
      <button type="button" role="tab" aria-selected={tab==='bookmarks'} className={'nb-tab'+(tab==='bookmarks'?' active':'')} onClick={()=>setTab('bookmarks')}><Bookmark size={15}/> Saved bookmarks</button>
    </div>
    {tab==='bookmarks' ? <BookmarksTab/> : <>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <p role="status">Loading notebook…</p>}
      {data?.length===0 && <Card><BookOpen/><h2>Build your notebook</h2>
        <p>Missed quantitative, logical, and verbal reasoning questions appear here with worked solutions after you finish an aptitude round.</p>
        <Link className={button} to="/session/new?track=aptitude">Choose a round</Link></Card>}
      {data?.length>0 && <div className="nb-shelf">
        {['In progress', 'Saved questions'].map(group => {
          const entries = data.filter(e => Boolean(e.pending) === (group === 'In progress'));
          if (!entries.length) return null;
          return <section key={group}><h2 className="nb-group">{group} <small>{entries.length}</small></h2>
            <div className="nb-grid">{entries.map(e =>
              <Link className="nb-entry" key={e.id} to={'/notebook/'+e.id}>
                <div className="nb-meta"><span><BookOpen size={15}/> {e.skill}</span><small>Round #{e.session_id}</small></div>
                <h3>{e.statement}</h3>
                <div className="nb-footer"><small>{e.completed} {e.completed===1?'attempt':'attempts'} completed</small>
                  <strong>{e.pending?'Resume':'Review'} <ArrowRight size={15}/></strong></div>
              </Link>)}</div>
          </section>;
        })}
      </div>}
    </>}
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
    {entry && <><div className="nb-spread"><section className="nb-original"><small>Round #{entry.session_id}</small><h2>Original question</h2><p>{entry.statement}</p><p className="nb-choice">Your answer <strong>{entry.chosen}</strong></p>
      <details><summary>Worked explanation</summary><p>{entry.worked_solution}</p></details>
      <Link className="an-back" to={'/session/'+entry.session_id+'/report'}>View original report</Link></section>
      {pending?<Card><h2>{pending.retry?'Retry the original':'Fresh question'}</h2><p>{pending.statement}</p>
        <fieldset disabled={busy}><legend>Choose one answer</legend>{pending.options.map((v,i)=><label key={i} className={'dr-option'+(i===selected?' selected':'')}>
          <input type="radio" name="practice" checked={i===selected} onChange={()=>setSelected(i)}/>{v}</label>)}</fieldset>
        <button className={button} disabled={busy||selected===null} onClick={()=>action('/attempts/'+pending.id+'/answer',{option:selected})}>Check answer</button></Card>:
        <Card><h2>Practise {entry.skill.toLowerCase()}</h2><p>Try an unseen problem, or retry your original question. Once you have seen all three follow-ups, practice returns to a labelled retry.</p>
        <div className="flex flex-wrap gap-3"><button className={button} disabled={busy} onClick={()=>action('/attempts',{retry:false})}>Start fresh practice</button>
        <button className="dr-secondary" disabled={busy} onClick={()=>action('/attempts',{retry:true})}>Retry original</button></div></Card>}</div>
      <Card><h2>Practice history</h2>{!history.length && <p>Your first checked answer will appear here.</p>}
        {history.map((a,i)=><details key={a.id} className="nb-attempt" open={i===0 ? true : undefined}><summary>
          <span className={'nb-mark '+(a.correct?'pass':'miss')}>{a.correct?<Check size={16}/>:<RotateCcw size={16}/>}</span>
          <strong>{a.retry?'Original retry':'Fresh problem'}</strong><span>{a.correct?'Correct':'Incorrect'}</span></summary>
          <p>{a.statement}</p><p>Your answer: {a.options[a.selected_option]}</p><p className="nb-solution">{a.solution}</p></details>)}
      </Card></>}
  </Layout>;
}
