import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';
const AuthContext=createContext(null);
export function AuthProvider({children}) {
  const [user,setUser]=useState(null);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let active=true;
    async function load() {
      try {
        if(localStorage.getItem('devready_token')) {
          const {data}=await api.get('/me');
          if(active) setUser(data);
        }
      } catch { if(active) setUser(null); }
      finally { if(active) setLoading(false); }
    }
    load();
    return ()=>{active=false;};
  },[]);
  async function authenticate(path,body) {
    const {data}=await api.post(path,body);
    localStorage.setItem('devready_token',data.token);
    const me=await api.get('/me');
    setUser(me.data);
    return me.data;
  }
  function logout() {
    localStorage.removeItem('devready_token');
    localStorage.removeItem('devready_user');
    setUser(null);
  }
  return <AuthContext.Provider value={{user,loading,isAuthenticated:!!user,logout,
    login:(email,password)=>authenticate('/auth/login',{email,password}),
    register:body=>authenticate('/auth/register',body)}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
