# OCAI Awards API

Base URL: `http://localhost:5000/api`

Responses use JSON. Successful endpoints return `{ "success": true, "data": ... }`; errors return `{ "success": false, "message": "...", "errors"?: ... }`. Authenticated requests use `Authorization: Bearer <JWT>`.

## Authentication

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a user account |
| POST | `/auth/login` | Public | Sign in and receive a JWT |
| GET | `/auth/me` | User/Admin | Return current account |

Register body: `{ "name": "Maya Sharma", "email": "maya@example.com", "password": "at-least-8-chars" }`.

Login body: `{ "email": "maya@example.com", "password": "at-least-8-chars" }`.

## Awards

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/awards` | Public (active only) | List public award categories |
| POST | `/admin/awards` | Admin | Create an award |
| PATCH | `/admin/awards/:id` | Admin | Edit or activate/deactivate an award |

Award body fields: `title`, `description`, `eligibility`, `icon`, `accent`, and `isActive`. The public list omits inactive categories.

## Nominations

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/nominations` | User | Submit a nomination |
| GET | `/nominations/me` | User | List the signed-in user's nominations |
| GET | `/admin/nominations` | Admin | Search/filter and paginate all nominations |
| PATCH | `/admin/nominations/:id/status` | Admin | Change status and add remarks |

Nomination body fields: `awardId`, `isSelf`, `nomineeName`, `ageGroup`, `mobile`, `email`, optional `socialUrl`, `bio`, and `guardian` (`name`, `relationship`, `mobile`) for age groups `8-12` and `13-17`.

The API enforces a maximum of two distinct award categories per user and one nomination per user/category. Status is `Pending`, `Accepted`, or `Rejected`.

Admin nomination query parameters: `page` (default 1), `limit` (default 10, maximum 50), `search` (nominee, nomination ID, nominator name/email), `status`, and `awardId`.

Status body: `{ "status": "Accepted", "adminRemarks": "Review note" }`.

## Admin and users

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/admin/dashboard` | Admin | Summary counts, recent nominations, monthly activity |
| GET | `/admin/users` | Admin | Search and paginate registered users |
| GET | `/admin/users/:id` | Admin | User details and associated nominations |

User list accepts `page`, `limit` (maximum 50), and `search`.

## Local API collection

Import `ocai-awards.postman_collection.json` into Postman. Set `baseUrl`, then copy a login token into the `token` collection variable.

