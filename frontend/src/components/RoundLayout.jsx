import { useEffect, useState } from 'react';
import api from '../api/client';

export const button = 'dr-button';
export const field = 'dr-field';
export function message(e) { return e.response?.data?.message || e.message || 'Request failed. Please retry.'; }
export function Layout({title, children}) {
  return <section className="dr-layout"><h1 className="dr-title">{title}</h1>{children}</section>;
}
export function Card({children}) { return <div className="dr-card space-y-4">{children}</div>; }
export function ErrorText({children}) { return children && <p role="alert" className="dr-error">{children}</p>; }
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
