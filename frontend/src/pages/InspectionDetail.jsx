
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, API } from "../api";
import { prettyName, percent, formatDate } from "../utils/format";

export default function InspectionDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [originalUrl, setOriginalUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let imageUrl = "";

    async function load() {
      try {
        const res = await api("/api/v1/inspections/" + id);

        if (!res.ok) {
          setError("Could not load this inspection (error " + res.status + ")");
          return;
        }

        const data = await res.json();
        setItem(data);

        const imageRes = await api("/api/v1/inspections/" + id + "/image");

        if (imageRes.ok) {
          imageUrl = URL.createObjectURL(await imageRes.blob());
          setOriginalUrl(imageUrl);
        }
      } catch (e) {
        setError("Cannot reach the server");
      }
    }

    load();

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [id]);

  async function downloadPdf() {
    try {
      const res = await api("/api/v1/reports/" + id + "/link", {
        method: "POST"
      });

      if (!res.ok) {
        setError("Could not create the PDF link (error " + res.status + ")");
        return;
      }

      const data = await res.json();
      window.location.href = API + data.url;
    } catch (e) {
      setError("Could not download the PDF report");
    }
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm font-medium text-red-700">
        {error}
      </div>
    );
  }

  if (!item) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600"></div>
          <p className="text-sm font-medium text-slate-500">
            Loading inspection report...
          </p>
        </div>
      </div>
    );
  }

  const tips = item.recommendation || { causes: "", actions: [] };
  const probabilities = item.probabilities || {};
  const actions = tips.actions || [];

  return (
    <div className="mx-auto max-w-6xl space-y-7">

      <Link
        to="/history"
        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-800"
      >
        ← Back to history
      </Link>

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
            Inspection Report
          </p>

          <h1 className="text-3xl font-extrabold capitalize tracking-tight text-slate-900 sm:text-4xl">
            {prettyName(item.defect)}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            AI classification result and technical analysis
          </p>
        </div>

        <div className="w-fit rounded-2xl border border-blue-100 bg-blue-50 px-5 py-3">
          <p className="text-xs font-semibold text-blue-600">
            Model Confidence
          </p>

          <p className="mt-1 text-2xl font-extrabold text-blue-800">
            {percent(item.confidence)}
          </p>
        </div>
      </div>

      {item.confidence < 0.8 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-800">
          <span className="text-xl">⚠</span>

          <div>
            <p className="font-bold">Manual Review Recommended</p>
            <p className="mt-1 text-sm">
              Low confidence: please inspect this result manually.
            </p>
          </div>
        </div>
      )}

      {/* Image comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Original Image */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">
              Original Image
            </h2>

            <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
              Source
            </span>
          </div>

          <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
            {originalUrl ? (
              <img
                src={originalUrl}
                alt="Original inspection"
                className="maxh-[400px] w-full object-contain"
              />
            ) : (
              <p className="text-sm text-slate-400">
                Image not available
              </p>
            )}
          </div>
        </div>

        {/* Grad-CAM Image */}
        <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">
              Grad-CAM Visualization
            </h2>

            <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              AI Analysis
            </span>
          </div>

          <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
            <img
              src={API + item.gradcam_url}
              alt="Grad-CAM visualization"
              className="maxh-[400px] w-full object-contain"
            />
          </div>
        </div>
      </div>

      {/* Technical details */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-6 text-lg font-bold text-slate-900">
          Technical Information
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Inspection Date", formatDate(item.created_at)],
            ["Model Version", item.model_version],
            ["Inference Time", `${item.inference_time_ms} ms`],
            ["Status", item.status]
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">
                {label}
              </p>

              <p className="mt-2 wrap-break-word text-sm font-bold text-slate-900">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6">
          <h3 className="mb-5 font-bold text-slate-900">
            Class Probabilities
          </h3>

          <div className="space-y-5">
            {Object.entries(probabilities).map(([name, value]) => (
              <div key={name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium capitalize text-slate-700">
                    {prettyName(name)}
                  </span>

                  <span className="text-sm font-bold text-slate-900">
                    {percent(value)}
                  </span>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-blue-500 to-indigo-600 transition-all duration-700"
                    style={{
                      width: `${Math.max(0, Math.min(100, Number(value) * 100))}%`
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Likely Causes */}
        <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-xl text-amber-600">
            ⚠
          </div>

          <h3 className="text-lg font-bold text-slate-900">
            Likely Causes
          </h3>

          <p className="mt-3 text-sm leading-7 text-slate-600">
            {tips.causes}
          </p>
        </div>

        {/* Suggested Actions */}
        <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-600">
            ✓
          </div>

          <h3 className="text-lg font-bold text-slate-900">
            Suggested Actions
          </h3>

          <ul className="mt-3 space-y-3">
            {actions.map((action) => (
              <li
                key={action}
                className="flex items-start gap-3 text-sm leading-6 text-slate-600"
              >
                <span className="mt-0.5 font-bold text-emerald-500">
                  ✓
                </span>

                {action}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="rounded-xl border border-blue-100 bg-blue-50/70 px-5 py-4 text-xs leading-6 text-blue-800">
        {item.recommendation_note}
      </p>

      {/* Download PDF */}
      <div className="flex justify-end pb-4">
        <button
          type="button"
          onClick={downloadPdf}
          className="rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-600/30 active:translate-y-0"
        >
          ↓ Download PDF Report
        </button>
      </div>

    </div>
  );
}
