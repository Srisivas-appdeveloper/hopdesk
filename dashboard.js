// Workspace page. Static markup below holds no data; everything dynamic arrives by postMessage
// and is rendered with textContent only, never as HTML.
module.exports = nonce => String.raw`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hopdesk</title>
<style nonce="${nonce}">
:root {
  --ok: var(--vscode-charts-green, #3fb950); --warn: var(--vscode-charts-yellow, #d29922);
  --bad: var(--vscode-charts-red, #f85149); --info: var(--vscode-charts-blue, #4c9aff);
  --line: var(--vscode-widget-border, rgba(128,128,128,.28));
  --card: var(--vscode-editorWidget-background, rgba(128,128,128,.08));
  --muted: var(--vscode-descriptionForeground, #8b949e);
  --soft: rgba(128,128,128,.16);
  --field: var(--vscode-input-background, rgba(128,128,128,.1));
  --accent: #b06cff;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; padding: 26px 28px 56px; font: 13px/1.5 var(--vscode-font-family, system-ui, sans-serif);
  color: var(--vscode-foreground); background: var(--vscode-editor-background); }
#app { max-width: 1080px; margin: 0 auto; }
h1 { font-size: 22px; line-height: 1.25; margin: 2px 0 4px; font-weight: 600; letter-spacing: -.01em; }
h2 { font-size: 11px; text-transform: uppercase; letter-spacing: .09em; color: var(--muted); margin: 0; font-weight: 600; }
h3 { font-size: 16px; margin: 0 0 4px; font-weight: 600; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 30px 0 12px; }
button { font: inherit; border-radius: 6px; padding: 6px 14px; cursor: pointer; border: 1px solid var(--line);
  background: transparent; color: var(--vscode-foreground); white-space: nowrap; }
button:hover:not(:disabled) { background: var(--soft); }
button:disabled { opacity: .5; cursor: default; }
button.primary { background: var(--accent); color: #fff; border-color: transparent; }
button.primary:hover:not(:disabled) { background: #c4684a; }
button.danger { border-color: var(--bad); color: var(--bad); }
button.link { border: 0; padding: 2px 4px; color: var(--muted); font-size: 12px; }
button.link:hover:not(:disabled) { color: var(--vscode-foreground); background: transparent; text-decoration: underline; }
button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
input, select, textarea { font: inherit; color: var(--vscode-input-foreground, inherit); background: var(--field);
  border: 1px solid var(--vscode-input-border, var(--line)); border-radius: 6px; padding: 6px 9px; }
.ok { color: var(--ok); } .warn { color: var(--warn); } .bad { color: var(--bad); } .info { color: var(--info); } .muted { color: var(--muted); }
.eyebrow { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
.chip { display: inline-block; padding: 1px 9px; border-radius: 999px; background: var(--soft); font-size: 11.5px; }

.bar0 { display: flex; gap: 16px; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; }
.bar0 .sub { color: var(--muted); max-width: 720px; overflow-wrap: anywhere; }
.bar0 .actions, .actions { display: flex; gap: 8px; flex-wrap: wrap; }
.timer { font-variant-numeric: tabular-nums; font-weight: 600; color: var(--accent); }

.composer { margin-top: 12px; border: 1px solid var(--line); border-radius: 14px; background: var(--field); padding: 10px 12px; position: sticky; bottom: 14px; box-shadow: 0 0 0 14px var(--vscode-editor-background); }
.composer:focus-within, .composer.busy { border-color: var(--accent); }
.composer textarea { width: 100%; min-height: 64px; resize: vertical; border: 0; background: transparent; padding: 4px 4px; font-size: 14px; display: block; }
.composer textarea:focus-visible { outline: 0; }
.composer .row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-top: 6px; }
.composer label { color: var(--muted); font-size: 12px; display: flex; gap: 6px; align-items: center; }
.composer select { border-color: transparent; background: transparent; color: var(--muted); padding: 3px 4px; }
#mic { width: 32px; height: 32px; padding: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: var(--muted); }
#mic svg { width: 17px; height: 17px; }
#run { width: 32px; height: 32px; padding: 0; border-radius: 50%; font-size: 17px; line-height: 1; font-weight: 700; }
.grow { flex: 1; min-width: 10px; color: var(--muted); font-size: 12px; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.tabs { display: flex; gap: 4px; margin-top: 18px; border-bottom: 1px solid var(--line); }
.tab { border: 0; border-radius: 0; padding: 9px 16px; font-size: 13.5px; font-weight: 600; color: var(--muted);
  border-bottom: 2px solid transparent; margin-bottom: -1px; display: flex; align-items: center; gap: 8px; }
.tab:hover:not(:disabled) { background: transparent; color: var(--vscode-foreground); }
.tab.on { color: var(--vscode-foreground); border-bottom-color: var(--accent); }
.tab .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); animation: pulse 1.2s ease-in-out infinite; }
.sym { flex: none; width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
.sym svg { width: 24px; height: 24px; display: block; }
.sym.claude { background: rgba(217,119,87,.16); color: #d97757; }
.sym.gemini { background: rgba(76,154,255,.16); color: #4c9aff; }
.sym.small { width: 28px; height: 28px; border-radius: 8px; } .sym.small svg { width: 17px; height: 17px; }
.route { border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; }
.route .flow { display: flex; align-items: stretch; gap: 8px; flex-wrap: wrap; }
.hop { display: flex; align-items: center; gap: 10px; border: 1px solid var(--line); border-radius: 10px; padding: 8px 12px; min-width: 0; flex: 1 1 170px; }
.hop.working { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.hop.off { opacity: .6; border-style: dashed; }
.hop b { display: block; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hop small { font-size: 11.5px; }
.hop div { min-width: 0; }
.arrow { align-self: center; color: var(--muted); font-size: 16px; flex: none; }
.route .last { margin-top: 12px; color: var(--muted); font-size: 12px; overflow-wrap: anywhere; }
.set { border: 1px solid var(--line); border-radius: 12px; padding: 6px 18px; }
.set.pad { padding: 16px 18px; }
.srow { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-top: 1px solid var(--line); min-width: 0; }
.srow:first-child { border-top: 0; }
.srow .id { flex: 1; min-width: 0; }
.srow .id b, .srow .id small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.srow .id small { color: var(--muted); font-size: 12px; }
.srow .links { display: flex; flex-wrap: wrap; justify-content: flex-end; }
.deck { display: flex; flex-direction: column; gap: 12px; }
.acct { position: relative; border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px 14px 20px; overflow: hidden;
  background: linear-gradient(120deg, rgba(217,119,87,.13), rgba(124,92,255,.08) 55%, rgba(76,154,255,.05)); transition: box-shadow .15s, border-color .15s, transform .15s; }
.acct::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: linear-gradient(180deg, #d97757, #7c5cff); }
.acct.gemini::before { background: linear-gradient(180deg, #4c9aff, #7c5cff); }
.acct:hover { border-color: rgba(217,119,87,.6); box-shadow: 0 0 0 1px rgba(217,119,87,.25), 0 6px 26px rgba(124,92,255,.16); }
.acct.live { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 0 28px rgba(217,119,87,.3); }
.acct.off { opacity: .72; }
.acct.drag { opacity: .35; transform: scale(.985); }
.acct.above { box-shadow: 0 -3px 0 0 var(--accent); } .acct.below { box-shadow: 0 3px 0 0 var(--accent); }
.acct .r1, .acct .r2 { display: flex; align-items: center; gap: 12px; min-width: 0; }
.acct .r2 { margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--line); flex-wrap: wrap; row-gap: 10px; }
.grip { flex: none; cursor: grab; color: var(--muted); font-size: 16px; letter-spacing: -3px; padding: 6px 6px 6px 0; user-select: none; }
.grip:active { cursor: grabbing; }
.rank { flex: none; font: 700 22px/1 var(--vscode-editor-font-family, ui-monospace, monospace); background: linear-gradient(135deg, #d97757, #7c5cff); -webkit-background-clip: text; background-clip: text; color: transparent; min-width: 30px; }
.acct .id { flex: 1; min-width: 0; }
.acct .id b, .acct .id small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.acct .id b { font-size: 15px; } .acct .id small { color: var(--muted); font-size: 12px; }
.acct .links { display: flex; flex-wrap: wrap; justify-content: flex-end; }
.arrows { display: flex; flex-direction: column; flex: none; }
.arrows button { border: 0; padding: 0 6px; font-size: 10px; line-height: 13px; color: var(--muted); }
.cap { color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: .09em; font-weight: 600; }
.role { border-radius: 999px; padding: 3px 12px; font-size: 12px; color: var(--muted); }
.role.on { color: #fff; border-color: transparent; background: linear-gradient(135deg, #d97757, #7c5cff); box-shadow: 0 0 12px rgba(124,92,255,.35); }
.role.on:hover:not(:disabled) { background: linear-gradient(135deg, #c4684a, #6a4ce6); }
.spacer { flex: 1; }
.lim { display: flex; align-items: center; gap: 8px; flex: none; color: var(--muted); font-size: 12px; }
.lim select { padding: 3px 6px; font-size: 12px; max-width: 190px; }
.lim input { width: 130px; padding: 0; accent-color: var(--accent); border: 0; background: transparent; }
.lim b { color: var(--vscode-foreground); font-variant-numeric: tabular-nums; min-width: 38px; text-align: right; }
.set textarea { width: 100%; min-height: 84px; resize: vertical; display: block; margin: 6px 0 14px; border-radius: 8px; padding: 9px 11px; }
.set label { font-size: 12px; color: var(--muted); display: block; }
.help { color: var(--muted); font-size: 12px; margin: 0 0 12px; }
.chatinfo { color: var(--muted); margin: 16px 0 12px; display: flex; gap: 12px; align-items: center; justify-content: space-between; }
#feed { padding: 6px 2px 14px; min-height: 220px; max-height: calc(100vh - 360px); overflow-y: auto; display: flex; flex-direction: column; gap: 12px; }
.msg { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 13.5px; line-height: 1.6; }
.msg .by { display: block; font-size: 11.5px; font-weight: 600; color: var(--muted); margin-bottom: 2px; }
.msg.you { align-self: flex-start; max-width: 100%; background: var(--field); border: 1px solid var(--line); border-radius: 10px; padding: 8px 12px; margin-top: 8px; }
.msg.you .by { display: none; }
.msg.ai { padding-left: 18px; position: relative; }
.msg.ai::before { content: ''; position: absolute; left: 3px; top: 7px; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
.msg.err { border: 1px solid var(--bad); border-radius: 10px; padding: 8px 12px; }
.welcome { margin: auto; text-align: center; color: var(--muted); padding: 30px 0; }
.welcome .sym { width: 56px; height: 56px; border-radius: 16px; margin: 0 auto 12px; } .welcome .sym svg { width: 32px; height: 32px; }
.welcome b { display: block; font-size: 17px; color: var(--vscode-foreground); font-weight: 600; margin-bottom: 2px; }
.ln { font-size: 12px; display: flex; gap: 8px; align-items: baseline; padding-left: 18px; color: var(--muted); }
.ln b { font-weight: 600; flex: none; }
.ln span { overflow-wrap: anywhere; }
.ln.tool { color: var(--muted); font-family: var(--vscode-editor-font-family, ui-monospace, monospace); font-size: 11.5px; position: relative; }
.ln.tool::before { content: ''; position: absolute; left: 4px; top: 6px; width: 6px; height: 6px; border-radius: 50%; background: var(--muted); opacity: .7; }

.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-top: 14px; }
.tile { border: 1px solid var(--line); border-radius: 10px; padding: 10px 16px; }
.tile b { display: block; font-size: 19px; font-weight: 600; font-variant-numeric: tabular-nums; }
.tile span { color: var(--muted); font-size: 12px; }

.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 14px; }
.card { border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px 12px; background: var(--card);
  display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.card.working { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.top { display: flex; align-items: center; gap: 12px; }
.top .id { flex: 1; min-width: 0; }
.top .id small { color: var(--muted); font-size: 12px; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.num { width: 22px; height: 22px; flex: none; border-radius: 50%; background: var(--soft); font-size: 11.5px; font-weight: 600;
  display: flex; align-items: center; justify-content: center; }
.name { font-size: 15px; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pill { display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
  border: 1px solid currentColor; white-space: nowrap; }
.pill i { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.working .pill i, .signing .pill i { animation: pulse 1.2s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .25; transform: scale(.7); } }
@media (prefers-reduced-motion: reduce) { .pill i, .tab .dot { animation: none !important; } }
.who { min-width: 0; }
.who .mail { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.who .sub { color: var(--muted); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.roles { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; color: var(--muted); font-size: 12px; }
.meter .row { display: flex; justify-content: space-between; font-size: 12px; }
.meter .row b { font-variant-numeric: tabular-nums; }
.track { position: relative; height: 10px; border-radius: 999px; background: var(--soft); margin: 5px 0 4px; }
.fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; background: currentColor; min-width: 2px; }
.mark { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--vscode-foreground); opacity: .7; border-radius: 1px; }
.note { color: var(--muted); font-size: 11.5px; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; border-top: 1px solid var(--line); padding-top: 12px; }
.stats b { display: block; font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; }
.stats span { color: var(--muted); font-size: 11.5px; }
.foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: auto; padding-top: 4px; }
.foot .links { display: flex; flex-wrap: wrap; }

.log { list-style: none; margin: 0; padding: 4px 18px; border: 1px solid var(--line); border-radius: 12px; }
.log li { display: grid; grid-template-columns: 58px 84px 1fr; gap: 12px; padding: 9px 0; align-items: baseline; border-top: 1px solid var(--line); }
.log li:first-child { border-top: 0; }
.log time { color: var(--muted); font-variant-numeric: tabular-nums; font-size: 12px; }
.log .kind { font-size: 11.5px; font-weight: 600; }
.log .what { overflow-wrap: anywhere; }
.empty { color: var(--muted); padding: 6px 0; }

dialog { border: 1px solid var(--line); border-radius: 12px; padding: 22px 24px; width: min(440px, calc(100vw - 40px));
  color: var(--vscode-foreground); background: var(--vscode-editor-background); box-shadow: 0 16px 48px rgba(0,0,0,.45); }
dialog::backdrop { background: rgba(0,0,0,.5); }
dialog p { color: var(--muted); margin: 0 0 14px; }
dialog label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 12px; }
dialog label input, dialog label select { display: block; width: 100%; margin-top: 4px; color: var(--vscode-foreground); }
dialog small { display: block; margin-top: 4px; }
fieldset { border: 0; padding: 0; margin: 0 0 12px; }
legend { font-size: 12px; color: var(--muted); padding: 0; margin-bottom: 4px; }
.checks { display: flex; gap: 16px; }
.checks label { display: flex; gap: 6px; align-items: center; margin: 0; color: var(--vscode-foreground); font-size: 13px; }
.checks input { width: auto; margin: 0; }
dialog .actions { justify-content: flex-end; margin-top: 6px; }
.coderow { display: flex; gap: 8px; align-items: flex-end; margin-bottom: 12px; }
.coderow label { flex: 1; margin: 0; }
#toast { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); background: var(--vscode-notifications-background, #333);
  color: var(--vscode-notifications-foreground, #fff); border: 1px solid var(--line); border-radius: 8px; padding: 8px 16px; box-shadow: 0 8px 24px rgba(0,0,0,.35); }

.steps { margin-left: 18px; border: 1px solid rgba(176,108,255,.22); border-radius: 12px; background: var(--glass); }
.steps summary { display: flex; align-items: center; gap: 10px; padding: 6px 12px; cursor: pointer; font-size: 12px; color: var(--muted); list-style: none; border-radius: 12px; }
.steps summary::-webkit-details-marker { display: none; }
.steps summary::before { content: '▸'; font-size: 11px; transition: transform .15s; }
.steps[open] summary::before { transform: rotate(90deg); }
.steps summary:hover { color: var(--vscode-foreground); }
.steps summary:focus-visible { outline: 2px solid var(--accent); }
.steps summary b { flex: none; color: var(--vscode-foreground); font-weight: 600; }
.steps summary span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.steps[open] summary { border-bottom: 1px dashed var(--line); border-radius: 12px 12px 0 0; }
.steps .ln { padding: 5px 12px 5px 14px; } .steps .ln.tool { padding-left: 26px; } .steps .ln.tool::before { left: 14px; top: 11px; }
.msg.answer { white-space: normal; padding: 14px 18px 8px 20px; border: 1px solid rgba(176,108,255,.35); border-radius: 16px; background: var(--glass); position: relative; overflow: hidden; font-size: 14px; line-height: 1.65; }
.msg.answer::before { left: 0; top: 0; bottom: 0; width: 4px; height: auto; border-radius: 0; }
.msg.answer .by { text-transform: uppercase; letter-spacing: .12em; font-size: 10.5px; margin-bottom: 8px; }
.md p { margin: 0 0 10px; } .md .h { font-weight: 700; font-size: 15px; margin: 14px 0 6px; } .md .h:first-child { margin-top: 0; }
.md ol, .md ul { margin: 0 0 10px; padding-left: 24px; } .md li { margin: 5px 0; padding-left: 2px; } .md li::marker { color: #b06cff; font-weight: 700; }
.md strong { font-weight: 700; color: var(--vscode-foreground); }
.md strong.lab { background: var(--g); -webkit-background-clip: text; background-clip: text; color: transparent; }
.md code { font-family: var(--vscode-editor-font-family, ui-monospace, monospace); font-size: 12.5px; background: var(--soft); border-radius: 5px; padding: 1px 5px; }
.md pre { font-family: var(--vscode-editor-font-family, ui-monospace, monospace); font-size: 12.5px; background: rgba(0,0,0,.28); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; overflow-x: auto; white-space: pre; margin: 0 0 10px; }
.md hr { border: 0; border-top: 1px solid var(--line); margin: 12px 0; }
.ln.think { white-space: pre-wrap; font-style: italic; }
.steps.live { border-color: transparent; box-shadow: 0 0 0 1.5px #b06cff, 0 0 22px rgba(176,108,255,.3); }
.steps.live summary::before { content: ''; width: 11px; height: 11px; flex: none; border-radius: 50%; border: 2px solid rgba(176,108,255,.3); border-top-color: #b06cff; animation: spin .8s linear infinite; transform: none; }
.steps.live summary b { background: var(--g); -webkit-background-clip: text; background-clip: text; color: transparent; }
@keyframes spin { to { transform: rotate(360deg); } }
.tw { overflow-x: auto; margin: 0 0 12px; border: 1px solid rgba(176,108,255,.3); border-radius: 12px; }
.md table { border-collapse: collapse; width: 100%; font-size: 13px; }
.md th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); background: rgba(176,108,255,.10); }
.md th, .md td { overflow-wrap: break-word; padding: 8px 12px; border-top: 1px solid var(--line); vertical-align: top; } .md tr:first-child th { border-top: 0; }
.md td.act { white-space: nowrap; text-align: right; } .md td.act .nav { display: inline-flex; padding: 4px 12px; font-size: 12px; }
.changes { border: 1px solid rgba(76,201,255,.3); border-radius: 16px; background: var(--glass); padding: 12px 16px; }
.changes .by { display: block; text-transform: uppercase; letter-spacing: .12em; font-size: 10.5px; font-weight: 600; color: var(--muted); margin-bottom: 6px; }
.chg { border-top: 1px dashed var(--line); padding: 6px 0; } .chg:first-of-type { border-top: 0; }
.chg summary { cursor: pointer; font-family: var(--vscode-editor-font-family, ui-monospace, monospace); font-size: 12.5px; padding: 3px 0; }
.ba { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 6px; } .ba > div { min-width: 0; }
.ba small { display: block; font-size: 10.5px; text-transform: uppercase; letter-spacing: .1em; color: var(--muted); margin-bottom: 3px; }
.ba pre { margin: 0; font-family: var(--vscode-editor-font-family, ui-monospace, monospace); font-size: 12px; padding: 9px 11px; border-radius: 10px; overflow-x: auto; white-space: pre; max-height: 260px; border: 1px solid; }
.ba .before { background: rgba(255,77,109,.09); border-color: rgba(255,77,109,.35); } .ba .after { background: rgba(63,185,80,.10); border-color: rgba(63,185,80,.4); }
@media (max-width: 700px) { .ba { grid-template-columns: 1fr; } }
/* --- futuristic skin --- */
:root { --info: #b06cff; --g: linear-gradient(#b06cff, #b06cff); --glass: linear-gradient(rgba(128,128,128,.07), rgba(128,128,128,.07)); }
body { padding: 0; min-height: 100vh; background:
  var(--vscode-editor-background); background-attachment: fixed; }
#app { padding: 22px 28px 40px; }
body.chat #app { height: 100vh; display: flex; flex-direction: column; padding: 14px 28px 14px; }
body.chat .bar0, body.chat .tabs { display: none; }
body.chat #vChat { flex: 1; min-height: 0; display: flex; flex-direction: column; }
#feed { flex: 1; min-height: 0; max-height: none; }
#feed > * { flex-shrink: 0; }
h1, .welcome b, .brand b, .tile b { background: var(--g); -webkit-background-clip: text; background-clip: text; color: transparent; }
.eyebrow, h2 { letter-spacing: .18em; }
h2::before { content: ''; display: inline-block; width: 14px; height: 2px; margin-right: 8px; vertical-align: middle; background: var(--g); border-radius: 2px; }
button { border-radius: 10px; }
button.primary { background: var(--g); box-shadow: 0 0 18px rgba(176,108,255,.35); }
button.primary:hover:not(:disabled) { background: var(--g); filter: brightness(1.12); }
.tab.on { border-image: var(--g) 1; }
.tile, .card, .route, .set, .log, .hop { background: var(--glass); border-color: rgba(176,108,255,.25); border-radius: 16px; }
.card.working, .hop.working, .acct.live { border-color: transparent; box-shadow: 0 0 0 1.5px #b06cff, 0 0 30px rgba(176,108,255,.35); }
.fill { background: var(--g); box-shadow: 0 0 10px rgba(176,108,255,.5); }
.track.warn .fill { background: var(--warn); box-shadow: none; } .track.bad .fill { background: var(--bad); box-shadow: none; }
.acct::before { background: var(--g); } .rank, .role.on { background-image: var(--g); }
.chatinfo { margin: 0 0 6px; gap: 14px; }
.chatinfo #chatinfo { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; text-align: right; }
.brand { display: flex; align-items: center; gap: 10px; flex: none; } .brand b { font-size: 16px; letter-spacing: .02em; }
.sym.app { background: rgba(176,108,255,.16); color: #c79bff; }
.stat { font-size: 11.5px; padding: 2px 10px; border-radius: 999px; border: 1px solid rgba(176,108,255,.4); color: var(--muted); font-variant-numeric: tabular-nums; }
.stat.on { color: #fff; border-color: transparent; background: var(--g); }
.composer { position: static; box-shadow: 0 0 34px rgba(176,108,255,.18); border: 1.5px solid transparent; border-radius: 18px;
  background: linear-gradient(var(--vscode-editor-background), var(--vscode-editor-background)) padding-box, var(--g) border-box; }
.composer:focus-within, .composer.busy { border-color: transparent; box-shadow: 0 0 44px rgba(176,108,255,.38); }
#run { background: var(--g); }
.welcome .sym { background: rgba(176,108,255,.14); color: #c79bff; box-shadow: 0 0 40px rgba(176,108,255,.35); }
.msg.you { background: var(--glass); border-color: rgba(176,108,255,.3); border-radius: 14px; }
.msg.ai::before { background: var(--g); box-shadow: 0 0 8px #b06cff; }
.dock { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
.pick, .nav { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); border: 1px solid rgba(176,108,255,.3); border-radius: 999px; padding: 3px 6px 3px 12px; background: var(--glass); }
.agents { flex-wrap: wrap; padding: 4px 10px; gap: 6px; } .agents .role { padding: 2px 11px; } .agents small { font-size: 11.5px; }
.pick select { border: 0; background: transparent; color: var(--vscode-foreground); padding: 2px 2px; font-size: 12px; }
.nav { padding: 6px 16px; color: var(--vscode-foreground); font-weight: 600; }
.nav:hover:not(:disabled) { background: var(--g); color: #fff; border-color: transparent; box-shadow: 0 0 16px rgba(176,108,255,.4); }
dialog { border-radius: 18px; border-color: rgba(176,108,255,.4); box-shadow: 0 0 60px rgba(176,108,255,.3); }
/* one colour everywhere; green, yellow and red are kept only where they mean ready, warning or problem */
.sym.claude, .sym.gemini, .sym.app { background: rgba(176,108,255,.15); color: #c79bff; }
.acct { background: var(--glass); } .acct.gemini::before { background: var(--g); }
.acct:hover { border-color: rgba(176,108,255,.6); box-shadow: 0 0 0 1px rgba(176,108,255,.25), 0 6px 26px rgba(176,108,255,.16); }
.role.on:hover:not(:disabled) { background: var(--g); filter: brightness(1.12); }
.changes { border-color: rgba(176,108,255,.3); }
/* calm dark look: plain editor background, grey cards and borders, violet only for what is active */
.tile, .card, .route, .set, .log, .hop, .acct, .steps, .changes, .tw, .msg.you, .msg.answer, .pick, .nav, dialog { border-color: var(--line); }
.composer { box-shadow: none; background: var(--field); border: 1px solid var(--line); }
.composer:focus-within, .composer.busy { border-color: var(--accent); box-shadow: none; }
button.primary, .fill, .role.on, .welcome .sym, dialog, .nav:hover:not(:disabled), .msg.ai::before { box-shadow: none; }
.acct:hover { border-color: var(--accent); box-shadow: none; }
.card.working, .hop.working, .acct.live, .steps.live { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.md th { background: rgba(128,128,128,.10); }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } .steps.live summary::before { animation: none; } }
</style></head><body>
<div id="app">
  <header class="bar0">
    <div>
      <div class="eyebrow">Hopdesk</div>
      <h1 id="status">Loading</h1>
      <div class="sub"><span id="sub"></span> <span id="timer" class="timer"></span></div>
    </div>
    <div class="actions"><button id="refresh">Refresh</button><button id="output">Show full log</button></div>
  </header>

  <nav class="tabs" role="tablist">
    <button class="tab" id="tChat" role="tab" aria-selected="false">&#8592; Chat <span class="dot" id="tDot" hidden></span></button>
    <button class="tab on" id="tUsage" role="tab" aria-selected="true">Usage</button>
    <button class="tab" id="tSet" role="tab" aria-selected="false">Settings</button>
  </nav>

  <section id="vUsage">
    <div class="tiles" id="tiles"></div>
    <div class="head"><h2>How work moves between accounts</h2></div>
    <div class="route"><div class="flow" id="flow"></div><div class="last" id="last"></div></div>
    <div class="head"><h2>Files and documents, and who did them</h2></div>
    <div class="set" id="files"></div>
    <div class="head"><h2>Accounts and usage</h2></div>
    <div class="grid" id="grid"></div>
    <div class="head"><h2>Activity</h2></div>
    <div id="log"></div>
  </section>

  <section id="vChat" hidden>
    <div class="chatinfo"><span class="brand"><span class="sym app small" id="bSym"></span><b>Hopdesk</b><span id="cStatus" class="stat"></span></span><span id="chatinfo"></span><button id="clear">New chat</button></div>
    <div id="feed"><div class="welcome" id="feedEmpty"><span class="sym app" id="wSym"></span><b>What should we work on?</b>Type a message below. The router picks the account and remembers the conversation.</div></div>
    <div class="composer" id="composer">
      <textarea id="task" aria-label="Message" placeholder="Ask Hopdesk to do something in this project. Type @ and an agent's name to choose who does it. Enter to send, Shift+Enter for a new line."></textarea>
      <div class="row">
        <span class="grow" id="folder"></span>
        <button id="mic" aria-label="Speak your message" title="Speak your message (Mac dictation)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>
        <button id="stop" class="danger" hidden>Stop task</button>
        <button id="run" class="primary" aria-label="Send" title="Send (Enter). Shift+Enter for a new line.">&#8593;</button>
      </div>
    </div>
    <div class="dock">
      <div class="pick agents" id="agents" role="group" aria-label="Agents for this message"></div>
      <label class="pick" title="Kind of work. Auto lets the router decide from your message.">Work <select id="type"><option value="auto">Auto</option><option value="heavy">Hard work</option><option value="helper">Small jobs</option><option value="docs">Writing</option></select></label>
      <span class="spacer"></span>
      <button id="dUsage" class="nav">Usage</button>
      <button id="dSet" class="nav">Settings</button>
    </div>
  </section>
<section id="vSet" hidden>
    <div class="head"><h2>Accounts and priority</h2><button id="add">Add account</button></div>
    <p class="help">Drag a card by its dots to change the order. Work goes to the first available account that is marked for that kind of work, from top to bottom. "Use up to" sets how much of an account's allowance may be used before work moves on.</p>
    <div class="deck" id="sAccts"></div>

    <div class="head"><h2>Folder access</h2><button id="addFolder">Add folder</button></div>
    <p class="help">The AIs always work in the project you have open. Add other folders here, such as your home folder or an external drive, and they can read and change files there too, without asking first.</p>
    <div class="set" id="sFolders"></div>

    <div class="head"><h2>Your instructions</h2></div>
    <div class="set pad">
      <label for="gAll">For every project</label>
      <textarea id="gAll" maxlength="4000" placeholder="For example: Explain in simple words. Never delete files without asking. Use TypeScript."></textarea>
      <label for="gProj" id="gProjLabel">For this project only</label>
      <textarea id="gProj" maxlength="4000" placeholder="For example: This is a React app. Tests run with npm test. Do not touch the config folder."></textarea>
      <div class="actions"><button id="gSave" class="primary">Save instructions</button></div>
    </div>

    <div class="head"><h2>Memory</h2></div>
    <p class="help">Notes every account is given in every chat, one per line. Tell an AI "remember that..." in Chat and it adds a note here. You can edit or delete them.</p>
    <div class="set pad">
      <textarea id="mem" aria-label="Memory notes" placeholder="Nothing remembered yet."></textarea>
      <div class="actions"><button id="mSave" class="primary">Save memory</button></div>
    </div>

    <div class="head"><h2>Conversation</h2></div>
    <div class="set"><div class="srow"><div class="id"><b id="cCount"></b><small>Each project keeps its own chat until you start a new one.</small></div><button id="clear2">New chat</button></div></div>
  </section>
</div>

<template id="symapp"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.3 12H16.7"/><path d="M7.3 12C11.6 12 11.4 5 16.7 5"/><path d="M7.3 12C11.6 12 11.4 19 16.7 19"/><circle cx="5" cy="12" r="2.3"/><circle cx="19" cy="5" r="2.3"/><circle cx="19" cy="19" r="2.3"/><circle cx="19" cy="12" r="2.3" fill="currentColor"/></svg></template>
<template id="symclaude"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3L5.3 18.7M8.2 3.4l7.6 17.2M3.4 15.8l17.2-7.6"/></svg></template>
<template id="symgrok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3 5 13h6l-1 8 8-10h-6z"/></svg></template>
<template id="symgemini"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20C6.5 8 9.5 4 12 4s5.5 4 8 16"/><path d="M8.6 14.5h6.8"/></svg></template>

<dialog id="form">
  <h3 id="fTitle">Add account</h3>
  <p>The router tries accounts from top to bottom, starting with the ones that handle the task type.</p>
  <label>Name <input id="fName" maxlength="30" placeholder="claude-3"></label>
  <label id="fProvWrap">Service <select id="fProv"><option value="claude">Claude Code</option><option value="gemini">Antigravity</option><option value="grok">Grok</option></select></label>
  <label id="fDirWrap">Login folder <input id="fDir" placeholder="~/.claude-3">
    <small class="note">Each Claude account keeps its login in its own folder. Leave blank to create one from the name.</small></label>
  <fieldset><legend>Task types it handles first</legend>
    <div class="checks">
      <label><input type="checkbox" id="fHeavy"> Heavy</label>
      <label><input type="checkbox" id="fHelper"> Helper</label>
      <label><input type="checkbox" id="fDocs"> Docs</label>
    </div></fieldset>
  <label>Model <select id="fModel"></select></label>
  <div class="checks" id="fThinkWrap" style="margin-bottom:12px"><label><input type="checkbox" id="fThink"> Think deeply, then let the next agent check its answer</label></div>
  <label id="fLimWrap">Stop using it at this usage % <input id="fLim" type="number" min="1" max="100" value="60"></label>
  <div id="fErr" class="bad" role="alert"></div>
  <div class="actions"><button id="fCancel">Cancel</button><button id="fSave" class="primary">Save</button></div>
</dialog>

<dialog id="sign">
  <h3 id="sTitle">Sign in</h3>
  <p id="sText"></p>
  <div class="coderow">
    <label>Code, only if the sign-in page shows one <input id="sCode" autocomplete="off"></label>
    <button id="sSend">Submit</button>
  </div>
  <div class="actions"><button id="sOpen">Open sign-in page</button><button id="sCancel">Close</button></div>
</dialog>
<div id="toast" hidden role="status"></div>

<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
let S = null, picked = [], edits = [], dirty = false, dragName = null, view = 'chat', signName = null, sawSign = false, editing = null, toastTimer = 0;
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const send = (cmd, extra) => vscode.postMessage(Object.assign({ cmd }, extra || {}));
const btn = (label, cls, fn) => { const b = el('button', cls, label); b.addEventListener('click', fn); return b; };
const pad = n => (n < 10 ? '0' : '') + n;
function dur(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm ' + pad(s % 60) + 's';
  return Math.floor(s / 3600) + 'h ' + pad(Math.floor(s % 3600 / 60)) + 'm';
}
function resets(ts) {
  const m = Math.round((ts - Date.now()) / 60000);
  if (!ts || m <= 0) return '';
  if (m < 60) return 'Resets in ' + m + ' min';
  if (m < 2880) return 'Resets in ' + Math.floor(m / 60) + 'h ' + pad(m % 60) + 'm';
  return 'Resets in ' + Math.round(m / 1440) + ' days';
}
function toast(text) {
  const t = $('toast'); t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
}
const STATE = {
  working: ['Working', 'info'], ready: ['Ready', 'ok'], limited: ['Limit reached', 'warn'], paused: ['Paused at limit', 'warn'],
  login: ['Sign-in needed', 'bad'], missing: ['Not installed', 'bad'], unknown: ['Checking', 'muted'], signing: ['Signing in', 'info'],
};
const KIND = { start: ['Started', 'info'], switch: ['Switched', 'warn'], done: ['Done', 'ok'], fail: ['Failed', 'bad'], skip: ['Skipped', 'warn'], stop: ['Stopped', 'muted'] };
const PROVIDER = { claude: 'Claude Code', gemini: 'Antigravity', grok: 'Grok' };

function updStatus() {
  const t = S.task;
  $('status').textContent = t ? 'Working on ' + t.account : 'Idle';
  $('sub').textContent = t ? t.type + ' task: ' + t.task : 'Nothing is running.';
  $('chatinfo').textContent = S.chat.turns ? S.chat.turns + (S.chat.turns === 1 ? ' message' : ' messages') + ' remembered \u00b7 follow-ups stay with ' + (S.chat.last || 'the same agent')
    : '';
  $('tDot').hidden = !S.busy;
  $('cStatus').classList.toggle('on', !!t);
  const groups = document.querySelectorAll('#feed .steps'); groups.forEach((g, i) => g.classList.toggle('live', S.busy && i === groups.length - 1));
  $('clear').disabled = S.busy;
  $('composer').classList.toggle('busy', !!t);
  $('run').hidden = S.busy; $('stop').hidden = !S.busy;
  $('folder').textContent = t ? t.account + ' is working now' : S.folder ? 'Works in: ' + S.folder : 'Open a folder first (File, Open Folder)';
  $('folder').classList.toggle('bad', !S.folder);
  $('run').disabled = !S.folder;
  picked = picked.filter(n => S.accounts.some(a => a.name === n));
  const ag = $('agents'); ag.textContent = ''; ag.append('Agents');
  const chip = (label, on, title, fn) => { const b = btn(label, 'role' + (on ? ' on' : ''), fn); b.setAttribute('aria-pressed', String(on)); b.title = title; ag.append(b); };
  chip('Auto', !picked.length, 'The router chooses one agent for you', () => { picked = []; updStatus(); });
  S.accounts.forEach(a => chip(a.name, picked.includes(a.name), 'Pick one to use only this agent. Pick two or more and they split the work and run at the same time.',
    () => { picked = picked.includes(a.name) ? picked.filter(n => n !== a.name) : picked.concat(a.name); updStatus(); }));
  if (picked.length > 1) ag.append(el('small', '', 'Team of ' + picked.length + ': ' + picked[0] + ' plans the split, then all work together'));
  tick();
}
function show(v) {
  view = ['usage', 'settings'].includes(v) ? v : 'chat'; document.body.classList.toggle('chat', view === 'chat');
  $('vUsage').hidden = view !== 'usage'; $('vChat').hidden = view !== 'chat'; $('vSet').hidden = view !== 'settings';
  [['tUsage', 'usage'], ['tChat', 'chat'], ['tSet', 'settings']].forEach(p => { const on = p[1] === view; $(p[0]).classList.toggle('on', on); $(p[0]).setAttribute('aria-selected', String(on)); });
  if (view === 'chat' && !document.querySelector('dialog[open]')) { const f = $('feed'); f.scrollTop = f.scrollHeight; $('task').focus(); }
}
function sym(provider, small) {
  const s = el('span', 'sym ' + (provider === 'gemini' ? 'gemini' : 'claude') + (small ? ' small' : ''));
  s.append($(provider === 'gemini' ? 'symgemini' : provider === 'grok' ? 'symgrok' : 'symclaude').content.cloneNode(true));
  s.title = PROVIDER[provider] || provider;
  return s;
}
function updRoute() {
  const f = $('flow'); f.textContent = '';
  S.accounts.forEach((a, i) => {
    if (i) f.append(el('span', 'arrow', '\u2192'));
    const st = STATE[a.state] || STATE.unknown, usable = a.state === 'working' || a.state === 'ready';
    const h = el('div', 'hop ' + (a.state === 'working' ? 'working' : usable ? '' : 'off')), d = el('div');
    const top = a.bars.reduce((m, b) => Math.max(m, b.pct), -1);
    d.append(el('b', '', a.name), el('small', st[1], st[0] + (top >= 0 ? ' \u00b7 ' + top + '% used' : '')));
    h.append(sym(a.provider, true), d); f.append(h);
  });
  if (!S.accounts.length) f.append(el('div', 'empty', 'No accounts yet.'));
  const sw = S.events.find(e => e.kind === 'switch' || e.kind === 'skip');
  const d = sw && new Date(sw.t);
  $('last').textContent = sw ? 'Last change, ' + d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ': ' + sw.text
    : 'A task goes to the first available account that handles its type, then moves along this order when one is at its limit or signed out. No changes so far.';
}
const when = t => { const x = new Date(t); return x.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + pad(x.getHours()) + ':' + pad(x.getMinutes()); };
const provOf = name => { const a = S && S.accounts.find(x => x.name === name); return a ? a.provider : 'claude'; };
function updFiles() {
  const w = $('files'); w.textContent = '';
  (S.files || []).forEach(f => { const r = el('div', 'srow'), id = el('div', 'id'); id.append(el('b', '', f.file), el('small', '', (f.created ? 'Created by ' : 'Changed by ') + f.account + ' \u00b7 ' + when(f.t))); id.title = f.file; r.append(sym(provOf(f.account), true), id); w.append(r); });
  if (!(S.files || []).length) w.append(el('div', 'empty', 'Nothing yet. When an account creates or changes a file in this project, it is listed here with the account name. Antigravity does not report its file changes, so it does not appear.'));
}
function updSettings() {
  const w = $('sAccts');
  const open = document.activeElement; // a model list that is open must not be redrawn under the user
  if (!dragName && !(open && open.tagName === 'SELECT' && w.contains(open))) {
    w.textContent = '';
    const names = S.accounts.map(a => a.name);
    const reorder = (name, to) => { const l = names.filter(n => n !== name); l.splice(Math.max(0, Math.min(l.length, to)), 0, name); if (l.join('\n') !== names.join('\n')) send('orderAccounts', { names: l }); };
    const clear = () => w.querySelectorAll('.above,.below').forEach(x => x.classList.remove('above', 'below'));
    S.accounts.forEach((a, i) => {
      const state = a.signin && a.signin.status === 'waiting' ? 'signing' : a.state, st = STATE[state] || STATE.unknown;
      const usable = a.state === 'ready' || a.state === 'working';
      const c = el('div', 'acct ' + (a.provider === 'gemini' ? 'gemini' : 'claude') + (a.state === 'working' ? ' live' : usable ? '' : ' off'));
      const r1 = el('div', 'r1'), r2 = el('div', 'r2'), id = el('div', 'id'), links = el('div', 'links');
      const grip = el('span', 'grip', '\u22ee\u22ee'); grip.title = 'Drag to change the order';
      grip.addEventListener('mousedown', () => { c.draggable = true; });
      c.addEventListener('dragstart', e => { dragName = a.name; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', a.name); setTimeout(() => c.classList.add('drag'), 0); });
      c.addEventListener('dragend', () => { dragName = null; c.draggable = false; clear(); updSettings(); });
      c.addEventListener('dragover', e => { if (!dragName || dragName === a.name) return; e.preventDefault(); const r = c.getBoundingClientRect(), below = e.clientY > r.top + r.height / 2; clear(); c.classList.add(below ? 'below' : 'above'); });
      c.addEventListener('drop', e => { if (!dragName || dragName === a.name) return; e.preventDefault(); const r = c.getBoundingClientRect(), below = e.clientY > r.top + r.height / 2, name = dragName;
        const at = names.filter(n => n !== name).indexOf(a.name) + (below ? 1 : 0); dragName = null; reorder(name, at); });
      const arrows = el('div', 'arrows'), up = btn('\u25b2', '', () => reorder(a.name, i - 1)), down = btn('\u25bc', '', () => reorder(a.name, i + 1));
      up.setAttribute('aria-label', 'Move ' + a.name + ' up'); down.setAttribute('aria-label', 'Move ' + a.name + ' down'); up.disabled = i === 0; down.disabled = i === names.length - 1;
      arrows.append(up, down);
      id.append(el('b', '', a.name), el('small', '', (PROVIDER[a.provider] || a.provider) + ' \u00b7 ' + (a.email || 'Not signed in')));
      const pill = el('span', 'pill ' + st[1]); pill.append(el('i'), document.createTextNode(st[0]));
      links.append(btn('Edit', 'link', () => openForm(a)), btn('Remove', 'link', () => send('removeAccount', { name: a.name })));
      if (state === 'signing') links.append(btn('Continue sign-in', 'link', () => openSign(a.name)));
      else if (a.state !== 'missing' && (!a.signedIn || a.state === 'login')) links.append(btn('Sign in', 'link', () => { send('signin', { name: a.name }); openSign(a.name); }));
      else if (a.signedIn) links.append(btn('Sign out', 'link', () => send('signout', { name: a.name })));
      r1.append(grip, el('span', 'rank', pad(i + 1)), sym(a.provider), id, pill, links, arrows);
      r2.append(el('span', 'cap', 'Gets'));
      [['heavy', 'Hard work', 'Building features, fixing bugs, big changes'], ['helper', 'Small jobs', 'Reviews, tests, quick questions'], ['docs', 'Writing', 'README, comments, documentation']].forEach(x => {
        const on = a.roles.includes(x[0]), b = btn(x[1], 'role' + (on ? ' on' : ''), () => send('setRoles', { name: a.name, roles: on ? a.roles.filter(r => r !== x[0]) : a.roles.concat(x[0]) }));
        b.title = x[2]; b.setAttribute('aria-pressed', String(on)); r2.append(b);
      });
      const lim = el('label', 'lim', 'Use up to'), range = el('input'), val = el('b', '', a.limit + '%');
      range.type = 'range'; range.min = 5; range.max = 100; range.step = 5; range.value = a.limit; range.title = 'Stop using ' + a.name + ' when its usage reaches this';
      range.addEventListener('input', () => { val.textContent = range.value + '%'; });
      range.addEventListener('change', () => send('setLimit', { name: a.name, limit: Number(range.value) }));
      lim.append(range, val);
      const ml = el('label', 'lim', 'Model'), ms = document.createElement('select'); fillModels(ms, a.models, a.provider, a.model);
      ms.title = 'Which model ' + a.name + ' uses'; ms.addEventListener('change', () => { send('setModel', { name: a.name, model: ms.value }); ms.blur(); }); ml.append(ms);
      r2.append(el('span', 'spacer'), ml, lim);
      c.append(r1, r2); w.append(c);
    });
    if (!S.accounts.length) w.append(el('div', 'empty', 'No accounts yet. Use Add account to connect one.'));
  }
  const f = $('sFolders'); f.textContent = '';
  const frow = (path, note, cls, remove) => { const r = el('div', 'srow'), id = el('div', 'id'); id.append(el('b', '', path), el('small', cls, note)); id.title = path; r.append(id); if (remove) r.append(btn('Remove', 'link', () => send('removeFolder', { path }))); f.append(r); };
  frow(S.folderPath || 'No project open', S.folderPath ? 'The open project. Always included.' : 'Open a folder first (File, Open Folder).', S.folderPath ? '' : 'bad', false);
  S.prefs.folders.forEach(x => frow(x.path, x.ok ? 'Read and change files' : 'Not found right now, for example a drive that is unplugged. Skipped until it is back.', x.ok ? '' : 'warn', true));
  $('gProjLabel').textContent = 'For this project only' + (S.folder ? ' (' + S.folder + ')' : '');
  if (!dirty) { $('gAll').value = S.prefs.guide; $('gProj').value = S.prefs.projectGuide; $('mem').value = S.prefs.memory.join('\n'); }
  $('cCount').textContent = S.chat.turns ? 'This chat has ' + S.chat.turns + (S.chat.turns === 1 ? ' message' : ' messages') : 'No messages in this chat yet';
  $('clear2').disabled = S.busy || !S.chat.turns;
}
function savePrefs() { dirty = false; send('savePrefs', { guide: $('gAll').value, projectGuide: $('gProj').value, memory: $('mem').value }); }
function tick() { const t = S && S.task; $('timer').textContent = t ? dur(Date.now() - t.started) : ''; $('cStatus').textContent = t ? t.account + ' working \u00b7 ' + dur(Date.now() - t.started) : S ? S.totals.ready + ' of ' + S.accounts.length + ' agents ready' : ''; }
function updTiles() {
  const w = $('tiles'); w.textContent = '';
  const add = (v, label) => { const t = el('div', 'tile'); t.append(el('b', '', v), el('span', '', label)); w.append(t); };
  add(S.totals.ready + ' of ' + S.accounts.length, 'accounts ready');
  add(String(S.totals.done), 'tasks completed');
  add(String(S.totals.switches), 'account switches');
}
function meter(b) {
  const w = el('div', 'meter'), row = el('div', 'row');
  row.append(el('span', '', b.label), el('b', '', b.pct + '% used'));
  const track = el('div', 'track'), fill = el('div', 'fill');
  const over = b.limit != null && b.pct >= b.limit;
  track.classList.add(b.pct >= 90 ? 'bad' : over || b.pct >= 75 ? 'warn' : 'ok');
  fill.style.width = Math.min(100, b.pct) + '%';
  track.append(fill);
  const notes = [];
  if (b.limit != null && b.limit < 100) {
    const m = el('div', 'mark'); m.style.left = b.limit + '%'; track.append(m);
    notes.push('Stops at ' + b.limit + '%');
  }
  if (resets(b.reset)) notes.push(resets(b.reset));
  w.append(row, track, el('div', 'note', notes.join(' · ')));
  return w;
}
function card(a, i) {
  const state = a.signin && a.signin.status === 'waiting' ? 'signing' : a.state;
  const st = STATE[state] || STATE.unknown, c = el('div', 'card ' + state);
  const top = el('div', 'top'), pill = el('span', 'pill ' + st[1]);
  pill.append(el('i'), document.createTextNode(st[0]));
  const name = el('div', 'name', a.name); name.title = a.name;
  const id = el('div', 'id'); id.append(name, el('small', '', (PROVIDER[a.provider] || a.provider) + ' \u00b7 priority ' + (i + 1)));
  top.append(sym(a.provider), id, pill);
  const who = el('div', 'who');
  const mail = el('div', 'mail', a.email || (a.state === 'missing' ? 'Program not found on this computer' : a.state === 'unknown' ? 'Checking sign-in' : 'Not signed in'));
  mail.title = a.email || '';
  const sub = el('div', 'sub', [a.model ? 'model: ' + a.model : '', a.plan ? a.plan + ' plan' : '', a.configDir].filter(Boolean).join(' · '));
  sub.title = a.configDir || '';
  who.append(mail, sub);
  const roles = el('div', 'roles'); roles.append(document.createTextNode('Handles'));
  (a.roles.length ? a.roles : ['fallback only']).forEach(r => roles.append(el('span', 'chip', r)));
  if (a.think) roles.append(el('span', 'chip', 'thinks deeply'));
  c.append(top, who, roles);
  if (a.bars.length) a.bars.forEach(b => c.append(meter(b)));
  else c.append(el('div', 'note', (a.provider === 'claude' ? 'Usage appears after this account runs a task.' : 'Usage is not reported yet.') + ' Stops at ' + a.limit + '%.'));
  const stats = el('div', 'stats'), n = a.done + a.failed;
  const cell = (v, l) => { const d = el('div'); d.append(el('b', '', v), el('span', '', l)); stats.append(d); };
  cell(String(a.done), 'tasks done');
  cell(n ? Math.round(a.done / n * 100) + '%' : '–', 'success');
  cell(a.done ? dur(a.ms / a.done) : '–', 'avg time');
  const foot = el('div', 'foot'); foot.append(el('span'));
  if (state === 'signing') foot.append(btn('Continue sign-in', 'primary', () => openSign(a.name)));
  else if (a.state !== 'missing' && (!a.signedIn || a.state === 'login')) foot.append(btn('Sign in', 'primary', () => { send('signin', { name: a.name }); openSign(a.name); }));
  c.append(stats, foot);
  return c;
}
function updAccounts() {
  const g = $('grid'); g.textContent = '';
  S.accounts.forEach((a, i) => g.append(card(a, i)));
  if (!S.accounts.length) g.append(el('div', 'empty', 'No accounts yet. Use Add account to connect one.'));
}
function updLog() {
  const w = $('log'); w.textContent = '';
  if (!S.events.length) { w.append(el('div', 'empty', 'No activity yet. Run a task and each step will appear here.')); return; }
  const ul = el('ul', 'log');
  S.events.forEach(e => {
    const k = KIND[e.kind] || ['Note', 'muted'], li = el('li'), d = new Date(e.t);
    li.append(el('time', '', pad(d.getHours()) + ':' + pad(d.getMinutes())), el('span', 'kind ' + k[1], k[0]), el('span', 'what', e.text));
    ul.append(li);
  });
  w.append(ul);
}

// Small, safe formatter for replies: builds elements with text only, never HTML.
function inline(parent, text) {
  const re = /(\x60[^\x60]+\x60|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g; let i = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > i) parent.append(text.slice(i, m.index));
    const t = m[0];
    if (t.charCodeAt(0) === 96) parent.append(el('code', '', t.slice(1, -1)));
    else if (t[0] === '*') parent.append(el('strong', '', t.slice(2, -2)));
    else parent.append(t.slice(1, t.indexOf(']')));
    i = re.lastIndex;
  }
  if (i < text.length) parent.append(text.slice(i));
}
function md(text) {
  const box = el('div', 'md'); let list = null, code = null, table = null;
  const plain = c => c.replace(/[\x60*]/g, '').trim();
  String(text).split('\n').forEach(line => {
    let m;
    if (/^\s*\x60{3}/.test(line)) { if (code) code = null; else { code = el('pre'); box.append(code); } list = null; }
    else if (code) code.append(line + '\n');
    else if (/^\s*REMEMBER:/.test(line)) {}
    else if (/^\s*\|.*\|\s*$/.test(line)) {
      list = null;
      const cells = line.trim().slice(1, -1).split('|').map(c => c.trim());
      if (cells.every(c => /^:?-{2,}:?$/.test(c))) return;
      if (!table || box.lastChild !== table.parentNode) { table = el('table'); table.act = cells.some(c => /^agent$/i.test(plain(c))); const w = el('div', 'tw'); w.append(table); box.append(w); }
      const tr = el('tr'), head = !table.rows.length;
      cells.forEach(c => { const td = el(head ? 'th' : 'td'); inline(td, c); tr.append(td); });
      if (table.act) { // a next-steps table: each row can be handed to the agent it names
        const td = el(head ? 'th' : 'td', 'act'), who = !head && S && S.accounts.find(a => cells.some(c => plain(c).toLowerCase() === a.name.toLowerCase()));
        if (who) td.append(btn('Give to ' + who.name, 'nav', () => { if (S.busy) return toast('Wait for the current task to finish.'); send('run', { task: plain(cells[0]), type: 'auto', account: who.name }); }));
        tr.append(td);
      }
      table.append(tr);
    }
    else if ((m = /^\s*(#{1,4})\s+(.*)$/.exec(line))) { list = null; const h = el('div', 'h'); inline(h, m[2]); box.append(h); }
    else if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { list = null; box.append(el('hr')); }
    else if ((m = /^\s*([-*\u2022]|\d+[.)])\s+(.*)$/.exec(line))) {
      const tag = /\d/.test(m[1]) ? 'OL' : 'UL';
      if (!list || list.tagName !== tag) { list = el(tag.toLowerCase()); box.append(list); }
      const li = el('li'); inline(li, m[2]); list.append(li);
    }
    else if (!line.trim()) list = null;
    else if (list && /^\s{2,}\S/.test(line)) { list.lastChild.append(' '); inline(list.lastChild, line.trim()); }
    else { list = null; const p = el('p'), lab = /^([A-Z][A-Za-z ]{1,18}:)\s+(.*)$/.exec(line.trim()); if (lab) p.append(el('strong', 'lab', lab[1]), ' '); inline(p, lab ? lab[2] : line.trim()); box.append(p); }
  });
  return box;
}
function feedItem(m) {
  let n;
  if (m.kind === 'task') { edits = []; n = el('div', 'msg you'); n.append(el('span', 'by', 'You'), document.createTextNode(m.text)); }
  else if (m.kind === 'answer') { n = el('div', 'msg ai answer'); n.append(el('span', 'by', 'Answer \u00b7 ' + (m.account || 'AI')), md(m.text)); }
  else if (m.kind === 'text') { n = el('div', 'ln think'); n.append(el('span', '', (m.team && m.account ? m.account + ': ' : '') + m.text)); }
  else if (m.kind === 'error') { n = el('div', 'msg err'); n.append(el('span', 'by bad', 'Problem'), document.createTextNode(m.text)); }
  else if (m.kind === 'tool' || m.kind === 'edit') { n = el('div', 'ln tool'); n.append(el('span', '', (m.team && m.account ? m.account + ': ' : '') + m.text)); if (m.kind === 'edit' && m.after != null) edits.push(m); }
  else { const k = KIND[m.kind] || ['Note', 'muted']; n = el('div', 'ln'); n.append(el('b', k[1], k[0]), el('span', '', m.text)); }
  const f = $('feed'); $('feedEmpty').hidden = true;
  if (n.classList.contains('ln')) { // what the AI is doing: kept folded under one line, opened by a click
    let g = f.lastElementChild;
    if (!g || !g.classList.contains('steps')) { g = el('details', 'steps'); g.append(el('summary')); f.append(g); }
    g.append(n);
    const c = g.children.length - 1, s = g.firstChild;
    s.textContent = ''; if (m.account) g.dataset.who = m.team ? 'Team' : m.account;
    s.append(el('b', '', (g.dataset.who ? g.dataset.who + ' \u00b7 ' : '') + 'Working details'), el('span', '', c + (c === 1 ? ' step' : ' steps') + ' \u00b7 ' + m.text.split('\n')[0]));
  } else f.append(n);
  if (m.kind === 'answer' && edits.length) { // what the AI really changed, taken from its edits, not from its own description
    const c = el('div', 'changes'); c.append(el('span', 'by', 'What changed \u00b7 before and after'));
    edits.forEach((e, i) => {
      const dd = el('details', 'chg'), g = el('div', 'ba'); dd.open = i === 0;
      const side = (label, cls, text) => { const w = el('div'); w.append(el('small', '', label), el('pre', cls, text)); return w; };
      g.append(side('Before', 'before', e.before || '(new file, nothing before)'), side('After', 'after', e.after || '(removed)'));
      dd.append(el('summary', '', e.file + '  \u2014  ' + (e.before ? 'changed by ' : 'created by ') + (e.account || 'AI')), g); c.append(dd);
    });
    f.append(c); edits = [];
  }
  f.scrollTop = f.scrollHeight;
}

function openForm(a) {
  editing = a ? a.name : null;
  $('fTitle').textContent = a ? 'Edit ' + a.name : 'Add account';
  $('fName').value = a ? a.name : '';
  $('fProv').value = a ? a.provider : 'claude'; $('fProv').disabled = !!a;
  $('fDir').value = a ? a.configDir || '' : '';
  const roles = a ? a.roles : ['helper'];
  $('fHeavy').checked = roles.includes('heavy'); $('fHelper').checked = roles.includes('helper'); $('fDocs').checked = roles.includes('docs');
  $('fThink').checked = !!(a && a.think);
  $('fLim').value = a ? a.limit : $('fProv').value === 'claude' ? 60 : 100;
  $('fErr').textContent = ''; formShape();
  $('form').showModal(); $('fName').focus();
}
// shortcut: fixed model lists, except Grok's which comes live from its program; update them when a service renames its models
const MODELS = { claude: ['fable', 'opus', 'sonnet', 'haiku'], grok: ['grok-4.7', 'grok-4.7-build-fast', 'grok-4.6', 'grok-4.5'],
  gemini: ['gemini-helium-xhigh', 'gemini-helium-high', 'gemini-helium-medium', 'gemini-helium-low', 'gemini-4-hydrogen-xhigh', 'gemini-4-hydrogen-high', 'gemini-4-hydrogen-medium', 'gemini-4-hydrogen-low'] };
function formShape() {
  $('fDirWrap').hidden = $('fThinkWrap').hidden = $('fProv').value !== 'claude';
  const a = editing && S ? S.accounts.find(x => x.name === editing) : null;
  fillModels($('fModel'), a ? a.models : [], $('fProv').value, a ? a.model : '');
}
function fillModels(s, live, provider, cur) {
  const list = live && live.length ? live : MODELS[provider] || [];
  s.textContent = '';
  [''].concat(list, list.includes(cur) || !cur ? [] : [cur]).forEach(m => { const o = document.createElement('option'); o.value = m; o.textContent = m || 'Default model'; s.append(o); });
  s.value = cur || '';
}
function openSign(name) { signName = name; sawSign = false; $('sCode').value = ''; updSign(); if (!$('sign').open) $('sign').showModal(); }
function updSign() {
  const d = $('sign'); if (!signName) return;
  const a = S && S.accounts.find(x => x.name === signName), si = a && a.signin;
  $('sTitle').textContent = 'Sign in to ' + signName;
  if (si) sawSign = true;
  if (!a || (!si && sawSign && a.signedIn)) { if (d.open) d.close(); if (a) toast(signName + ' is signed in' + (a.email ? ' as ' + a.email : '')); signName = null; return; }
  const failed = si && si.status === 'failed';
  $('sText').textContent = failed ? 'Sign-in did not finish. ' + (si.text || '')
    : 'A sign-in page is opening in your browser. Choose the account you want for ' + signName + ' and approve it. This window closes by itself when it is done.';
  $('sText').classList.toggle('bad', !!failed);
  $('sOpen').disabled = !(si && si.url); $('sSend').disabled = !si || failed;
}

$('run').addEventListener('click', () => {
  const t = $('task').value.trim();
  if (!t) { $('task').focus(); return; }
  send('run', { task: t, type: $('type').value, account: picked.length === 1 ? picked[0] : '', accounts: picked }); $('task').value = '';
});
$('mic').addEventListener('click', () => { $('task').focus(); send('dictate'); });
$('tUsage').addEventListener('click', () => show('usage'));
$('tChat').addEventListener('click', () => show('chat'));
$('tSet').addEventListener('click', () => show('settings'));
$('dUsage').addEventListener('click', () => show('usage'));
$('dSet').addEventListener('click', () => show('settings'));
$('addFolder').addEventListener('click', () => send('addFolder'));
$('gSave').addEventListener('click', savePrefs);
$('mSave').addEventListener('click', savePrefs);
$('clear2').addEventListener('click', () => send('newChat'));
['gAll', 'gProj', 'mem'].forEach(id => $(id).addEventListener('input', () => { dirty = true; }));
$('task').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('run').click(); } });
$('stop').addEventListener('click', () => send('stop'));
$('refresh').addEventListener('click', () => send('refresh'));
$('output').addEventListener('click', () => send('output'));
$('clear').addEventListener('click', () => send('newChat'));
$('add').addEventListener('click', () => openForm(null));
$('fProv').addEventListener('change', formShape);
$('fCancel').addEventListener('click', () => $('form').close());
$('fSave').addEventListener('click', () => send('saveAccount', { orig: editing, name: $('fName').value, provider: $('fProv').value, configDir: $('fDir').value,
  roles: ['heavy', 'helper', 'docs'].filter((r, i) => [$('fHeavy'), $('fHelper'), $('fDocs')][i].checked), limit: Number($('fLim').value), think: $('fThink').checked, model: $('fModel').value }));
$('sOpen').addEventListener('click', () => send('openUrl', { name: signName }));
$('sSend').addEventListener('click', () => { const c = $('sCode').value.trim(); if (c) { send('signinCode', { name: signName, code: c }); $('sCode').value = ''; } });
$('sCancel').addEventListener('click', () => $('sign').close());
$('sign').addEventListener('close', () => { if (signName) { send('signinCancel', { name: signName }); signName = null; } });

window.addEventListener('message', e => {
  const m = e.data;
  if (m.type === 'state') { S = m; updStatus(); updTiles(); updRoute(); updFiles(); updAccounts(); updSettings(); updLog(); updSign(); }
  else if (m.type === 'feed') feedItem(m.item);
  else if (m.type === 'feedAll') { const f = $('feed'), e = $('feedEmpty'); f.textContent = ''; e.hidden = false; f.append(e); m.items.forEach(feedItem); }
  else if (m.type === 'view') show(m.view);
  else if (m.type === 'formError') $('fErr').textContent = m.text;
  else if (m.type === 'prefsOk') toast(m.text);
  else if (m.type === 'formOk') { $('form').close(); toast(m.text); }
  else if (m.type === 'toast') toast(m.text);
});
$('wSym').append($('symapp').content.cloneNode(true));
$('bSym').append($('symapp').content.cloneNode(true));
show(view);
setInterval(tick, 1000);
send('ready');
</script></body></html>`;
