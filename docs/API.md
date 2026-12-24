# LIFE360° demo API

Base URL: `[BASE_URL]` (local: `http://localhost:3000`). Requests and responses are JSON.

## Authentication

Use the Firebase SDK in Flutter for registration, login and logout. The API has no login endpoints.
Send the ID token with every `/api/v1` request:

```dart
final token = await FirebaseAuth.instance.currentUser!.getIdToken();
// Header: 'Authorization': 'Bearer $token'
```

Call `getIdToken()` before each request instead of storing the token: tokens expire after an hour and
the SDK refreshes them. The app must use the same Firebase project as the API.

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
  "userId": "firebase-uid",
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
| 404 | `NOT_FOUND` | Item doesn't exist or belongs to another user |
| 500 | `SERVER_ERROR` | Unexpected server failure |
