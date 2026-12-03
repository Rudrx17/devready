import { useEffect,useState } from 'react';
import api from '../api/client';
import { Card,field,button,ErrorText,message } from './RoundLayout';
export function ResumeSkills() {
  const [skills,setSkills]=useState(''),[file,setFile]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  useEffect(()=>{let active=true;api.get('/profiles/skills').then(r=>{if(active)setSkills(r.data.join(', '));}).catch(e=>{if(active)setError(message(e));});return ()=>{active=false;};},[]);
  async function update(parse) {
    setBusy(true);setNotice('');setError('');
    try {
      if(parse) {
        const form=new FormData();form.append('file',file);
        const {data}=await api.post('/profiles/resume',form,{headers:{'Content-Type':'multipart/form-data'}});
        setSkills(data.join(', '));setNotice('Review the suggested skills and save the ones you want.');
      } else {
        await api.put('/profiles/skills',skills.split(',').map(s=>s.trim()).filter(Boolean));setNotice('Skills saved.');
      }
    } catch(e){setError(message(e));} finally {setBusy(false);}
  }
  return <Card><h2 className="text-xl font-bold">Résumé skills</h2><p>Enter skills manually or send a PDF to Gemini for suggestions. DevReady saves only the skills you confirm.</p>
  <input type="file" aria-label="Résumé PDF" accept="application/pdf" onChange={e=>setFile(e.target.files[0])}/>
  <button disabled={busy||!file} className={button} onClick={()=>update(true)}>Send PDF to Gemini</button>
  <label className="block">Skills, separated by commas<input value={skills} onChange={e=>setSkills(e.target.value)} className={field}/></label>
  <button disabled={busy} className={button} onClick={()=>update(false)}>Save confirmed skills</button>
  <ErrorText>{error}</ErrorText><p role="status">{notice}</p></Card>;
}
