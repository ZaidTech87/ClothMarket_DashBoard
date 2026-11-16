import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Crown } from "lucide-react";
import { adminApi } from "../services/adminApi.js";
import { errorMessage } from "../services/api.js";
import useDebounce from "../hooks/useDebounce.js";
import SearchBar from "../components/SearchBar.jsx";
import Pagination from "../components/Pagination.jsx";
import Avatar from "../components/Avatar.jsx";
import Alert from "../components/Alert.jsx";
import Spinner from "../components/Spinner.jsx";
import { formatDate } from "../utils/format.js";

const PAGE_SIZE = 20;

export function StatusBadge({ user }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {user.superAdmin ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
          <Crown className="h-3 w-3" /> Super Admin
        </span>
      ) : null}
      {user.blocked ? (
        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
          Blocked
        </span>
      ) : (
        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
          Active
        </span>
      )}
    </span>
  );
}

export default function Users() {
  const location = useLocation();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const debouncedQ = useDebounce(q, 400);
  const [page, setPage] = useState(0);

  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const notice = location.state?.notice || "";

  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.listUsers({ page, size: PAGE_SIZE, q: debouncedQ.trim() });
      if (id !== requestId.current) return;
      const body = res.data || {};
      setData({
        items: Array.isArray(body.items) ? body.items : [],
        totalPages: body.totalPages || 0,
        totalItems: body.totalItems || 0,
      });
      if ((body.totalPages || 0) > 0 && page > body.totalPages - 1) setPage(body.totalPages - 1);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(errorMessage(err, "Could not load users."));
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

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500">Every registered account.</p>
        </div>
        <SearchBar value={q} onChange={onSearch} placeholder="Search name, email, mobile or location" />
      </div>

      <div className="mb-4 space-y-2">
        <Alert kind="success">{notice}</Alert>
        <Alert>{error}</Alert>
      </div>

      {loading && data.items.length === 0 ? (
        <Spinner label="Loading users..." />
      ) : data.items.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
          {debouncedQ ? "No users match your search." : "No users yet."}
        </div>
      ) : (
        <div
          className={`overflow-x-auto rounded-xl border border-slate-200 bg-white ${
            loading ? "opacity-60" : ""
          }`}
        >
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((user) => (
                <tr
                  key={user.id}
                  onClick={() => navigate(`/users/${user.id}`)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={user.name} src={user.profileImage} />
                      <Link
                        to={`/users/${user.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        {user.name}
                      </Link>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{user.email || "-"}</td>
                  <td className="px-4 py-3 text-slate-600">{user.mobile || "-"}</td>
                  <td className="px-4 py-3 text-slate-600">{user.location || "-"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge user={user} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        onChange={setPage}
      />
    </div>
  );
}
