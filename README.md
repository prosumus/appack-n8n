# n8n-nodes-appack

n8n community nodes for the [appack](https://appack.de) API: sync app users, send push notifications and manage bookings from your n8n workflows.

> **Status: scaffold / MVP (0.1.0).** Not yet tested against a live appack app. See [Open questions](#open-questions).

## Nodes

### Appack

| Resource | Operations |
|---|---|
| **User Profile** | Create · Delete · Get · Get Changed Since · Get Many (search) · Update |
| **Push Notification** | Get Channels · Send (to channels, groups, roles, departments) · Send to Profile |
| **Booking** | Approve · Create · Delete · Get History · Get Many |
| **Booking Resource** | Get · Get Many |
| **Custom GraphQL** | Execute Query (any query or mutation of the API) |

### Appack Trigger (polling)

appack has no webhooks, so the trigger polls the API:

- **User Profile Changed**, based on `findUserProfilesModifiedSince`
- **New Booking**, based on `findBookings` filtered by `creationDate`

## Credentials

1. In the appack CMS go to **Settings → Developer → Show token** and copy the API token.
2. In n8n create an **Appack API** credential and paste the token.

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
nodes/Appack/
  Appack.node.ts                       resource/operation routing, execute()
  resources/<resource>/index.ts        UI properties + execute handler per resource
  shared/queries.ts                    GraphQL documents
  shared/transport.ts                  appackGraphql(), paging helper
  shared/methods.ts                    dropdowns (components, booking resources, push channels)
nodes/AppackTrigger/AppackTrigger.node.ts
```

To add an operation: add the GraphQL document to `shared/queries.ts`, add the option and fields to the resource's `index.ts`, and handle it in the resource's `execute…` function.

API reference: <https://developer.appack.de/api/index.html> · Dev guide: <https://developer.appack.de/dev-guide/1/index.html>

## Open questions

These need to be checked against a real app:

- [ ] Does an expired access token return HTTP **401**? The automatic token refresh depends on it.
- [ ] Is `ComponentReference.ref` (from `listComponentReferences`) the `componentId` the booking queries expect? Which `type` marks the resource-booking module? If so, the component list can be filtered.
- [ ] Does `findBookings` also return past bookings? This affects the **New Booking** trigger.
- [ ] Rate limits.
- [ ] Replace the placeholder icon with the official appack logo.
