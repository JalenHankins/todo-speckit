# API Reference

**Status:** Feature 1 — User Authentication & Session Management

API mount path: `/todo/` (see `backend/server.js`). Authenticated routes require `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `POST` | `/todo/register` | No | Create a user account and return a session payload |
| `POST` | `/todo/login` | No | Authenticate with username + password and return a session payload |
| `POST` | `/todo/logout` | Yes | Invalidate the current session token |
| `GET` | `/todo/lists` | Yes | Protected stub for session tests; returns `[]` until Feature 2 |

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

## Errors

`{ "message": "Human-readable explanation." }` with the matching HTTP status (`400`, `401`, `500`).

| Situation | Status | Message |
|-----------|--------|---------|
| Missing email on register | `400` | `Email is required.` |
| Password shorter than 8 characters | `400` | `Password must be at least 8 characters.` |
| Duplicate username | `400` | `Username is already taken.` |
| Duplicate email | `400` | `Email is already registered.` |
| Invalid credentials | `401` | `Invalid username or password.` |
| Missing/expired/revoked token | `401` | `Unauthorized! …` |

## Feature provenance

| Area | Introduced |
|------|------------|
| Auth register / login / logout | Feature 1 |
| Protected `GET /todo/lists` stub | Feature 1 |
