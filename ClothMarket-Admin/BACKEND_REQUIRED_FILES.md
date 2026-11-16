# Backend files required for the Admin Panel

Rules we work by:

* You send **one backend file at a time**. For each, I inspect your original, change only what is necessary, and return
  the **complete updated file**, its **exact original path**, and **exactly where to paste it**.
* I never invent class names, fields, repository methods or packages. Anything I have not seen in your code is marked
  "to confirm" below.
* I never touch your backend project directly; you copy and paste.
* Paths below come from the copy of your project I have seen earlier. **If a path or file differs in your project,
  say so** and send your version.

## 1. Decisions I need from you first

| # | Decision | My recommendation |
|---|---|---|
| D1 | **How is the Super Admin identified?** Your backend has no role column; `AdminController` already uses the `ADMIN_USER_IDS` environment variable. | **Reuse `ADMIN_USER_IDS`** as the Super Admin list. No schema change, and no API can ever grant or change it, so "profile editing cannot change admin roles" holds automatically. Alternative: a new `role` column (more moving parts). |
| D2 | **Blocking a user needs a new column** on `users` (the existing "block" feature is user-to-user and unrelated). | Add `blocked boolean not null default false` (+ optional `blocked_at`, `blocked_reason`). Enforced at login **and** on every request, so an already-issued JWT stops working immediately. **I will not add this without your OK.** |
| D3 | **Audit records** need a new table. | New table `admin_audit_log` (who, action, target, reason, time, IP). Written for post delete, user block/unblock, profile edit and account delete. |
| D4 | **Admin login** uses the same `/auth/login` (email + password). | Your admin account must have an email set (see the email-OTP SQL script, step 3). |
| D5 | **Posts have no "title" column.** | The panel shows **cloth type** as the title and the description as the body. No schema change. Tell me if you want a real title column instead. |

## 2. Files I need from you, in this order

| Step | File (original path) | Why | What I expect to change |
|---|---|---|---|
| 1 | `backend/src/main/java/com/clothmarket/config/SecurityConfig.java` | See how `/admin/**` is secured and how CORS/JWT filters are wired | Probably nothing; confirm `/admin/**` requires authentication |
| 2 | `backend/src/main/java/com/clothmarket/config/WebConfig.java` | CORS origins (the panel runs on its own origin) | Probably nothing (origins come from `ALLOWED_ORIGINS`) |
| 3 | `backend/src/main/java/com/clothmarket/security/JwtAuthenticationFilter.java` | Reject blocked users on every request (D2) | Add a blocked check |
| 4 | `backend/src/main/java/com/clothmarket/security/CurrentUser.java` and `AuthenticatedUser.java` | See how the caller's id is read, for admin checks | Likely none |
| 5 | `backend/src/main/java/com/clothmarket/model/User.java` | Add the block fields (D2). **Send your current copy** (it already contains the email field) | Add `blocked` fields |
| 6 | `backend/src/main/java/com/clothmarket/repository/UserRepository.java` | Admin search + paging (name/email/mobile/location) | Add one query method |
| 7 | `backend/src/main/java/com/clothmarket/repository/PostRepository.java` | Admin paged search over all posts with owner | Add one query method |
| 8 | `backend/src/main/java/com/clothmarket/service/PostService.java` | Safe admin delete (DB row + R2 object); `removePostAsModerator` already exists | Possibly adjust to delete the R2 object correctly |
| 9 | `backend/src/main/java/com/clothmarket/service/StorageService.java` | Confirm the R2 delete method and the stored key format | Likely none |
| 10 | `backend/src/main/java/com/clothmarket/service/MediaUrlSerializer.java` (and any helper it uses) | How signed media URLs are produced for admin responses | Likely none |
| 11 | `backend/src/main/java/com/clothmarket/controller/AdminController.java` | Existing `/admin/reports` endpoints; the new `/admin/**` endpoints go here or in new controllers | Add `/admin/me`, posts, users endpoints |
| 12 | `backend/src/main/java/com/clothmarket/service/AuthService.java` | Block check at login. **Send your current copy** (it has my email-OTP changes) | Add blocked check |
| 13 | `backend/src/main/java/com/clothmarket/controller/UserController.java` | Confirm ordinary users cannot edit role/blocked/email; confirm `PublicUser` never leaks admin fields | Likely none |
| 14 | `backend/src/main/java/com/clothmarket/exception/ApiException.java` and `GlobalExceptionHandler.java` | Match the `{ "message": ... }` error shape the panel reads | Likely none |
| 15 | `backend/src/main/resources/application.properties` and `backend/.env.example` | `ADMIN_USER_IDS` and any new setting. **Send your current copies** | Comments / a new variable at most |

