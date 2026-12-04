import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Activity, ArrowLeft, Check, ChevronRight, Clock3, Target, X } from 'lucide-react';
import { Layout, Card, ErrorText, useData } from '../components/RoundLayout';
import '../components/analysis.css';

function duration(ms) {
  const s = Math.round(ms / 1000);
  return s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's';
}
function meanTime(rows) {
  return rows.length ? duration(rows.reduce((n, r) => n + r.time_taken_ms, 0) / rows.length) : '—';
}
const bandName = ['', 'Easy', 'Medium', 'Hard'];

function LevelChart({ answers, selected, select }) {
  const values = [answers[0].level_before, ...answers.map(a => a.level_after)];
  const live = answers.find(a => a.phase === 'LIVE');
  const x = i => 58 + i * 608 / (values.length - 1);
  const y = value => 148 - (value - 1) * 62;
  const points = values.map((v, i) => x(i) + ',' + y(v)).join(' ');
  const current = answers[selected];
  return <section className="an-panel"><header><h2>Difficulty path</h2><span>Level 1–3</span></header>
    <p className="an-sub">The line follows the recorded level after each answer. Calibration sets the starting estimate.</p>
    <svg viewBox="0 0 700 184" role="img" aria-label="Difficulty level by answer. Select a question below to inspect its values.">
      {[1,2,3].map(v => <g key={v}><line x1="58" x2="666" y1={y(v)} y2={y(v)} stroke="#dfdce8" strokeDasharray="4 5"/>
        <text x="44" y={y(v)+4} textAnchor="end">{v}</text></g>)}
      <polygon points={'58,148 '+points+' 666,148'} fill="#7960d4" opacity=".11"/>
      {live && <line x1={x(live.seq-1)} x2={x(live.seq-1)} y1="22" y2="148" stroke="#82789e" strokeDasharray="4 5"/>}
      <polyline points={points} fill="none" stroke="#7454cc" strokeWidth="3.5" strokeLinejoin="round"/>
      {answers.map(a => <circle key={a.seq} cx={x(a.seq)} cy={y(a.level_after)} r={a.seq===current.seq?6:3} fill="#6346bb" stroke="white" strokeWidth="1.5"/>)}
      <text x="58" y="176">Start</text><text x="666" y="176" textAnchor="end">Question {answers.length}</text>
    </svg>
    <label className="an-inspect">Inspect answer <select value={selected} onChange={e=>select(Number(e.target.value))}>{answers.map((a,i)=><option key={a.seq} value={i}>Question {a.seq}</option>)}</select></label>
    <div className="an-chart-detail"><strong>{current.topic}</strong><span>{current.phase==='LIVE'?'Adaptive':'Calibration'} · {current.is_correct?'Correct':'Incorrect'} · Level {current.level_before.toFixed(2)} → {current.level_after.toFixed(2)}</span></div>
  </section>;
}

