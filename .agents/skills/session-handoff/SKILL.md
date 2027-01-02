---
name: session-handoff
description: Packages a long or multi-step session into a compact, zero-ambiguity handoff summary for a fresh chat or another agent (such as Cue). Use when switching chats, nearing context limits, ending a work block, or handing verified progress and open next steps to another assistant.
---
# Session Handoff

Transfer active work cleanly into a fresh session or agent without losing constraints, verified facts, or momentum.

## When to Use

- Ending a long thread and resuming in a new chat
- Passing context between Gemini and Cue (or another coding agent)
- Pausing a multi-step project with open tasks, PRs, or decisions

## Steps

1. Separate **verified state** from **unverified plans**. Only list files, links, commits, and checks confirmed directly in tool outputs or explicit user statements.
2. Write a compact handoff block containing these five sections:
   - **Goal and Active Constraints** - one-sentence objective plus rules that must stay true.
   - **Completed and Verified** - finished items with exact titles, links, branches, or check results.
   - **Pending / Blocked** - unfinished items and the exact missing input or approval blocking each.
   - **Key References** - exact URLs, file paths, or repo names needed to resume without searching again.
   - **Immediate Next Step** - one concrete first action for the next session.
3. Trim dead-end chatter and solved errors unless a gotcha could trip up the next session.

## Gotchas

- Never paste raw secrets, tokens, API keys, or private credentials into a handoff block.
- Never claim a draft, PR, or deploy succeeded unless a tool or user confirmed it.
