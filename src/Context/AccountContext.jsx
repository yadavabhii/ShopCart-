import React,{createContext,useCallback,useContext,useEffect,useState} from 'react';
import {api} from '../api';
const AccountContext=createContext(null);
export function AccountProvider({children}){
  const [user,setUser]=useState(null);
  const [checking,setChecking]=useState(true);
  const [accountError,setAccountError]=useState('');
  const refresh=useCallback(async()=>{
    setChecking(true);
    try{const result=await api('/auth/me');setUser(result.user);setAccountError('');}
    catch(e){setUser(null);setAccountError('Account service unavailable. Please retry.');}
    finally{setChecking(false);}
  },[]);
  useEffect(()=>{refresh();},[refresh]);
  const authenticate=async(mode,details)=>{
    const result=await api('/auth/'+mode,{body:details});
    setUser(result.user);setAccountError('');return result.user;
  };
  const logout=async()=>{await api('/auth/logout',{body:{}});setUser(null);setAccountError('');};
  return <AccountContext.Provider value={{user,checking,accountError,refresh,authenticate,logout}}>{children}</AccountContext.Provider>;
}
export function useAccount(){return useContext(AccountContext);}
