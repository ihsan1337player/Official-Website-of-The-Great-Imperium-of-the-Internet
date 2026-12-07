# Project memory

## Product intent & audience

- Vite + React app themed around an "empire" with a membership system.
- Members have profile pages showing name and earned medals.
- "Veteran" status: members pledged for ≥2.5 years; "High Command" is another distinguished group (includes Head of High Senate, High Senate, Imperator — ranks with headadmin/owner permissions).
- Both groups are eligible to wear the veteran medal — the empire's highest mark of standing.
- Home page is publicly accessible; a "Join Main Hub" button is the primary CTA.
- Front-page text sections ("Who are we?", "How do i join?", "What if there isnt a group?", closing quote) are stored in the database and editable only by High Command.
- Groups (Roblox-style) support announcements, chat, and now **events**: authorized members post events (title, description, date/time) visible to everyone; past events are marked "Held".

## Brand personality & voice

- Imperial, honorific tone ("empire," "pledged," "High Command," "Accept with honor").
- Formal language for medals and distinctions.

## Visual design & UX direction

- Full-screen celebration popup when a veteran medal is first earned/seen.
- Medal on profile pages is clickable with a hover effect, opening an info dialog with large medal image and explanation.
- `VeteranMedal` component exports a reusable medal image and supports a clickable variant.
- Per-device localStorage tracks whether the award popup has been seen (show-once behavior).
- Home page shows two imperial-styled counters below the hero CTA: total registered members and currently-online users (green online indicator), refreshing every minute.
- High Command sees "Edit text" buttons under each front-page text section when signed in; editor treats blank lines as paragraphs.
- Hero section displays four department seals between welcome text and CTA: white (Roman numeral I) = Imperial Operations; blue (eye) = Intelligence; purple (compass) = Integrity; black (crown) = High Command, enlarged centerpiece with gold label. Subtle hover enlargement.
- Group page uses tabs: Announcements, Chat, **Events**. Events list shows scheduled date/time and "Held" marker for past events.

## Decisions, constraints & rationale

- Award popup shows only once per device.
- `isVeteran` prop/import threaded into `Profile.tsx`.
- No browser preview available; popup, editors, seal layout need manual visual testing.
- Public stats use a minimal DB function exposing only two counts; roster never exposed to signed-out visitors.
- Online presence: heartbeat every ~2 min; active within last 5 min = online; banned members excluded; count starts at zero until members visit new version.
- Front-page text editing enforced at database level (row-level permissions rejecting non-High-Command saves, incl. banned admins).
- In-text links and seal badge remain fixed decorations; only wording editable.
- Department seal layout mirrors imperial hierarchy.
- **Group event posting is enforced in the database, not just UI** — same pattern as announcements/chat.
- **Who can post events is a new per-rank permission ("Can post events") settable when creating/editing ranks; group owner can always post. New permission defaults off for existing custom ranks.** Members can delete own events; group owner can delete any.
- Event data lives in the database; UI helpers added in group code (data helpers + Events tab + posting form + rank permission checkbox).

## Open questions & assumptions

- Assumption: per-device localStorage is acceptable vs. server-side "seen" tracking for the popup.
- Untested visually: celebration popup, clickable-medal hover/dialog, High Command edit flow, hero seal layout, new Events tab/posting form.
- Assumption: 5-minute activity window is a reasonable "online" threshold; may need tuning.
- Assumption: exact High Command rank list is the intended edit-permission boundary.
- Assumption: seal-to-department mapping matches the source imagery.
- Existing custom ranks need the "Can post events" permission granted manually in rank settings (defaults off).