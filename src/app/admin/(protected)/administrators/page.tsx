"use client";

import React, { useEffect, useState } from "react";

interface AdminRow {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: "owner" | "manager";
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export default function AdminAdministratorsPage() {
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<AdminRow | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    username: "",
    email: "",
    password: "",
    role: "manager" as "owner" | "manager",
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      if (res.ok) {
        const d = (await res.json()) as {
          administrators: AdminRow[];
          currentAdminId: string;
        };
        setAdmins(d.administrators);
        setCurrentAdminId(d.currentAdminId);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = (await res.json()) as { administrator?: AdminRow; error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: d.error || "Could not create administrator." });
      } else {
        setMsg({
          type: "ok",
          text: `Administrator "${d.administrator?.full_name}" added successfully.`,
        });
        setForm({
          full_name: "",
          username: "",
          email: "",
          password: "",
          role: "manager",
        });
        await load();
      }
    } catch {
      setMsg({ type: "err", text: "Network error adding administrator." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (target: AdminRow) => {
    setMsg(null);
    const res = await fetch(`/api/admin/users/${encodeURIComponent(target.id)}`, {
      method: "DELETE",
    });
    const d = (await res.json()) as { deleted?: boolean; error?: string };
    setConfirmDelete(null);
    if (!res.ok) {
      setMsg({ type: "err", text: d.error || "Could not delete administrator." });
    } else {
      setMsg({ type: "ok", text: `Administrator "${target.full_name}" deleted.` });
      await load();
    }
  };

  return (
    <div className="max-w-5xl space-y-8">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
          Access Control — ONE MAN SHOW PERFUMES
        </p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Administrators</h1>
      </div>

      {/* Add Administrator Form */}
      <form
        onSubmit={handleAdd}
        className="border border-[#C5A46D]/50 bg-[#F5EBDD]/50 p-6 space-y-4"
      >
        <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#35134F]">
          Add New Administrator
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Full name"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs focus:border-[#35134F] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Username *
            </label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="username"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs focus:border-[#35134F] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="admin@domain.com"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs focus:border-[#35134F] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Password (min 8 chars) *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs focus:border-[#35134F] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Role
            </label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as "owner" | "manager" })}
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs focus:border-[#35134F] focus:outline-none"
            >
              <option value="manager">Manager</option>
              <option value="owner">Owner</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full border border-[#35134F] bg-[#35134F] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#FFFDF8] hover:bg-[#21102F] disabled:opacity-50"
            >
              {submitting ? "Adding..." : "Add Administrator"}
            </button>
          </div>
        </div>
      </form>

      {msg && (
        <div
          className={`border p-3 text-xs ${
            msg.type === "ok"
              ? "border-[#35134F] bg-[#F5EBDD] text-[#21102F]"
              : "border-[#8A2C2C] bg-[#FFFDF8] text-[#8A2C2C]"
          }`}
        >
          {msg.text}
        </div>
      )}

      {confirmDelete && (
        <div className="border border-[#8A2C2C] bg-[#FFFDF8] p-5">
          <p className="text-sm font-semibold text-[#8A2C2C]">
            Confirm Deletion: Remove administrator &ldquo;{confirmDelete.full_name}&rdquo; (
            {confirmDelete.email})?
          </p>
          <p className="mt-1 text-xs text-[#5C5363]">
            This will immediately revoke their access to the administrator dashboard.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => handleDelete(confirmDelete)}
              className="border border-[#8A2C2C] bg-[#8A2C2C] px-5 py-2 text-xs uppercase tracking-[0.18em] text-[#FFFDF8]"
            >
              Confirm Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="border border-[#35134F] px-5 py-2 text-xs uppercase tracking-[0.18em] text-[#35134F]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Administrators List */}
      {loading ? (
        <p className="text-xs text-[#5C5363]">Loading administrators...</p>
      ) : (
        <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.2em]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Last Sign In</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A46D]/25">
              {admins.map((a) => {
                const isSelf = a.id === currentAdminId;
                return (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-medium text-[#21102F]">
                      {a.full_name}{" "}
                      {isSelf && (
                        <span className="ml-1.5 border border-[#C5A46D] bg-[#F5EBDD] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#35134F]">
                          Current
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#5C5363]">{a.username}</td>
                    <td className="px-4 py-3">{a.email}</td>
                    <td className="px-4 py-3 uppercase tracking-wider">{a.role}</td>
                    <td className="px-4 py-3 text-[#5C5363]">
                      {a.last_login_at
                        ? new Date(a.last_login_at).toLocaleString("en-IN")
                        : "Never"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isSelf || admins.length <= 1}
                        onClick={() => setConfirmDelete(a)}
                        className="border border-[#8A2C2C] px-3 py-1 text-[10px] uppercase text-[#8A2C2C] hover:bg-[#8A2C2C] hover:text-[#FFFDF8] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
