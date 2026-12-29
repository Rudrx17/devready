import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import api from '../api/client';
import { ResumeSkills } from '../components/ResumeSkills';
import { AccountSettings } from '../components/AccountSettings';
import { Layout, Card, useData, ErrorText, field, button, message } from '../components/RoundLayout';
import './profile.css';

const providers = { GITHUB:'GitHub', CODEFORCES:'Codeforces', LEETCODE:'LeetCode' };

function TopicProgress({ abilities }) {
  const [sort, setSort] = useState('lowest');
  const rows = [...(abilities.data ?? [])].sort((a,b) =>
    (sort === 'lowest' ? a.shown-b.shown : b.shown-a.shown) || a.name.localeCompare(b.name));
  return <section className="pf-progress">
    <header><div><h2>Topic progress</h2><p>Estimated level on a three-point scale, with the number of answers behind each estimate.</p></div>
      {rows.length > 1 && <label>Sort topics<select value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="lowest">Lowest level first</option><option value="highest">Highest level first</option>
      </select></label>}
    </header>
    <ErrorText>{abilities.error}</ErrorText>
    {!abilities.data && !abilities.error && <p role="status">Loading topic estimates…</p>}
    {abilities.data && !rows.length && <div className="pf-empty"><p>Finish a round with a submitted answer to see your first estimate.</p>
      <Link className="an-back" to="/session/new">Choose a round <ArrowUpRight size={16}/></Link></div>}
    {rows.map(a=><div className="pf-topic" key={a.name}>
      <div><strong>{a.name}</strong><small>{a.attempts} {a.attempts===1?'answer':'answers'}</small></div>
      <meter min="0" max="3" value={a.shown} aria-label={a.name+' estimated level'}/>
      <span><b>{a.shown.toFixed(2)}</b> / 3</span>
    </div>)}
  </section>;
}

export function Profile() {
  const [revision,refresh]=useState(0), [busy,setBusy]=useState(false);
  const [error,setError]=useState(''), [notice,setNotice]=useState('');
  const [handle,setHandle]=useState(''), [level,setLevel]=useState(null), [provider,setProvider]=useState('codeforces');
  const accounts=useData('/profiles/summary?v='+revision);
  const abilities=useData('/abilities?v='+revision);
  const savedLevel=accounts.data?.find(a=>a.provider==='SELF')?.handle;
  const selectedLevel=level ?? savedLevel ?? 'Beginner';
  const external=accounts.data?.filter(a=>a.provider!=='SELF');
  async function change(fn, success) {
    setBusy(true);setError('');setNotice('');
    try { await fn();refresh(v=>v+1);setNotice(success); }
    catch(e){setError(message(e));} finally {setBusy(false);}
  }
  return <Layout title="Profile and topic progress">
    <TopicProgress abilities={abilities}/>
    <ErrorText>{error||accounts.error}</ErrorText>
    {notice && <p className="pf-notice" role="status">{notice}</p>}
    <div className="pf-settings"><div className="pf-stack">
      <Card><h2>Experience level</h2>
        <label className="block">Self-reported level<select className={field} disabled={busy||!accounts.data} value={selectedLevel} onChange={e=>setLevel(e.target.value)}>
          {['Beginner','Intermediate','Advanced'].map(s=><option key={s}>{s}</option>)}</select></label>
        <div className="pf-buttons"><button disabled={busy||!accounts.data} className={button} onClick={()=>change(()=>api.post('/profiles/self-report',{handle:selectedLevel}),'Experience level saved.')}>Save level</button>
          {savedLevel && <button disabled={busy} className="dr-secondary" onClick={()=>change(async()=>{await api.delete('/profiles/SELF');setLevel(null);},'Saved level removed.')}>Remove saved level</button>}</div>
      </Card>
      <ResumeSkills/>
      <AccountSettings/>
    </div><Card><h2>Connected profiles</h2>
      {external?.map(a=><div className="pf-account" key={a.provider}>
        <strong>{providers[a.provider]??a.provider}</strong><span>{a.handle}</span>
        <p>{[[a.solved,'solved'],[a.rating,'rating'],[a.repos,'public repositories'],[a.recent_events,'recent events']]
          .filter(([v])=>v!=null).map(([v,label])=>v+' '+label).join(' · ')}</p>
        {a.languages && <small>{Object.keys(JSON.parse(a.languages)).join(', ')}</small>}
        <button disabled={busy} className="an-back" onClick={()=>change(()=>api.delete('/profiles/'+a.provider),'Profile disconnected.')}>Disconnect {providers[a.provider]??a.provider}</button>
      </div>)}
      {!accounts.data && !accounts.error && <p role="status">Loading profiles…</p>}
      {external?.length===0 && <p>No external profiles connected.</p>}
      <button disabled={busy} className="dr-secondary" onClick={()=>change(async()=>{const r=await api.post('/profiles/github/connect');window.location.assign(r.data.url);},'Opening GitHub…')}>Connect GitHub</button>
      <label className="block">Provider<select className={field} value={provider} onChange={e=>setProvider(e.target.value)}>
        <option value="codeforces">Codeforces</option><option value="leetcode">LeetCode (when enabled)</option></select></label>
      <label className="block">Public handle<input className={field} value={handle} onChange={e=>setHandle(e.target.value)}/></label>
      <button disabled={busy||!handle.trim()} className={button} onClick={()=>change(()=>api.post('/profiles/'+provider,{handle:handle.trim()}),'Profile synced.')}>Sync profile</button>
    </Card></div>
  </Layout>;
}
