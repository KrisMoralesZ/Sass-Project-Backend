# Next implementation backlog for sass-backend

This document captures the next tasks and subtasks for the multi-tenant SaaS backend based on the current NestJS foundation already implemented in the repository.

## Current repo readiness

The backend already has:

- NestJS application bootstrap and module structure
- Config module with environment validation
- TypeORM + PostgreSQL integration
- Global exception handling, validation pipe, response envelope, API versioning, and Swagger
- Tenant context middleware and guard scaffolding
- Base tenant-scoped entities and repository helpers
- Shared DTOs, error codes, logging, and health checks

This means the next work should focus on domain modules and business workflows rather than bootstrap infrastructure.

---

## Recommended implementation order

1. Authentication
2. Organizations
3. Users and roles
4. Projects
5. Boards
6. Issues
7. Comments, attachments, notifications, activity, reports

---

## Phase 0 — Foundation and multi-tenancy base

This phase is the architectural base for the entire SaaS backend. Most of these items are already implemented in the repository and should be treated as the baseline for all later phases.

### Task 0.1 — Project architecture and conventions

Subtasks:

- Define the module structure under modules/, common/, database/, and config/
- Use TypeORM as the ORM layer
- Use PostgreSQL as the default database
- Create an environment configuration module with validation using class-validator
- Add a global exception filter, validation pipe, and consistent response envelope
- Configure API versioning with /api/v1
- Enable Swagger/OpenAPI documentation

Acceptance criteria:

- The API boots cleanly with a documented structure
- Configuration and validation work out of the box
- Swagger is available for the public API surface

### Task 0.2 — Multi-tenancy infrastructure

Subtasks:

- Define the tenant context and resolve organizationId from the JWT or request header
- Add middleware and guards that enforce tenant context on protected routes
- Create a base entity pattern with organizationId, timestamps, and soft delete support
- Add tenant-scoped query helpers and repository behavior that enforce organization isolation
- Document which entities are global versus tenant-scoped

Acceptance criteria:

- Every tenant-aware request resolves an active organization context
- Tenant-scoped repositories prevent cross-tenant data access by default
- The multi-tenancy model is documented and reusable for future modules

### Task 0.3 — Shared cross-cutting concerns

Subtasks:

- Add reusable pagination, sorting, and filtering DTOs
- Define a standard set of error codes and error messages
- Add request-scoped logging with request ID, user ID, and organization ID
- Add health endpoints for liveness and readiness checks

Acceptance criteria:

- Shared API conventions are consistent across modules
- Errors are predictable and easy to handle on the client side
- Monitoring and observability hooks are available from the start

### Task 0.4 — Database migration strategy

Use TypeORM migrations as the sole mechanism for schema changes. Keep schema synchronization disabled in every environment.

Subtasks:

- [x] **0.4.1** Configure a TypeORM `DataSource` for the migration CLI, using the same validated database configuration as the NestJS application
- [x] **0.4.2** Standardize migration files under `src/database/migrations` and ensure they are included in the compiled output
- [x] **0.4.3** Add package scripts for generating, running, reverting, and listing migrations in development
- [x] **0.4.4** Create and review an initial baseline migration that matches the current entities and database schema
- [x] **0.4.5** Reconcile existing databases with the baseline before enabling automatic migration runs; do not blindly rerun schema creation against an already-initialized database
- [x] **0.4.6** Investigate and resolve duplicate schema declarations, including the existing `idx_tenant_scoped_organization_id` index, before creating migrations
- [x] **0.4.7** Require migrations to be reviewed, reversible where practical, and safe for production data
- [x] **0.4.8** Document local and production migration workflows, including backup and rollback expectations

Acceptance criteria:

- [x] `synchronize` is disabled in all environments
- [x] A fresh database can be created by running migrations
- [x] Existing databases can be brought under migration tracking without duplicate tables or indexes
- [x] Production schema changes are applied through an explicit, documented deployment step

---

## Phase 1 — Authentication

### Task 1.1 — Auth module scaffolding

Subtasks:

- Create the auth module, controller, service, and DTOs with Nest CLI
- Add password hashing with bcrypt or argon2
- Add JWT access/refresh token support
- Create public/auth guards and decorators
- Add Swagger documentation for auth endpoints

Acceptance criteria:

- Auth module exists and is registered in the app
- Public routes can be marked explicitly
- Auth endpoints are documented and protected as intended

### Task 1.2 — Registration flow

Subtasks:

- Create POST /auth/register
- Validate email uniqueness and password rules
- Create the initial user entity and profile linkage
- Return access/refresh tokens on successful registration

Acceptance criteria:

- A user can register and receive valid auth tokens
- Duplicate email attempts fail cleanly

### Task 1.3 — Login and session management

Subtasks:

- Create POST /auth/login
- Create POST /auth/refresh
- Create POST /auth/logout
- Create GET /auth/me

Acceptance criteria:

- Existing users can authenticate and receive tokens
- Refresh flow works without breaking existing sessions

