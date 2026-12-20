export type AccountMode='sign-in'|'register'|'reset-password';
export type AccountRequest={step:'guest';allowStart:boolean}|{step:'begin';mode:AccountMode;email:string;password:string}|{step:'verify';code:string}|{step:'sign-out'}|{step:'cancel-verification'};
export type StorageIdentity=Readonly<{scope:string;key:string}>;
export type PendingVerification=Readonly<{mode:AccountMode;remainingMs:number;expiresAt:number;serverNow:number}>;
export type AccountResult={step:'signed-in'|'signed-out'|'guest'|'verify'|'registered'|'password-reset'|'verification-cancelled';verification?:PendingVerification;storageScope?:string;storageKey?:string;remainingMs?:number;expiresAt?:number;serverNow?:number;requestElapsedMs?:number;trialAvailable?:boolean};
const messages:Record<string,string>={
 'invalid-product-credentials':'Check your AdigunFreeDocEditor email and password.',
 'invalid-or-expired-email-code':'That email code is incorrect or expired.',
 'invalid-email-code':'Enter the 6–10 digit email code.',
 'email-code-request-required':'Request a new email code to continue.',
 'product-account-not-authorized':'Try signing in or resetting your AdigunFreeDocEditor password.',
 'wait-and-retry':'Too many requests. Retry later; no exact retry time was supplied.',
 'email-code-unavailable':'Email verification is unavailable. Try again later.',
};
export async function accountRequest(data:AccountRequest,signal?:AbortSignal,fetcher:typeof fetch=fetch):Promise<AccountResult>{
 if(data.step==='begin'&&(!['sign-in','register','reset-password'].includes(data.mode)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())||data.email.length>254||data.password.length<12||data.password.length>256))throw Error('Enter a valid email and a password of 12–256 characters.');
 if(data.step==='verify'&&!/^\d{6,10}$/.test(data.code))throw Error(messages['invalid-email-code']);
 const started=performance.now();
 let response:Response;try{response=await fetcher('/api/account',{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal})}catch(error){if(signal?.aborted)throw error;throw Error('Account service unavailable. Check your connection and try again.')}
 let result:unknown;try{result=await response.json()}catch{throw Error('Account service returned an invalid response. Try again.')}
 if(!response.ok){const code=result&&typeof result==='object'&&'error' in result?String(result.error):'';const raw=response.headers?.get?.('Retry-After');const seconds=raw&&/^\d+$/.test(raw)?Number(raw):undefined;throw Object.assign(Error(code==='wait-and-retry'&&Number.isSafeInteger(seconds)&&seconds!<=86400?`Too many requests. Retry in ${seconds} seconds.`:messages[code]??'Account service unavailable. Try again later.'),{code})}
 const r=result as AccountResult,allowed={guest:['guest','signed-in'],begin:['verify'],verify:['signed-in','registered','password-reset'],'sign-out':['signed-out'],'cancel-verification':['verification-cancelled']}[data.step];
 if(!r||!allowed.includes(r.step)||(r.step==='signed-in'&&(!Number.isFinite(r.remainingMs)||r.remainingMs!<=0||r.remainingMs!>24*60*60*1000)))throw Error('Account service returned an unexpected response. Try again.');
 if(r.step==='signed-in'&&(typeof r.storageScope!=='string'||typeof r.storageKey!=='string'||!/^[a-f0-9]{64}$/.test(r.storageScope??'')||!/^[a-f0-9]{64}$/.test(r.storageKey??'')||r.storageScope===r.storageKey))throw Error('Account service returned an invalid storage identity. Sign in again.');
 let verification:PendingVerification|undefined;if(r.verification!==undefined){const v=r.verification;if(!['guest','verify'].includes(r.step)||!v||!['sign-in','register','reset-password'].includes(v.mode)||!Number.isSafeInteger(v.remainingMs)||v.remainingMs<=0||v.remainingMs>600000||!Number.isSafeInteger(v.expiresAt)||!Number.isSafeInteger(v.serverNow)||v.expiresAt-v.serverNow!==v.remainingMs)throw Error('Account service returned an invalid verification status.');verification={mode:v.mode,remainingMs:v.remainingMs,expiresAt:v.expiresAt,serverNow:v.serverNow}}
 const lease=r.step==='signed-in'||r.step==='guest';
 if(lease&&r.remainingMs!==undefined&&(!Number.isFinite(r.remainingMs)||r.remainingMs<0||r.remainingMs>(r.step==='guest'?240000:24*60*60*1000)))throw Error('Account service returned an invalid lifetime.');
 if((r.expiresAt!==undefined||r.serverNow!==undefined)&&(!Number.isFinite(r.expiresAt)||!Number.isFinite(r.serverNow)))throw Error('Account service returned an invalid deadline.');
 return {step:r.step,...(verification?{verification,requestElapsedMs:Math.max(0,performance.now()-started)}:{}),...(r.step==='signed-in'?{storageScope:r.storageScope,storageKey:r.storageKey}:{}),...(lease?{remainingMs:r.remainingMs??0,expiresAt:r.expiresAt,serverNow:r.serverNow,requestElapsedMs:Math.max(0,performance.now()-started),...(typeof r.trialAvailable==='boolean'?{trialAvailable:r.trialAvailable}:{})}:{})};
}
