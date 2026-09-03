# Behavior & Rules Reference

**Living snapshot** of product rules currently in force.

These files answer: *"What rules does the app enforce right now?"*  
They do **not** authorize new scope — implement only from `features/feature-*.md`.

| File | Role |
|------|------|
| [api.md](./api.md) | Routes / payloads |
| [data-model.md](./data-model.md) | Tables / columns |
| **This file** | Ownership, sort, validation, UI rules |

## Auth

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Login uses **username + password** (not email) | `POST /todo/login` | Feature 1 |
| Username is normalized with `trim().toLowerCase()` | Auth controller + User model setter | Feature 1 |
| Passwords hashed with bcrypt, `SALT_ROUNDS = 10`; hashes never returned | User create + `defaultScope` | Feature 1 |
| New users get role `worker` | Register | Feature 1 |
| Session lifetime is **24 hours** | JWT `expiresIn: 86400` + `sessions.expirationDate` | Feature 1 |
| Login **reuses** a non-expired session for the same user | `issueOrReuseSession` | Feature 1 |
| Client sends `Authorization: Bearer <token>` | Axios interceptor | Feature 1 |
| Missing/expired/revoked token → `401` | `authenticate` middleware | Feature 1 |
| Logout clears the session token server-side | `POST /todo/logout` | Feature 1 |
| Session stored in `localStorage` key `user` | Login / register views | Feature 1 |
| Unauthenticated protected routes redirect to login | Vue router `beforeEach` | Feature 1 |
| Signed-in users visiting login are redirected home | Vue router `beforeEach` | Feature 1 |
| 401 on authenticated API calls clears `user` and redirects to login | Axios response interceptor | Feature 1 |
| Registration email: required + regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`; invalid format **"Enter a valid email address."** | `emailRules` + register controller | Feature 1 |
| Password minimum **8** characters | Register form + controller | Feature 1 |
| `MenuBar` shows signed-in name and **Sign out**; hidden on login and register | `MenuBar.vue` | Feature 2 |

## Lists

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| All list endpoints require `authenticate` | `list.routes.js` | Feature 2 |
| `userId` on create comes from `req.user.id` only | `list.controller.js` | Feature 2 |
| Every list read/update/delete scopes to `userId: req.user.id` | `getAccessibleListOrNull` | Feature 2 |
| Unowned or missing list → `404` (never `403`) | List controller | Feature 2 |
| List names are trimmed; empty/whitespace rejected | Controller + dashboard form | Feature 2 |
| List name max **100** characters | List controller | Feature 2 |
| Lists returned alphabetically by `name` | `findAll` `order` | Feature 2 |
| Dashboard is a single lists view (`Dashboard.vue`); add/edit/delete via dialogs | Home route | Feature 2 |
| Empty lists view shows **"No lists yet. Create your first list."** | `Dashboard.vue` | Feature 2 |
| Row actions include **Items**, **Edit list**, and **Delete list** | `Dashboard.vue` | Feature 3 |

## Todos

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| All todo endpoints require `authenticate` | `list.routes.js` / `todo.routes.js` | Feature 3 |
| Parent list must be owned before create or list-scoped read | `getAccessibleListOrNull` | Feature 3 |
| `userId` and `listId` on create come from server context | `todo.controller.js` | Feature 3 |
| Todo read/update/delete scopes to `userId: req.user.id` | `getAccessibleTodoOrNull` | Feature 3 |
| Unowned or missing todo/parent list → `404` (never `403`) | Todo controller | Feature 3 |
| Titles are trimmed; empty/whitespace rejected | Controller + add/edit dialogs | Feature 3 |
| New todos default to `completed: false` | Todo create | Feature 3 |
| Todos ordered incomplete first, then `createdAt` ascending | `findAllByList` | Feature 3 |
| Deleting a list deletes its todos | List delete + CASCADE | Feature 3 |
| Items icon on each list row opens a list-items dialog | `Dashboard.vue` | Feature 3 |
| Add/edit/delete todos use nested dialogs | `Dashboard.vue` | Feature 3 |
| Empty items dialog shows **"No todos in this list yet."** | `Dashboard.vue` | Feature 3 |
| Completed todos use struck-through / muted title | `Dashboard.vue` | Feature 3 |
| `dueDate` is optional; `null` means none | Todo create/update | Feature 5 |
| Invalid `dueDate` → `400` | Todo controller | Feature 5 |
| `PUT` `dueDate: null` clears; omit leaves unchanged | Todo update | Feature 5 |
| Sort order unchanged (incomplete first, then `createdAt`) | `findAllByList` | Feature 3 / 5 |
| Incomplete past-due todos use overdue (error) date styling | `isTodoOverdue` + `Dashboard.vue` | Feature 5 |

## Ownership

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Authenticated requests resolve to exactly one user via `req.user.id` | `authenticate` middleware | Feature 1 |
| No auth endpoint returns another user's profile or session | Auth controller | Feature 1 |
| `GET /todo/lists` returns only the caller's lists | List controller | Feature 2 |
| Cross-user list rename/delete returns `404` | `getAccessibleListOrNull` | Feature 2 |
| Cross-user todo or parent-list access returns `404` | Todo helpers | Feature 3 |

## Feature provenance

| Area | Introduced |
|------|------------|
| Auth, sessions, protected-route guards | Feature 1 |
| User-owned lists, dashboard lists view, MenuBar | Feature 2 |
| Todos nested under lists, items dialogs | Feature 3 |
| Todo due dates and overdue styling | Feature 5 |
