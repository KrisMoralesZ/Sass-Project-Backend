# Project visibility and lifecycle (v1)

This document records the v1 decision for backend task **4.2.2**.

## Visibility decision

Projects are visible to active members of their organization when the caller
has the `project:read` permission. v1 does not expose a separate
`PUBLIC`/`PRIVATE` visibility field:

- There is no cross-organization public visibility.
- There is no project-private visibility because v1 has no project membership
  or project-scoped permission model.
- No role can change project visibility; organization membership and
  `project:read` remain the access gate.

If project-scoped access is introduced in a later version, its visibility and
membership rules must be defined as a new API contract rather than inferred
from the v1 behavior.

## Lifecycle states

The existing `ProjectStatus` is the project lifecycle contract:

- `ACTIVE` — included in normal project lists and available to active
  organization workflows.
- `ARCHIVED` — retained for organization history, excluded from normal active
  project lists, and returned with `status: "ARCHIVED"` when explicitly
  requested or fetched by id.

Archiving is not a visibility change. Status updates continue to use the
existing `project:update` permission and project-owner/organization-admin
 safeguards. Deletion remains governed by `project:delete` and is represented
by the existing soft-delete behavior.

## API behavior

- `GET /projects` returns active projects by default.
- An explicit archived/status filter may include archived projects, subject to
  the caller's organization membership and `project:read` permission.
- `GET /projects/:id` may return an archived project from the active
  organization, but never a soft-deleted project or a project from another
  organization.
- Create, update, and delete operations remain organization-scoped and retain
  the existing RBAC and tenant-isolation rules.

The `status` query parameter on `GET /projects` implements the lifecycle
filter: it defaults to `ACTIVE`, and callers can request `ARCHIVED`
explicitly. The project response already exposes `status`; this contract does
not introduce a new visibility column or project-membership table.

## References

- [`project-access-v1.md`](./project-access-v1.md)
- [`organization-permissions-v1.md`](./organization-permissions-v1.md)
- [`tenant-isolation.md`](./tenant-isolation.md)
- [`next-tasks-and-subtasks.md`](./next-tasks-and-subtasks.md), task 4.2

