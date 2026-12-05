# Project memory

## Product intent & audience

- Vite + React app themed around an "empire" with a membership system.
- Members have profile pages showing name and earned medals.
- "Veteran" status: members pledged for ≥2.5 years; "High Command" is another distinguished group (includes Head of High Senate, High Senate, Imperator — ranks with headadmin/owner permissions).
- Both groups are eligible to wear the veteran medal — the empire's highest mark of standing.
- Home page is publicly accessible; a "Join Main Hub" button is the primary CTA.
- Front-page text sections ("Who are we?", "How do i join?", "What if there isnt a group?", closing quote) are stored in the database and editable only by High Command.

## Brand personality & voice

- Imperial, honorific tone ("empire," "pledged," "High Command," "Accept with honor").
- Formal language for medals and distinctions.

## Visual design & UX direction

- Full-screen celebration popup when a veteran medal is first earned/seen.
- Medal on profile pages is clickable with a hover effect, opening an info dialog with large medal image and explanation.
- Dialog/modal pattern used for medal info.
- `VeteranMedal` component exports a reusable medal image and supports a clickable variant.
- Per-device localStorage tracks whether the award popup has been seen (show-once behavior).
- Home page shows two imperial-styled counters below the hero CTA: total registered members and currently-online users (green online indicator), refreshing every minute.
- High Command sees "Edit text" buttons under each front-page text section when signed in; a simple editor opens where blank lines create paragraphs. Others see text only, no edit affordances.
- Hero section displays four department seals between the welcome text and the Join Main Hub button: white seal (Roman numeral I) = Department of Imperial Operations; blue seal (eye) = Department of Intelligence; purple seal (compass) = Department of Integrity; black seal (crown) = Department of the High Command, enlarged as the centerpiece with gold labeling. Seals have subtle hover enlargement.

## Decisions, constraints & rationale

- Award popup shows only once per device to avoid nagging repeat visitors.
- Medal info accessible via popup's "About this medal" button and clickable medal on profile pages.
- `isVeteran` prop/import threaded into `Profile.tsx`.
- No browser preview available in this environment; popup and editors need manual visual testing.
- Public stats use a minimal database function exposing only two counts; roster never exposed to signed-out visitors.
- Online presence: heartbeat updates every ~2 minutes; active within last 5 minutes = online. Banned members excluded from counts. Count starts at zero until members visit with the new version.
- Front-page text editing is enforced at the database level (row-level permissions rejecting non-High-Command saves, including banned admins) — not just hidden in UI.
- In-text links (announcements, rank structure) and the seal badge remain fixed decorations; only wording is editable.
- Department seal layout mirrors imperial hierarchy: High Command seal visually dominant (larger, gold label) over the three subordinate departments.

## Open questions & assumptions

- Assumption: per-device localStorage is acceptable vs. server-side "seen" tracking for the popup.
- Untested visually: celebration popup, clickable-medal hover/dialog, High Command edit flow, and hero seal layout need manual verification.
- Assumption: 5-minute activity window is a reasonable "online" threshold; may need tuning.
- Assumption: exact High Command rank list (headadmin/owner permissions) is the intended edit-permission boundary.
- Assumption: seal-to-department mapping matches the source imagery (identified by background color and icon).