### Task 1.4 — Security hardening

Subtasks:

- Rate limit auth routes
- Enforce password strength rules
- Add account lockout or failed-attempt tracking as a future enhancement

Acceptance criteria:

- Basic auth security is in place for v1

---

## Phase 2 — Organizations

### Task 2.1 — Organization entity and CRUD

Subtasks:

- Create the Organization entity with name, slug, settings, and plan placeholder
- Create organization CRUD endpoints
- Add slug uniqueness validation
- Add organization membership link to the user model

Acceptance criteria:

- A user can create or access an organization
- Organization records are tenant-scoped by organizationId

### Task 2.2 — Organization settings

Subtasks:

- Add default timezone, locale, and branding placeholders
- Add organization feature flags placeholder
- Support archive/soft delete behavior

Acceptance criteria:

- Organization settings can be updated safely
- Archived organizations are hidden from active workflows

### Task 2.3 — Organization context switching

Subtasks:

- Define whether a user can belong to multiple organizations in v1
- Add membership validation before tenant context is accepted
- Ensure the request context can resolve the correct organization consistently

Acceptance criteria:

- A user can work within the correct organization context for all downstream modules

---

## Phase 3 — Users and roles

### Task 3.1 — Users module

Subtasks:

- Create the user profile entity and profile update flows
- Add profile fields such as displayName, avatar, and preferences
- Create list and detail endpoints for organization members

Acceptance criteria:

- Users can view and update their own profile
- Organization members can be listed by workspace

### Task 3.2 — Roles and permissions

Subtasks:

- [x] **3.2.1** Define base roles: `OWNER`, `ADMIN`, `MEMBER`, `VIEWER` (see `docs/organization-roles-v1.md`)
- [x] **3.2.2** Create a permission matrix for projects, boards, issues, invites, and settings (see `docs/organization-permissions-v1.md`)
- [x] **3.2.3** Create an `OrganizationMember` join entity with role data (see `docs/database-seeds.md`)
- [x] **3.2.4** Add role-based guards and decorators (see `docs/organization-rbac-v1.md`)

Acceptance criteria:

- Role-based access control exists for the core modules
- The permission model is reusable across future modules

### Task 3.3 — Invitation system

Implement inside the **organizations** module (same area as members). Reuse existing
`invite:create` / `invite:read` / `invite:revoke` permissions and
`OrganizationMembershipService.createMembership` on accept.

Take this **alongside frontend task 3.4** (invite UI): land each endpoint slice
with the matching screen, not as a backend-only pass followed by UI later.

Subtasks:

- [x] **3.3.1** Write invitation policy docs (`docs/organization-invitations-v1.md`): statuses (`pending` / `accepted` / `revoked` / `expired`), token rules (hash at rest, TTL), assignable roles, accept flow
- [x] **3.3.2** Create the `Invitation` entity (`organizationId`, `email`, `role`, `tokenHash`, `status`, `invitedByUserId`, `expiresAt`) and register it with TypeORM / `OrganizationsModule`
- [x] **3.3.3** Add create / list / accept DTOs and response interface; validate assignable roles only (default `MEMBER`)
- [x] **3.3.4** Add a development email delivery stub that logs the invite URL (no real SMTP provider yet)
- [x] **3.3.5** Add invite **create** + **list** endpoints with `@RequirePermissions(INVITE_CREATE | INVITE_READ)`; reject duplicate pending invites and existing members
- [x] **3.3.6** Add invite **revoke** endpoint with `@RequirePermissions(INVITE_REVOKE)` (idempotent for already-revoked / expired)
- [x] **3.3.7** Add token-based **accept** endpoint (authenticated user + token); validate status/expiry/email; create membership via `createMembership`; mark invite accepted
- [x] **3.3.8** Add service/controller tests (RBAC, expiry, revoke, duplicate member, role assignment); optional seed pending invite for local QA

**3.3 out of scope** (land in **3.4** instead):

- Role update and member removal endpoints
- Last-owner protection rules

Acceptance criteria:

- Owners/admins can invite new members to the organization
- Invited users can accept the invitation and join the workspace
- Pending invites can be listed and revoked by permitted roles
- Invite email is stubbed for local development (logged URL)

### Task 3.4 — Member management

Take this **alongside frontend task 3.5** (role change / remove-member UI).

Subtasks:

- [x] **3.4.1** Add role update endpoint (`PATCH /members/:userId`) with `@RequirePermissions(MEMBER_UPDATE)`; validate role, forbid self-change, restrict OWNER grant/revoke to OWNER, prevent demoting the last owner
- [x] **3.4.2** Add member removal endpoint
- [x] **3.4.3** Prevent removal of the last owner

Acceptance criteria:

- Organization administrators can manage membership safely

---

## Phase 4 — Projects

### Task 4.1 — Project CRUD

Subtasks:

