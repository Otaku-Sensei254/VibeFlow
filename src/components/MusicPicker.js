import { useState, useRef, useEffect, useCallback } from "react";
import {
  FiX,
  FiMusic,
  FiUploadCloud,
  FiPlay,
  FiPause,
  FiShield,
  FiCheck,
  FiSearch,
} from "react-icons/fi";
import {
  searchItunesMusic,
  fetchLatestSongs,
  formatDuration,
} from "../utils/music";

const ACCEPTED_AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/opus",
  "audio/flac",
  "audio/webm",
];

const ACCEPTED_AUDIO_EXT_RE = /\.(mp3|m4a|aac|wav|ogg|opus|flac|webm)$/i;
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

// Library & Upload audio selector modal (bottom-sheet on mobile, centered studio modal on desktop).
export default function MusicPicker({
  open,
  onClose,
  onSelect,
  selectedTrack,
  allowUpload = false,
  defaultArtist = "",
  defaultArtwork = null,
}) {
  const [activeTab, setActiveTab] = useState("library");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [previewingId, setPreviewingId] = useState(null);

  // User-uploaded audio state
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadUrl, setUploadUrl] = useState("");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadArtist, setUploadArtist] = useState(defaultArtist);
  const [uploadDurationMs, setUploadDurationMs] = useState(0);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const previewAudioRef = useRef(null);
  const uploadInputRef = useRef(null);
  const requestRef = useRef(0);
  const latestRef = useRef(null);

  const stopPreview = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.src = "";
    }
    setPreviewingId(null);
  }, []);

  const loadLatest = useCallback(async () => {
    const req = ++requestRef.current;
    if (latestRef.current) {
      setResults(latestRef.current);
      return;
    }
    setSearching(true);
    try {
      const tracks = await fetchLatestSongs();
      latestRef.current = tracks;
      if (requestRef.current === req) setResults(tracks);
    } catch {
      if (requestRef.current === req) setResults([]);
    }
    if (requestRef.current === req) setSearching(false);
  }, []);

  const search = useCallback(
    async (q) => {
      setQuery(q);
      if (!q.trim()) {
        loadLatest();
        return;
      }
      const req = ++requestRef.current;
      setSearching(true);
      try {
        const tracks = await searchItunesMusic(q);
        if (requestRef.current === req) setResults(tracks);
      } catch {
        if (requestRef.current === req) setResults([]);
      }
      if (requestRef.current === req) setSearching(false);
    },
    [loadLatest]
  );

  useEffect(() => {
    if (open && !query) loadLatest();
    if (!open) stopPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (defaultArtist && !uploadArtist) {
      setUploadArtist(defaultArtist);
    }
  }, [defaultArtist, uploadArtist]);

  useEffect(() => stopPreview, [stopPreview]);

  if (!open) return null;

  const handlePreview = (track) => {
    if (previewingId === track.trackId) {
      stopPreview();
    } else {
      if (previewAudioRef.current && track.previewUrl) {
        previewAudioRef.current.src = track.previewUrl;
        previewAudioRef.current.volume = 0.55;
        previewAudioRef.current.play().catch(() => {});
      }
      setPreviewingId(track.trackId);
    }
  };

  const handleSelect = (track) => {
    stopPreview();
    onSelect?.(track);
    onClose?.();
  };

  const handleAudioFilePicked = (file) => {
    setUploadError("");
    if (!file) return;

    const typeOk =
      ACCEPTED_AUDIO_TYPES.includes(file.type) ||
      ACCEPTED_AUDIO_EXT_RE.test(file.name || "");
    if (!typeOk) {
      setUploadError(
        "Unsupported audio format. Please use MP3, M4A, AAC, WAV, OGG, FLAC, or WEBM."
      );
      return;
    }

    if (file.size > MAX_AUDIO_BYTES) {
      setUploadError("Audio file exceeds the 25 MB limit.");
      return;
    }

    if (uploadUrl) {
      URL.revokeObjectURL(uploadUrl);
    }
    stopPreview();

    const objectUrl = URL.createObjectURL(file);
    setUploadFile(file);
    setUploadUrl(objectUrl);

    const baseName = (file.name || "Untitled Audio").replace(/\.[^/.]+$/, "");
    setUploadTitle(baseName.slice(0, 80));
    if (!uploadArtist) {
      setUploadArtist(defaultArtist || "Original Audio");
    }

    // Read duration via temporary Audio probe
    const probe = new Audio();
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration)) {
        setUploadDurationMs(Math.round(probe.duration * 1000));
      }
    };
    probe.src = objectUrl;
  };

  const handleConfirmUpload = () => {
    if (!uploadFile || !uploadUrl) {
      setUploadError("Please select an audio file first.");
      return;
    }
    if (!uploadTitle.trim()) {
      setUploadError("Please enter a track title.");
      return;
    }
    if (!rightsConfirmed) {
      setUploadError(
        "Please confirm that you hold rights or permission to use this audio."
      );
      return;
    }

    const customTrack = {
      trackId: String(-(Date.now() + Math.floor(Math.random() * 1000))),
      trackName: uploadTitle.trim(),
      artistName: (uploadArtist || defaultArtist || "Original Audio").trim(),
      artworkUrl: defaultArtwork || null,
      previewUrl: uploadUrl,
      durationMs: uploadDurationMs || 0,
      file: uploadFile,
      isCustomUpload: true,
    };

    stopPreview();
    setUploadFile(null);
    setUploadUrl("");
    setUploadTitle("");
    setUploadDurationMs(0);
    setRightsConfirmed(false);
    setUploadError("");
    onSelect?.(customTrack);
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex flex-col sm:items-center sm:justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="mt-auto sm:mt-0 w-full sm:max-w-xl bg-[#0B0D14] text-white rounded-t-2xl sm:rounded-2xl max-h-[82vh] sm:max-h-[78vh] flex flex-col border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
              <FiMusic size={14} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-white">
                {allowUpload ? "Audio Studio" : "Add Sound"}
              </h3>
              {allowUpload && (
                <p className="text-[11px] text-white/50">
                  Attach a VibeFlow track or upload original audio
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/50 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition"
            aria-label="Close audio selector"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Source tabs (only when upload is enabled) */}
        {allowUpload && (
          <div className="px-5 pt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                stopPreview();
                setActiveTab("library");
              }}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 border ${
                activeTab === "library"
                  ? "bg-cyan-500/15 text-cyan-300 border-cyan-400/40 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                  : "bg-white/[0.03] text-white/60 border-white/10 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              <FiMusic size={13} />
              VibeFlow Library
            </button>
            <button
              type="button"
              onClick={() => {
                stopPreview();
                setActiveTab("upload");
              }}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 border ${
                activeTab === "upload"
                  ? "bg-purple-500/15 text-purple-300 border-purple-400/40 shadow-[0_0_20px_rgba(168,85,247,0.15)]"
                  : "bg-white/[0.03] text-white/60 border-white/10 hover:text-white hover:bg-white/[0.06]"
              }`}
            >
              <FiUploadCloud size={14} />
              Upload Audio
            </button>
          </div>
        )}

        {activeTab === "library" ? (
          <>
            <div className="p-4 pb-3">
              <div className="relative">
                <FiSearch
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                  }}
                  placeholder="Search songs or artists..."
                  autoFocus
                  className="w-full bg-white/[0.06] text-white rounded-xl pl-10 pr-4 py-2.5 text-sm border border-white/10 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-500/20 placeholder-white/40 transition"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1.5">
              {searching ? (
                <div className="flex justify-center py-10">
                  <div className="w-6 h-6 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
                </div>
              ) : results.length === 0 ? (
                <p className="text-white/40 text-sm text-center py-10">
                  {query ? "No songs found" : "No songs available right now"}
                </p>
              ) : (
                <>
                  {!query.trim() && (
                    <p className="px-2 pt-0.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300/70">
                      Trending in VibeFlow Library
                    </p>
                  )}
                  {results.map((track) => {
                    const isSelected = selectedTrack?.trackId === track.trackId;
                    const isPreviewing = previewingId === track.trackId;
                    const duration = formatDuration(track.durationMs);
                    return (
                      <div
                        key={track.trackId}
                        className={`flex items-center gap-3 p-2 rounded-xl transition border ${
                          isSelected
                            ? "bg-cyan-500/15 border-cyan-400/40"
                            : "border-transparent hover:bg-white/[0.05]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handlePreview(track)}
                          className="shrink-0 w-12 h-12 rounded-lg overflow-hidden relative group bg-white/10"
                          aria-label={
                            isPreviewing ? "Pause preview" : "Preview track"
                          }
                        >
                          {track.artworkUrl && (
                            <img
                              src={track.artworkUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                          <div
                            className={`absolute inset-0 flex items-center justify-center transition ${
                              isPreviewing
                                ? "bg-black/50"
                                : "bg-black/25 group-hover:bg-black/45"
                            }`}
                          >
                            {isPreviewing ? (
                              <div className="flex items-end gap-0.5 h-4">
                                {[0, 1, 2].map((i) => (
                                  <span
                                    key={i}
                                    className="w-0.5 bg-cyan-300 animate-pulse"
                                    style={{
                                      height: `${8 + i * 3}px`,
                                      animationDelay: `${i * 0.15}s`,
                                    }}
                                  />
                                ))}
                              </div>
                            ) : (
                              <FiPlay
                                size={17}
                                className="text-white ml-0.5 drop-shadow"
                              />
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelect(track)}
                          className="flex-1 min-w-0 text-left py-1"
                        >
                          <p className="text-sm font-medium text-white truncate">
                            {track.trackName}
                          </p>
                          <p className="text-xs text-white/55 truncate">
                            {track.artistName}
                            {duration ? ` · ${duration}` : ""}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelect(track)}
                          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
                            isSelected
                              ? "bg-gradient-to-r from-cyan-500 to-teal-500 text-white"
                              : "bg-white/10 text-white/75 hover:bg-white/20 hover:text-white"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <FiCheck size={12} /> Selected
                            </>
                          ) : (
                            "Use"
                          )}
                        </button>
                      </div>
                    );
                  })}
                </>
              )}
              <div className="pt-3 px-2 flex items-start gap-2 text-[11px] text-white/40 border-t border-white/5">
                <FiShield size={13} className="shrink-0 mt-0.5 text-cyan-400/60" />
                <span>
                  VibeFlow Library previews are licensed for social post pairing only (30-second editorial clips).
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <input
              ref={uploadInputRef}
              type="file"
              accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac,.webm"
              onChange={(e) => {
                handleAudioFilePicked(e.target.files?.[0]);
                e.target.value = "";
              }}
              className="hidden"
            />

            {!uploadFile ? (
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="w-full py-8 px-4 rounded-2xl border border-dashed border-purple-400/35 bg-purple-500/[0.05] hover:bg-purple-500/[0.1] hover:border-purple-400/60 transition flex flex-col items-center gap-2 text-center"
              >
                <span className="w-11 h-11 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
                  <FiUploadCloud size={20} />
                </span>
                <span className="text-sm font-medium text-white">
                  Choose an audio file to upload
                </span>
                <span className="text-xs text-white/50">
                  MP3, M4A, WAV, AAC, OGG, FLAC or WEBM · Max 25 MB
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10">
                <button
                  type="button"
                  onClick={() =>
                    handlePreview({
                      trackId: "custom-upload-preview",
                      previewUrl: uploadUrl,
                    })
                  }
                  className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-white shrink-0"
                  aria-label={
                    previewingId === "custom-upload-preview"
                      ? "Pause uploaded audio"
                      : "Play uploaded audio"
                  }
                >
                  {previewingId === "custom-upload-preview" ? (
                    <FiPause size={16} />
                  ) : (
                    <FiPlay size={16} className="ml-0.5" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white truncate">
                    {uploadFile.name}
                  </p>
                  <p className="text-[11px] text-white/50">
                    {(uploadFile.size / (1024 * 1024)).toFixed(2)} MB
                    {uploadDurationMs
                      ? ` · ${formatDuration(uploadDurationMs)}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="text-xs text-cyan-300 hover:text-cyan-200 font-medium px-2 py-1 rounded-lg hover:bg-white/5"
                >
                  Change
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-white/60 mb-1">
                  Track title *
                </label>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. Midnight Echoes"
                  className="w-full bg-white/[0.06] border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-cyan-400/60"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-white/60 mb-1">
                  Artist / Creator
                </label>
                <input
                  type="text"
                  value={uploadArtist}
                  onChange={(e) => setUploadArtist(e.target.value)}
                  maxLength={80}
                  placeholder="Your artist name"
                  className="w-full bg-white/[0.06] border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-white/35 outline-none focus:border-cyan-400/60"
                />
              </div>
            </div>

            <div className="rounded-xl bg-amber-500/[0.08] border border-amber-400/25 p-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-amber-200/90">
                <FiShield size={15} className="shrink-0 mt-0.5 text-amber-300" />
                <p>
                  Copyright & Licensing Notice: Only upload audio you created
                  or hold explicit distribution rights for. Unauthorized
                  commercial music may be removed under DMCA guidelines.
                </p>
              </div>
              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={rightsConfirmed}
                  onChange={(e) => {
                    setRightsConfirmed(e.target.checked);
                    setUploadError("");
                  }}
                  className="mt-0.5 rounded border-white/30 bg-white/10 text-cyan-500 focus:ring-cyan-500"
                />
                <span className="text-xs text-white/80">
                  I confirm I own or am licensed to upload and use this audio on
                  VibeFlow.
                </span>
              </label>
            </div>

            {uploadError && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2">
                {uploadError}
              </p>
            )}

            <button
              type="button"
              onClick={handleConfirmUpload}
              className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 hover:opacity-95 transition shadow-lg shadow-cyan-500/20"
            >
              Use Uploaded Audio
            </button>
          </div>
        )}
      </div>
      <audio ref={previewAudioRef} onEnded={() => setPreviewingId(null)} />
    </div>
  );
}
