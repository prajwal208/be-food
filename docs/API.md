# LIFE360° demo API

Base URL: `[BASE_URL]` (local: `http://localhost:3000`). Requests and responses are JSON.

## Authentication

Everything goes through this API. The app needs no Supabase package or key.

| Method | Path | Body | Success |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | `{"email":"...","password":"..."}` | `201` |
| POST | `/api/v1/auth/login` | `{"email":"...","password":"..."}` | `200` |
| POST | `/api/v1/auth/refresh` | `{"refreshToken":"..."}` | `200` |
| POST | `/api/v1/auth/logout` | None; needs the `Authorization` header | `200 {"message":"Logged out"}` |

Login and refresh return:

```json
{
  "user": {"id": "8d0f7a52-3c1e-4b0e-9c57-2f6a1f0b9d34", "email": "user@example.com"},
  "accessToken": "...",
  "refreshToken": "...",
  "expiresAt": "2026-12-24T11:00:00.000Z"
}
```

Register returns the same plus `emailConfirmationRequired`. When that is `true`, the tokens are `null`:
the user must open the link in their email and then log in. In that mode, registering an email that
already has an account gives the same response, so the API doesn't reveal who is registered.

Send `Authorization: Bearer <accessToken>` with every `/api/v1/items` request and with logout.

- Keep both tokens in secure storage, such as `flutter_secure_storage`.
- When `expiresAt` has passed or a request returns 401, call refresh once and save **both** new tokens:
  each refresh token works once. If refresh returns 401, show the login screen.
- On logout, call the endpoint and delete the saved tokens.

When testing locally, an Android emulator reaches your computer at `http://10.0.2.2:3000`.

## Endpoints

| Method | Path | Login | Success |
| --- | --- | --- | --- |
| GET | `/health` | No | `200 {"status":"ok"}` |
| POST | `/api/v1/items` | Yes | `201` with the item |
| GET | `/api/v1/items` | Yes | `200 {"items":[...]}`, newest first |
| GET | `/api/v1/items/{itemId}` | Yes | `200` with the item |
| DELETE | `/api/v1/items/{itemId}` | Yes | `200 {"message":"Item deleted"}` |

### Create an item

```json
{"name": "Rice", "quantity": 5, "unit": "kg", "notes": "Demo item"}
```

- `name`, `unit`: required, non-empty text.
- `quantity`: required number greater than zero. Send `5`, not `"5"`.
- `notes`: optional text, defaults to `""`.
- The owner comes from the token. Any `userId` in the body is ignored.

Response:

```json
{
  "id": "3f0c5f0e-6f0b-4a57-9a55-0d5f2b1c7e11",
  "userId": "8d0f7a52-3c1e-4b0e-9c57-2f6a1f0b9d34",
  "name": "Rice",
  "quantity": 5,
  "unit": "kg",
  "notes": "Demo item",
  "createdAt": "2026-12-24T10:00:00.123456+00:00"
}
```

The list and single-item responses have the same fields except `userId`.

## Errors

Every error looks like `{"error": "CODE", "message": "..."}`.

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Missing or invalid field, or invalid JSON |
| 401 | `UNAUTHORIZED` | Token missing, invalid or expired: refresh it or log in again |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password |
| 403 | `EMAIL_NOT_CONFIRMED` | Email must be confirmed before login |
| 404 | `NOT_FOUND` | Item doesn't exist or belongs to another user |
| 409 | `EMAIL_EXISTS` | Email is already registered |
| 429 | `TOO_MANY_REQUESTS` | Too many attempts: wait and try again |
| 500 | `SERVER_ERROR` | Unexpected server failure |
