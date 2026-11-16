# ClothMarket Admin

A small web control panel for the existing ClothMarket backend (Spring Boot + JWT + Supabase PostgreSQL + Cloudflare R2).
It has exactly two modules:

* **Posts** - every post from every user, with image/video preview, owner details, date, search, details page and delete (with confirmation).
* **Users** - every registered user, with search, details page, profile editing (name and location only), block/unblock and account deletion (with confirmation).

Plus **Login** and **Logout**. Nothing else (no analytics, orders, payments, reports...).

Stack: React 18, Vite 5, JavaScript, Tailwind CSS 3, Axios, React Router 6, lucide-react.

> **Important - the backend part is not done yet.**
> This folder is only the frontend. It talks to `/admin/**` endpoints that do **not exist in your backend yet**
> (`/auth/login` already exists). They are built together, one backend file at a time - see
> [`BACKEND_REQUIRED_FILES.md`](./BACKEND_REQUIRED_FILES.md). Until then the login screen will sign in but then say
> *"The server does not have the admin API yet"*.

## Run locally

Requirements: Node.js 18.18+ (20 recommended) and npm.

```bash
cd ClothMarket-Admin
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env and set VITE_API_BASE_URL (see below)
npm run dev
```
 
Open http://localhost:5173.

`VITE_API_BASE_URL` must include the backend's `/api` context path and have no trailing slash:

| Backend | Value |
|---|---|
| Local Spring Boot | `http://localhost:8080/api` |
| Render | `https://<your-service>.onrender.com/api` |

Only `VITE_*` values reach the browser, so never put secrets in `.env`. The panel needs no keys.

### Build for production

```bash
npm run build      # output in dist/
npm run preview    # test the production build locally
```

`dist/` is a static site. Host it on any static host (Netlify, Cloudflare Pages, Render Static Site, ...). It is a
single-page app, so the host must serve `index.html` for unknown paths; `public/_redirects` already does this for
Netlify/Cloudflare Pages.

### CORS

The browser calls your backend directly, so the backend must allow the admin panel's origin. In the backend's
environment set `ALLOWED_ORIGINS` to include it, for example
`http://localhost:5173,https://admin.yourdomain.com`. (`http://localhost:5173` is already allowed by default.)

## How login and security work

* You sign in with the **same email + password** as in the app (`POST /auth/login`). Your normal JWT is used.
* Login is not enough: the panel immediately calls `GET /admin/me`. Only a user the **backend** recognises as Super Admin
  gets in; everyone else is signed out again and sees "This account does not have admin access."
* Every `/admin/**` request is checked on the backend. Hiding buttons in this UI is a convenience, never the protection.
* The JWT is kept in `sessionStorage`: it disappears when the tab is closed. A `401` anywhere signs you out.
* The panel never receives or shows passwords or password hashes; the API shapes do not contain them.
* Super Admin accounts and your own account cannot be blocked or deleted from the UI (the backend enforces this too).
* Destructive actions (delete post, block user, delete user) need a confirmation dialog; deleting an account also needs
  you to type `DELETE`. An optional reason is sent and stored in the backend audit log.

## What the panel expects from the backend

See the contract table in `BACKEND_REQUIRED_FILES.md` and `src/services/adminApi.js`.

## Project layout

```
src/
  config/env.js            API base URL
  services/api.js          axios instance, token handling, 401 handling
  services/adminApi.js     every backend call, in one place
  context/AuthContext.jsx  login / logout / admin check
  components/              Layout, ConfirmDialog, SearchBar, Pagination, MediaPreview, ...
  pages/                   Login, Posts, PostDetail, Users, UserDetail
```

## Troubleshooting

| Symptom | Cause |
|---|---|
| "Cannot reach the server..." | Wrong `VITE_API_BASE_URL`, backend not running, or the panel's origin is missing from `ALLOWED_ORIGINS` (CORS). |
| "The server does not have the admin API yet" | `/admin/me` is not built/deployed on the backend yet. |
| "This account does not have admin access." | The account is a normal user (not Super Admin on the backend). |
| "Invalid email or password" | Login is email-based; accounts created before email OTP need an email set first (see the SQL script from the email OTP work). |
| Images do not show | Media URLs are short-lived signed R2 URLs; reload the page to get fresh ones. |

## Status

The frontend was written without access to npm in the build environment, so `npm install`, `npm run dev` and
`npm run build` have **not** been run by the author. All source files were syntax-checked and their imports verified.
Please report any install or build error and it will be fixed.
