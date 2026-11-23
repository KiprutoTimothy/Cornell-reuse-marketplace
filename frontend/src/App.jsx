import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import MarketplacePage from './pages/MarketplacePage';
import SearchPage from './pages/SearchPage';
import CreateListingPage from './pages/CreateListingPage';
import MyListingsPage from './pages/MyListingsPage';
import LoginPage from './pages/LoginPage';
import ListingDetailPage from './pages/ListingDetailPage';
import DonationPage from './pages/DonationPage';
import { getListings, getMessages, getUser, saveListings, saveMessages, saveUser } from './services/storage';

export default function App() {
  const [listings,setListings]=useState(()=>getListings());
  const [user,setUser]=useState(()=>getUser());
  const [messages,setMessages]=useState(()=>getMessages());
  useEffect(()=>saveListings(listings),[listings]); useEffect(()=>saveMessages(messages),[messages]);
  const createListing=(form)=>setListings(ls=>[{...form,id:`local-${Date.now()}`,seller:user?.name||'You',sellerYear:'Cornell Student',description:form.description||'No description provided.',views:0,messages:0,owner:true,status:'Active',createdAt:new Date().toISOString().slice(0,10)},...ls]);
  const deleteListing=(id)=>setListings(ls=>ls.filter(l=>l.id!==id));
  const toggleStatus=(id)=>setListings(ls=>ls.map(l=>l.id===id?{...l,status:l.status==='Active'?'Sold':'Active'}:l));
  const login=(u)=>{setUser(u);saveUser(u)}; const logout=()=>{setUser(null);saveUser(null)};
  const sendMessage=(id,msg)=>setMessages(m=>({...m,[id]:[...(m[id]||[{from:'seller',text:'Hi! Feel free to ask about the item or pickup timing.',time:'Today'}]),msg]}));
  return <div className="app"><Navbar user={user} onLogout={logout}/><Routes>
    <Route path="/" element={<HomePage listings={listings}/>}/><Route path="/marketplace" element={<MarketplacePage listings={listings}/>}/><Route path="/search" element={<SearchPage listings={listings}/>}/><Route path="/create" element={<CreateListingPage onCreate={createListing}/>}/><Route path="/my-listings" element={<MyListingsPage listings={listings} onDelete={deleteListing} onToggleStatus={toggleStatus}/>}/><Route path="/login" element={<LoginPage onLogin={login}/>}/><Route path="/listing/:id" element={<ListingDetailPage listings={listings} messages={messages} onSendMessage={sendMessage}/>}/><Route path="/donation" element={<DonationPage/>}/><Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes><footer className="footer"><div className="page-shell"><strong>Big Red Market</strong><span>Frontend prototype · React + Vite · ready for Express/Supabase integration</span></div></footer></div>;
}
