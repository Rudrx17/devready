import { AssessmentOverview } from '../components/AssessmentOverview';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, History, Code2, Shapes, Timer, ListChecks, ShieldCheck } from 'lucide-react';
import { Layout, ErrorText, useData } from '../components/RoundLayout';
import { SignalArt } from '../components/SignalArt';
import './proctoring.css';

import { PracticeTrends } from '../components/PracticeTrends';

export function Dashboard() {
  const {data:sessions,error}=useData('/sessions');
  const active=sessions?.find(s=>s.status==='IN_PROGRESS' && Date.parse(s.deadline_at)>Date.now());
  return <Layout title="Practice dashboard">
    <div className="dr-hero"><div className="dr-hero-copy">
      <h2>{active?'Pick up where you left off.':'Ready for your next round?'}</h2>
      <p>{active?'Your current question and deadline are saved.':'Practise coding and aptitude, then see which topics deserve another attempt.'}</p>
      <Link className="dr-hero-action" to={active?'/session/'+active.id:'/session/new'}>{active?'Resume round':'Start a round'}<ArrowUpRight size={17}/></Link>
    </div><SignalArt/></div>
    {sessions && <AssessmentOverview sessions={sessions}/>}
    <h2 className="dr-section-title">Practice tracks</h2><div className="dr-tracks">
    {[['coding','Coding','6 problems','90 min',Code2],['aptitude','Aptitude','20 questions','30 min',Shapes]].map(([slug,name,count,time,Icon])=>
      <Link className={'dr-track '+slug} key={slug} to={'/session/new?track='+slug}>
        <span className="dr-track-icon"><Icon size={26}/></span><div><h3>{name}</h3><small><ListChecks size={14}/>{count}<Timer size={14}/>{time}</small></div><ArrowRight size={20}/></Link>)}</div>
    {sessions && <PracticeTrends sessions={sessions}/>}
    <div className="dr-history"><h2 className="dr-section-title">Session history</h2><ErrorText>{error}</ErrorText>
    {!sessions && !error && <p role="status">Loading sessions…</p>}
    {sessions?.length===0 && <div className="dr-empty"><History/><div><strong>Your practice history starts here</strong><p>Completed rounds and their reports will appear here.</p></div></div>}
    {sessions?.map(s=><Link key={s.id} className="dr-history-row" to={'/session/'+s.id+(s.status==='IN_PROGRESS'?'':'/report')}>
      {s.type==='CODING'?<Code2/>:<Shapes/>}<div><strong>{s.type==='CODING'?'Coding round':'Aptitude round'}{s.proctored && <span className="pc-badge"><ShieldCheck size={11}/> Proctored</span>}{s.status==='TERMINATED' && <span className="pc-badge danger">Terminated</span>}</strong><small>{new Date(s.started_at).toLocaleString()}</small></div>
      <small className="overview-history-score">{s.answered ? s.correct+' / '+s.answered+' correct' : 'No answers yet'}</small><span>{s.status==='IN_PROGRESS'?(Date.parse(s.deadline_at)>Date.now()?'Resume':'Finish round'):'View report'} <ArrowRight size={15}/></span></Link>)}</div>
  </Layout>;
}
