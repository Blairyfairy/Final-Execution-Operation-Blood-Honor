/* Optional application shell. The game still works as a regular static page. */
(() => {
  "use strict";
  const install = document.getElementById("installApp");
  let installPrompt = null;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    if (install) install.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    if (install) install.hidden = true;
  });
  if (install) install.addEventListener("click", async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = null;
    install.hidden = true;
    try { await prompt.prompt(); await prompt.userChoice; } catch (_) { /* Browser owns install flow. */ }
  });
  if ("serviceWorker" in navigator && window.isSecureContext && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Offline caching is optional; the original page remains fully playable.
      });
    });
  }
})();
