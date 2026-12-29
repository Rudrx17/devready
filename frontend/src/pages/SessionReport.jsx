import './report-recommendation.css';
import './proctoring.css';
import { LevelChart } from '../components/LevelChart';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import { BookmarkControl } from '../components/BookmarkControl';
import { Activity, AlertTriangle, ArrowLeft, Check, ChevronRight, Clock3, Copy, Printer, ShieldCheck, Target, X } from 'lucide-react';
import { Layout, Card, ErrorText, useData } from '../components/RoundLayout';
import { EVENT_LABELS } from '../hooks/useProctoring';
import '../components/analysis.css';

function duration(ms) {
  const s = Math.round(ms / 1000);
  return s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's';
}
function meanTime(rows) {
  return rows.length ? duration(rows.reduce((n, r) => n + r.time_taken_ms, 0) / rows.length) : '—';
}
const bandName = ['', 'Easy', 'Medium', 'Hard'];

function Recommendation({ report }) {
  const { answers, topics, weak_topics, generated_by, next_steps } = report;
  const priority = weak_topics[0];
  const missed = answers.filter(a => !a.is_correct && (!priority || a.topic === priority));
  const notebook = missed.find(a => a.skill && a.submission_id && report.session.type === 'APTITUDE');
  const focus = notebook ?? missed[0];
  const topic = topics.find(t => t.name === (priority ?? focus?.topic));
  const title = notebook ? 'Practise ' + notebook.skill.toLowerCase()
    : topic ? 'Review ' + topic.name : 'Your next round';
  const track = report.session.type.toLowerCase();
  return <section className="report-rec" aria-labelledby="recommendation-heading">
    <div><h2 id="recommendation-heading">{title}</h2>
      {topic && <p className="report-evidence">{topic.name} · {topic.solved} of {topic.attempts} correct in this round</p>}
      <p>{next_steps}</p>
      {generated_by === 'GEMINI' && <small>Gemini-assisted advice</small>}
    </div>
    {notebook ? <Link className="dr-button" to={'/notebook/'+notebook.submission_id}>Practise {notebook.skill.toLowerCase()} →</Link>
      : focus ? <a className="dr-button" href={'#answer-'+focus.seq} onClick={() => {
        const row = document.getElementById('answer-'+focus.seq);
        if (row) row.open = true;
      }}>Review question {focus.seq} →</a>
      : <Link className="dr-button" to={'/session/new?track='+track}>Start another round →</Link>}
  </section>;
}

