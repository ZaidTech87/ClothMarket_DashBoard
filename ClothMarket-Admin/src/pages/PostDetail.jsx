import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import { adminApi } from "../services/adminApi.js";
import { errorMessage } from "../services/api.js";
import MediaPreview from "../components/MediaPreview.jsx";
import Avatar from "../components/Avatar.jsx";
import Alert from "../components/Alert.jsx";
import Spinner from "../components/Spinner.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { formatDateTime, formatPrice } from "../utils/format.js";

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-800">{children || "-"}</dd>
    </div>
  );
}

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    adminApi
      .getPost(id)
      .then((res) => !cancelled && setPost(res.data))
      .catch((err) => !cancelled && setError(errorMessage(err, "Could not load this post.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const confirmDelete = async (reason) => {
    setDeleting(true);
    setDeleteError("");
    try {
      await adminApi.deletePost(id, reason);
      navigate("/posts", {
        replace: true,
        state: { notice: `Post #${id} was deleted. It no longer appears in the app.` },
      });
    } catch (err) {
      setDeleteError(errorMessage(err, "Could not delete the post."));
      setDeleting(false);
    }
  };

  return (
    <div>
      <Link
        to="/posts"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to posts
      </Link>

      <Alert>{error}</Alert>
      {loading ? <Spinner label="Loading post..." /> : null}

      {post ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <MediaPreview
              url={post.mediaUrl}
              type={post.mediaType}
              controls
              className="max-h-[70vh] min-h-[16rem] w-full"
            />
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h1 className="text-lg font-bold text-slate-900">{post.clothType || "Untitled post"}</h1>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                {post.description || "No description."}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <Field label="Price">{formatPrice(post.price)}</Field>
                <Field label="Quantity">
                  {post.quantity === null || post.quantity === undefined ? "" : String(post.quantity)}
                </Field>
                <Field label="Media type">{post.mediaType}</Field>
                <Field label="Post ID">#{post.id}</Field>
                <Field label="Published">{formatDateTime(post.createdAt)}</Field>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Owner</h2>
              <div className="flex items-center gap-3">
                <Avatar name={post.owner?.name} src={post.owner?.profileImage} size={44} />
                <div className="min-w-0">
                  <Link
                    to={`/users/${post.owner?.id}`}
                    className="block truncate font-medium text-slate-900 hover:underline"
                  >
                    {post.owner?.name || "Unknown user"}
                  </Link>
                  <p className="truncate text-xs text-slate-500">{post.owner?.location}</p>
                </div>
              </div>
              <dl className="mt-3 space-y-2">
                <Field label="Email">{post.owner?.email}</Field>
                <Field label="Mobile">{post.owner?.mobile}</Field>
              </dl>
            </div>

            <button
              type="button"
              onClick={() => {
                setDeleteError("");
                setConfirmOpen(true);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              <Trash2 className="h-4 w-4" /> Delete this post
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        danger
        askReason
        busy={deleting}
        error={deleteError}
        title="Delete this post?"
        message="It will be removed from the database and from the Android app feed, and its image/video file in storage is deleted too. This cannot be undone."
        confirmLabel="Delete post"
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setConfirmOpen(false)}
      />
    </div>
  );
}
