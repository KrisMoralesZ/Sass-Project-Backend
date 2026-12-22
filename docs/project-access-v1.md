# Project access model (v1)

This document records the v1 decision for backend task **4.2.1**.

## Decision

Project access is **organization-wide** in v1. A user who is an active member
of the organization can access projects in that organization according to the
existing organization-role permission matrix:

- `project:read` controls project list and detail access.
- `project:create` controls project creation.
- `project:update` controls update access, with the existing project-owner or
  organization-admin safeguard.
- `project:delete` controls deletion, with the existing organization-admin
  safeguard.

There is no project-scoped membership or project-specific permission override
in v1. The `Project` entity therefore does not require a project-members join
entity for this release.

Organization membership is the sole project access gate in v1. The active
organization context and the caller's organization-level project permission
are sufficient; there is no project-member lifecycle, project-member
repository, or project-member endpoint to maintain.

## Enforcement

The current project API enforces the decision at each access path:

| Access path | Organization / visibility enforcement |
|---|---|
| `GET /projects` | `project:read`, active-organization tenant scope, and `ACTIVE` status by default |
| `GET /projects/:id` | `project:read` and active-organization tenant scope; archived projects may be fetched by id |
| `PATCH /projects/:id` | `project:update`, active-organization tenant scope, and project-owner/admin safeguard |
| `DELETE /projects/:id` | `project:delete`, active-organization tenant scope, and organization-owner/admin safeguard |

`ProjectRepository` must be used for project reads and writes. Its tenant
scoping prevents cross-organization lookups, while `save` and `softRemove`
also verify entity ownership before persistence. Future board, issue, or
other project-association lookups must use the same repository-level scope and
must not query the base TypeORM repository directly.

## Not-found and forbidden behavior

The API deliberately separates authorization failures from scoped resource
misses:

- Missing organization-level permission returns `403 Forbidden`.
- A caller with the required permission receives the generic `404 Project not
  found` response when the project does not exist, is soft-deleted, or belongs
  to another organization.
- A caller with `project:update` who is neither the project owner nor an
  organization admin receives `403 Forbidden`.
- A caller with `project:delete` who is not an organization owner or admin
  receives `403 Forbidden`.

The not-found response does not reveal whether a project ID exists in another
organization. Controllers and services must not return raw repository errors
or organization identifiers for inaccessible projects.

## Tenant and future-module rules

Every project request must resolve the active organization and remain restricted
to that organization's data. Boards, issues, and other project-associated
resources should inherit this organization membership boundary unless a later
version explicitly introduces project-scoped access.

Project visibility and lifecycle behavior are defined in
[`project-visibility-v1.md`](./project-visibility-v1.md). The v1 contract
preserves this organization boundary and does not introduce cross-organization
visibility.

## Rationale

This keeps project access consistent with the v1 permission catalog, where
project permissions are organization-scoped and project-scoped overrides are
explicitly out of scope. It also avoids adding membership lifecycle and
authorization complexity before boards and issues establish their access needs.

## References

- [`organization-permissions-v1.md`](./organization-permissions-v1.md)
- [`tenant-isolation.md`](./tenant-isolation.md)
- [`next-tasks-and-subtasks.md`](./next-tasks-and-subtasks.md), task 4.2

