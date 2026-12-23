import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowUpRight } from 'lucide-react';
import './analysis.css';

export function PracticeTrends({sessions}) {
  const eligible=sessions.filter(s=>s.status!=='IN_PROGRESS' && s.status!=='TERMINATED' && s.answered>0);
  const [track,setTrack]=useState(null);
  const type=track??eligible[0]?.type??'APTITUDE';
  const rounds=eligible.filter(s=>s.type===type).slice(0,6).reverse();
  const total=rounds.reduce((n,s)=>n+s.answered,0);
  const correct=rounds.reduce((n,s)=>n+s.correct,0);
  return <section className="an-panel an-trends"><header><h2>Practice trends</h2><div className="an-tabs" aria-label="Track filter">
    {['APTITUDE','CODING'].map(t=><button type="button" aria-pressed={type===t} key={t} onClick={()=>setTrack(t)}>{t==='CODING'?'Coding':'Aptitude'}</button>)}</div></header>
    {!total ? <div className="an-trend-empty"><Activity/><p>Finish a {type.toLowerCase()} round with at least one answer to see your accuracy here.</p></div>:
    <div className="an-trend-body"><div><small>Accuracy across recent rounds</small><strong>{Math.round(correct/total*100)}%</strong><p>{correct} of {total} answers correct across {rounds.length} {rounds.length===1?'round':'rounds'}.</p></div>
    <div className="an-bars">{rounds.map(s=>{
      const pct=Math.round(s.correct/s.answered*100);
      return <Link key={s.id} to={'/session/'+s.id+'/report'} aria-label={'Open round '+s.id+', '+pct+' percent correct'}><b>{pct}%</b><span className="an-bar-track"><i style={{height:pct+'%'}}/></span><small>#{s.id}</small></Link>;
    })}</div></div>}
    {total>0 && <Link className="an-back" to={'/session/'+rounds.at(-1).id+'/report'}>Open latest {type.toLowerCase()} report <ArrowUpRight size={16}/></Link>}
  </section>;
}
