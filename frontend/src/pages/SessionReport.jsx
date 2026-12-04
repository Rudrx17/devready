import { useParams,Link } from 'react-router-dom';
import { Layout,Card,ErrorText,useData,button } from '../components/RoundLayout';
export function SessionReport() {
  const {id}=useParams(),{data:r,error}=useData('/sessions/'+id+'/report');
  return <Layout title="Session report"><ErrorText>{error}</ErrorText>{r && <>
    <div className="dr-report-lead"><Card><h2 className="text-xl font-bold">Next steps</h2><p>{r.next_steps}</p>
    {r.weak_topics.length>0 && <p>Needs practice · {r.weak_topics.join(', ')}</p>}
    {r.strong_topics.length>0 && <p>Strong topics · {r.strong_topics.join(', ')}</p>}</Card></div>
    <Card><h2 className="text-xl font-bold">Topic results</h2>{r.topics.map(t=><div className="dr-result" key={t.id}><span>{t.name}</span><strong>{t.solved} / {t.attempts} correct</strong><progress className="dr-progress" value={t.solved} max={t.attempts}/></div>)}
    {r.behaviours.map(s=><p key={s}>{s}</p>)}</Card>
    <Card><details><summary>Score history ({r.events.length})</summary>{r.events.map((e,i)=><p className="my-2" key={i}>{e.name} · {e.note}</p>)}</details>
    <details><summary>Integrity summary</summary><p>Monitoring is a deterrent, not proof.</p>{!r.integrity.length && <p>No events recorded.</p>}{r.integrity.map(e=><p key={e.type+e.severity}>{e.type} · {e.severity} · {e.count}</p>)}</details></Card>
    <Link to="/dashboard" className={button}>Back to dashboard</Link></>}</Layout>;
}
