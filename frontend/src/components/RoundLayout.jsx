import { useEffect, useState } from 'react';
import api from '../api/client';

export const button = 'inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50';
export const field = 'block w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white';
export function message(e) { return e.response?.data?.message || e.message || 'Request failed. Please retry.'; }
export function Layout({title, children}) {
  return <section className="mx-auto max-w-4xl space-y-6 px-5 py-10"><h1 className="text-3xl font-bold tracking-tight">{title}</h1>{children}</section>;
}
export function Card({children}) { return <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">{children}</div>; }
export function ErrorText({children}) { return children && <p role="alert" className="text-rose-300">{children}</p>; }
export function useData(path) {
  const [state,set] = useState({data:null,error:''});
  useEffect(() => {
    let active=true;
    set({data:null,error:''});
    api.get(path).then(r=>active && set({data:r.data,error:''})).catch(e=>active && set({data:null,error:message(e)}));
    return ()=>{ active=false; };
  },[path]);
  return state;
}
