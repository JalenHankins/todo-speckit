# API Reference

**Status:** Feature 5 — Todo Due Date

API mount path: `/todo/` (see `backend/server.js`). Authenticated routes require `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `POST` | `/todo/register` | No | Create a user account and return a session payload |
| `POST` | `/todo/login` | No | Authenticate with username + password and return a session payload |
| `POST` | `/todo/logout` | Yes | Invalidate the current session token |
| `GET` | `/todo/lists` | Yes | Fetch all lists owned by the authenticated user (alphabetical by name) |
| `POST` | `/todo/lists` | Yes | Create a list owned by the authenticated user |
| `PUT` | `/todo/lists/:listId` | Yes | Rename a list owned by the authenticated user |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete a list owned by the authenticated user (todos cascade) |
| `GET` | `/todo/lists/:listId/todos` | Yes | Fetch todos in an owned list (incomplete first, then `createdAt` ascending) |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add a todo to an owned list |
| `PUT` | `/todo/todos/:id` | Yes | Update a todo title and/or `completed` |
| `DELETE` | `/todo/todos/:id` | Yes | Delete a todo owned by the authenticated user |

## Auth success response (`201` register / `200` login)

```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

Password hashes are never returned.

## List success response (`200` / `201`)

```json
{
  "id": 1,
  "name": "Groceries",
  "userId": 42,
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:00:00.000Z"
}
```

`POST /todo/lists` body: `{ "name": "Groceries" }`. Any `userId` in the body is ignored.

## Todo success response (`200` / `201`)

```json
{
  "id": 10,
  "listId": 1,
  "title": "Buy milk",
  "completed": false,
  "dueDate": "2026-07-15",
  "userId": 42,
  "createdAt": "2026-07-02T12:05:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

`POST /todo/lists/:listId/todos` body: `{ "title": "Buy milk", "dueDate": "2026-07-15" }`. `dueDate` is optional (`YYYY-MM-DD` or omit/`null`). Ownership fields in the body are ignored. `PUT /todo/todos/:id` may include `dueDate` as a date string or `null` to clear; omitting `dueDate` leaves the stored value unchanged.

## Errors

`{ "message": "Human-readable explanation." }` with the matching HTTP status (`400`, `401`, `404`, `500`).

| Situation | Status | Message |
|-----------|--------|---------|
| Missing email on register | `400` | `Email is required.` |
| Password shorter than 8 characters | `400` | `Password must be at least 8 characters.` |
| Duplicate username | `400` | `Username is already taken.` |
| Duplicate email | `400` | `Email is already registered.` |
| Invalid credentials | `401` | `Invalid username or password.` |
| Missing/expired/revoked token | `401` | `Unauthorized! …` |
| Empty or whitespace-only list name | `400` | `List name is required.` |
| List name longer than 100 characters | `400` | `List name must be 100 characters or fewer.` |
| List not found or not owned | `404` | `List with id=<id> not found.` |
| Empty or whitespace-only todo title | `400` | `Todo title is required.` |
| Todo title longer than 255 characters | `400` | `Todo title must be 255 characters or fewer.` |
| Todo not found or not owned | `404` | `Todo with id=<id> not found.` |
| Invalid `dueDate` | `400` | `Due date must be a valid date in YYYY-MM-DD format.` |

## Feature provenance

| Area | Introduced |
|------|------------|
| Auth register / login / logout | Feature 1 |
| Protected `GET /todo/lists` stub | Feature 1 (replaced by Feature 2) |
| List CRUD `/todo/lists` | Feature 2 |
| Todo CRUD nested under lists | Feature 3 |
| Todo `dueDate` | Feature 5 |
