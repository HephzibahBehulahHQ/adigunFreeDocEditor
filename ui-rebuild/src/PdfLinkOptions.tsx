import './pdf-link-options.css';
/** Documented native Link fields; settings cannot mutate bytes without a link engine. */
export function PdfLinkOptions(){return <div className="pdf-link-settings">
 <fieldset><legend>Appearance</legend><div className="pdf-link-fields">
  <label>Line Style<select defaultValue="Solid"><option>Solid</option><option>Dashed</option></select></label>
  <label>Link Type<select defaultValue="Visible Rectangle"><option>Visible Rectangle</option></select></label>
  <label>Line Thickness<input type="number" aria-label="Line Thickness" /></label>
  <label>Line Color<input type="color" aria-label="Line Color" /></label>
 </div></fieldset>
 <fieldset><legend>Link Action</legend>
  <div className="pdf-link-actions">{['Go to Page View','Go to Specified Page','Open Web Page','Open File'].map(action=><label key={action}><input type="radio" name="pdf-link-action" value={action}/>{action}</label>)}</div>
  <div className="pdf-link-fields">
   <label>Page<input type="number" aria-label="Link Page" /></label>
   <label>Web Address<input type="url" aria-label="Link Web Address" /></label>
   <label className="pdf-link-file">File<input type="file" aria-label="Link File" /></label>
  </div>
 </fieldset>
 </div>}