- [x] **4.1.1** Create the `Project` entity with tenant-scoped ownership, status, and metadata fields
- [x] **4.1.2** Add project create endpoint (`POST /projects`) with validation and permission checks
- [x] **4.1.3** Add project list/detail endpoints (`GET /projects`, `GET /projects/:id`) filtered to the active organization
- [x] **4.1.4** Add project update/delete endpoints (`PATCH /projects/:id`, `DELETE /projects/:id`) with ownership/admin safeguards
- [x] **4.1.5** Enforce tenant scoping on all project repository queries and association lookups
- [x] **4.1.6** Add CRUD and tenant-isolation tests for project workflows

Acceptance criteria:

- Organization members can create and manage projects
- Project data is isolated by organization and protected by the relevant permissions

### Task 4.2 — Project membership and visibility

Subtasks:

- [x] **4.2.1** Decide and document the v1 project access model: organization-wide access or project-scoped membership; align the decision with the existing organization permission matrix and future board/issue access (see `docs/project-access-v1.md`)
- [x] **4.2.2** Define project visibility states and API behavior (for example, `PUBLIC` / `PRIVATE` within the organization), including how archived projects are represented and which roles can change visibility (see `docs/project-visibility-v1.md`)
- [x] **4.2.3** If project-scoped access is selected, add the project-membership entity, migration, repository helpers, and member-management rules; otherwise document that organization membership is the sole access gate for v1 (see `docs/project-access-v1.md`)
- [x] **4.2.4** Extend project entities, DTOs, response interfaces, and Swagger contracts for the selected visibility/access model (status filtering is documented in `docs/project-visibility-v1.md`; no new visibility column is required)
- [x] **4.2.5** Enforce visibility and project-membership checks on list, detail, update, delete, and future project-association lookups while preserving tenant isolation (enforced by project RBAC and `ProjectRepository` tenant scoping; see `docs/project-access-v1.md`)
- [x] **4.2.6** Return distinct not-found and forbidden behavior where appropriate without leaking projects from another organization (documented in `docs/project-access-v1.md` and reflected in project Swagger responses)
- [x] **4.2.7** Add unit, controller, repository, and tenant-isolation tests for authorized access, denied access, visibility changes, archived projects, and cross-organization lookups
- [ ] **4.2.8** Update project and tenant-isolation documentation, seed data, and frontend API contract references

Acceptance criteria:

- Project access rules are documented and enforced consistently
- Project visibility and membership behavior are represented in the API contract
- Unauthorized users cannot discover or mutate inaccessible projects
- Project access remains isolated by organization and is covered by automated tests

---

## Phase 5 — Boards

### Task 5.1 — Board CRUD

Subtasks:

- Create the Board entity and board endpoints
- Link boards to projects
- Add board type support such as KANBAN and SCRUM

Acceptance criteria:

- A project can contain one or more boards

### Task 5.2 — Board columns

Subtasks:

- Create board column entities and CRUD endpoints
- Add default columns on board creation
- Add column reorder support

Acceptance criteria:

- Boards have configurable workflow columns

---

## Phase 6 — Issues (tasks)

### Task 6.1 — Issue CRUD

Subtasks:

- Create the Issue entity
- Add create/list/detail/update/delete endpoints
- Link issues to projects, boards, and columns

Acceptance criteria:

- Users can create and manage issues inside a board workflow

### Task 6.2 — Issue assignment and movement

Subtasks:

- Add assignee and reporter fields
- Add assignment endpoints
- Add drag-and-drop style move endpoint between columns
- Emit activity events when issue state changes

Acceptance criteria:

- Issues can be assigned and moved through workflow stages

---

## Phase 7 — Collaboration modules

### Task 7.1 — Comments

Subtasks:

- Create the Comment entity and CRUD endpoints
- Attach comments to issues
- Enforce author-only edit/delete rules

### Task 7.2 — Attachments

Subtasks:

- Add attachment storage support
- Create upload and list endpoints for issue files
- Add file validation and size limits

---

## Phase 8 — Activity, notifications, and reports

### Task 8.1 — Activity stream

Subtasks:

- Create the Activity entity and event emission flow
- Add issue and project activity endpoints

### Task 8.2 — Notifications

Subtasks:

- Create notification entities and endpoints
- Trigger notifications for assignments and mentions

### Task 8.3 — Reports

Subtasks:

- Add summary reports by project and organization
- Add basic analytics for task progress and workload

---

## Suggested execution checklist for the next implementation pass

- [ ] Scaffold auth module and initial DTOs
- [ ] Implement registration and login flows
- [ ] Add JWT auth guards and public decorators
- [ ] Create organization entity and first organization creation flow
- [ ] Link user accounts to organizations and membership
- [ ] Add role-based permission scaffolding
- [ ] Create projects and board modules
- [ ] Implement issue CRUD and assignment workflow

## Planning note

The implementation should stay aligned with the existing conventions:

- Use Nest CLI generation inside the modules folder
- Keep tenant scoping on every domain entity and repository
- Use DTO validation and shared error handling
- Keep each module testable in isolation before moving to the next workflow step
