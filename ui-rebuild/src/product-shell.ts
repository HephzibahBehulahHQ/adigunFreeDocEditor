import './product-shell.css';
function route(){document.body.classList.toggle('hb-office-studio',location.hash.startsWith('#studio'));}
addEventListener('hashchange',route);route();
const toggle=document.getElementById('hb-workspace-navigation');if(typeof matchMedia==='function'&&matchMedia('(max-width:800px)').matches){document.body.classList.add('hb-panels-hidden');toggle?.setAttribute('aria-pressed','true');}toggle?.addEventListener('click',()=>{const hidden=document.body.classList.toggle('hb-panels-hidden');toggle.setAttribute('aria-pressed',String(hidden));});

const companyFooter=document.querySelector(".hb-product-footer");if(companyFooter)new ResizeObserver(()=>document.body.style.setProperty("--hb-footer-height",companyFooter.getBoundingClientRect().height+"px")).observe(companyFooter);
