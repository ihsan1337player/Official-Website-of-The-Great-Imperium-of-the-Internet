# Project memory

## Product intent & audience

- Vite + React app themed around an "empire" with a membership system.
- Members have profile pages showing name and earned medals.
- "Veteran" status: members pledged for ≥2.5 years; "High Command" is another distinguished group.
- Both groups are eligible to wear the veteran medal — the empire's highest mark of standing.
- Home page is publicly accessible; a "Join Main Hub" button is the primary CTA.

## Brand personality & voice

- Imperial, honorific tone ("empire," "pledged," "High Command," "Accept with honor").
- Formal language for medals and distinctions.

## Visual design & UX direction

- Full-screen celebration popup when a veteran medal is first earned/seen.
- Medal on profile pages is clickable with a hover effect, opening an info dialog with large medal image and explanation.
- Dialog/modal pattern used for medal info.
- `VeteranMedal` component exports a reusable medal image and supports a clickable variant.
- Per-device localStorage tracks whether the award popup has been seen (show-once behavior).
- Home page shows two imperial-styled counters below the hero CTA: total registered members and currently-online users (with a green online indicator). Refreshes automatically every minute.
- Public stats are visible to signed-out visitors; the full member roster remains private.

## Decisions, constraints & rationale

- Award popup shows only once per device to avoid nagging repeat visitors.
- Medal info is accessible both via popup's "About this medal" button and via clickable medal on profile pages.
- `isVeteran` prop/import threaded into `Profile.tsx`.
- No browser preview available in this environment; popup requires manual visual testing by signing in as a veteran account.
- Public stats use a minimal database function exposing only the two counts — roster data is never exposed to signed-out visitors.
- Online presence: signed-in members' activity is tracked via a heartbeat that updates every couple of minutes; anyone active within the last 5 minutes counts as online.
- Banned members are excluded from both registered and online counts.
- Online count starts at zero until members visit with the new version (activity-based, not always-on connections).

## Open questions & assumptions

- Assumption: per-device localStorage is acceptable vs. server-side "seen" tracking for the popup.
- Untested visually: celebration popup and clickable-medal hover/dialog interactions need manual verification.
- Assumption: 5-minute activity window is a reasonable "online" threshold; may need tuning.