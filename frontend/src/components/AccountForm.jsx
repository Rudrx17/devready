import { useState } from 'react';
import { Link,useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layout,Card,ErrorText,button,field,message } from './RoundLayout';
export function AccountForm({create=false}) {
  const auth=useAuth(), navigate=useNavigate();
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e) {
    e.preventDefault();
    const v=Object.fromEntries(new FormData(e.currentTarget));
    if (create) v.yearOfStudy=v.yearOfStudy ? Number(v.yearOfStudy) : null;
    setBusy(true); setError('');
    try { if(create) await auth.register(v); else await auth.login(v.email,v.password); navigate('/dashboard'); }
    catch(e) {setError(message(e));} finally {setBusy(false);}
  }
  return <Layout title={create?'Create your DevReady account':'Sign in to DevReady'}><Card><form onSubmit={submit} className="max-w-md space-y-4">
    {create && <label className="block">Full name<input required name="fullName" maxLength={150} autoComplete="name" className={field}/></label>}
    {create && <label className="block">Year of study (optional)<select name="yearOfStudy" className={field}><option value="">Prefer not to say</option>{[1,2,3,4].map(y=><option key={y}>{y}</option>)}</select></label>}
    <label className="block">Email<input type="email" required name="email" autoComplete="email" className={field}/></label>
    <label className="block">Password<input type="password" name="password" required minLength={create?8:1} maxLength={72} autoComplete={create?'new-password':'current-password'} className={field}/></label>
    <ErrorText>{error}</ErrorText><button className={button} disabled={busy}>{create?'Register':'Sign in'}</button>
  </form><Link className="text-indigo-300" to={create?'/login':'/register'}>{create?'Already registered? Sign in':'Create an account'}</Link></Card></Layout>;
}
