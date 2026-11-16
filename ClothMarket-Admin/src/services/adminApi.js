import api from "./api.js";

// ---------------------------------------------------------------------------
// THE API CONTRACT THIS PANEL EXPECTS. See BACKEND_REQUIRED_FILES.md.
// /auth/login already exists in your backend; every /admin/** route below is
// PROPOSED and must be built on the backend (file by file, with you).
// ---------------------------------------------------------------------------

export const authApi = {
  // Existing endpoint. Body: { email, password } -> { token, userId, name, ... }
  login: (email, password) => api.post("/auth/login", { email, password }),
};

export const adminApi = {
  // Who am I? 200 only for an authorised admin; 403 for everyone else.
  me: () => api.get("/admin/me"),

  // ---- Posts ----
  // -> { items: AdminPost[], page, size, totalItems, totalPages }
  listPosts: ({ page = 0, size = 12, q = "" } = {}) =>
    api.get("/admin/posts", { params: { page, size, q: q || undefined } }),
  getPost: (id) => api.get(`/admin/posts/${id}`),
  deletePost: (id, reason) =>
    api.delete(`/admin/posts/${id}`, { data: { reason: reason || undefined } }),

  // ---- Users ----
  // -> { items: AdminUser[], page, size, totalItems, totalPages }
  listUsers: ({ page = 0, size = 20, q = "" } = {}) =>
    api.get("/admin/users", { params: { page, size, q: q || undefined } }),
  getUser: (id) => api.get(`/admin/users/${id}`),
  // Editable: name, location, email, mobile. Roles/passwords are never accepted. A blank email or
  // mobile means "leave unchanged".
  // PUT (not PATCH): the backend's CORS configuration allows GET/POST/PUT/DELETE/OPTIONS, and this call
  // always sends the complete set of editable fields.
  updateUser: (id, { name, location, email, mobile }) =>
    api.put(`/admin/users/${id}`, { name, location, email, mobile }),
  blockUser: (id, reason) =>
    api.post(`/admin/users/${id}/block`, { reason: reason || undefined }),
  unblockUser: (id) => api.post(`/admin/users/${id}/unblock`),
  deleteUser: (id, reason) =>
    api.delete(`/admin/users/${id}`, { data: { reason: reason || undefined } }),
};

/*
  AdminPost = {
    id, description, mediaUrl, mediaType: "image" | "video", price, quantity, clothType, createdAt,
    owner: { id, name, email, mobile, location, profileImage }
  }
  AdminUser = {
    id, name, email, mobile, location, profileImage, createdAt,
    blocked: boolean, superAdmin: boolean, postCount?: number
  }
  (No password or password hash is ever part of these shapes.)
*/