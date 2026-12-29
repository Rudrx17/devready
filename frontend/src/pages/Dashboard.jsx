import { useState } from 'react';
import { AssessmentOverview } from '../components/AssessmentOverview';
import { PracticeMomentum } from '../components/PracticeMomentum';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, History, Code2, Shapes, Timer, ListChecks, ShieldCheck, Search } from 'lucide-react';
import { Layout, ErrorText, useData } from '../components/RoundLayout';
import { SignalArt } from '../components/SignalArt';
import './proctoring.css';

import { PracticeTrends } from '../components/PracticeTrends';

const FILTERS = [
  ['ALL', 'All'],
  ['CODING', 'Coding'],
  ['APTITUDE', 'Aptitude'],
  ['PROCTORED', 'Proctored'],
  ['TERMINATED', 'Terminated'],
];

export function Dashboard() {
  const {data:sessions,error}=useData('/sessions');
  const [historyFilter,setHistoryFilter]=useState('ALL');
  const [search,setSearch]=useState('');
  const [showAll,setShowAll]=useState(false);
  const active=sessions?.find(s=>s.status==='IN_PROGRESS' && Date.parse(s.deadline_at)>Date.now());
  const q=search.trim().toLowerCase();
  const filtered=(sessions??[]).filter(s=>{
    if(historyFilter==='CODING' && s.type!=='CODING') return false;
    if(historyFilter==='APTITUDE' && s.type!=='APTITUDE') return false;
    if(historyFilter==='PROCTORED' && !s.proctored) return false;
    if(historyFilter==='TERMINATED' && s.status!=='TERMINATED') return false;
    if(!q) return true;
    const text=`#${s.id} ${s.type} ${s.proctored?'proctored':'practice'} ${s.status}`.toLowerCase();
    return text.includes(q);
  });
  const visible=showAll?filtered:filtered.slice(0,8);
  return <Layout title="Practice dashboard">
    <div className="dr-hero"><div className="dr-hero-copy">
      <h2>{active?'Pick up where you left off.':'Ready for your next round?'}</h2>
      <p>{active?'Your current question and deadline are saved.':'Practise coding and aptitude, then see which topics deserve another attempt.'}</p>
      <Link className="dr-hero-action" to={active?'/session/'+active.id:'/session/new'}>{active?'Resume round':'Start a round'}<ArrowUpRight size={17}/></Link>
    </div><SignalArt/></div>
    {sessions && <PracticeMomentum sessions={sessions}/>}
    {sessions && <AssessmentOverview sessions={sessions}/>}
    <h2 className="dr-section-title">Practice tracks</h2><div className="dr-tracks">
    {[['coding','Coding','6 problems','90 min',Code2],['aptitude','Aptitude','20 questions','30 min',Shapes]].map(([slug,name,count,time,Icon])=>
      <Link className={'dr-track '+slug} key={slug} to={'/session/new?track='+slug}>
        <span className="dr-track-icon"><Icon size={26}/></span><div><h3>{name}</h3><small><ListChecks size={14}/>{count}<Timer size={14}/>{time}</small></div><ArrowRight size={20}/></Link>)}</div>
    {sessions && <PracticeTrends sessions={sessions}/>}
    <div className="dr-history"><div className="dash-history-head"><h2 className="dr-section-title">Session history</h2>
      {sessions?.length>0 && <label className="dash-search"><Search size={14}/><input type="search" aria-label="Search session history" placeholder="Search rounds…" value={search} onChange={e=>setSearch(e.target.value)}/></label>}
    </div>
    {sessions?.length>0 && <div className="dash-filters" role="group" aria-label="Filter session history">
      {FILTERS.map(([key,label])=><button type="button" key={key} aria-pressed={historyFilter===key} className={'dash-pill'+(historyFilter===key?' active':'')} onClick={()=>{setHistoryFilter(key);setShowAll(false);}}>{label}</button>)}
    </div>}
    <ErrorText>{error}</ErrorText>
    {!sessions && !error && <p role="status">Loading sessions…</p>}
    {sessions?.length===0 && <div className="dr-empty"><History/><div><strong>Your practice history starts here</strong><p>Completed rounds and their reports will appear here.</p></div></div>}
    {sessions?.length>0 && filtered.length===0 && <div className="dr-empty"><History/><div><strong>No rounds match this filter</strong><p>Try another filter or clear your search.</p><button type="button" className="an-back" onClick={()=>{setHistoryFilter('ALL');setSearch('');}}>Reset filters</button></div></div>}
    {visible.map(s=><Link key={s.id} className="dr-history-row" to={'/session/'+s.id+(s.status==='IN_PROGRESS'?'':'/report')}>
      {s.type==='CODING'?<Code2/>:<Shapes/>}<div><strong>{s.type==='CODING'?'Coding round':'Aptitude round'}{s.proctored && <span className="pc-badge"><ShieldCheck size={11}/> Proctored</span>}{s.status==='TERMINATED' && <span className="pc-badge danger">Terminated</span>}</strong><small>{new Date(s.started_at).toLocaleString()}</small></div>
      <small className="overview-history-score">{s.answered ? s.correct+' / '+s.answered+' correct' : 'No answers yet'}</small><span>{s.status==='IN_PROGRESS'?(Date.parse(s.deadline_at)>Date.now()?'Resume':'Finish round'):'View report'} <ArrowRight size={15}/></span></Link>)}
    {filtered.length>8 && <button type="button" className="dr-secondary" onClick={()=>setShowAll(v=>!v)}>{showAll?'Show fewer rounds':'Show all '+filtered.length+' rounds'}</button>}
    </div>
  </Layout>;
}
