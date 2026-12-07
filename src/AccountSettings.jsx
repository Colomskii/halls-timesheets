import React, { useState } from 'react';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword, signOut } from 'firebase/auth';
import { auth } from './firebase';
import { KeyRound, ShieldCheck } from 'lucide-react';

export default function AccountSettings({profile,mandatory=false}) {
  const [oldPassword,setOldPassword]=useState('');
  const [newPassword,setNewPassword]=useState('');
  const [confirmPassword,setConfirmPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [done,setDone]=useState(false);
  async function submit(e) {
    e.preventDefault();setError('');setDone(false);
    if(newPassword.length<12) {setError('Choose a password of at least 12 characters.');return;}
    if(newPassword.length>128) {setError('Choose a password of no more than 128 characters.');return;}
    if(newPassword===oldPassword) {setError('Choose a password different from your current password.');return;}
    if(newPassword!==confirmPassword) {setError('The new passwords do not match.');return;}
    setBusy(true);
    try {
      const user=auth.currentUser;
      if(mandatory){
        const token=await user.getIdToken();
        const res=await fetch('/.netlify/functions/staff',{
          method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
          body:JSON.stringify({action:'changeTemporaryPassword',currentPassword:oldPassword,newPassword,apiKey:import.meta.env.VITE_FIREBASE_API_KEY})
        });
        if(!(res.headers.get('content-type')||'').includes('application/json')) throw new Error('Password service unavailable. Use the Netlify site or Netlify Dev.');
        const result=await res.json();
        if(!res.ok)throw new Error(result.error||'Could not change your password.');
        setOldPassword('');setNewPassword('');setConfirmPassword('');
        await signOut(auth);
        return;
      }
      await reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email,oldPassword));
      await updatePassword(user,newPassword);
      setOldPassword('');setNewPassword('');setConfirmPassword('');setDone(true);
    }catch(e) {setError(mandatory?(e.message||'Could not change your password.'):e.code==='auth/invalid-credential'?'Your current password is incorrect.':'Could not change the password. Please try again.');}
    finally {setBusy(false);}
  }
  if(mandatory)return <main className="loginWrap"><form className="loginCard mandatoryPasswordCard" onSubmit={submit}>
    <div className="brandIcon"><KeyRound/></div><h1>Change temporary password</h1>
    <p>Hello {profile.displayName}. You must choose a new password before accessing Hall's Timesheets. After changing it, sign in again with your new password.</p>
    <label>Temporary password<input required type="password" autoComplete="current-password" value={oldPassword} onChange={e=>setOldPassword(e.target.value)} disabled={busy}/></label>
    <label>New password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} disabled={busy}/></label>
    <label>Confirm new password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} disabled={busy}/></label>
    <small>Use at least 12 characters and a password different from your temporary one.</small>
    {error&&<p className="error" role="alert">{error}</p>}
    <button className="primary" type="submit" disabled={busy}>{busy?'Updating…':'Update password'}</button>
    <button className="secondary" type="button" disabled={busy} onClick={()=>signOut(auth)}>Sign out</button>
  </form></main>;
  return <section className="accountSettings"><div className="pageHead"><div><h1>Account settings</h1><p>Manage your login securely.</p></div></div><div className="accountCard"><div className="accountHeader"><ShieldCheck size={22}/><div><b>{profile.displayName}</b><small>Username: {profile.username||'not set'}</small></div></div><h2><KeyRound size={19}/> Change password</h2><p>Choose a new password that you haven't used elsewhere.</p>{error&&<div className="alert error">{error}</div>}{done&&<div className="notice">Your password was updated successfully.</div>}<form onSubmit={submit}><label>Current password<input required type="password" autoComplete="current-password" value={oldPassword} onChange={e=>setOldPassword(e.target.value)}/></label><label>New password<input required type="password" minLength={12} autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label><label>Confirm new password<input required type="password" minLength={12} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></label><button type="submit" className="btn" disabled={busy}>{busy?'Updating…':'Update password'}</button></form></div></section>;
}
