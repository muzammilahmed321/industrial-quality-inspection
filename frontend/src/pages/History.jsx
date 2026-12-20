
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, API } from "../api";
import { prettyName, percent, formatDate } from "../utils/format";

const DEFECTS = ["crazing", "inclusion", "patches", "pitted_surface", "rolled-in_scale", "scratches"];
const PAGE_SIZE = 10;

export default function History() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [defect, setDefect] = useState("");
  const [page, setPage] = useState(0);

  async function load() {
    const url = `/api/v1/inspections?limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}&defect=${defect}`;
    const res = await api(url);
    if (res.ok) {
      const data = await res.json();
      setItems(data.items);
      setTotal(data.total);
    }
  }

  useEffect(() => {
    load();
  }, [defect, page]);

  function changeFilter(e) {
    setDefect(e.target.value);
    setPage(0);
  }

  async function remove(id) {
    if (!confirm("Delete this inspection?")) return;
    await api("/api/v1/inspections/" + id, { method: "DELETE" });
    load();
  }

  const lastPage = Math.max(Math.ceil(total / PAGE_SIZE) - 1, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-7">

      {/* Heading */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
          Workspace / Records
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Inspection History
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Review and manage your previous AI inspections.
        </p>
      </div>

      {/* Filter section */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-slate-900">All inspection records</p>
          <p className="mt-1 text-xs text-slate-500">Filter results by defect category</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={defect}
            onChange={changeFilter}
            className="min-w-44 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          >
            <option value="">All defects</option>
            {DEFECTS.map((d) => (
              <option key={d} value={d}>{prettyName(d)}</option>
            ))}
          </select>

          <span className="rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-700">
            {total} Records
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full minw-[700px] text-left">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr className="text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-5">Inspection Image</th>
                <th className="px-6 py-5">Defect Category</th>
                <th className="px-6 py-5">Confidence</th>
                <th className="px-6 py-5">Date</th>
                <th className="px-6 py-5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="transition-colors duration-200 hover:bg-blue-50/40"
                >
                  <td className="px-6 py-4">
                    <div className="h-14 w-16 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                      <img
                        src={API + item.gradcam_url}
                        alt="Inspection result"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-110"
                      />
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <span className="inline-flex rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold capitalize text-blue-700">
                      {prettyName(item.defect)}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-800">
                      {percent(item.confidence)}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-sm text-slate-500">
                    {formatDate(item.created_at)}
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-4">
                      <Link
                        to={"/history/" + item.id}
                        className="text-sm font-bold text-blue-600 transition-colors hover:text-blue-800"
                      >
                        View Details →
                      </Link>

                      <button
                        onClick={() => remove(item.id)}
                        className="text-sm font-semibold text-red-500 transition-colors hover:text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {items.length === 0 && (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
              ◷
            </div>
            <p className="font-bold text-slate-800">No inspections found</p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your filter or upload a new inspection.
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <p className="text-sm text-slate-500">
          Page <span className="font-bold text-slate-900">{page + 1}</span> of{" "}
          <span className="font-bold text-slate-900">{lastPage + 1}</span>
        </p>

        <div className="flex gap-2">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 0}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition-all hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Previous
          </button>

          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= lastPage}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      </div>

    </div>
  );
}