function Report({ r }) {
  const [selected, select] = useState(0);
  const [filter,setFilter] = useState('All answers');
  const [copiedSeq,setCopiedSeq] = useState(null);
  const [bookmarks,setBookmarks] = useState({});
  useEffect(()=>{
    let active=true;
    api.get('/bookmarks').then(res=>{
      if(!active || !Array.isArray(res.data)) return;
      const map={};
      res.data.forEach(b=>{map[b.question_id]=b;});
      setBookmarks(map);
    }).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  const answers=r.answers, total=answers.length, correct=answers.filter(a=>a.is_correct).length;
  const coding=r.session.type==='CODING';
  const topics=[...r.topics].sort((a,b)=>a.solved/a.attempts-b.solved/b.attempts || b.attempts-a.attempts);
  const visible=answers.filter(a=>filter==='All answers' || !a.is_correct);
  const sum=key=>answers.reduce((n,a)=>n+a[key],0);
  return <>
    <div className="an-summary"><div><small>{coding?'Coding':'Aptitude'} round · {new Date(r.session.started_at).toLocaleDateString()}{r.session.proctored && <span className="pc-summary-badge"><ShieldCheck size={12}/> Proctored</span>}</small>
      <h2>{total?Math.round(correct/total*100)+'% accuracy':'No answers submitted'}</h2>
      <p>{total?correct+' correct out of '+total+' submitted answers.':'Start another round to collect performance evidence.'}</p></div>
      <div className="an-summary-stat"><Clock3 size={19}/> <strong>{meanTime(answers)}</strong><span>Average answer time</span></div>
      <div className="an-summary-stat"><Activity size={19}/> <strong>{r.session.phase==='LIVE'?Number(r.session.level).toFixed(2):'—'}</strong><span>{r.session.phase==='LIVE'?'Final adaptive level':'Calibration unfinished'}</span></div>
      <div className="report-print-wrap no-print"><button type="button" className="report-print-btn" onClick={()=>window.print()}><Printer size={16}/> Download / Print PDF</button></div>
    </div>
    {r.session.status==='TERMINATED' && <div className="pc-terminated" role="alert"><AlertTriangle size={20}/><div><strong>Round terminated by proctoring rule</strong><p>Reason: {EVENT_LABELS[r.session.termination_reason] ?? r.session.termination_reason ?? 'Rule violation'}. Submitted answers are shown below, and this attempt did not update your topic level estimates.</p></div></div>}
    <Recommendation report={r}/>
    {total>0 && <div className="an-columns"><LevelChart answers={answers} selected={selected} select={select}/>
      <section className="an-panel"><header><h2>Topic breakdown</h2><Target size={19}/></header>
      <p className="an-sub">Accuracy within this round, lowest first.</p>
      {topics.map(t=><div className="an-topic" key={t.id}><div><strong>{t.name}</strong><small>{t.solved} / {t.attempts} correct</small></div>
      {r.weak_topics.includes(t.name) && answers.some(a=>a.topic===t.name && !a.is_correct && a.skill) &&
        <Link className="an-back" to={'/notebook/'+answers.find(a=>a.topic===t.name && !a.is_correct && a.skill).submission_id}>Practise this topic →</Link>}
      <progress aria-label={t.name+' accuracy'} value={t.solved} max={t.attempts}/></div>)}</section></div>}
    {(r.weak_topics.length>0 || r.strong_topics.length>0) && <div className="report-topic-notes">
      {r.weak_topics.length>0 && <p>Practice priorities · {r.weak_topics.join(', ')}</p>}
      {r.strong_topics.length>0 && <p>Strong this round · {r.strong_topics.join(', ')}</p>}</div>}
    {coding && total>0 && <section className="an-panel"><header><h2>Coding process</h2></header>
      <p>{sum('run_count')} sample runs · {sum('compile_errors')} compile errors · {sum('tle_count')} time-limit outcomes on sample runs</p>
      {r.behaviours.map(s=><p className="an-sub" key={s}>{s}</p>)}</section>}
    {total>0 && <section className="an-panel"><header><h2>Answer review</h2><select aria-label="Filter answer review" value={filter} onChange={e=>setFilter(e.target.value)}><option>All answers</option><option>Missed answers</option></select></header>
      {visible.length===0 && <p>No missed answers in this round.</p>}
      {visible.map(a=><details id={'answer-'+a.seq} className="an-row" key={a.seq}><summary><span className={'an-outcome '+(a.is_correct?'pass':'miss')}>{a.is_correct?<Check size={15}/>:<X size={15}/>}</span>
        <span><strong>Q{a.seq} · {a.title}</strong><small>{a.topic} · {bandName[a.band]} · {a.is_correct?'Correct':'Incorrect'}</small></span><time>{duration(a.time_taken_ms)}</time><ChevronRight size={16}/></summary>
        <p>{a.statement}</p>{a.chosen_option!=null && <p>Your answer: <strong>{a.chosen_option}</strong></p>}
        {!a.is_correct && a.skill && <div className="an-advice"><strong>Worked explanation</strong><p>{a.worked_solution}</p>
          <Link className="an-back" to={'/notebook/'+a.submission_id}>Practise {a.skill.toLowerCase()} →</Link></div>}
        {a.question_id!=null && <BookmarkControl questionId={a.question_id} saved={bookmarks[a.question_id]}
          onSaved={item=>setBookmarks(prev=>({...prev,[item.question_id]:item}))}
          onRemoved={qid=>setBookmarks(prev=>{const next={...prev};delete next[qid];return next;})}/>}
        <p>{a.phase==='BURST'?'Calibration':'Adaptive'} answer · Level {a.level_before.toFixed(2)} → {a.level_after.toFixed(2)}.
        {coding && ' Hidden checks: '+a.passed_tests+' / '+a.total_tests+'. Sample runs: '+a.run_count+'.'}</p>
        {coding && a.source_code && <div className="report-code-box">
          <div className="report-code-head"><strong>Submitted code ({a.language || 'code'})</strong>
            <button type="button" className="dr-secondary no-print" onClick={()=>{navigator.clipboard?.writeText(a.source_code).catch(()=>{});setCopiedSeq(a.seq);setTimeout(()=>setCopiedSeq(null),2000);}}><Copy size={13}/> {copiedSeq===a.seq?'Copied':'Copy code'}</button>
          </div>
          <pre className="report-code"><code>{a.source_code}</code></pre>
        </div>}</details>)}</section>}
    <Card><details><summary>Score history ({r.events.length})</summary>{r.events.map((e,i)=><p key={i}>{e.name && e.name+' · '}{e.note}</p>)}</details>
    <details><summary>Integrity summary</summary><p>{r.session.proctored?'Proctored rules were enforced during this round. Only status events were logged — no video or audio was recorded or uploaded.':'Monitoring is a deterrent, not proof.'}</p>{!r.integrity.length && <p>No events recorded.</p>}{r.integrity.map(e=><p key={e.type+e.severity}>{EVENT_LABELS[e.type] ?? e.type} · {e.severity} · {e.count}</p>)}</details></Card>
  </>;
}
export function SessionReport() {
  const {id}=useParams(),{data,error}=useData('/sessions/'+id+'/report');
  return <Layout title="Session analysis"><ErrorText>{error}</ErrorText>{!data && !error && <p role="status">Loading your report…</p>}
    {data && <Report r={data} key={id}/>}<Link to="/dashboard" className="an-back no-print"><ArrowLeft size={16}/> Back to dashboard</Link></Layout>;
}
