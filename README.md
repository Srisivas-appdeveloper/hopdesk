# Hopdesk

One chat for several AI coding agents. Hopdesk sends each message to one of your Claude Code or Antigravity
accounts, moves on to the next account when one is unavailable, and can run several agents as a team on one task.

**What you need first**
- The Claude Code command-line program (`claude`) and/or the Antigravity one (`agy`), installed on your computer.
- Your own account for each agent you add. Hopdesk signs in through each program's normal sign-in page.
- Using several accounts is subject to each provider's terms. Check them before adding more than one account.
- The microphone button uses Mac dictation and works on Mac only.

Everything stays on your computer: Hopdesk stores its settings locally and sends nothing anywhere itself.

## Setup
1. Install Claude Code (`claude`) and Antigravity CLI (`agy`).
2. Open the dashboard: click the Hopdesk icon in the activity bar (the branching icon in the sidebar). The same icon sits at the top right of editor tabs, and **Hopdesk** in the status bar opens it too.
3. On each account card press **Sign in**. Your browser opens; pick the account and approve. No terminal is needed.
4. Use **Add account** for more Claude accounts. Each one gets its own login folder. Antigravity allows one sign-in per computer.

On Windows, if a CLI is not found, set `command` to the full `.exe` path in the `hopdesk.accounts` setting.

## Use
The dashboard has three screens. **Usage** opens first and shows each account with its symbol, how much of its allowance is used, the order work moves between accounts, and the activity log. **Chat** is where you type. **Settings** holds everything you set up:

- **Team mode** (in Chat, not Settings): under the message box, switch on two or more agents. The first one plans a split with one part per agent, then all of them work at the same time in the same project, each on its own files. A part whose agent fails is reported as not finished; it is not passed to another agent. You can have up to 6 agents.
- **Choose the agent in your message**: type `@` and an agent's name. `@claude-2 fix the login bug` goes to that agent only. `@claude-main build the page @gemini write the guide` gives each agent its own task and runs them together. `@claude-main @claude-2 build the shop` makes those two a team that splits the task. A name typed this way wins over the buttons under the message box.
- **How a team splits and checks**: the planner gives each agent the kind of work it is set up for in Settings (Hard work, Small jobs, Writing). When the parts are done, one agent that can run commands runs the tests or build and checks that the parts fit together. Switch this check off with the setting `hopdesk.teamCheck`.
- **Grok**: in Settings, Add account, choose the service Grok. It needs the Grok program installed and signed in. One Grok account per computer.
- Models: in any account's settings, choose which model it uses (for example opus, sonnet or haiku for Claude). "Default" leaves the choice to the service.
- Deep thinking: in a Claude account's settings, tick "Think deeply, then let the next agent check its answer". That account then thinks as hard as it can, and the next available agent checks its answer.
- Permissions: agents change files in your project freely. When one needs to run a command (for example adb, a build or tests) or use a file outside the project, a popup asks you. You can allow it once, always allow that command or folder, or allow everything for the task.
- **Accounts and priority**: add, edit, reorder, remove, sign in and out.
- **Folder access**: the open project is always included. Add other folders (home folder, an external drive) and the AIs can read and change files there too, without asking first. A folder that is missing, such as an unplugged drive, is skipped.
- **Your instructions**: text every account must follow, for every project or for this project only.
- **Memory**: notes given to every account in every chat. Say "remember that..." in Chat and the AI adds a note. You can edit or delete notes.

Open **Chat**, type a message, pick a task type (or leave **Auto**) and press **Send** (or press Enter; Shift+Enter makes a new line). Replies, file edits and every switch between accounts appear in the Conversation.

- It is a continuing chat: follow-ups remember the conversation and stay with the account that answered last. If another account takes over, it is given the conversation so far. **New chat** starts fresh. Each project folder has its own chat.
- **Account** set to *Auto route* lets the router choose and fall back. Picking one account uses only that account.
- `auto` picks the type from the action and what it acts on. Mixed or unclear tasks count as `heavy`.
- If an account's CLI is missing, its login has expired or it hits its limit, the router moves to the next account.
- Task context is saved in `HANDOFF.md` in the project (add it to `.gitignore`).
- Claude can run common test commands without asking. Change the list in `hopdesk.allowedCommands`. Tests run real code on your machine, so only use this in projects you trust.

## Limits of v0.1
- One task at a time.
- The % limit is checked between tasks, not mid-task. It updates after each Claude run.
- Gemini switches only when it reports a quota error. One Gemini account.
- Gemini edits files but cannot run commands such as tests. Use a Claude account for those.
- File edits are auto-accepted, so commit your work first.
