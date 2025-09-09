// Best-effort unmute on YouTube pages (runs automatically on page load).
(function tryUnmute() {
  const doIt = () => {
    const v = document.querySelector("video");
    if (v) {
      v.muted = false;
      v.volume = 1;
      v.play().catch(() => {});
    }
    const btn = document.querySelector(".ytp-mute-button");
    if (btn && btn.getAttribute("aria-label")?.toLowerCase().includes("unmute")) {
      btn.click();
    }
  };
  setTimeout(doIt, 1000);
})();