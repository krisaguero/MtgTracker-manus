import React from "react";

export function ZinePageLoader() {
  return (
    <div
      className="container flex min-h-[40vh] flex-col items-center justify-center gap-3 py-12"
      role="status"
      aria-live="polite"
    >
      <img
        src="/images/zine/flare-loading-d20-die-192.webp"
        alt=""
        width="96"
        height="96"
        className="zine-d20-loader h-24 w-24"
      />
      <span>Loading page…</span>
    </div>
  );
}
