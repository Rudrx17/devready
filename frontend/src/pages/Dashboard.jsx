import { Link } from 'react-router-dom';
import { Layout,Card,ErrorText,button,useData } from '../components/RoundLayout';
export function Dashboard() {
  const {data,error}=useData('/sessions');
  return <Layout title="Your assessments"><Link to="/session/new" className={button}>Start a round</Link> <Link to="/profile" className="ml-3 text-indigo-300">Topic progress</Link>
    <Card><h2 className="text-xl font-bold">Session history</h2><ErrorText>{error}</ErrorText>
    {data?.length===0 && <p>Your first round will appear here.</p>}
    {data?.map(s=><Link key={s.id} className="flex justify-between border-t border-slate-800 py-3" to={'/session/'+s.id+(s.status==='IN_PROGRESS'?'':'/report')}>
      <span>{s.type} · {new Date(s.started_at).toLocaleString()}</span><span>{s.status==='IN_PROGRESS'?'Resume':'View report'}</span></Link>)}</Card></Layout>;
}
