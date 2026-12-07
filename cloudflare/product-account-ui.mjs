async function accountRequest(data) {
  const started=performance.now(),controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
  try {
    const response=await fetch('/api/account',{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal});
    const result=await response.json();if(!response.ok)throw Error(typeof result?.error==='string'?result.error:'account-unavailable');
    const allowed={guest:['guest','signed-in'],begin:['verify'],verify:['signed-in','registered','password-reset'],'sign-out':['signed-out']}[data.step];
    if(!result||!allowed?.includes(result.step))throw Error('invalid-account-response');
    if(result.step!=='guest'&&result.step!=='signed-in')return {step:result.step};
    const max=result.step==='guest'?240000:28800000;
    if(!Number.isFinite(result.remainingMs)||result.remainingMs<0||result.remainingMs>max)throw Error('invalid-account-response');
    let life=0;
    if(result.remainingMs>0){const authoritative=result.expiresAt-result.serverNow;if(!Number.isFinite(result.expiresAt)||!Number.isFinite(result.serverNow)||!Number.isFinite(authoritative))throw Error('invalid-account-response');life=Math.max(0,Math.min(result.remainingMs,authoritative)-(performance.now()-started));}
    if(result.step==='signed-in'&&life<=0)throw Error('expired-response');
    return {step:result.step,remainingMs:life,...(typeof result.trialAvailable==='boolean'?{trialAvailable:result.trialAvailable}:{})};
  } finally {clearTimeout(timeout)}
}

const errors = {
  "invalid-product-credentials": "Check your FreeDocEditor email and password.",
  "invalid-or-expired-email-code": "That code is incorrect or expired.",
  "email-code-request-required": "Request a new email code to continue.",
  "product-account-not-authorized": "Try signing in or resetting your FreeDocEditor password.",
  "wait-and-retry": "Too many requests. Wait a minute and try again.",
  "expired-response": "Your session expired before verification completed. Sign in again.",
};

