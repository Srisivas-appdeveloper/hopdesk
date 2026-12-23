const vscode = require('vscode');
const cp = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

let out, bar, ctx, teamMode = false, panel, treeChanged, task = null, busy = false, stopped = false;
const info = {}, needLogin = {}, logins = new Map(), signins = {}, signProcs = {};
const children = new Set(); // running CLI processes: one normally, several in team mode
let feed = [], filesLog = []; // filesLog: which account created or changed which file, for this workspace
// The running conversation for this workspace. turns: what was said. sessions: each account's own saved CLI
// session and how many turns it has seen, so a follow-up resumes it and is told what it missed.
let chat = { turns: [], sessions: {}, last: '' };
const saveChat = () => ctx.workspaceState.update('chat', { ...chat, turns: chat.turns.slice(-60), feed });
const transcript = turns => turns.map(t => `${t.role === 'user' ? 'User' : `Assistant (${t.account})`}: ${t.text}`).join('\n\n').slice(-12000);
// Settings kept for every project: the user's instructions, remembered notes and extra folders the AIs may use.
const prefs = () => ({ guide: '', memory: [], folders: [], ...ctx.globalState.get('prefs', {}) });
const setPrefs = async p => { await ctx.globalState.update('prefs', { ...prefs(), ...p }); push(); };
const folders = () => prefs().folders.filter(f => { try { return fs.statSync(f).isDirectory(); } catch { return false; } });
const lines = (t, max, each) => [...new Set(String(t || '').split('\n').map(x => x.trim().slice(0, each)).filter(Boolean))].slice(-max);
// What every account is told at the start of its session, and again whenever it changes.
function briefing() {
  const p = prefs(), g = String(ctx.workspaceState.get('guide', '')).trim(), parts = [], dirs = folders();
  if (p.guide.trim()) parts.push(`The user's standing instructions. Always follow them:\n${p.guide.trim()}`);
  if (g) parts.push(`The user's instructions for this project. Always follow them:\n${g}`);
  if (p.memory.length) parts.push(`Notes remembered from earlier chats:\n${p.memory.map(m => `- ${m}`).join('\n')}`);
  if (dirs.length) parts.push(`Besides the project folder, you may read and edit files in these folders when the task needs it: ${dirs.join(', ')}`);
  parts.push('How to write your final reply: the reader is not a programmer. Start with the result in one or two plain sentences. Then give the details as a short numbered list, one point per line. Use simple words, no jargon, and do not describe your own steps or thinking. If you fixed an error or bug, use three labelled lines: "Issue:" what was wrong, "Cause:" why it happened, "Fix:" what you changed. When you changed files, add a table with the columns File | Before | After. Use tables whenever you compare things.');
  parts.push('Do the whole job yourself in this session. You can run terminal commands here: builds, tests, adb and other device tools, installing and launching apps, and anything else the task needs. You can also use files outside the project. If something needs approval, just try it: the user is asked in a popup and you then continue. Never tell the user to open another session, to enable command access, or to run commands themselves, and never say this session cannot run commands without having tried.');
  parts.push(`Only when work truly remains after you have tried, or when the user asked for work to be shared out, end with a table headed "Next steps" with the columns Task | Agent | Why. Agent must be one of: ${accounts().map(a => a.name).join(', ')}. Each Task must be a complete instruction that agent could carry out on its own.`);
  parts.push('When the user asks you to remember something for later, or states a lasting preference, end your reply with a line of the form "REMEMBER: <one short sentence>". Otherwise never write such a line.');
  return `${parts.join('\n\n')}\n\n`;
}
const mark = t => crypto.createHash('sha1').update(t).digest('hex');
const LOST = /no conversation found|conversation "?[\w-]+"? not found/i;
const accounts = () => vscode.workspace.getConfiguration('hopdesk').get('accounts');
const usage = () => ctx.globalState.get('usage', {});
const setUsage = (name, u) => { const p = ctx.globalState.update('usage', { ...usage(), [name]: u }); push(); return p; };
const stats = () => ctx.globalState.get('stats', {});
const bump = (name, k, n = 1) => { const s = stats(), o = s[name] || {}; return ctx.globalState.update('stats', { ...s, [name]: { ...o, [k]: (o[k] || 0) + n } }); };
const events = () => ctx.globalState.get('events', []);
const post = m => { if (panel) panel.webview.postMessage(m); };
// The conversation shown in the dashboard: the task, each routing step, AI replies, tool use and errors.
const say = (kind, text, account, extra) => { const item = { kind, text: String(text).slice(0, 6000), account, ...extra, ...(teamMode && { team: true }) };
  if (kind === 'edit') { filesLog = [{ t: Date.now(), file: extra.file, account, created: !extra.before }, ...filesLog].slice(0, 40); ctx.workspaceState.update('files', filesLog); }
  feed.push(item); feed = feed.slice(-300); post({ type: 'feed', item }); };
