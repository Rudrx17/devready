import { ResumeSkills } from '../components/ResumeSkills';
import { useState } from 'react';
import api from '../api/client';
import { Layout,Card,useData,ErrorText,field,button,message } from '../components/RoundLayout';
export function Profile() {
  const [revision,refresh]=useState(0),[error,setError]=useState(''),[busy,setBusy]=useState(false),[handle,setHandle]=useState(''),[level,setLevel]=useState('Beginner'),[provider,setProvider]=useState('codeforces');
  const accounts=useData('/profiles/summary?v='+revision), abilities=useData('/abilities');
  async function change(fn) {
    setBusy(true);setError('');
    try {await fn();refresh(v=>v+1);} catch(e){setError(message(e));} finally{setBusy(false);}
  }
  return <Layout title="Profile and topic progress"><ErrorText>{error||accounts.error||abilities.error}</ErrorText>
  <Card><h2 className="text-xl font-bold">Experience level</h2><select className={field} value={level} onChange={e=>setLevel(e.target.value)}>{['Beginner','Intermediate','Advanced'].map(s=><option key={s}>{s}</option>)}</select>
  <button disabled={busy} className={button} onClick={()=>change(()=>api.post('/profiles/self-report',{handle:level}))}>Save level</button></Card>
  <Card><h2 className="text-xl font-bold">Optional profiles</h2>
  <button disabled={busy} className={button} onClick={()=>change(async()=>{const r=await api.post('/profiles/github/connect');window.location.assign(r.data.url);})}>Connect GitHub</button>
  <label className="block">Provider<select className={field} value={provider} onChange={e=>setProvider(e.target.value)}><option value="codeforces">Codeforces</option><option value="leetcode">LeetCode (when enabled)</option></select></label><label className="block">Public handle<input className={field} value={handle} onChange={e=>setHandle(e.target.value)}/></label>
  <button disabled={busy||!handle} className={button} onClick={()=>change(()=>api.post('/profiles/'+provider,{handle}))}>Sync profile</button>
  {accounts.data?.map(a=><p key={a.provider}>{a.provider} · {a.handle} {a.solved && ' · Solved '+a.solved} {a.rating && ' · Rating '+a.rating} {a.repos && ' · Public repositories '+a.repos} {a.languages && Object.keys(JSON.parse(a.languages)).join(', ')} {a.recent_events && ' · Recent events '+a.recent_events}
  <button className="ml-3 text-indigo-300" disabled={busy} onClick={()=>change(()=>api.delete('/profiles/'+a.provider))}>Disconnect</button></p>)}</Card>
  <ResumeSkills/><Card><h2 className="text-xl font-bold">Topic progress</h2>{abilities.data?.length===0 && <p>Complete a round to see your estimates.</p>}
  {abilities.data?.map(a=><p key={a.name}>{a.name} · Level {a.shown.toFixed(2)} / 3 · {a.attempts} answers</p>)}</Card></Layout>;
}