export function mountProductAccount() {
  const workspace = document.querySelector("main");
  const accountButton = document.createElement("button");
  accountButton.type = "button";
  accountButton.className = "powerlab-account-launch";
  accountButton.innerHTML = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg><span data-account-label>Sign in</span><span class="product-account-indicator" aria-hidden="true"></span>`;
  accountButton.setAttribute("aria-haspopup", "dialog");
  document.body.append(accountButton);

  const dialog = document.createElement("dialog");
  dialog.className = "product-account";
  dialog.setAttribute("aria-labelledby", "product-account-title");
  dialog.innerHTML = `
    <h2 id="product-account-title">AdigunFreeDocEditor account</h2>
    <p>Use your own FreeDocEditor account, or try the tools for four minutes.</p>
    <form>
      <div data-credentials>
        <label>Action <select name="mode">
          <option value="sign-in">Sign in</option>
          <option value="register">Create account</option>
          <option value="reset-password">Reset password</option>
        </select></label>
        <label>Email <input name="email" type="email" autocomplete="email" required></label>
        <label data-password-label>Password <input name="password" type="password"
          autocomplete="current-password" minlength="12" maxlength="256" required></label>
      </div>
      <label data-code hidden>Email code <input name="code" inputmode="numeric"
        autocomplete="one-time-code" pattern="[0-9]{6,10}" disabled required></label>
      <button type="submit">Send email code</button>
      <button type="button" data-restart hidden>Start again</button>
    </form>
    <p role="status"></p>
    <div class="product-account-actions">
      <button type="button" data-guest>Start four-minute trial</button>
      <button type="button" data-close hidden>Back to tools</button>
      <a href="./" data-overview hidden>← Back to Overview</a>
      <button type="button" data-signout hidden>Sign out</button>
    </div>`;
  document.body.append(dialog);

  const find = (selector) => dialog.querySelector(selector);
  const form = find("form");
  const { email, password, code, mode } = form.elements;
  const submit = find('[type="submit"]');
  const message = find('[role="status"]');
  const guest = find("[data-guest]");
  const close = find("[data-close]");
  const overviewLink = find("[data-overview]");
  const signout = find("[data-signout]");
  const restart = find("[data-restart]");
  let timer,clockTimer,activeDeadline=0,accessGeneration=0,restoring=false,authBusy=false,refreshQueued=false;
  const originalInert=new Map();
  function gateWorkspace(locked){
    if(!document?.body)return;
    for(const node of originalInert.keys())if(!node.isConnected)originalInert.delete(node);
    const roots=[...document.body.children].flatMap(node=>node.matches('.sheets-header')?[...node.children]:[node]);
    for(const node of roots){if(!(node instanceof HTMLElement)||node===overview||node===accountButton||node===dialog||node.matches('script,style,link,footer.hb-company-footer,.fd-bot-launcher,.fd-bot-panel'))continue;if(!originalInert.has(node))originalInert.set(node,node.inert===true);const value=locked||originalInert.get(node);if(node.inert!==value)node.inert=value;}
    workspace.inert=locked;
  }
  const observeRoots=new MutationObserver(()=>gateWorkspace(workspace.inert));observeRoots.observe(document.body,{childList:true,subtree:true});
  let trialAvailable = true;
  let signedIn = false;
  function updateAccountIndicator() {
    const online = signedIn && navigator.onLine;
    const state = signedIn ? (online ? "Online" : "Offline") : "Signed out";
    accountButton.dataset.online = String(online);
    accountButton.querySelector("[data-account-label]").textContent = signedIn ? "Account" : "Sign in";
    accountButton.setAttribute("aria-label", signedIn ? `Account · ${state}` : "Sign in");
    const seconds=Math.max(0,Math.ceil((activeDeadline-performance.now())/1000));
    accountButton.title = !signedIn&&seconds>0?`Guest trial · ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")} · Sign in`:`Account · ${state}`;
    if(!signedIn&&seconds>0)accountButton.setAttribute("aria-label",accountButton.title);
  }
  updateAccountIndicator();
  window.addEventListener("online", updateAccountIndicator);
  window.addEventListener("offline", updateAccountIndicator);
  let verifying = false;

  function setVerification(active) {
    verifying = active;
    find("[data-credentials]").hidden = active;
    find("[data-code]").hidden = !active;
    email.disabled = active;
    password.disabled = active;
    mode.disabled = active;
    code.disabled = !active;
    password.value = "";
    code.value = "";
    restart.hidden = !active;
    submit.textContent = active ? "Verify email code" : "Send email code";
    if (active) code.focus();
  }

  const overview = document.getElementById("product-overview");
  if (overview) overviewLink.href = "#overview";

  function showAccount() {
    const publicOverview = isPublicOverview();
    form.hidden = signedIn;
    signout.hidden = !signedIn;
    guest.hidden = publicOverview || !trialAvailable || !workspace.inert;
    close.hidden = workspace.inert && !publicOverview;
    close.textContent = publicOverview ? "Back to overview" : "Back to tools";
    overviewLink.hidden = !workspace.inert || publicOverview;
    if (!dialog.open) dialog.showModal();
  }

  function isPublicOverview() {
    return Boolean(overview && !overview.hidden && !["#studio","#workspace","#convert","#studio/docs","#studio/convert","#studio/merge","#studio/compress","#studio/unzip","#studio/translate"].includes(location.hash));
  }

  function showRequiredAccount() {
    if (!isPublicOverview()) showAccount();
  }
  function flushRefresh(){if(!refreshQueued||restoring||authBusy)return;refreshQueued=false;queueMicrotask(()=>void restoreAccess());}
  async function restoreAccess(invalidate=false){
    if(invalidate)accessGeneration++;
    if(restoring||authBusy){refreshQueued=true;return;}
    restoring=true;const token=++accessGeneration,allowStart=!isPublicOverview();
    try{const result=await accountRequest({step:'guest',allowStart});if(allowStart!==!isPublicOverview())refreshQueued=true;else if(token===accessGeneration)updateAccess(result,{keepDialogOpen:dialog.open});}
    catch{if(token===accessGeneration&&activeDeadline<=performance.now()){gateWorkspace(true);message.textContent='Reconnect to verify access. Your work is preserved.';showRequiredAccount();}}
    finally{restoring=false;flushRefresh();}
  }
  window.addEventListener('hashchange',()=>{if(isPublicOverview()){if(dialog.open&&workspace.inert)dialog.close();}void restoreAccess(true);});
  window.addEventListener('focus',()=>{if(!dialog.open)void restoreAccess()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void restoreAccess()});
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('adigunfreedoceditor-account'):null;
  channel?.addEventListener('message',event=>{if(event.data==='signed-out')updateAccess({step:'signed-out',remainingMs:0,trialAvailable:false});void restoreAccess(true);});
  function announce(change='changed'){channel?.postMessage(change);}

  function updateAccess(result,{keepDialogOpen=false}={}){
    clearTimeout(timer);clearInterval(clockTimer);
    const remaining=Number.isFinite(result.remainingMs)?Math.max(0,result.remainingMs):0;
    activeDeadline=performance.now()+remaining;const deadline=activeDeadline;
    signedIn=result.step==='signed-in'&&remaining>0;
    if(typeof result.trialAvailable==='boolean')trialAvailable=result.trialAvailable;
    if(remaining>0&&!signedIn)trialAvailable=false;
    gateWorkspace(remaining<=0);updateAccountIndicator();
    if(workspace.inert){showRequiredAccount();return;}
    if(dialog.open){if(keepDialogOpen)showAccount();else dialog.close();}
    clockTimer=setInterval(updateAccountIndicator,1000);
    function expire(){if(activeDeadline!==deadline)return;const left=deadline-performance.now();if(left>0){timer=setTimeout(expire,Math.ceil(left));return;}message.textContent=signedIn?'Your session ended. Sign in to continue.':'Your guest trial ended. Sign in to continue.';updateAccess({step:'guest',remainingMs:0,trialAvailable:false});}
    timer=setTimeout(expire,Math.ceil(remaining));
  }

  async function run(button, operation) {
    button.disabled = true;authBusy=true;accessGeneration++;if(restoring)refreshQueued=true;
    try {
      await operation();
    } catch (error) {
      if(error.message==='expired-response'){updateAccess({step:'guest',remainingMs:0,trialAvailable:false});setVerification(false);}
      message.textContent = errors[error.message] || "Account service unavailable. Try again.";
    } finally {
      button.disabled = false;authBusy=false;flushRefresh();
    }
  }

  gateWorkspace(true);
  mode.addEventListener("change", () => {
    password.autocomplete = mode.value === "sign-in" ? "current-password" : "new-password";
  });
  accountButton.addEventListener("click", showAccount);
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", (event) => {
    if (workspace.inert && !isPublicOverview()) event.preventDefault();
  });
  restart.addEventListener("click", () => {
    setVerification(false);
    message.textContent = "";
    email.focus();
  });
  guest.addEventListener("click", () => run(guest, async () => {
    const result = await accountRequest({ step: "guest", allowStart: true });
    trialAvailable = false;
    if (!result.remainingMs) message.textContent = "Your guest trial ended. Sign in to continue.";
    updateAccess(result);
  }));
  signout.addEventListener("click", () => run(signout, async () => {
    await accountRequest({ step: "sign-out" });
    // Acknowledged sign-out invalidates the old lease before any fallible status read.
    updateAccess({step:'signed-out',remainingMs:0,trialAvailable:false});announce('signed-out');
    updateAccess(await accountRequest({ step: "guest",allowStart:false }));
  }));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void run(submit, async () => {
      if (!verifying) {
        await accountRequest({ step: "begin", mode: mode.value, email: email.value, password: password.value });
        setVerification(true);
        message.textContent = "Enter the code sent to your email.";
        return;
      }
      const result = await accountRequest({ step: "verify", code: code.value });
      setVerification(false);
      mode.value = "sign-in";
      mode.dispatchEvent(new Event("change"));
      if (result.step === "signed-in") {
        message.textContent = "";
        updateAccess(result);announce();
      } else {
        message.textContent = result.step === "registered"
          ? "Account verified. Sign in with your password and a new email code."
          : "Password updated. Sign in with your new password and email code.";
      }
    });
  });
  void restoreAccess();
  window.addEventListener('pageshow',event=>{if(event.persisted){gateWorkspace(true);void restoreAccess();}});
  for(const name of ['keydown','paste','copy','cut'])window.addEventListener(name,event=>{if(workspace.inert)event.stopImmediatePropagation();},true);

}

mountProductAccount();