function Report({ r }) {
  const [selected, select] = useState(0);
  const [filter,setFilter] = useState('All answers');
  const answers=r.answers, total=answers.length, correct=answers.filter(a=>a.is_correct).length;
  const coding=r.session.type==='CODING';
  const topics=[...r.topics].sort((a,b)=>a.solved/a.attempts-b.solved/b.attempts || b.attempts-a.attempts);
  const visible=answers.filter(a=>filter==='All answers' || !a.is_correct);
  const sum=key=>answers.reduce((n,a)=>n+a[key],0);
  return <>
    <div className="an-summary"><div><small>{coding?'Coding':'Aptitude'} round · {new Date(r.session.started_at).toLocaleDateString()}</small>
      <h2>{total?Math.round(correct/total*100)+'% accuracy':'No answers submitted'}</h2>
      <p>{total?correct+' correct out of '+total+' submitted answers.':'Start another round to collect performance evidence.'}</p></div>
      <div className="an-summary-stat"><Clock3 size={19}/> <strong>{meanTime(answers)}</strong><span>Average answer time</span></div>
      <div className="an-summary-stat"><Activity size={19}/> <strong>{r.session.phase==='LIVE'?Number(r.session.level).toFixed(2):'—'}</strong><span>{r.session.phase==='LIVE'?'Final adaptive level':'Calibration unfinished'}</span></div>
    </div>
    {total>0 && <div className="an-columns"><LevelChart answers={answers} selected={selected} select={select}/>
      <section className="an-panel"><header><h2>Topic breakdown</h2><Target size={19}/></header>
      <p className="an-sub">Accuracy within this round, lowest first.</p>
      {topics.map(t=><div className="an-topic" key={t.id}><div><strong>{t.name}</strong><small>{t.solved} / {t.attempts} correct</small></div>
      {r.weak_topics.includes(t.name) && answers.some(a=>a.topic===t.name && !a.is_correct && a.skill) &&
        <Link className="an-back" to={'/notebook/'+answers.find(a=>a.topic===t.name && !a.is_correct && a.skill).submission_id}>Practise this topic →</Link>}
      <progress aria-label={t.name+' accuracy'} value={t.solved} max={t.attempts}/></div>)}</section></div>}
    <div className="an-advice"><h2>Next steps</h2><p>{r.next_steps}</p>
      {r.weak_topics.length>0 && <small>Practice priorities · {r.weak_topics.join(', ')}</small>}
      {r.strong_topics.length>0 && <small>Strong this round · {r.strong_topics.join(', ')}</small>}</div>
    {coding && total>0 && <section className="an-panel"><header><h2>Coding process</h2></header>
      <p>{sum('run_count')} sample runs · {sum('compile_errors')} compile errors · {sum('tle_count')} time-limit outcomes on sample runs</p>
      {r.behaviours.map(s=><p className="an-sub" key={s}>{s}</p>)}</section>}
    {total>0 && <section className="an-panel"><header><h2>Answer review</h2><select aria-label="Filter answer review" value={filter} onChange={e=>setFilter(e.target.value)}><option>All answers</option><option>Missed answers</option></select></header>
      {visible.length===0 && <p>No missed answers in this round.</p>}
      {visible.map(a=><details className="an-row" key={a.seq}><summary><span className={'an-outcome '+(a.is_correct?'pass':'miss')}>{a.is_correct?<Check size={15}/>:<X size={15}/>}</span>
        <span><strong>Q{a.seq} · {a.title}</strong><small>{a.topic} · {bandName[a.band]} · {a.is_correct?'Correct':'Incorrect'}</small></span><time>{duration(a.time_taken_ms)}</time><ChevronRight size={16}/></summary>
        <p>{a.statement}</p>{a.chosen_option!=null && <p>Your answer: <strong>{a.chosen_option}</strong></p>}
        {!a.is_correct && a.skill && <div className="an-advice"><strong>Worked explanation</strong><p>{a.worked_solution}</p>
          <Link className="an-back" to={'/notebook/'+a.submission_id}>Practise {a.skill.toLowerCase()} →</Link></div>}
        <p>{a.phase==='BURST'?'Calibration':'Adaptive'} answer · Level {a.level_before.toFixed(2)} → {a.level_after.toFixed(2)}.
        {coding && ' Hidden checks: '+a.passed_tests+' / '+a.total_tests+'. Sample runs: '+a.run_count+'.'}</p></details>)}</section>}
    <Card><details><summary>Score history ({r.events.length})</summary>{r.events.map((e,i)=><p key={i}>{e.name && e.name+' · '}{e.note}</p>)}</details>
    <details><summary>Integrity summary</summary><p>Monitoring is a deterrent, not proof.</p>{!r.integrity.length && <p>No events recorded.</p>}{r.integrity.map(e=><p key={e.type+e.severity}>{e.type} · {e.severity} · {e.count}</p>)}</details></Card>
  </>;
}
export function SessionReport() {
  const {id}=useParams(),{data,error}=useData('/sessions/'+id+'/report');
  return <Layout title="Session analysis"><ErrorText>{error}</ErrorText>{!data && !error && <p role="status">Loading your report…</p>}
    {data && <Report r={data} key={id}/>}<Link to="/dashboard" className="an-back"><ArrowLeft size={16}/> Back to dashboard</Link></Layout>;
}
