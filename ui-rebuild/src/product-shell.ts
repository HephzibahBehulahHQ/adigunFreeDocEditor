import './product-shell.css';
function route(){document.body.classList.toggle('hb-office-studio',location.hash.startsWith('#studio'));}
addEventListener('hashchange',route);route();
const toggle=document.getElementById('hb-workspace-navigation');if(typeof matchMedia==='function'&&matchMedia('(max-width:800px)').matches){document.body.classList.add('hb-panels-hidden');toggle?.setAttribute('aria-pressed','true');}toggle?.addEventListener('click',()=>{const hidden=document.body.classList.toggle('hb-panels-hidden');toggle.setAttribute('aria-pressed',String(hidden));});

const companyFooter=document.querySelector(".hb-product-footer");if(companyFooter)new ResizeObserver(()=>document.body.style.setProperty("--hb-footer-height",companyFooter.getBoundingClientRect().height+"px")).observe(companyFooter);
// Hash navigation stays in the mounted document even when the asset base is /rebuild/.
// Canonical hrefs still work for new tabs, copied links and modified clicks.
document.addEventListener('click',event=>{if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const anchor=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href^="/#"]'):null;if(!anchor||anchor.hasAttribute('download')||anchor.target&&anchor.target!=='_self')return;const target=new URL(anchor.href);if(target.origin!==location.origin||!target.hash)return;event.preventDefault();location.hash=target.hash;});
