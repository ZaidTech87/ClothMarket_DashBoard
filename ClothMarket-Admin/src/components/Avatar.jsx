import React, { useState } from "react";
import { initials } from "../utils/format.js";

export default function Avatar({ name, src, size = 36 }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size, fontSize: Math.max(11, size / 2.6) };
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        style={style}
        onError={() => setFailed(true)}
        className="shrink-0 rounded-full bg-slate-200 object-cover"
      />
    );
  }
  return (
    <span
      style={style}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-slate-200 font-semibold text-slate-600"
    >
      {initials(name)}
    </span>
  );
}