`AccountDeletionService.java` (already in my hands from the email-OTP work, with `deleteAccountAsModerator`) is reused as is.
Send a fresh copy only if you have changed it since.

## 3. New files I will write (nothing for you to send)

* `AdminAuditLog.java` (model), `AdminAuditLogRepository.java`, `AdminAuditService.java`
* `AdminPostResponse.java`, `AdminUserResponse.java`, `PageResponse.java` (DTOs: no password fields exist in them)
* `docs/sql/002_admin_panel.sql` (blocked columns + `admin_audit_log` table; run in Supabase before deploying)
* Unit tests for the admin authorisation and the delete/block rules

## 4. The API the panel will call (proposed contract, base path `/api`)

All `/admin/**` calls require `Authorization: Bearer <JWT>` and a **backend** Super Admin check.

| Method and path | Purpose | Body / params | Response |
|---|---|---|---|
| `POST /auth/login` (exists) | Sign in | `{ email, password }` | `{ token, userId, name, ... }` |
| `GET /admin/me` | Is this caller an admin? | none | `{ userId, name, email, role: "SUPER_ADMIN" }`, or **403** |
| `GET /admin/posts` | All posts, newest first | `page, size, q` | `{ items: AdminPost[], page, size, totalItems, totalPages }` |
| `GET /admin/posts/{id}` | One post | none | `AdminPost` |
| `DELETE /admin/posts/{id}` | Delete any post + its R2 media | `{ reason? }` | 200/204 |
| `GET /admin/users` | All users | `page, size, q` | `{ items: AdminUser[], ... }` |
| `GET /admin/users/{id}` | One user | none | `AdminUser` |
| `PATCH /admin/users/{id}` | Edit **name and location only** | `{ name, location }` | `AdminUser` |
| `POST /admin/users/{id}/block` | Block | `{ reason? }` | `AdminUser` |
| `POST /admin/users/{id}/unblock` | Unblock | none | `AdminUser` |
| `DELETE /admin/users/{id}` | Delete account + its data | `{ reason? }` | 200/204 |

```
AdminPost = { id, description, mediaUrl, mediaType, price, quantity, clothType, createdAt,
              owner: { id, name, email, mobile, location, profileImage } }
AdminUser = { id, name, email, mobile, location, profileImage, createdAt,
              blocked, superAdmin, postCount? }
```

Errors use the existing shape `{ "message": "..." }`.

## 5. Security requirements the backend must enforce

1. Every `/admin/**` endpoint verifies Super Admin **on the server**; a normal user gets **403**.
2. No response contains a password or hash; the DTOs have no such fields.
3. The Super Admin and the caller's own account cannot be blocked or deleted, whatever the UI sends.
4. The edit endpoint accepts **only** name and location. No role, blocked, email, mobile or password input exists.
5. No ordinary-user endpoint can change the admin list or the blocked flag.
6. Every destructive admin action writes an audit record (admin id, action, target, reason, time, IP).
7. Deleting a post removes the database row **and** the R2 object; if the R2 delete fails, the failure is logged and the
   post is still removed (same rule as account deletion today). The Android feed reads the same table, so a deleted post
   disappears from the app on its next refresh.
8. A blocked user cannot log in and an already-issued JWT stops working immediately.
9. Admin endpoints are rate limited like the rest of the API.

## 6. Order of work

1. You answer D1-D5.
2. You send the files in section 2, one per message, starting with **`SecurityConfig.java`**.
3. I return each complete updated file; you paste it; after the last one you run `mvn -q test` and the SQL script, deploy,
   then test with this panel.
