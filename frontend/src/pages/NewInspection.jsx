
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, API } from "../api";

export default function NewInspection() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  function chooseFile(e) {
    const selectedFile = e.target.files?.[0] || null;

    setFile(selectedFile);
    setResult(null);
    setError("");
  }

  async function analyze() {
    if (!file) {
      setError("Please select an image first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const form = new FormData();
      form.append("file", file);

      const res = await api("/predict", {
        method: "POST",
        body: form
      });

      const data = await res.json();

      if (res.ok) {
        setResult(data);
      } else {
        setError(data.detail || "Image analysis failed. Please try again.");
      }
    } catch (e) {
      setError("Cannot reach the server. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  const recommendation = result?.recommendation || {
    causes: "",
    actions: []
  };

  const probabilities = result?.probabilities || {};
  const actions = recommendation.actions || [];

  return (
    <div className="mx-auto max-w-6xl space-y-8">

      {/* Header */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
          AI Workspace / Image Analysis
        </p>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          New Inspection
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Upload a steel surface image and let AI detect potential defects.
        </p>
      </div>

      {/* Upload area */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-100 bg-linear-to-r from-blue-50 to-indigo-50 px-6 py-5">
          <h2 className="font-bold text-slate-900">
            Upload Inspection Image
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Supported formats: JPEG and PNG
          </p>
        </div>

        <div className="p-6 sm:p-8">

          <label className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center transition-all duration-300 hover:border-blue-400 hover:bg-blue-50/50">

            <input
              type="file"
              accept="image/png, image/jpeg"
              onChange={chooseFile}
              className="hidden"
            />

            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-3xl text-blue-600 transition-all duration-300 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white">
              ↑
            </div>

            <p className="text-base font-bold text-slate-800">
              {file ? file.name : "Click to upload an image"}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              {file
                ? "Image selected successfully"
                : "Choose a PNG or JPEG image from your device"}
            </p>

            <span className="mt-5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-blue-600 shadow-sm ring-1 ring-slate-200 transition-colors group-hover:bg-blue-600 group-hover:text-white">
              Browse Files
            </span>

          </label>

          {/* Selected file */}
          {file && (
            <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4 sm:flex-row sm:items-center">

              <div className="min-w-0">
                <p className="break-all text-sm font-bold text-slate-800">
                  {file.name}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {(file.size / 1024 / 1024).toFixed(2)} MB · Ready for analysis
                </p>
              </div>

              <button
                type="button"
                onClick={analyze}
                disabled={!file || loading}
                className="shrink-0 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Analyzing..." : "✦ Analyze Image"}
              </button>

            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="mt-6">

              <div className="mb-2 flex justify-between text-xs font-semibold text-blue-600">
                <span>AI model processing image...</span>
                <span>Please wait</span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-blue-100">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-linear-to-r from-blue-500 to-indigo-600"></div>
              </div>

            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

        </div>
      </div>

      {/* Prediction result */}
      {result && (
        <div className="space-y-6">

          {/* Analysis summary */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">

            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Analysis Completed
            </p>

            <h2 className="mt-2 text-2xl font-extrabold capitalize text-slate-900">
              {(result.defect || "Unknown").replace(/_/g, " ")}
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Model confidence:{" "}
              <span className="font-bold text-emerald-700">
                {(Number(result.confidence || 0) * 100).toFixed(1)}%
              </span>
            </p>

          </div>

          {/* Warning */}
          {result.warning && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
              ⚠ {result.warning}
            </div>
          )}

          {/* Image results */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

            {/* Original image */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

              <h3 className="mb-4 font-bold text-slate-900">
                Original Image
              </h3>

              <div className="flex minh-[256px] items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Original"
                    className="w-full object-contain"
                    style={{ maxHeight: "400px" }}
                  />
                ) : (
                  <p className="text-sm text-slate-400">
                    Image preview unavailable
                  </p>
                )}
              </div>

            </div>

            {/* Grad-CAM image */}
            <div className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">

              <h3 className="mb-4 font-bold text-slate-900">
                Grad-CAM Visualization
              </h3>

              <div className="flex minh-[256px] items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                <img
                  src={API + result.gradcam_url}
                  alt="Grad-CAM"
                  className="w-full object-contain"
                  style={{ maxHeight: "400px" }}
                />
              </div>

            </div>
          </div>

          {/* Probabilities */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <h3 className="mb-6 text-lg font-bold text-slate-900">
              Class Probabilities
            </h3>

            <div className="space-y-5">
              {Object.entries(probabilities).map(([name, value]) => (
                <div key={name}>

                  <div className="mb-2 flex justify-between gap-3">
                    <span className="text-sm font-medium capitalize text-slate-700">
                      {name.replace(/_/g, " ")}
                    </span>

                    <span className="text-sm font-bold text-slate-900">
                      {(Number(value) * 100).toFixed(2)}%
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

          {/* Recommendations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

            <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">
                Likely Causes
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                {recommendation.causes}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">
                Suggested Actions
              </h3>

              <ul className="mt-3 space-y-3">
                {actions.map((action, index) => (
                  <li
                    key={`${index}-${action}`}
                    className="flex gap-3 text-sm leading-6 text-slate-600"
                  >
                    <span className="font-bold text-emerald-500">
                      ✓
                    </span>

                    {action}
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* Recommendation note */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-6 text-blue-800">
            {result.recommendation_note}
          </div>

          {/* Full report link */}
          <div className="flex justify-end">
            <Link
              to={"/history/" + result.id}
              className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-slate-800"
            >
              View Full Inspection Report →
            </Link>
          </div>

        </div>
      )}

    </div>
  );
}
