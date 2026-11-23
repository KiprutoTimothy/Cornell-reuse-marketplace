import React from "react";
import { GraduationCap, LockKeyhole, Mail } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LoginPage({ onLogin }) {
  const [mode,setMode]=useState('login'); const [email,setEmail]=useState(''); const [name,setName]=useState(''); const navigate=useNavigate();
  const submit=(e)=>{e.preventDefault(); onLogin({name:name||email.split('@')[0]||'Cornell Student',email}); navigate('/marketplace');};
  return <main className="auth-page"><section className="auth-art"><div><div className="eyebrow">Big Red Market</div><h1>Reuse more. Waste less.</h1><p>A campus-focused marketplace designed for easy pickup, simple selling, and local donation resources.</p></div></section><section className="auth-card"><div className="auth-logo"><span className="brand-mark big">BR</span><h2>{mode==='login'?'Welcome back':'Create your account'}</h2><p className="muted">Frontend demo authentication</p></div><div className="auth-tabs"><button className={mode==='login'?'active':''} onClick={()=>setMode('login')}>Log in</button><button className={mode==='signup'?'active':''} onClick={()=>setMode('signup')}>Sign up</button></div><form onSubmit={submit}>{mode==='signup'&&<label>Name<div className="input-with-icon"><GraduationCap size={17}/><input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></div></label>}<label>Email<div className="input-with-icon"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="netid@cornell.edu" required/></div></label><label>Password<div className="input-with-icon"><LockKeyhole size={17}/><input type="password" placeholder="••••••••" required/></div></label><button className="btn btn-primary full">{mode==='login'?'Log in':'Create account'}</button><button type="button" className="btn btn-ghost full">Continue with Cornell SSO (future)</button></form></section></main>;
}
