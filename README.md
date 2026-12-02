# Standup Elf

Turn a scratchpad, Slack thread, or voice transcript into decisions, action items, blockers, and a summary your team can send. Start with **Try with sample notes** for an instant preview, then choose **Extract with AI** to run the same notes through AI Gateway.

## Run locally

Use Node 24 and current Netlify CLI (tested with 27.22.0).

```sh
npm ci
npm run check
netlify dev --offline
```

In a second terminal run `netlify database migrations apply`, then open the URL printed by Netlify Dev. Rebuild for frontend edits. In offline mode the Function uses a deterministic parser for labeled decisions, actions and blockers. A Netlify production deploy enables AI Gateway and applies Database migrations. The Function uses Netlify’s injected OpenAI variables; no secrets belong in the browser.

Run `node scripts/smoke.mjs <url>` to check extraction, board creation, meeting history, search, edits, and cleanup. Add `--require-ai` for production.

## Sharing and limits

Anyone with a board link can read and edit that board. It is not listed publicly; don't share the URL outside your team. Raw notes are sent to AI Gateway for extraction, not saved to the database. Only saved briefs are shared. The browser that created a board retains its deletion key locally. Do not paste secrets or confidential notes. Review the result before sending it. The history shows the latest 50 results and search scans past meetings on the board.

The database enforces six AI attempts per IP and 200 total per UTC day, plus five board creations and twelve meeting saves per IP per UTC day. At the AI limit, the offline parser still works.

## Netlify Unwrapped submission

- **App name:** Standup Elf
- **Track:** Track 2
- **Theme:** Work tools
- **Featured primitive:** Netlify AI Gateway (also uses Netlify Database)
- **Live URL:** https://standup-elf.netlify.app/
- **Netlify team slug:** sandinegera62
- **Teammates:** None (solo)
- **Description:** Standup Elf turns messy meeting notes, a Slack thread, or a voice transcript into decisions, action items with owners and due dates, blockers, and a ready-to-send summary. Netlify AI Gateway extracts the brief in a server-side Function. Netlify Database keeps link-based team boards, action updates, searchable meeting history, and usage limits. Copy the summary as Markdown, Slack, or email. No sign-in is required, and “Try with sample notes” opens a complete example in one click.
