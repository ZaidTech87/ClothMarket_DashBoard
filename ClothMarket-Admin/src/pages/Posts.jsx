import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { adminApi } from "../services/adminApi.js";
import { errorMessage } from "../services/api.js";
import useDebounce from "../hooks/useDebounce.js";
import SearchBar from "../components/SearchBar.jsx";
import Pagination from "../components/Pagination.jsx";
import MediaPreview from "../components/MediaPreview.jsx";
import Avatar from "../components/Avatar.jsx";
import Alert from "../components/Alert.jsx";
import Spinner from "../components/Spinner.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { formatDateTime, formatPrice } from "../utils/format.js";

const PAGE_SIZE = 12;

// The post has no separate "title" column in the backend: the cloth type is the headline and the
// description is the body text.
export const postTitle = (post) => post.clothType || "Untitled post";

export default function Posts() {
  const location = useLocation();
  const [q, setQ] = useState("");
  const debouncedQ = useDebounce(q, 400);
  const [page, setPage] = useState(0);

  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");

  const [target, setTarget] = useState(null); // post waiting for delete confirmation
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.listPosts({ page, size: PAGE_SIZE, q: debouncedQ.trim() });
      if (id !== requestId.current) return; // a newer request replaced this one
      const body = res.data || {};
      setData({
        items: Array.isArray(body.items) ? body.items : [],
        totalPages: body.totalPages || 0,
        totalItems: body.totalItems || 0,
      });
      // The last page can disappear after deletions or a new search.
      if ((body.totalPages || 0) > 0 && page > body.totalPages - 1) setPage(body.totalPages - 1);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(errorMessage(err, "Could not load posts."));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [page, debouncedQ]);

  useEffect(() => {
    load();
  }, [load]);

  const onSearch = (value) => {
    setQ(value);
    setPage(0);
  };

  const confirmDelete = async (reason) => {
    if (!target) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await adminApi.deletePost(target.id, reason);
      setNotice(`Post #${target.id} was deleted. It no longer appears in the app.`);
      setTarget(null);
      load();
    } catch (err) {
      setDeleteError(errorMessage(err, "Could not delete the post."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Posts</h1>
          <p className="text-sm text-slate-500">Every post published by every user.</p>
        </div>
        <SearchBar
          value={q}
          onChange={onSearch}
          placeholder="Search description, cloth type or owner"
        />
      </div>

      <div className="mb-4 space-y-2">
        <Alert kind="success">{notice}</Alert>
        <Alert>{error}</Alert>
      </div>

      {loading && data.items.length === 0 ? (
        <Spinner label="Loading posts..." />
      ) : data.items.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
          {debouncedQ ? "No posts match your search." : "No posts yet."}
        </div>
      ) : (
        <div
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
            loading ? "opacity-60" : ""
          }`}
        >
          {data.items.map((post) => (
            <article
              key={post.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <Link to={`/posts/${post.id}`} className="block">
                <MediaPreview
                  url={post.mediaUrl}
                  type={post.mediaType}
                  className="h-44 w-full"
                />
              </Link>

              <div className="flex flex-1 flex-col gap-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/posts/${post.id}`}
                    className="line-clamp-1 font-semibold text-slate-900 hover:text-brand-dark"
                  >
                    {postTitle(post)}
                  </Link>
                  <span className="shrink-0 text-sm font-semibold text-brand-dark">
                    {formatPrice(post.price)}
                  </span>
                </div>

                <p className="line-clamp-2 text-sm text-slate-600">
                  {post.description || "No description."}
                </p>

                <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-2">
                  <Avatar name={post.owner?.name} src={post.owner?.profileImage} size={28} />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/users/${post.owner?.id}`}
                      className="block truncate text-sm font-medium text-slate-800 hover:underline"
                    >
                      {post.owner?.name || "Unknown user"}
                    </Link>
                    <p className="truncate text-xs text-slate-500">
                      {post.owner?.email || post.owner?.mobile || ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{formatDateTime(post.createdAt)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError("");
                      setTarget(post);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        onChange={setPage}
      />

      <ConfirmDialog
        open={!!target}
        danger
        askReason
        busy={deleting}
        error={deleteError}
        title="Delete this post?"
        message={
          <>
            <p>
              <strong>{target ? postTitle(target) : ""}</strong> by{" "}
              {target?.owner?.name || "this user"} will be removed from the database and from the
              Android app feed. Its image/video file in storage is deleted too. This cannot be
              undone.
            </p>
          </>
        }
        confirmLabel="Delete post"
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setTarget(null)}
      />
    </div>
  );
}