const log = (kind, text) => { ctx.globalState.update('events', [{ t: Date.now(), kind, text }, ...events()].slice(0, 40)); say(kind, text); push(); };
const GROK = path.join(os.homedir(), '.grok', 'bin', 'grok'); // Grok installs itself here, often not on the editor's PATH
const cli = a => a.command || (a.provider === 'claude' ? 'claude' : a.provider === 'grok' ? (fs.existsSync(GROK) ? GROK : 'grok') : 'agy');
const dur = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`; };
const home = p => p.replace(/^~/, os.homedir());

function current(a) {
  const u = usage()[a.name];
  if (u && u.until > Date.now()) return u;
  // Antigravity reports its own usage windows; the fullest one counts against the limit.
  const q = a.provider === 'claude' ? [] : info[a.name]?.quota || [];
  return { pct: q.length ? Math.max(...q.map(b => b.pct)) : 0, until: 0 };
}
const available = a => { const u = current(a); return !u.blocked && u.pct < (a.limit ?? 100); };

const DOC = /^(readme|docs?|documentation|docstrings?|jsdoc|comments?|changelog|\S+\.mdx?)(\.\w+)?$/i;
const PREP = /\s+(?:for|in|into|to|at|on|of|about|with|from|that|which|explaining|describing|so)\s+/i;
const lastWord = s => s.trim().split(/\s+/).pop().replace(/^\W+|[^\w]+$/g, '');

// Type of one clause, or undefined if its leading verb is unknown.
function classifyClause(c) {
  c = c.trim().replace(/^(?:(?:please|can you|could you|i want you to|i want to|we need to|i need to|you should|let's|also|just|now|first|finally)\s+)+/i, '');
  const [, verb = '', rest = ''] = c.match(/^([\w-]+)\s*([\s\S]*)$/) || [];
  const v = verb.toLowerCase();
  if (/^(\w+\s+)?(is|are|isn't|aren't|doesn't|don't|fails?|crash(es)?)\b/i.test(rest)) return 'heavy'; // "test page is broken"
  if (/^(review|test|rename|format|lint|explain|describe|summari[sz]e)$/.test(v)) return 'helper';
  if (v === 'run' && /\b(tests?|lint(er)?|formatter)\b/i.test(rest)) return 'helper';
  if (v === 'document' || (v === 'comment' && !/^out\b/i.test(rest))) return 'docs';
  const phrases = rest.split(PREP);
  const head = lastWord(phrases[0]); // "the comments API" -> API
  if (/^(write|add|create|update|improve|edit|fix|correct|clean|rewrite|remove|translate|generate|expand)$/.test(v)) {
    if (DOC.test(head)) return 'docs';
    if (/^(typos?|spelling|grammar|wording|sections?|instructions?|steps?|notes?|examples?|paragraphs?|links?)$/i.test(head)
      && phrases.length > 1 && DOC.test(lastWord(phrases[phrases.length - 1]))) return 'docs';
    if (/^tests?$/i.test(head) && /^(write|add|create|generate)$/.test(v)) return 'helper';
    return 'heavy';
  }
  if (/^(implement|build|refactor|debug|make|change|move|delete|replace|migrate|upgrade|optimi[sz]e|deploy|integrate|convert|set|investigate|redesign)$/.test(v)) return 'heavy';
  return DOC.test(lastWord(c)) ? 'docs' : undefined;
}

// Mixed tasks go to the strongest type needed; anything unrecognised is heavy.
// "update the README: add this line" - text after a colon is detail of the action before it.
function classify(t) {
  const parts = s => s.split(/\s+(?:and|then)\s+|,+/i).filter(x => x.trim()).map(classifyClause);
  const types = t.split(/[;\n]+|[.!?]+(?:\s|$)/).flatMap(s => {
    const i = s.search(/:\s/);
    const lead = i < 0 ? [] : parts(s.slice(0, i)).filter(Boolean);
    return lead.length ? [...lead, ...parts(s.slice(i + 1)).slice(1)] : parts(i < 0 ? s : s.slice(i + 1));
  });
  return ['heavy', 'helper', 'docs'].find(x => types.includes(x)) || 'heavy';
}

function env(a) {
  const e = { ...process.env };
  if (a.provider === 'claude') {
    delete e.ANTHROPIC_API_KEY; // would override the subscription login
    if (a.configDir) e.CLAUDE_CONFIG_DIR = home(a.configDir);
    else delete e.CLAUDE_CONFIG_DIR; // blank = Claude Code's own default, not whatever the editor inherited
  }
  return e;
}

// Terminals merge env over the editor's own, so removed variables must be null to be unset.
function terminalEnv(a) {
  const e = env(a);
  for (const k of Object.keys(process.env)) if (!(k in e)) e[k] = null;
  return e;
}

// Reads Claude Code's rate_limit_event. utilization is a 0-1 fraction.
function readLimit(a, info) {
  const windows = Object.values(info.unifiedWindows || { x: info });
  let pct = 0, until = 0;
  for (const w of windows) {
    const p = (w.utilization || 0) * 100;
    const reset = (w.resetsAt || w.resets_at || info.resetsAt || 0) * 1000;
    if (p >= pct) { pct = p; until = reset; }
  }
  const blocked = info.status === 'rejected';
  if (blocked && info.resetsAt) until = info.resetsAt * 1000;
  setUsage(a.name, { pct: Math.round(pct), blocked, until: until || Date.now() + 5 * 3600e3 });
}

const AUTH = /not signed in|not authenticated|failed to authenticate|authentication_error|not logged in|please run \/login|invalid api key|oauth (session|token)[^\n]*(expired|revoked)/i;

// The AI programs cannot ask for approval when run from here, so the extension asks in a popup and runs the agent again with that allowed.
// A grant is what the user has allowed so far in one task: exact commands, extra folders, or everything.
const PARTS = /\s*(?:&&|\|\||;|\|)\s*/;
async function askAllow(a, kind, what, grant) {
  const g = { ...grant, n: (grant.n || 0) + 1 }, all = 'Allow everything for this task';
  if (g.n > 12) return null; // shortcut: stops asking after 12 popups in one task, raise it if real tasks need more
  if (kind === 'run') {
    const first = what.trim().split(/\s+/)[0], simple = !PARTS.test(what) && /^[\w.\/-]+$/.test(first), always = `Always allow "${first}" commands`;
    const pick = await vscode.window.showWarningMessage(`${a.name} wants to run a command`, { modal: true, detail: what.slice(0, 600) }, 'Allow', ...(simple ? [always] : []), all);
    if (pick === always) { const cfg = vscode.workspace.getConfiguration('hopdesk'), list = cfg.get('allowedCommands') || []; if (!list.includes(first)) await cfg.update('allowedCommands', [...list, first], vscode.ConfigurationTarget.Global); return g; }
    return pick === all ? { ...g, all: true } : pick ? { ...g, rules: [...new Set([...g.rules, what, ...what.split(PARTS)])] } : null;
  }
  const dir = kind === 'file' ? path.dirname(what) : '', keep = 'Always allow this folder';
  const pick = await vscode.window.showWarningMessage(`${a.name} wants to ${dir ? 'use a file outside the project' : 'do something it needs permission for'}`, { modal: true, detail: dir ? `${what}\n\n"Allow" gives it the folder ${dir} for this task.` : what }, ...(dir ? ['Allow', keep] : []), all);
  if (pick === keep) await setPrefs({ folders: [...new Set([...prefs().folders, dir])].slice(0, 20) });
  return pick === all ? { ...g, all: true } : pick ? { ...g, dirs: [...new Set([...g.dirs, dir])] } : null;
}

function exec(a, prompt, cwd, resume, extra = { rules: [], dirs: [], all: false }) {
  const claude = a.provider === 'claude', grok = a.provider === 'grok', stream = claude || grok; // Grok can speak Claude Code's line-by-line format
  const cmd = cli(a);
  const args = claude ? ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits']
    : grok ? ['-p', prompt, '--output-format', 'streaming-messages-json', '--permission-mode', 'acceptEdits']
    : ['-p', prompt, '--mode', 'accept-edits', '--output-format', 'json', '--print-timeout', '30m'];
  if (a.model) args.push(grok ? '-m' : '--model', a.model);
  if (claude && a.think) args.push('--effort', 'max');
  if (resume) args.push(claude ? '--resume' : grok ? '-r' : '--conversation', resume);
  const dirs = [...new Set([...folders(), ...extra.dirs])].filter(d => d !== cwd);
  if (claude && dirs.length) args.push('--add-dir', ...dirs);
  if (!claude && !(grok && resume)) dirs.forEach(d => args.push('--add-dir', d)); // Grok refuses --add-dir on a resumed session, which keeps its folders
  const allowed = vscode.workspace.getConfiguration('hopdesk').get('allowedCommands') || [];
  if (extra.all) claude ? args[args.indexOf('acceptEdits')] = 'bypassPermissions' : args.push(grok ? '--always-approve' : '--dangerously-skip-permissions');
  const rules = [...allowed.map(c => `Bash(${c}${claude ? ' ' : ''}*)`), ...extra.rules.map(r => `Bash(${r})`)];
  if (claude && rules.length) args.push('--allowedTools', ...rules);
  if (grok) [...rules, ...[cwd, ...dirs].map(d => `Edit(${d}/**)`)].forEach(r => args.push('--allow', r)); // real Grok ignores acceptEdits, so edits are allowed folder by folder
  return new Promise(resolve => {
    let buf = '', err = '', text = '', failed = false, session = '', denials = [];
    const child = cp.spawn(cmd, args, { cwd, env: env(a) });
    children.add(child);
    child.stdin.end(claude ? prompt : undefined);
    const line = l => {
      let m; try { m = JSON.parse(l); } catch { err += `${l}\n`; return; }
      if (m.session_id) session = m.session_id;
      if (m.type === 'rate_limit_event') readLimit(a, m.rate_limit_info || {});
      if (m.type === 'assistant')
        for (const c of m.message.content) {
          if (c.type === 'text') { out.appendLine(c.text); say('text', c.text, a.name); }
          if (c.type === 'tool_use') {
            const i = c.input || {}, label = `${c.name} ${String(i.file_path || i.target_file || i.command || i.pattern || i.path || '').split(`${cwd}/`).join('').slice(0, 140)}`.trim();
            const e = i.edits?.[0] || i; // file changes also carry the old and new text, for the before/after panel
            if (/^(Edit|Write|MultiEdit|write|search_replace|StrReplace|hashline_edit)$/.test(c.name)) say('edit', label, a.name, { file: label.replace(/^\S+ /, ''), before: String(e.old_string || e.old_str || '').slice(0, 2000), after: String(e.new_string ?? e.new_str ?? i.content ?? i.contents ?? '').slice(0, 2000) });
            else say('tool', label, a.name);
          }
        }
      if (m.type === 'result') { text = m.result || ''; failed = !!m.is_error; denials = m.permission_denials || []; }
    };
    child.stdout.on('data', d => {
      buf += d;
      if (!stream) return;
      const lines = buf.split('\n'); buf = lines.pop(); lines.forEach(line);
    });
    child.stderr.on('data', d => err += d);
    child.on('error', e => { children.delete(child); resolve({ ok: false, missing: e.code === 'ENOENT', text: `${cmd}: ${e.message}` }); });
    child.on('close', code => {
      children.delete(child);
      if (stream) line(buf);
      else {
        try { const j = JSON.parse(buf); text = j.response || ''; failed = j.status === 'ERROR'; session = j.conversation_id || ''; }
        catch { text = buf; }
        out.appendLine(text);
      }
      const ok = code === 0 && !failed && !!text;
      const all = `${err}\n${ok ? '' : text}`;
      // What was refused, if anything: a command to run, a file outside the project, or something else.
      let want = null, m;
      if (claude && denials.length && !extra.all) { const d = denials[0], i = d.tool_input || {}, f = i.file_path || i.path || i.notebook_path; want = d.tool_name === 'Bash' ? ['run', String(i.command || '')] : f ? ['file', String(f)] : ['other', `It tried to use "${d.tool_name}".`]; }
      else if (grok && !ok && session && (m = all.match(/permission required: (\w+) `([^`]+)` was not run/))) want = m[1] === 'Execute' ? ['run', m[2]] : m[1] === 'Edit' ? ['file', m[2]] : ['other', `${m[1]} ${m[2]}`];
      else if (!stream && !ok && !extra.all && (m = all.match(/required the "(\w+)" permission that headless mode cannot prompt/)))
        want = ['other', `It tried to ${m[1] === 'read_file' ? 'read a file outside the project folder' : m[1] === 'command' ? 'run a command' : `use "${m[1]}"`}. Antigravity can only be allowed everything at once: for this task it would read and change files and run commands without asking.\n\nTo avoid this next time, add that folder in Settings under folder access.`];
      if (want && !stopped) return askAllow(a, want[0], want[1], extra).then(g => resolve(g ? exec(a, stream && session ? 'You now have permission for what was refused. Continue the task.' : prompt, cwd, stream && session ? session : resume, g)
        : ok ? { ok, session, text } : { ok: false, session, text: `You did not allow what ${a.name} asked for, so it stopped.` }));
      const loggedOut = !ok && AUTH.test(all);
      const limited = !ok && !loggedOut && (current(a).blocked || /rate.?limit|usage limit|quota|RESOURCE_EXHAUSTED|429/i.test(all));
      resolve({ ok, limited, loggedOut, session, lost: !ok && !!resume && LOST.test(all), text: ok ? text : all.trim() || `exit code ${code}` });
    });
  });
}

// opts comes from the dashboard: { task, type, account }. Without it the command asks with input boxes.
async function run(opts) {
  if (busy) return vscode.window.showWarningMessage('A task is already running.');
  const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (!root) return vscode.window.showErrorMessage('Open a folder first.');
  let task_ = opts ? String(opts.task || '').trim() : await vscode.window.showInputBox({ prompt: 'Task', ignoreFocusOut: true });
  if (!task_) return;
  const at = mentions(task_); // "@name" typed in the message chooses the agent, and wins over the buttons
  if (at) task_ = at.task;
  let type = opts ? opts.type : await vscode.window.showQuickPick(['auto', 'heavy', 'helper', 'docs'], { placeHolder: 'Task type' });
  if (!type) return;
  const auto = !['heavy', 'helper', 'docs'].includes(type);
  if (auto) type = classify(task_);

  // Antigravity usage is only known by asking it, so ask before routing when it has a limit set.
  await Promise.all(accounts().filter(a => a.provider === 'gemini' && (a.limit ?? 100) < 100).map(probe));
  const team = [...new Set(at ? at.accounts : opts?.accounts || [])].map(n => accounts().find(a => a.name === n)).filter(Boolean);
  if (team.length > 1) return runTeam(task_, team, root, at?.parts);
  const match = a => (a.roles || []).includes(type) ? 0 : 1;
  const chosen = at ? at.accounts[0] : opts?.account;
  const only = chosen ? accounts().find(a => a.name === chosen) : null; // chosen by hand: no fallback
  const queue = only ? [only] : accounts().filter(available).sort((x, y) => match(x) - match(y));
  if (!queue.length) return vscode.window.showErrorMessage('All accounts are at their limit.');
  // A follow-up stays with the account that answered last, so it keeps its full memory, unless a type was chosen by hand.
  const stay = auto && !only ? queue.findIndex(a => a.name === chat.last) : -1;
  if (stay > 0) queue.unshift(...queue.splice(stay, 1));
  say('task', task_);
  const turn = (a, text) => { chat.turns.push({ role: 'user', text: task_.slice(0, 4000) }, { role: 'assistant', account: a.name, text }); chat.last = a.name; };
  for (const a of only ? [] : accounts().filter(a => !match(a) && !available(a))) {
    const u = current(a);
    log('skip', `${a.name} skipped: ${u.blocked ? 'usage limit reached' : `at ${u.pct}% of its ${a.limit ?? 100}% limit`}`);
  }

  busy = true; stopped = false; if (!opts) out.show(true);
  let settled = false, from = null;
  const short = task_.length > 90 ? `${task_.slice(0, 90)}…` : task_;
  const handoff = path.join(root, 'HANDOFF.md');
  const note = (a, status, text) => fs.appendFileSync(handoff,
    `\n## ${new Date().toISOString()} ${a.name} (${status})\nTask: ${task_}\n${text.slice(-1500)}\n`);
  try {
    for (const a of queue) {
      bar.text = `$(sync~spin) ${a.name}`;
      const started = Date.now();
      task = { task: short, type, account: a.name, started };
      if (from) { bump('_router', 'switches'); log('switch', `${from.name} → ${a.name}: ${from.why}`); }
      else log('start', `${a.name} started a ${type} task: ${short}`);
      from = null;
      out.appendLine(`\n=== ${type} task → ${a.name} ===`);
      // agy denies every shell command in print mode, and one denial ends the turn with no output.
      const noShell = ''; // Antigravity used to be told it has no shell; now a refused command opens the allow popup instead
      const mine = chat.sessions[a.name], brief = briefing();
      const prompt = resumed => {
        if (resumed) {
          const missed = transcript(chat.turns.slice(mine.seen));
          return `${noShell}${mine.brief === mark(brief) ? '' : brief}${missed ? `Since your last reply in this conversation, this happened with another assistant:\n${missed}\n\nCheck current files before editing.\n\n` : ''}${task_}`;
        }
        const past = transcript(chat.turns);
        return past
          ? `${noShell}${brief}You are continuing a conversation between the user and AI assistants working in this project. Conversation so far:\n${past}\n\nCheck current files before editing; earlier work may be partial.\n\nThe user's new message: ${task_}`
          : `${noShell}${brief}If HANDOFF.md exists, read its latest entry for context. Check current files before editing; earlier work may be partial.\n\nTask: ${task_}`;
      };
      let r = await exec(a, prompt(!!mine), root, mine?.id);
      if (r.lost && !stopped) { delete chat.sessions[a.name]; r = await exec(a, prompt(false), root); } // saved session is gone: start over with the transcript
      if (stopped) { settled = true; turn(a, '[Stopped by the user before finishing. Files may be partly changed.]'); note(a, 'stopped', 'Stopped by user.'); log('stop', `Stopped on ${a.name} after ${dur(Date.now() - started)}`); break; }
      if (r.missing) {
        out.appendLine(`${r.text}\nCLI not found, skipping ${a.name}.`);
        info[a.name] = { ...info[a.name], checked: true, installed: false };
        from = { name: a.name, why: 'CLI not installed' }; continue;
      }
      if (r.loggedOut) {
        out.appendLine(`${r.text}\nLogin needed, skipping ${a.name}.`);
        vscode.window.showWarningMessage(`${a.name} needs a new login. Run "Hopdesk: Log In Account".`);
        needLogin[a.name] = true;
        from = { name: a.name, why: 'login expired' }; continue;
      }
      note(a, r.ok ? 'done' : r.limited ? 'limit hit' : 'failed', r.text);
      if (!r.ok) say('error', r.text.slice(-1500), a.name);
      if (r.ok) {
        settled = true; delete needLogin[a.name];
        turn(a, r.text.slice(0, 4000));
        if (r.session) chat.sessions[a.name] = { id: r.session, seen: chat.turns.length, brief: mark(brief) };
        const notes = [...r.text.matchAll(/^\s*REMEMBER:\s*(.+)$/gm)].map(m => m[1]);
        if (notes.length) { await setPrefs({ memory: lines([...prefs().memory, ...notes].join('\n'), 50, 300) }); notes.forEach(n => say('note', `Saved to memory: ${n.trim().slice(0, 300)}`)); }
        await bump(a.name, 'done'); await bump(a.name, 'ms', Date.now() - started);
        log('done', `${a.name} finished in ${dur(Date.now() - started)}`);
        say('answer', r.text, a.name);
        // A "think deeply" account hands its answer to the next agent, which checks it independently.
        for (const v of a.think ? accounts().filter(x => x.name !== a.name && available(x) && !needLogin[x.name]) : []) {
          if (stopped) break;
          task = { ...task, account: v.name }; log('start', `${v.name} is checking ${a.name}'s answer`);
          const c = await exec(v, `${brief}Another AI agent, ${a.name}, has just handled this request in this project folder: ${task_}\n\nIts answer:\n${r.text.slice(0, 6000)}\n\nCheck that work independently. Read the files it changed. Run the project's tests or build if it has them and you can. Fix small mistakes yourself. Start your reply with a verdict (Correct, or Has problems), then say what you checked, then list anything wrong or still missing.`, root);
          if (c.ok) { say('answer', c.text, `check by ${v.name}`); chat.turns.push({ role: 'assistant', account: v.name, text: `[Check of ${a.name}'s answer]\n${c.text.slice(0, 3000)}` }); break; }
          if (c.missing || c.loggedOut || c.limited) continue; // that agent cannot work right now, so the next one checks
          if (!stopped) say('error', `The check did not finish: ${c.text.slice(-600)}`, v.name);
          break;
        }
        break; // the final reply, shown on its own; running commentary stays folded with the steps
      }
      out.appendLine(r.text);
      if (!r.limited) {
        settled = true; turn(a, '[Failed before finishing. Files may be partly changed.]'); await bump(a.name, 'failed'); log('fail', `${a.name} failed after ${dur(Date.now() - started)}`);
        vscode.window.showErrorMessage(`${a.name} failed. See Hopdesk output.`); break;
      }
      from = { name: a.name, why: 'usage limit reached' };
      if (!current(a).blocked) await setUsage(a.name, { pct: 100, blocked: true, until: Date.now() + 3600e3 });
    }
    if (!settled) {
      log('fail', `No account could run the task${from ? ` (${from.name}: ${from.why})` : ''}`);
      vscode.window.showErrorMessage('No account could run the task. See Hopdesk output.');
    }
  } catch (e) {
    vscode.window.showErrorMessage(`Hopdesk: ${e.message}`);
  } finally { busy = false; task = null; saveChat(); showBar(); push(); if (panel) probeAll(); }
}

// "@name" in a message picks the agent. One name: that agent alone. Several names, each followed by its own text:
// each agent gets that text as its part. Several names and one text: a team that splits it between them.
function mentions(text) {
  const names = accounts().map(a => a.name).sort((x, y) => y.length - x.length);
  if (!names.length) return null;
  const re = new RegExp(`(^|[\\s,;])@(${names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\w-])`, 'gi');
  const hits = [...text.matchAll(re)];
  if (!hits.length) return null;
  const found = hits.map((h, i) => ({ name: names.find(n => n.toLowerCase() === h[2].toLowerCase()),
    text: text.slice(h.index + h[0].length, hits[i + 1]?.index ?? text.length).replace(/^[\s,:;-]+|[\s,;]+$/g, '') }));
  const lead = text.slice(0, hits[0].index).trim(), order = [...new Set(found.map(f => f.name))];
  if (order.length > 1 && order.length === found.length && !lead && found.every(f => f.text))
    return { accounts: order, parts: found.map(f => f.text), task: found.map(f => `${f.name}: ${f.text}`).join('\n') };
  const task = [lead, ...found.map(f => f.text)].filter(Boolean).join(' ');
  return task ? { accounts: order, task } : null;
}

const SKILL = { heavy: 'hard coding work', helper: 'small jobs, tests and reviews', docs: 'writing and documentation' };
// Team mode: the first chosen agent splits the task into one part per agent, giving each the kind of work it is set
// up for, then all of them work at the same time in the same folder. One of them then runs and checks the whole
// result. given: parts the user already assigned with @names, so no planning. No fallback: a failed part is reported.
async function runTeam(task_, team, root, given) {
  const names = team.map(a => a.name), started = Date.now(), n = team.length;
  const noShell = () => '';
  busy = true; stopped = false; teamMode = true;
  say('task', task_);
  task = { task: task_.length > 90 ? `${task_.slice(0, 90)}…` : task_, type: 'team', account: names[0], accounts: [names[0]], started };
  log('start', `Team of ${n} started (${names.join(', ')}). ${given ? 'You gave each agent its part' : `${names[0]} is planning the split`}`);
  let done = 0;
  try {
    const past = transcript(chat.turns), brief = briefing(), ctxText = past ? `Conversation so far:\n${past}\n\n` : '';
    const strengths = team.map(a => `${a.name}: best at ${(a.roles || []).map(r => SKILL[r]).filter(Boolean).join(', ') || 'general work'}${a.provider === 'gemini' ? '; cannot run commands, only read and edit files' : ''}`).join('\n');
    const plan = given ? { ok: true, text: '' } : await exec(team[0], `${noShell(team[0])}${ctxText}You are planning work for a team of ${n} AI agents who will work at the same time in the same project folder: ${names.join(', ')}. Look at the project, then split the task below into exactly ${n} parts, one per agent. Give each agent the part it is best at:\n${strengths}\nKeep the parts similar in size where you can. Two parts must never edit the same file. Do not do the work and do not change any file. Reply with only these lines and nothing else:\n${names.map(x => `PART ${x}: <complete instruction for ${x}>`).join('\n')}\n\nTask: ${task_}`, root);
    const parts = given || names.map(x => (plan.text || '').match(new RegExp(`^\\s*\\**PART ${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\**:\\s*(.+)$`, 'mi'))?.[1]?.trim());
    if (stopped) { log('stop', 'Stopped while planning'); return; }
    if (!plan.ok || parts.some(x => !x)) {
      say('error', `${names[0]} could not split the task between the agents. ${plan.ok ? 'Its plan did not give every agent a part.' : plan.text.slice(-800)}`, names[0]);
      log('fail', 'Team stopped: no usable plan'); await bump(names[0], 'failed'); return;
    }
    const split = names.map((x, i) => `${x}: ${parts[i]}`).join('\n');
    say('answer', `**Plan: who does what**\n\n| Agent | Part |\n|---|---|\n${names.map((x, i) => `| ${x} | ${parts[i].replace(/\|/g, '/')} |`).join('\n')}`, given ? 'plan by you' : `plan by ${names[0]}`);
    task = { ...task, account: names.join(' + '), accounts: [...names] }; push();
    const results = await Promise.all(team.map(async (a, i) => {
      const t0 = Date.now();
      const r = await exec(a, `${noShell(a)}${brief}${ctxText}You are ${a.name}, one of ${n} AI agents working at the same time in this project folder on this task: ${task_}\n\nThe work is split like this:\n${split}\n\nDo only your part: ${parts[i]}\nDo not edit files that belong to another agent's part. The other agents are changing files right now, so read a file again just before you edit it.`, root);
      task = { ...task, accounts: task.accounts.filter(x => x !== a.name) }; push();
      if (r.ok) { done++; say('answer', r.text, a.name); await bump(a.name, 'done'); await bump(a.name, 'ms', Date.now() - t0); }
      else if (!stopped) { say('error', `${a.name} did not finish its part: ${r.loggedOut ? 'it needs to sign in again.' : r.limited ? 'it reached its usage limit.' : r.missing ? 'its program is not installed.' : r.text.slice(-800)}`, a.name); await bump(a.name, 'failed'); if (r.loggedOut) needLogin[a.name] = true; }
      return r;
    }));
    // One agent that can run commands and finished its own part now runs and checks the whole result.
    const checker = team.find((a, i) => a.provider !== 'gemini' && results[i].ok); let checked = '';
    if (checker && !stopped && vscode.workspace.getConfiguration('hopdesk').get('teamCheck') !== false) {
      task = { ...task, account: checker.name, accounts: [checker.name] }; log('start', `${checker.name} is running and checking the team's work`);
      const c = await exec(checker, `${brief}You are ${checker.name}. A team of AI agents has just worked on this task in this project folder: ${task_}\n\nThe work was split like this:\n${split}\n\nNow check the whole result. Read the files that were changed. Run the project's tests or build if it has them. Confirm that every part was really done and that the parts work together. Fix small problems yourself. In your reply give a table with the columns Part | Agent | Result, then list anything that is still wrong or that you could not check.`, root);
      if (c.ok) { checked = c.text; say('answer', c.text, `check by ${checker.name}`); }
      else if (!stopped) say('error', `The final check did not finish: ${c.loggedOut ? `${checker.name} needs to sign in again.` : c.limited ? `${checker.name} reached its usage limit.` : c.text.slice(-600)}`, checker.name);
    }
    chat.turns.push({ role: 'user', text: task_.slice(0, 4000) });
    results.forEach((r, i) => chat.turns.push({ role: 'assistant', account: names[i], text: r.ok ? `[My part: ${parts[i]}]\n${r.text.slice(0, 3000)}` : `[My part: ${parts[i]}] [Not finished. Files may be partly changed.]` }));
    if (checked) chat.turns.push({ role: 'assistant', account: checker.name, text: `[Final check of the team's work]\n${checked.slice(0, 3000)}` });
    chat.sessions = {}; chat.last = names[0]; // everyone starts the next message from the shared transcript
    log(stopped ? 'stop' : done === n ? 'done' : 'fail', stopped ? 'Team stopped by you' : `Team finished in ${dur(Date.now() - started)}: ${done} of ${n} parts done`);
  } catch (e) {
    vscode.window.showErrorMessage(`Hopdesk: ${e.message}`);
  } finally { busy = false; task = null; teamMode = false; saveChat(); showBar(); push(); if (panel) probeAll(); }
}

function showBar() {
  const next = accounts().find(available);
  bar.text = `$(hubot) ${next ? `${next.name} ${current(next).pct}%` : 'all limited'}`;
}

const pick = () => vscode.window.showQuickPick(accounts().map(a => ({ label: a.name, a })));

// Asks each CLI who is signed in. Claude: `auth status` JSON. agy: `login --status` text and `usage --json`.
const ask = (a, args) => new Promise(res => {
  const p = cp.execFile(cli(a), args, { env: env(a), timeout: 20000 }, (e, so, se) => res({ e, so: String(so), text: `${so}${se}` }));
  p.on('error', () => {}); p.stdin?.end();
});
async function probe(a) {
  const i = { checked: true, installed: true, loggedIn: null };
  const r = await ask(a, a.provider === 'claude' ? ['auth', 'status'] : a.provider === 'grok' ? ['models'] : ['login', '--status']);
  if (r.e?.code === 'ENOENT') i.installed = false;
  else if (a.provider === 'claude') {
    try { const j = JSON.parse(r.so); i.loggedIn = !!j.loggedIn; i.email = j.email; i.plan = j.subscriptionType; } catch {}
  } else if (a.provider === 'grok') { i.models = [...r.text.matchAll(/^\s*[-*] (\S+)/gm)].map(x => x[1]); i.loggedIn = !r.e && !/not authenticated|not signed in/i.test(r.text); } // Grok has no status command; listing models says whether it is signed in
  else {
    i.loggedIn = !r.e;
    i.email = (r.text.match(/Signed in as (\S+@\S+)/) || [])[1];
    try {
      const q = JSON.parse((await ask(a, ['usage', '--json'])).so);
      i.quota = q.command.data.groups.flatMap(g => g.buckets).map(b => ({
        label: b.window === '5h' ? '5-hour usage' : b.window === 'weekly' ? 'Weekly usage' : b.name,
        pct: Math.round((1 - b.remaining_fraction) * 100), reset: Date.parse(b.reset_time) })).sort((x, y) => x.reset - y.reset);
    } catch {}
  }
  info[a.name] = i;
  if (i.loggedIn) delete needLogin[a.name];
}
const probeAll = () => Promise.all(accounts().map(probe)).then(push, push);

function stateOf(a) {
  const u = current(a), i = info[a.name] || {};
  if (task?.account === a.name || task?.accounts?.includes(a.name)) return 'working';
  if (i.installed === false) return 'missing';
  if (i.loggedIn === false || needLogin[a.name]) return 'login';
  if (u.blocked) return 'limited';
  if (u.pct >= (a.limit ?? 100)) return 'paused';
  return i.checked ? 'ready' : 'unknown';
}
function snapshot() {
  const st = stats();
  const list = accounts().map(a => {
    const u = current(a), i = info[a.name] || {}, s = st[a.name] || {};
    const bars = a.provider === 'claude'
      ? (u.until ? [{ label: 'Usage', pct: u.pct, limit: a.limit ?? 100, reset: u.until }] : [])
      : (i.quota || []).map(b => ({ ...b, limit: a.limit ?? 100 }));
    return { name: a.name, provider: a.provider, roles: a.roles || [], state: stateOf(a), email: i.email || '', plan: i.plan || '',
      signedIn: i.loggedIn === true, signin: signins[a.name] || null, limit: a.limit ?? 100, configDir: a.provider === 'claude' ? a.configDir || '' : '',
      think: !!a.think, model: a.model || '', models: i.models || [], bars, done: s.done || 0, failed: s.failed || 0, ms: s.ms || 0 };
  });
  const p = prefs();
  return { task, busy, chat: { turns: chat.turns.length / 2, last: chat.last }, folder: vscode.workspace.workspaceFolders?.[0]?.name || '',
    files: filesLog,
    folderPath: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '',
    prefs: { guide: p.guide, projectGuide: ctx.workspaceState.get('guide', ''), memory: p.memory, folders: p.folders.map(f => ({ path: f, ok: folders().includes(f) })) }, accounts: list, events: events(),
    totals: { ready: list.filter(a => a.state === 'ready' || a.state === 'working').length,
      done: list.reduce((n, a) => n + a.done, 0), switches: (st._router || {}).switches || 0 } };
}
function push() { post({ type: 'state', ...snapshot() }); treeChanged?.fire(); }

// Sidebar list (activity bar icon): one row per account with its live state. Opening it brings up the workspace.
const STATE_TEXT = { working: 'Working', ready: 'Ready', limited: 'Limit reached', paused: 'Paused at limit', login: 'Sign-in needed', missing: 'Not installed', unknown: 'Checking' };
const STATE_COLOR = { working: 'charts.blue', ready: 'charts.green', limited: 'charts.yellow', paused: 'charts.yellow', login: 'charts.red', missing: 'charts.red' };
function sidebar(c) {
  treeChanged = new vscode.EventEmitter();
  const view = vscode.window.createTreeView('hopdesk.accounts', { treeDataProvider: {
    onDidChangeTreeData: treeChanged.event,
    getTreeItem: x => x,
    getChildren: () => accounts().map(a => {
      const s = stateOf(a), item = new vscode.TreeItem(a.name);
      item.description = [STATE_TEXT[s], info[a.name]?.email].filter(Boolean).join(' · ');
      item.iconPath = new vscode.ThemeIcon(s === 'working' ? 'sync~spin' : 'circle-filled', STATE_COLOR[s] ? new vscode.ThemeColor(STATE_COLOR[s]) : undefined);
      item.command = { command: 'hopdesk.dashboard', title: 'Open Hopdesk' };
      return item;
    }) } });
  view.onDidChangeVisibility(e => { if (e.visible) openDashboard(); });
  c.subscriptions.push(view, treeChanged);
}

async function login(name) {
  const a = name ? accounts().find(x => x.name === name) : (await pick())?.a;
  if (!a) return;
  const t = vscode.window.createTerminal({ name: a.name, env: terminalEnv(a) });
  logins.set(t, a);
  t.show(); t.sendText(a.command ? `"${a.command}"` : cli(a));
}

const setAccounts = list => vscode.workspace.getConfiguration('hopdesk').update('accounts', list, vscode.ConfigurationTarget.Global);

// Adds or edits an account from the dashboard form. Returns an error message, or '' when saved.
async function saveAccount(m) {
  const list = accounts(), old = m.orig ? list.find(a => a.name === m.orig) : null;
  const name = String(m.name || '').trim();
  if (m.orig && !old) return 'That account no longer exists.';
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]{0,29}$/.test(name)) return 'Use a name of letters, numbers, spaces, dashes or underscores.';
  if (list.some(a => a !== old && a.name.toLowerCase() === name.toLowerCase())) return 'Another account already has that name.';
  const provider = old ? old.provider : ['gemini', 'grok'].includes(m.provider) ? m.provider : 'claude', label = provider === 'grok' ? 'Grok' : 'Antigravity';
  if (!old && list.length >= 6) return 'You can have up to 6 agents. Remove one first.';
  if (!old && provider !== 'claude' && list.some(a => a.provider === provider)) return `${label} keeps one sign-in per computer, so only one ${label} account can be added.`;
  const a = { ...old, name, provider, roles: ['heavy', 'helper', 'docs'].filter(r => Array.isArray(m.roles) && m.roles.includes(r)) };
  const model = String(m.model || '').trim();
  if (model && !/^[\w.:\[\]-]{1,60}$/.test(model)) return 'That model name is not valid.';
  if (model) a.model = model; else delete a.model;
  if (provider === 'claude') {
    if (m.think) a.think = true; else delete a.think;
    const dir = String(m.configDir || '').trim() || `~/.claude-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    if (!/^(~\/|\/)[^\r\n]+$/.test(dir)) return 'The login folder must start with ~/ or /.';
    const clash = list.find(x => x !== old && x.provider === 'claude' && home(x.configDir || '~/.claude') === home(dir));
    if (clash) return `${clash.name} already uses that login folder, so both would be the same account.`;
    a.configDir = dir;
  }
  const limit = Math.round(Number(m.limit ?? (provider === 'claude' ? NaN : old?.limit ?? 100)));
  if (!(limit >= 1 && limit <= 100)) return 'The usage limit must be between 1 and 100.';
  a.limit = limit;
  if (old && old.name !== name) {
    for (const key of ['usage', 'stats']) { const o = { ...ctx.globalState.get(key, {}) }; if (o[old.name]) { o[name] = o[old.name]; delete o[old.name]; await ctx.globalState.update(key, o); } }
    info[name] = info[old.name]; delete info[old.name];
  }
  await setAccounts(old ? list.map(x => x === old ? a : x) : [...list, a]);
  return '';
}
async function removeAccount(a) {
  const yes = await vscode.window.showWarningMessage(`Remove ${a.name} from Hopdesk?`, { modal: true, detail: 'Its sign-in stays on this computer. Only the router stops using it.' }, 'Remove');
  if (yes === 'Remove') setAccounts(accounts().filter(x => x.name !== a.name));
}

// Browser sign-in with no terminal: the CLI opens the sign-in page itself and finishes when the browser is done.
function signIn(a) {
  if (signProcs[a.name]) return;
  const set = s => { signins[a.name] = { status: 'waiting', url: '', text: '', ...signins[a.name], ...s }; push(); };
  let text = '', p;
  try {
    if (a.provider === 'claude' && a.configDir) fs.mkdirSync(home(a.configDir), { recursive: true });
    p = cp.spawn(cli(a), a.provider === 'claude' ? ['auth', 'login'] : ['login'], { env: env(a) });
  } catch (e) { delete signins[a.name]; return set({ status: 'failed', text: e.message }); }
  signProcs[a.name] = p; delete signins[a.name]; set({});
  const read = d => { text += d; const u = text.match(/https:\/\/[^\s"'<>]+/); if (u && u[0] !== signins[a.name]?.url) set({ url: u[0] }); };
  p.stdout.on('data', read); p.stderr.on('data', read);
  const end = async why => {
    if (signProcs[a.name] !== p) return;
    delete signProcs[a.name]; delete needLogin[a.name];
    await probe(a);
    if (info[a.name]?.loggedIn && !why) { delete signins[a.name]; log('done', `${a.name} signed in${info[a.name].email ? ` as ${info[a.name].email}` : ''}`); }
    else set({ status: 'failed', text: why || text.replace(/https:\/\/\S+/g, '').trim().split('\n').pop().slice(0, 200) });
    showBar(); push();
  };
  p.on('error', e => end(e.code === 'ENOENT' ? `${cli(a)} is not installed on this computer.` : e.message));
  p.on('close', () => end(''));
}
async function signOut(a) {
  const yes = await vscode.window.showWarningMessage(`Sign ${a.name} out?`, { modal: true, detail: a.provider === 'claude' && home(a.configDir || '') === home(process.env.CLAUDE_CONFIG_DIR || '~/.claude')
    ? 'This is the same login your Claude extension uses, so that will be signed out too.' : 'You can sign in again from the dashboard.' }, 'Sign out');
  if (yes !== 'Sign out') return;
  await ask(a, a.provider === 'claude' ? ['auth', 'logout'] : ['logout']);
  await probe(a); showBar(); push();
}

function openDashboard() {
  if (panel) { post({ type: 'view', view: 'chat' }); return panel.reveal(); }
  panel = vscode.window.createWebviewPanel('hopdesk', 'Hopdesk', vscode.ViewColumn.One, { enableScripts: true, retainContextWhenHidden: true });
  panel.iconPath = { light: vscode.Uri.file(path.join(__dirname, 'icon-light.svg')), dark: vscode.Uri.file(path.join(__dirname, 'icon-dark.svg')) };
  panel.webview.html = require('./dashboard')(crypto.randomBytes(16).toString('hex'));
  panel.onDidDispose(() => { panel = null; });
  panel.webview.onDidReceiveMessage(m => {
    const a = accounts().find(x => x.name === m.name);
    if (m.cmd === 'ready') { push(); post({ type: 'feedAll', items: feed }); }
    else if (m.cmd === 'run') run({ task: m.task, type: m.type, account: m.account, accounts: Array.isArray(m.accounts) ? m.accounts : [] });
    else if (m.cmd === 'stop') vscode.commands.executeCommand('hopdesk.stop');
    else if (m.cmd === 'refresh') probeAll();
    else if (m.cmd === 'output') out.show();
    else if (m.cmd === 'newChat') { if (!busy) { chat = { turns: [], sessions: {}, last: '' }; feed = []; saveChat(); post({ type: 'feedAll', items: feed }); push(); } }
    else if (m.cmd === 'savePrefs') Promise.resolve(ctx.workspaceState.update('guide', String(m.projectGuide || '').slice(0, 4000)))
      .then(() => setPrefs({ guide: String(m.guide || '').slice(0, 4000), memory: lines(m.memory, 50, 300) })).then(() => post({ type: 'prefsOk', text: 'Saved. It applies from your next message.' }));
    else if (m.cmd === 'addFolder') vscode.window.showOpenDialog({ canSelectFolders: true, canSelectFiles: false, canSelectMany: true, openLabel: 'Give access', defaultUri: vscode.Uri.file(os.homedir()) })
      .then(u => { if (u?.length) setPrefs({ folders: [...new Set([...prefs().folders, ...u.map(x => x.fsPath)])].slice(0, 20) }); });
    else if (m.cmd === 'removeFolder') setPrefs({ folders: prefs().folders.filter(f => f !== m.path) });
    else if (m.cmd === 'orderAccounts') { const all = accounts(), want = (Array.isArray(m.names) ? m.names : []).map(n => all.find(x => x.name === n)); if (want.length === all.length && new Set(want).size === all.length && !want.includes(undefined)) setAccounts(want); }
    // Voice typing: the page cannot use the microphone, so press the editor's own Edit > Start Dictation (macOS).
    else if (m.cmd === 'dictate') cp.execFile('osascript', ['-e', 'tell application "System Events" to click menu item "Start Dictation…" of menu "Edit" of menu bar 1 of (first process whose frontmost is true)'], { timeout: 8000 },
      e => { if (e) post({ type: 'toast', text: process.platform === 'darwin' ? 'Voice typing could not start. Click in the message box and press the microphone key, or Fn twice.' : 'Voice typing works on Mac only.' }); });
    else if (m.cmd === 'saveAccount') saveAccount(m).then(text => post(text ? { type: 'formError', text } : { type: 'formOk', text: 'Account saved' }));
    else if (!a) return;
    else if (m.cmd === 'signin') signIn(a);
    else if (m.cmd === 'signinCode') signProcs[a.name]?.stdin.write(`${String(m.code).replace(/[\r\n]/g, '')}\n`);
    else if (m.cmd === 'signinCancel') { const p = signProcs[a.name]; delete signProcs[a.name]; p?.kill(); delete signins[a.name]; push(); }
    else if (m.cmd === 'openUrl') { const u = signins[a.name]?.url; if (u) vscode.env.openExternal(vscode.Uri.parse(u)); }
    else if (m.cmd === 'signout') signOut(a);
    else if (m.cmd === 'removeAccount') removeAccount(a);
    else if (m.cmd === 'setLimit') { const n = Math.round(Number(m.limit)); if (n >= 1 && n <= 100) setAccounts(accounts().map(x => x.name === a.name ? { ...x, limit: n } : x)); }
    else if (m.cmd === 'setModel') { const v = String(m.model || ''); if (/^[\w.:\[\]-]{0,60}$/.test(v)) setAccounts(accounts().map(x => { if (x.name !== a.name) return x; const y = { ...x }; if (v) y.model = v; else delete y.model; return y; })); }
    else if (m.cmd === 'setRoles') setAccounts(accounts().map(x => x.name === a.name ? { ...x, roles: ['heavy', 'helper', 'docs'].filter(r => Array.isArray(m.roles) && m.roles.includes(r)) } : x));
    else if (m.cmd === 'moveAccount') { const all = accounts(), i = all.findIndex(x => x.name === a.name), l = all.filter((x, n) => n !== i); l.splice(Math.max(0, i - 1), 0, all[i]); setAccounts(l); }
  });
  probeAll();
}

exports.activate = c => {
  ctx = c;
  filesLog = c.workspaceState.get('files', []);
  const saved = c.workspaceState.get('chat');
  if (saved) { chat = { turns: saved.turns || [], sessions: saved.sessions || {}, last: saved.last || '' }; feed = saved.feed || []; }
  out = vscode.window.createOutputChannel('Hopdesk');
  bar = vscode.window.createStatusBarItem();
  bar.command = 'hopdesk.dashboard'; bar.tooltip = 'Open the Hopdesk dashboard'; showBar(); bar.show();
  const cmd = (n, f) => c.subscriptions.push(vscode.commands.registerCommand(`hopdesk.${n}`, f));
  cmd('run', () => run());
  c.subscriptions.push(vscode.workspace.onDidChangeConfiguration(e => { if (e.affectsConfiguration('hopdesk')) { showBar(); push(); if (panel) probeAll(); } }));
  cmd('login', () => login());
  cmd('dashboard', openDashboard);
  sidebar(c);
  c.subscriptions.push(vscode.window.onDidCloseTerminal(t => {
    const a = logins.get(t); if (!a) return;
    logins.delete(t); delete needLogin[a.name]; probe(a).then(push, push);
  }));
  cmd('status', () => {
    out.show();
    for (const a of accounts()) {
      const u = current(a);
      out.appendLine(`${a.name}: ${u.pct + '% of limit ' + (a.limit ?? 100) + '%'}${u.blocked ? ' (blocked)' : ''}`);
    }
  });
  cmd('stop', () => { stopped = true; children.forEach(c => c.kill()); });
  cmd('reset', async () => { await ctx.globalState.update('usage', {}); showBar(); push(); });
  c.subscriptions.push(out, bar);
};
exports.deactivate = () => { children.forEach(c => c.kill()); Object.values(signProcs).forEach(p => p.kill()); };
