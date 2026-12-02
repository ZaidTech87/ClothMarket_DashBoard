# ClothMarket Admin Dashboard

Web control panel for the [ClothMarket](https://github.com/ZaidTech87/ClothMarket_DashBoard) marketplace backend. Super Admins use it to review posts and manage users.

**Live:** https://clothmarket-dashboard.pages.dev

## What it does

- **Login / Logout** with the same email and password as the ClothMarket app. Only accounts the backend recognises as Super Admin are let in.
- **Posts:** every post from every user, with image/video preview, owner details, date, search, a details page, and delete (with confirmation).
- **Users:** every registered user, with search, a details page, profile editing (name, location, email, mobile), block / unblock, and account deletion (with confirmation).

Deleting a post, blocking a user and deleting an account ask for confirmation and accept an optional reason, which the backend stores in its audit log. Deleting an account also needs you to type `DELETE`.

## Tech stack

React 18, Vite 5, JavaScript, Tailwind CSS 3, Axios, React Router 6, lucide-react. Hosted on Cloudflare Pages.

## Repository layout

```
ClothMarket-Admin/
  index.html
  package.json
  vite.config.js
  tailwind.config.js, postcss.config.js
  .env.example                 # VITE_API_BASE_URL only (no secrets)
  public/_redirects            # SPA fallback for Cloudflare Pages / Netlify
  BACKEND_REQUIRED_FILES.md    # the backend API contract and build notes
  src/
    config/env.js              # API base URL
    services/api.js            # axios instance, token handling, 401 handling
    services/adminApi.js       # every backend call, in one place
    context/AuthContext.jsx    # login, logout, admin check
    components/                # Layout, ConfirmDialog, SearchBar, Pagination, MediaPreview, ...
    pages/                     # Login, Posts, PostDetail, Users, UserDetail
```

## Run locally

Requirements: Node.js 18.18+ (20 recommended) and npm.

```bash
cd ClothMarket-Admin
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev
```

Open http://localhost:5173.

Set `VITE_API_BASE_URL` in `.env` to the backend address **including `/api`**, with no trailing slash:

| Backend | Value |
|---|---|
| Local Spring Boot | `http://localhost:8080/api` |
| Render | `https://<your-service>.onrender.com/api` |

Only `VITE_*` values reach the browser, so never put secrets in `.env`. The dashboard needs no keys.

## Build

```bash
npm run build      # output in ClothMarket-Admin/dist
npm run preview    # test the production build locally
```

## Deploy (Cloudflare Pages)

Typical settings for this repo:

| Setting | Value |
|---|---|
| Root directory | `ClothMarket-Admin` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Environment variable | `VITE_API_BASE_URL` = your deployed backend URL ending in `/api` |

`public/_redirects` (`/* /index.html 200`) makes direct links such as `/users/12` work.
Vite bakes the variable in at build time, so after changing `VITE_API_BASE_URL` you must trigger a new deploy.

### CORS

The browser calls the backend directly. On the backend, add this dashboard's origin to `ALLOWED_ORIGINS`, for example:

```
ALLOWED_ORIGINS=https://clothmarket-dashboard.pages.dev
```

(Comma-separate several origins. `http://localhost:5173` is allowed by default for local work.)

## How login and security work

- Sign in calls `POST /auth/login`, then the dashboard calls `GET /admin/me`. If the backend does not confirm Super Admin, the user is signed out and sees "This account does not have admin access."
- Super Admins are the user ids listed in the backend variable `ADMIN_USER_IDS`. Nobody can grant admin from the UI.
- Every `/admin/**` request is checked on the backend. Hiding buttons in the UI is a convenience, not the protection.
- The JWT is kept in `sessionStorage` and disappears when the tab is closed. Any `401` signs you out.
- Passwords and password hashes never appear in the API responses this panel reads.
- Super Admin accounts and your own account cannot be blocked or deleted from the UI. The backend enforces this too.

## Backend API used

| Method and path | Purpose |
|---|---|
| `POST /auth/login` | Sign in |
| `GET /admin/me` | Confirm the caller is Super Admin |
| `GET /admin/posts`, `GET /admin/posts/{id}`, `DELETE /admin/posts/{id}` | List, view, delete posts |
| `GET /admin/users`, `GET /admin/users/{id}`, `PUT /admin/users/{id}` | List, view, edit users |
| `POST /admin/users/{id}/block`, `POST /admin/users/{id}/unblock`, `DELETE /admin/users/{id}` | Block, unblock, delete users |

List endpoints take `page`, `size` and `q` (search) and return `{ items, page, size, totalItems, totalPages }`. The full contract is in `src/services/adminApi.js` and `ClothMarket-Admin/BACKEND_REQUIRED_FILES.md`.

User edits use `PUT` (not `PATCH`) because the backend's CORS configuration allows only GET, POST, PUT, DELETE and OPTIONS.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| "Cannot reach the server..." | Wrong `VITE_API_BASE_URL`, backend asleep or down, or the dashboard origin is missing from `ALLOWED_ORIGINS` (CORS). On Render's free tier the first request after idle can be slow. |
| "The server does not have the admin API yet" | The deployed backend does not have the `/admin/**` endpoints. |
| "This account does not have admin access." | The account's user id is not in `ADMIN_USER_IDS` on the backend. |
| "Invalid email or password" | Login is by email. Accounts created before email OTP need an email set first. |
| Images do not show | Media URLs are short-lived signed R2 URLs. Reload the page to get fresh ones. |
| Direct link to a page gives 404 | `public/_redirects` is missing from the deployed build. |
