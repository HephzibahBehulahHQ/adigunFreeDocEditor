import {useAccountText} from './account-copy';
import {useEffect,useRef,useState} from 'react';
import type {AccountController} from './AccountDialog';
import {privateCloudRequest} from './private-cloud';
export function AccountProfile({account}:{account:AccountController}){
 const t=useAccountText();
 const [name,setName]=useState(''),[avatar,setAvatar]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[available,setAvailable]=useState(false);const abort=useRef(new AbortController()),epoch=useRef(account.getPrivacyEpoch()),scope=useRef(account.getStorageIdentity()?.scope);
 const current=()=>!abort.current.signal.aborted&&account.getPrivacyEpoch()===epoch.current&&account.getStorageIdentity()?.scope===scope.current;
 useEffect(()=>{void privateCloudRequest({action:'profile-read'},abort.current.signal,current).then(r=>{if(current()){setName(r.profile?.displayName??'');setAvatar(r.profile?.avatar??'');setAvailable(true)}}).catch(e=>{if(current())setMessage(e.message)});return()=>abort.current.abort()},[]);
 async function save(){if(busy||!available||!current())return;setBusy(true);try{const r=await privateCloudRequest({action:'profile-save',profile:{displayName:name,avatar}},abort.current.signal,current);if(current()){setName(r.profile?.displayName??'');setAvatar(r.profile?.avatar??'');setMessage('Profile saved to your private account.')}}catch(e){if(current())setMessage(e instanceof Error?e.message:'Profile unavailable.')}finally{if(current())setBusy(false)}}
 function image(file?:File){if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>100000){setMessage('Choose PNG, JPEG or WebP under 100 kB.');return}const reader=new FileReader();reader.onload=()=>{if(current())setAvatar(String(reader.result))};reader.readAsDataURL(file)}
 return <section className="account-profile"><h3>{t('Profile')}</h3>{avatar&&<img src={avatar} alt="Your account avatar" width={60} height={60}/>}<label>{t('Display name')}<input value={name} maxLength={100} disabled={busy||!available} onChange={e=>setName(e.target.value)}/></label><label>{t('Profile image')}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy||!available} onChange={e=>image(e.target.files?.[0])}/></label>{avatar&&<button disabled={busy} onClick={()=>setAvatar('')}>{t('Remove image')}</button>}<button disabled={busy||!available||!name.trim()} onClick={()=>void save()}>{t('Save profile')}</button><p role="status">{message}</p></section>;
}
