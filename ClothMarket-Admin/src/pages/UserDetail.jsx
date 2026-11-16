import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Ban, Loader2, Save, Trash2, UserCheck } from "lucide-react";
import { adminApi } from "../services/adminApi.js";
import { errorMessage } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import Avatar from "../components/Avatar.jsx";
import Alert from "../components/Alert.jsx";
import Spinner from "../components/Spinner.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { StatusBadge } from "./Users.jsx";
import { formatDateTime } from "../utils/format.js";

function ReadOnly({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-800">{children || "-"}</dd>
    </div>
  );
}

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { admin } = useAuth();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // edit form: name, location, email and mobile are the editable fields
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [saving, setSaving] = useState(false);

  // which confirmation dialog is open: null | "block" | "unblock" | "delete"
  const [dialog, setDialog] = useState(null);
  const [acting, setActing] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const applyUser = (u) => {
    setUser(u);
    setName(u?.name || "");
    setLocation(u?.location || "");
    setEmail(u?.email || "");
    setMobile(u?.mobile || "");
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    adminApi
      .getUser(id)
      .then((res) => !cancelled && applyUser(res.data))
      .catch((err) => !cancelled && setError(errorMessage(err, "Could not load this user.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const isSelf = !!user && String(user.id) === String(admin?.userId ?? admin?.id);
  const isProtected = !!user && (user.superAdmin || isSelf);
  const dirty =
    !!user &&
    (name.trim() !== user.name ||
      location.trim() !== (user.location || "") ||
      email.trim().toLowerCase() !== (user.email || "").toLowerCase() ||
      mobile.trim() !== (user.mobile || ""));

  const save = async (e) => {
    e.preventDefault();
    if (!name.trim() || !location.trim()) {
      setError("Name and location cannot be empty.");
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanMobile = mobile.trim();
    if (cleanEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (cleanMobile && !/^[0-9]{10,15}$/.test(cleanMobile)) {
      setError("Enter a valid mobile number (10-15 digits).");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await adminApi.updateUser(user.id, {
        name: name.trim(),
        location: location.trim(),
        email: cleanEmail,
        mobile: cleanMobile,
      });
      applyUser(res.data);
      setNotice("Profile updated.");
    } catch (err) {
      setError(errorMessage(err, "Could not update the profile."));
    } finally {
      setSaving(false);
    }
  };

  const closeDialog = () => {
    if (!acting) {
      setDialog(null);
      setDialogError("");
    }
  };

  const runDialog = async (reason) => {
    setActing(true);
    setDialogError("");
    try {
      if (dialog === "block") {
        const res = await adminApi.blockUser(user.id, reason);
        applyUser(res.data);
        setNotice("User blocked. They are signed out and cannot log in.");
      } else if (dialog === "unblock") {
        const res = await adminApi.unblockUser(user.id);
        applyUser(res.data);
        setNotice("User unblocked.");
      } else if (dialog === "delete") {
        await adminApi.deleteUser(user.id, reason);
        navigate("/users", {
          replace: true,
          state: { notice: `Account #${user.id} and its data were deleted.` },
        });
        return;
      }
      setDialog(null);
    } catch (err) {
      setDialogError(errorMessage(err, "The action failed."));
    } finally {
      setActing(false);
    }
  };

  const dialogProps = {
    block: {
      title: "Block this user?",
      message:
        "They will be signed out and will not be able to log in until you unblock them. Their posts stay visible unless you delete them.",
      confirmLabel: "Block user",
      danger: true,
      askReason: true,
    },
    unblock: {
      title: "Unblock this user?",
      message: "They will be able to log in again.",
      confirmLabel: "Unblock user",
      danger: false,
      askReason: false,
    },
    delete: {
      title: "Permanently delete this account?",
      message:
        "The profile, all posts, messages, blocks and uploaded files of this user are deleted for good. This cannot be undone.",
      confirmLabel: "Delete account",
      danger: true,
      askReason: true,
      requireText: "DELETE",
    },
  }[dialog || "unblock"];

  return (
    <div>
      <Link
        to="/users"
        className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to users
      </Link>

      <div className="mb-3 space-y-2">
        <Alert kind="success">{notice}</Alert>
        <Alert>{error}</Alert>
      </div>
      {loading ? <Spinner label="Loading user..." /> : null}

      {user ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-4">
              <Avatar name={user.name} src={user.profileImage} size={64} />
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold text-slate-900">{user.name}</h1>
                <div className="mt-1">
                  <StatusBadge user={user} />
                </div>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ReadOnly label="Email">{user.email}</ReadOnly>
              <ReadOnly label="Mobile">{user.mobile}</ReadOnly>
              <ReadOnly label="Location">{user.location}</ReadOnly>
              <ReadOnly label="Registered">{formatDateTime(user.createdAt)}</ReadOnly>
              <ReadOnly label="User ID">#{user.id}</ReadOnly>
              {user.postCount !== undefined && user.postCount !== null ? (
                <ReadOnly label="Posts">
                  {String(user.postCount)}
                </ReadOnly>
              ) : null}
            </dl>
          </div>

          <div className="space-y-6">
            <form onSubmit={save} className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Edit profile</h2>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="name">
                    Name
                  </label>
                  <input
                    id="name"
                    value={name}
                    maxLength={100}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="location">
                    Location
                  </label>
                  <input
                    id="location"
                    value={location}
                    maxLength={150}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    maxLength={254}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="mobile">
                    Mobile
                  </label>
                  <input
                    id="mobile"
                    inputMode="numeric"
                    value={mobile}
                    maxLength={15}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
                <p className="text-xs text-slate-400">
                  Email is the user's login. Changing it or the mobile number takes effect immediately, and the
                  new value must not belong to another account. Passwords and roles cannot be changed here.
                </p>
                <button
                  type="submit"
                  disabled={!dirty || saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-40"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save changes
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Account actions</h2>
              {isProtected ? (
                <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  {user.superAdmin
                    ? "This is a Super Admin account. It cannot be blocked or deleted from this panel."
                    : "You cannot block or delete your own account."}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {user.blocked ? (
                  <button
                    type="button"
                    disabled={isProtected}
                    onClick={() => setDialog("unblock")}
                    className="inline-flex items-center gap-2 rounded-lg border border-green-300 px-4 py-2 text-sm font-semibold text-green-700 hover:bg-green-50 disabled:opacity-40"
                  >
                    <UserCheck className="h-4 w-4" /> Unblock
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isProtected}
                    onClick={() => setDialog("block")}
                    className="inline-flex items-center gap-2 rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-40"
                  >
                    <Ban className="h-4 w-4" /> Block
                  </button>
                )}
                <button
                  type="button"
                  disabled={isProtected}
                  onClick={() => setDialog("delete")}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" /> Delete account
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={!!dialog}
        busy={acting}
        error={dialogError}
        onConfirm={runDialog}
        onCancel={closeDialog}
        {...dialogProps}
      />
    </div>
  );
}