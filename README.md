# n8n-nodes-appack-3rdparty

Unofficial n8n community nodes for the [appack](https://appack.de) API: sync app users, send push notifications and manage bookings from your n8n workflows.

> This is a third-party package. It is not developed or supported by appack.

## Installation

In n8n go to **Settings → Community Nodes → Install** and enter:

```
n8n-nodes-appack-3rdparty
```

See the [n8n community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/).

> **Status: MVP (0.x).** Not yet tested against a live appack app. See [Open questions](#open-questions).

## Nodes

### Appack (3rd-Party)

| Resource | Operations |
|---|---|
| **User Profile** | Create · Delete · Get · Get Changed Since · Get Many (search) · Update |
| **Push Notification** | Delete · Get Channels · Get Many (scheduled, sent, in progress) · Send (to channels, groups, roles, departments) · Send to Event Attendees · Send to Profile · Update (scheduled) |
| **Booking** | Approve · Create · Delete · Get History · Get Many |
| **Booking Resource** | Get · Get Many |
| **Calendar** | Create · Delete · Get · Get iCal Feed URL · Get Many · Refresh From iCal · Update |
| **Calendar Event** | Create (single event or series via RRULE) · Delete · Get · Get Many (search, date range) · Update |
| **Calendar Event Registration** | Approve · Cancel · Create (register attendees as admin) · Get Many · Get Many in Period · Reject |
| **Chat Channel** | Create · Delete · Get · Get Many · Update |
| **Chat Message** | Delete · Get · Get Many · Get Pinned · Search · Send · Update |
| **Custom GraphQL** | Execute Query (any query or mutation of the API) |
| **Group** | Add Member · Answer Access Request · Create · Delete · Demote Leaders · Get · Get Access Requests · Get Many · Promote to Leaders · Remove Member · Update |
| **Task** | Add Comment · Archive · Create · Delete · Get · Get Comments · Get Many (by task pools, filter by status/assignee) · Move · Unarchive · Update |
| **Task Pool** | Add Team Member · Archive · Create · Delete · Get · Get Many · Remove Team Member · Unarchive · Update |

### Appack (3rd-Party) Trigger (polling)

appack has no webhooks, so the trigger polls the API:

- **User Profile Changed**, based on `findUserProfilesModifiedSince`
- **New Booking**, based on `findBookings` filtered by `creationDate`
- **New Event Registration**, based on `listCalendarEventRegistrationsInPeriod`

## Credentials

1. In the appack CMS go to **Settings → Developer → Show token** and copy the API token.
2. In n8n create an **Appack (3rd-Party) API** credential and paste the token.

The node exchanges the long-lived API token for a 1-hour access token (`getToken`) and refreshes it automatically when a request returns HTTP 401.

> ⚠️ Mutations change live data in your app and cannot be undone. Use a test app while building workflows. For push notifications, start with mode **Test**.

## Development

```bash
npm install
npm run dev     # starts n8n with the nodes on http://localhost:5678 (needs Docker/Podman)
npm run lint
npm run build
```

Structure:

```
credentials/AppackApi.credentials.ts   API token → access token (preAuthentication)
nodes/Appack3rdparty/
  Appack3rdparty.node.ts                       resource/operation routing, execute()
  resources/<resource>/index.ts        UI properties + execute handler per resource
  shared/queries.ts                    GraphQL documents
  shared/transport.ts                  appackGraphql(), paging helper
  shared/methods.ts                    dropdowns (components, booking resources, push channels)
nodes/Appack3rdpartyTrigger/Appack3rdpartyTrigger.node.ts
```

To add an operation: add the GraphQL document to `shared/queries.ts`, add the option and fields to the resource's `index.ts`, and handle it in the resource's `execute…` function.

API reference: <https://developer.appack.de/api/index.html> · Dev guide: <https://developer.appack.de/dev-guide/1/index.html>

## Publishing

Releases are published to npm by GitHub Actions ([`.github/workflows/publish.yml`](.github/workflows/publish.yml)) with npm provenance, which n8n requires for community nodes. The workflow runs when a version tag such as `0.1.0` is pushed.

One-time setup: create a granular npm access token with publish rights and store it as the Actions secret `NPM_TOKEN` in this repository. After the first release you can switch to npm Trusted Publishing (see the comments in the workflow file).

New release:

```bash
npm run release   # lint, build, bump version, changelog, commit, tag, push → workflow publishes
```

## Open questions

These need to be checked against a real app:

- [ ] Does an expired access token return HTTP **401**? The automatic token refresh depends on it.
- [ ] Is `ComponentReference.ref` (from `listComponentReferences`) the `componentId` the booking queries expect? Which `type` marks the resource-booking module? If so, the component list can be filtered.
- [ ] Does `findBookings` also return past bookings? This affects the **New Booking** trigger.
- [ ] Rate limits.
- [ ] Replace the placeholder icon with the official appack logo.
