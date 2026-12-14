import { useEffect, useState } from "react";
import { FiDownload, FiShare, FiX } from "react-icons/fi";

const DISMISSED_KEY = "vibeflow_install_prompt_dismissed_until";
const DISMISS_DAYS = 7;

function isIosDevice() {
  const ua = window.navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) || (
    window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1
  );
}

function isAndroidDevice() {
  return /Android/i.test(window.navigator.userAgent || "");
}

function isAppInstalled() {
  return window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function wasRecentlyDismissed() {
  try {
    return Number(localStorage.getItem(DISMISSED_KEY) || 0) > Date.now();
  } catch {
    return false;
  }
}

function rememberDismissal() {
  try {
    localStorage.setItem(DISMISSED_KEY, String(Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000));
  } catch {}
}

export default function PwaInstallPrompt() {
  const [platform, setPlatform] = useState(null);
  const [installEvent, setInstallEvent] = useState(null);
  const [open, setOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (isAppInstalled()) return undefined;

    let showTimer;
    let androidFallbackTimer;
    const showPrompt = (nextPlatform) => {
      window.clearTimeout(showTimer);
      setPlatform(nextPlatform);
      if (!wasRecentlyDismissed()) {
        showTimer = window.setTimeout(() => setOpen(true), 1600);
      }
    };

    const ios = isIosDevice();
    if (ios) showPrompt("ios");
    else if (isAndroidDevice()) {
      androidFallbackTimer = window.setTimeout(() => showPrompt("android-manual"), 2600);
    }

    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      window.clearTimeout(androidFallbackTimer);
      setInstallEvent(event);
      showPrompt("native");
    };
    const onAppInstalled = () => {
      setInstallEvent(null);
      setOpen(false);
      setPlatform("installed");
      try { localStorage.removeItem(DISMISSED_KEY); } catch {}
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(androidFallbackTimer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const close = () => {
    rememberDismissal();
    setOpen(false);
  };

  const install = async () => {
    if (!installEvent || installing) return;
    setInstalling(true);
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      setInstallEvent(null);
      if (choice?.outcome === "accepted") {
        rememberDismissal();
        setOpen(false);
      } else {
        close();
      }
    } finally {
      setInstalling(false);
    }
  };

  const openIosInstallMenu = async () => {
    if (!window.navigator.share) return;
    try {
      await window.navigator.share({ title: "VibeFlow", url: window.location.href });
      rememberDismissal();
      setOpen(false);
    } catch (error) {
      if (error?.name !== "AbortError") console.error("Could not open the iOS share menu", error);
    }
  };

  if (!open || !platform || platform === "installed") return null;

  const isIos = platform === "ios";
  const isManualAndroid = platform === "android-manual";

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-3 sm:p-5 bg-zinc-950/60 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/60 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300"
      >
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-br from-tide-500/15 via-cyan-400/10 to-flow-500/15 pointer-events-none" />
        <button
          type="button"
          onClick={close}
          aria-label="Close install prompt"
          className="absolute top-4 right-4 z-10 p-2 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          <FiX size={18} />
        </button>

        <div className="relative p-6 sm:p-8 text-center">
          <div className="mx-auto mb-5 flex items-center justify-center gap-3">
            <div className="w-[72px] h-[72px] rounded-[22px] p-1 bg-white dark:bg-zinc-800 shadow-lg ring-1 ring-black/5 dark:ring-white/10">
              <img src="/No4.png" alt="VibeFlow app logo" className="w-full h-full rounded-[18px] object-cover" />
            </div>
            <div className="w-10 h-10 -ml-5 mt-12 flex items-center justify-center rounded-full bg-gradient-to-br from-tide-600 to-flow-600 text-white shadow-lg ring-4 ring-white dark:ring-zinc-900">
              {isIos ? <FiShare size={17} /> : <FiDownload size={17} />}
            </div>
          </div>

          <h2 id="pwa-install-title" className="text-xl sm:text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Install VibeFlow for easy and quick access
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
            Add VibeFlow to your home screen and open it like an app.
          </p>

          {(isIos || isManualAndroid) && (
            <div className="mt-5 rounded-2xl bg-gray-50 dark:bg-zinc-800/80 p-4 text-left">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                {isIos ? "Install on iPhone or iPad" : "Install on Android"}
              </p>
              <ol className="space-y-2.5 text-sm text-gray-700 dark:text-gray-300">
                {isIos ? (
                  <>
                    <li className="flex gap-2.5"><span className="font-bold text-tide-600">1.</span><span>Tap the Share icon in your browser.</span></li>
                    <li className="flex gap-2.5"><span className="font-bold text-tide-600">2.</span><span>Choose <strong>Add to Home Screen</strong>.</span></li>
                    <li className="flex gap-2.5"><span className="font-bold text-tide-600">3.</span><span>Tap <strong>Add</strong> to finish.</span></li>
                  </>
                ) : (
                  <>
                    <li className="flex gap-2.5"><span className="font-bold text-tide-600">1.</span><span>Open your browser menu.</span></li>
                    <li className="flex gap-2.5"><span className="font-bold text-tide-600">2.</span><span>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span></li>
                    <li className="flex gap-2.5"><span className="font-bold text-tide-600">3.</span><span>Confirm the install.</span></li>
                  </>
                )}
              </ol>
            </div>
          )}

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={close}
              className="flex-1 px-4 py-3 rounded-xl text-sm font-semibold text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Maybe later
            </button>
            {isIos ? (
              <button
                type="button"
                onClick={window.navigator.share ? openIosInstallMenu : close}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-tide-600 to-flow-600 text-white text-sm font-bold shadow-lg shadow-tide-600/20 hover:brightness-110 transition"
              >
                {window.navigator.share ? <><FiShare size={16} /> Open Share Menu</> : "Got it"}
              </button>
            ) : isManualAndroid ? (
              <button
                type="button"
                onClick={close}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-tide-600 to-flow-600 text-white text-sm font-bold shadow-lg shadow-tide-600/20 hover:brightness-110 transition"
              >
                <FiDownload size={16} /> Got it
              </button>
            ) : (
              <button
                type="button"
                onClick={install}
                disabled={installing || !installEvent}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-tide-600 to-flow-600 text-white text-sm font-bold shadow-lg shadow-tide-600/20 hover:brightness-110 disabled:opacity-60 transition"
              >
                <FiDownload size={16} />
                {installing ? "Opening…" : "Install app"}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
