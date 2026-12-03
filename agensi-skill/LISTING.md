# Standup Elf Meeting Briefs

## Summary (tagline)

Turn pasted meeting notes, Slack threads, or transcripts into a shareable brief with decisions, next steps, and blockers.

## What it does

- Summarizes a messy team discussion in one or two sentences.
- Separates confirmed decisions from suggestions and open questions.
- Lists agreed follow-ups with owners and deadlines only when the notes say who and when.
- Calls out obstacles that are holding up work.
- Formats the recap in Markdown, for Slack, or as an email draft.

## Description

When a standup ends or a Slack thread gets long, the decisions and next steps can be hard to find. Give Standup Elf the text and get a short draft your team can review and share.

The brief separates decisions, action items, and blockers. Suggested changes stay out of the decision list. Each action shows who owns it and when it is due, or marks those details as missing instead of guessing. Relative deadlines like “next Tuesday” stay as written.

## Category

Productivity

## Tags

standup, meeting notes, meeting recap, action items, decisions, blockers, team updates

## Pricing

$5 USD, one-time purchase.

## Compatibility, permissions, and limitations

Works with a text-capable agent connected to Agensi. No extra tools, accounts, files, or network permissions are needed by the skill. Provide notes or an existing transcript as text; the skill does not transcribe audio, open Slack links, or post the brief for you. Review the draft before sharing.

## See it in action

### Example input

> Make a Markdown brief from these website launch standup notes:
>
> Priya: Moving the launch to next Wednesday came up earlier, but we’ve decided to keep the Friday launch and ship the three core pages only.
>
> Maya: I’ll finalize the pricing copy by Thursday afternoon.
>
> Theo: I can add the alt text for the product screenshots. We also need someone to send the final checklist to support before launch.
>
> June: We can’t finish analytics QA until the dashboard admin grants access.
>
> Priya: Could we add the customer quotes carousel? Let’s revisit that after launch.

### Example output

```markdown
# Website launch standup

## Summary
The team confirmed a Friday launch limited to the three core pages. Pricing copy, screenshot alt text, and the support handoff are next; analytics QA is still blocked by dashboard access.

## Decisions
- Keep the Friday launch and ship only the three core pages.

## Action items
- [ ] Finalize the pricing copy — Maya · Due Thursday afternoon
- [ ] Add alt text to the product screenshots — Theo · No due date
- [ ] Send the final checklist to support — Unassigned · Due before launch

## Blockers
- Analytics QA cannot finish until the dashboard admin grants access.
```
