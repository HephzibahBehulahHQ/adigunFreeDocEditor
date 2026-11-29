const themeButton = document.querySelector("#suite-theme-toggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');
function applyTheme(value) {
  const theme = value === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  if (themeMeta) themeMeta.content = theme === "dark" ? "#0e1623" : "#0b1220";
  if (themeButton) {
    const dark = theme === "dark";
    themeButton.textContent = dark ? "☼" : "◐";
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    themeButton.title = dark ? "Switch to light theme" : "Switch to dark theme";
  }
}
applyTheme(localStorage.getItem("adigun-theme"));
themeButton?.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("adigun-theme", next);
  applyTheme(next);
});
window.addEventListener("storage", event => {
  if (event.key === "adigun-theme") applyTheme(event.newValue);
});

const ribbon = document.querySelector(".suite-ribbon");
if (ribbon) {
  const menuTabs = [...ribbon.querySelectorAll(".command-menu > summary")];
  ribbon.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Escape") {
      const group = event.target.closest(".command-menu[open]");
      if (!group) return;
      event.preventDefault();
      group.open = false;
      group.querySelector("summary").focus();
      return;
    }
    const current = menuTabs.indexOf(event.target);
    if (current < 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const group = menuTabs[current].parentElement;
      group.open = true;
      const first = [...group.querySelectorAll("button, a[href], select, input, textarea")]
        .find(control => !control.matches(":disabled,input[type=hidden]") && control.tabIndex >= 0 && !control.closest("[hidden]"));
      first?.focus();
      return;
    }
    const destinations = {
      ArrowLeft: (current + menuTabs.length - 1) % menuTabs.length,
      ArrowRight: (current + 1) % menuTabs.length,
      Home: 0,
      End: menuTabs.length - 1,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    menuTabs[destinations[event.key]].focus();
  });
  const commandRows = ribbon.querySelectorAll(".command-menu > div");
  const measureOpenRow = () => {
    const row = ribbon.querySelector(".command-menu[open] > div");
    ribbon.style.setProperty("--ribbon-command-height", (row?.offsetHeight ?? 0) + "px");
  };
  const ribbonObserver = new ResizeObserver(measureOpenRow);
  for (const row of commandRows) ribbonObserver.observe(row);
  ribbon.addEventListener("toggle", measureOpenRow, true);
  measureOpenRow();
}

const editorLinks = document.querySelector(".sheets-header .suite-switcher");
if (editorLinks) {
  document.body.classList.add("suite-has-navigation");
  const launcher = document.createElement("button");
  launcher.className = "suite-menu-toggle";
  launcher.type = "button";
  launcher.textContent = "☰ Menu";
  launcher.setAttribute("aria-haspopup", "dialog");
  launcher.setAttribute("aria-controls", "suite-navigation");
  launcher.setAttribute("aria-expanded", "false");

  const drawer = document.createElement("dialog");
  drawer.id = "suite-navigation";
  drawer.className = "suite-navigation";
  drawer.setAttribute("aria-labelledby", "suite-navigation-title");
  drawer.innerHTML = `
    <header>
      <div class="suite-drawer-identity">
        <span class="suite-drawer-mark product-file-icon" aria-hidden="true"></span>
        <div><strong id="suite-navigation-title">AdigunFree<span>DocEditor</span></strong><small>Studio</small></div>
      </div>
      <form method="dialog"><button type="submit" aria-label="Close workspace menu" autofocus>×</button></form>
    </header>
    <a href="./">← Back to Overview</a>
    <details open><summary>Editors</summary><nav aria-label="Editors"></nav></details>
    <details open><summary>File tools</summary><nav aria-label="File tools">
      <details class="suite-file-open"><summary><span class="nav-icon" aria-hidden="true">↥</span>Open a file</summary><div></div></details>
      <a href="./#studio/convert"><span class="nav-icon" aria-hidden="true">⇄</span>Convert</a>
      <a href="./#studio/merge"><span class="nav-icon" aria-hidden="true">⊕</span>Merge</a>
      <a href="./#studio/compress"><span class="nav-icon" aria-hidden="true">⌁</span>Compress</a>
      <a href="./#studio/unzip"><span class="nav-icon" aria-hidden="true">↥</span>Unzip</a>
      <a href="./#studio/translate"><span class="nav-icon" aria-hidden="true">文</span>Translate</a>
    </nav></details>`;
  const editorIcons = new Map([["docs", "▤"], ["sheets", "▦"], ["slides", "▣"], ["pdf", "▧"]]);
  for (const link of editorLinks.children) {
    const item = link.cloneNode(true);
    const editor = item.textContent.trim().toLowerCase();
    const glyph = editorIcons.get(editor);
    if (glyph) {
      const icon = document.createElement("span");
      icon.className = "nav-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = glyph;
      const label = document.createElement("span");
      label.textContent = item.textContent.trim();
      item.dataset.editor = editor;
      item.replaceChildren(icon, label);
    }
    drawer.querySelector("nav").append(item);
  }
  editorLinks.before(launcher);
  editorLinks.hidden = true;
  document.body.append(drawer);
  const wideScreen = window.matchMedia("(min-width: 1051px)");
  const openActions = [...document.querySelectorAll("[data-suite-open]")].map(command => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = command.textContent;
    button.addEventListener("click", () => {
      if (command.disabled) return;
      if (!wideScreen.matches) drawer.close();
      command.click();
    });
    return { button, command };
  });
  const openMenu = drawer.querySelector(".suite-file-open");
  openMenu.hidden = !openActions.length;
  openMenu.querySelector("div").append(...openActions.map(({ button }) => button));
  function syncPickerAvailability() {
    for (const { button, command } of openActions) button.disabled = command.disabled;
  }
  const observer = new MutationObserver(syncPickerAvailability);
  for (const { command } of openActions) observer.observe(command, { attributes: true, attributeFilter: ["disabled"] });
  syncPickerAvailability();

  function syncNavigationLayout() {
    if (drawer.open) drawer.close();
    launcher.setAttribute("aria-expanded", "false");
    document.body.classList.toggle("suite-nav-docked", wideScreen.matches);
    launcher.hidden = wideScreen.matches;
    drawer.querySelector("header form").hidden = wideScreen.matches;
    if (wideScreen.matches) drawer.show();
  }
  wideScreen.addEventListener("change", syncNavigationLayout);
  syncNavigationLayout();
  launcher.addEventListener("click", () => {
    drawer.showModal();
    launcher.setAttribute("aria-expanded", "true");
  });
  drawer.addEventListener("click", (event) => {
    if (wideScreen.matches || event.target !== drawer) return;
    const bounds = drawer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX >= bounds.right ||
        event.clientY < bounds.top || event.clientY >= bounds.bottom) drawer.close();
  });
  drawer.addEventListener("close", () => {
    if (drawer.open) return;
    launcher.setAttribute("aria-expanded", "false");
    if (!launcher.hidden) launcher.focus();
  });
}
