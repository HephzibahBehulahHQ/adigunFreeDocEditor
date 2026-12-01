# Owner acceptance rules — fresh AdigunFreeDocEditor rebuild

Build from scratch; do not amend or reuse the old interface. Existing production files remain intact. React + TypeScript + Vite + Tailwind. The owner approved the initial visual direction and now authorises small tested PRs, incremental merge/deploy and live verification. This supersedes the earlier review hold. Follow root AGENTS.md and docs/rebuild/GOAL.md.

Use both supplied specifications as the behavioural and layout contract. AdigunFreeDocEditor is the product identity everywhere, including the Home tab and AI labels; WPS is a design reference, not the software name.

Required parity: Home/landing page; shared 36px document tab strip; dual Home navigation; file table; module hubs; new-document flow; Docs, Sheets, Slides/PowerPoint, PDF and AI Slides layouts; ribbon tabs, groups, menus, canvases and status bars. Every document type opens through the same shared tab mechanism: recent/open/new creates or activates a module tab, switches focus, preserves the Home tab and other document states. Never launch unrelated pages or replace the entire shell per module.

No assumptions about missing reference behaviour. Record ambiguities and unsupported items. Validate against supplied references and actual interactions. Do not claim exact visual equality or zero errors without evidence. Prototype, implemented and verified features must be distinguished. No fake AI, cloud sync, import/export, conversion or editing claims.

Owner requested a first reviewable UI/UX mockup within ten minutes; this is not permission to pretend all production document engines are complete.
