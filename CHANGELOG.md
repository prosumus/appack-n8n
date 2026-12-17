# Changelog

## 0.3.2

- **Task**: same fix as for task pools in 0.3.1. Get Many and Get retry without the description when a task has none (the appack API declares `description` as non-null but returns null). Create, update, archive, move and comment no longer return `description`; before, Create reported an error although the task had been created.

## 0.3.1

- **Task Pool**: Get Many, Get and the task pool list no longer fail when a pool has no description (the appack API declares `description` as non-null but returns null). The node then retries without the description. Create, update, archive and team member operations no longer return `description`.

## 0.3.0

- New resource **Calendar**: create, update, delete, get, list, iCal feed URL, refresh from iCal
- New resources **Calendar Event** (create incl. series, update, delete, get, search) and **Calendar Event Registration** (register, approve, reject, cancel, list)
- Trigger: new event **New Event Registration**
- New resources **Chat Channel** (create, update, delete, get, list) and **Chat Message** (send, update, delete, get, list, search, pinned)
- New resource **Group**: create, update, delete, get, list, add/remove members, promote/demote leaders, access requests
- **Push Notification**: new operations Get Many, Update (scheduled notifications), Delete, Send to Event Attendees. The schedule date is now sent in ISO format.
- New resources **Task Pool** (create, update, delete, get, list, archive, team members) and **Task** (create, update, delete, get, list, archive, move, comments)

## 0.2.0

- **Breaking:** renamed the nodes to make clear that this is a third-party package.
  Workflows built with 0.1.0 must replace their appack nodes.
  - `Appack` → **Appack (3rd-Party)** (node type `appack3rdparty`)
  - `Appack Trigger` → **Appack (3rd-Party) Trigger** (node type `appack3rdpartyTrigger`)
- Credential renamed to **Appack (3rd-Party) API**. Its internal name `appackApi` is unchanged, so saved credentials keep working.

## 0.1.0

- Initial scaffold based on `n8n-nodes-starter`, published as `n8n-nodes-appack-3rdparty`
- GitHub Actions publish workflow with npm provenance
- Credential **Appack API** (API token → 1-hour access token)
- Node **Appack**: User Profile, Push Notification, Booking, Booking Resource, Custom GraphQL
- Node **Appack Trigger** (polling): User Profile Changed, New Booking
