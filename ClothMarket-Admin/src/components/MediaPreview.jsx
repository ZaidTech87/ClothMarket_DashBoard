import React, { useEffect, useState } from "react";
import { ImageOff, Play } from "lucide-react";
import { API_BASE_URL } from "../config/env.js";

// The backend returns a (short-lived, signed) absolute URL for R2 media. A relative path is
// resolved against the API address as a fallback.
function resolveUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE_URL.replace(/\/api$/, "")}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function MediaPreview({ url, type, controls = false, className = "" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);

  const src = resolveUrl(url);
  const isVideo = String(type || "").toLowerCase() === "video";

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400 ${className}`}
      >
        <ImageOff className="h-6 w-6" />
        <span className="text-xs">{src ? "Media unavailable" : "No media"}</span>
      </div>
    );
  }

  if (isVideo) {
    return (
      <div className={`relative bg-black ${className}`}>
        <video
          src={src}
          controls={controls}
          preload="metadata"
          playsInline
          muted={!controls}
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
        {!controls ? (
          <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-xs text-white">
            <Play className="h-3 w-3" /> Video
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={`bg-slate-100 object-cover ${className}`}
    />
  );
}
