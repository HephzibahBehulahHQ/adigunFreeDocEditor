export type AccountMode='sign-in'|'register'|'reset-password';
export type AccountRequest={step:'guest';allowStart:false}|{step:'begin';mode:AccountMode;email:string;password:string}|{step:'verify';code:string}|{step:'sign-out'};
export type AccountResult={step:'signed-in'|'signed-out'|'guest'|'verify'|'registered'|'password-reset';remainingMs?:number};
const messages:Record<string,string>={
 'invalid-product-credentials':'Check your AdigunFreeDocEditor email and password.',
 'invalid-or-expired-email-code':'That email code is incorrect or expired.',
 'invalid-email-code':'Enter the 6–10 digit email code.',
 'email-code-request-required':'Request a new email code to continue.',
 'product-account-not-authorized':'Try signing in or resetting your AdigunFreeDocEditor password.',
 'wait-and-retry':'Too many requests. Wait a minute and try again.',
 'email-code-unavailable':'Email verification is unavailable. Try again later.',
};
export async function accountRequest(data:AccountRequest,signal?:AbortSignal,fetcher:typeof fetch=fetch):Promise<AccountResult>{
 if(data.step==='begin'&&(!['sign-in','register','reset-password'].includes(data.mode)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())||data.email.length>254||data.password.length<12||data.password.length>256))throw Error('Enter a valid email and a password of 12–256 characters.');
 if(data.step==='verify'&&!/^\d{6,10}$/.test(data.code))throw Error(messages['invalid-email-code']);
 let response:Response;try{response=await fetcher('/api/account',{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal})}catch(error){if(signal?.aborted)throw error;throw Error('Account service unavailable. Check your connection and try again.')}
 let result:unknown;try{result=await response.json()}catch{throw Error('Account service returned an invalid response. Try again.')}
 if(!response.ok){const code=result&&typeof result==='object'&&'error' in result?String(result.error):'';throw Error(messages[code]??'Account service unavailable. Try again later.')}
 const r=result as AccountResult,allowed={guest:['guest','signed-in'],begin:['verify'],verify:['signed-in','registered','password-reset'],'sign-out':['signed-out']}[data.step];
 if(!r||!allowed.includes(r.step)||(r.step==='signed-in'&&(!Number.isFinite(r.remainingMs)||r.remainingMs!<=0||r.remainingMs!>24*60*60*1000)))throw Error('Account service returned an unexpected response. Try again.');
 return {step:r.step,...(r.step==='signed-in'?{remainingMs:r.remainingMs}:{})};
}
