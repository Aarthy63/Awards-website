# OCAI Awards 2026

A full-stack nomination and management application inspired by the supplied OCAI Awards visual reference. It includes a responsive public portal, registered-user dashboard, protected administrator console, REST API, MongoDB persistence, seed data, and focused business-rule tests.

## Stack

- React 18, Vite, React Router, Lucide icons
- Node.js, Express, Mongoose, MongoDB
- JWT authentication and bcrypt password hashing
- Node's built-in test runner

## Requirements

- Node.js 20.19+
- MongoDB Community Server or a MongoDB-compatible URI

## Run locally

1. For persistent local settings, copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a long random `JWT_SECRET`. Without a `.env`, `npm run dev` uses `mongodb://127.0.0.1:27017/ocai_awards` and generates a temporary development JWT secret; sessions won't survive a server restart.
2. Install root and workspace dependencies:

   ```sh
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

3. Seed fictional award categories and the initial administrator:

   ```sh
   npm run seed
   ```

   The seed command reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env`. Defaults are `admin@ocai-awards.local` / `ChangeMe123!`; change these before using a shared environment. In development, it uses the same local MongoDB default as `npm run dev` when `MONGODB_URI` is unset.

4. Start both applications:

   ```sh
   npm run dev
   ```

   Web app: `http://localhost:5173`  
   API health: `http://localhost:5000/api/health`

Production startup requires an explicitly configured `JWT_SECRET` of at least 24 characters and `MONGODB_URI`.

## Features

- User registration and login; JWT-protected dashboard and nomination history.
- Live award categories from MongoDB, searchable and filterable on the public landing page.
- Three-step nomination flow for self or another person, with guardian information required for ages 8–17.
- Backend validation, unique nomination IDs, duplicate-category protection, and an atomic two-category limit per user.
- Admin dashboard statistics, paginated/filterable nomination management, nomination status and remarks, user profiles, and award CRUD/activation.
- Fictional seed awards; no connection to any production system.

## Tests and build

```sh
npm test
npm run build
```

## API reference

See [docs/API.md](docs/API.md) for routes, authorization, pagination, and response conventions. A Postman collection is included at [docs/ocai-awards.postman_collection.json](docs/ocai-awards.postman_collection.json).

## Data model

- `User`: name, unique email, bcrypt password hash, role, and category IDs used to enforce the two-category limit.
- `Award`: title, unique slug, description, eligibility, icon, accent theme, and active state.
- `Nomination`: unique nomination ID, user and award references, nominee contact/biography, optional guardian details, status, and admin remarks. A compound unique index on `(user, award)` prevents duplicate nominations.

