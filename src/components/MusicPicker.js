import { useState, useRef, useEffect, useCallback } from "react";
import { FiX, FiMusic } from "react-icons/fi";
import { searchItunesMusic, fetchLatestSongs } from "../utils/music";

// Bottom-sheet iTunes picker, extracted from CreateWave/CreateCurrent.
// onSelect receives the iTunes-shaped track (see utils/music.js).
export default function MusicPicker({ open, onClose, onSelect, selectedTrack }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [previewingId, setPreviewingId] = useState(null);
  const previewAudioRef = useRef(null);
  const requestRef = useRef(0);
  const latestRef = useRef(null);

  const stopPreview = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.src = "";
    }
    setPreviewingId(null);
  }, []);

  // Empty state: latest songs from the iTunes chart, fetched once and cached.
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

  const search = useCallback(async (q) => {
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
  }, [loadLatest]);

  useEffect(() => {
    if (open && !query) loadLatest();
    if (!open) stopPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => stopPreview, [stopPreview]);

  if (!open) return null;

  const handlePreview = (track) => {
    if (previewingId === track.trackId) {
      stopPreview();
    } else {
      if (previewAudioRef.current) {
        previewAudioRef.current.src = track.previewUrl;
        previewAudioRef.current.volume = 0.5;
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

  return (
    <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex flex-col" onClick={onClose}>
      <div className="mt-auto bg-gray-900 rounded-t-2xl max-h-[70vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <h3 className="text-white font-semibold">Add Sound</h3>
          <button type="button" onClick={onClose} className="text-white/50 hover:text-white p-1"><FiX size={18} /></button>
        </div>
        <div className="p-4">
          <div className="relative">
            <FiMusic size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
              placeholder="Search songs..."
              autoFocus
              className="w-full bg-white/10 text-white rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-tide-500/50 placeholder-white/40"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
          {searching ? (
            <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /></div>
          ) : results.length === 0 ? (
            <p className="text-white/40 text-sm text-center py-8">{query ? "No songs found" : "No songs available right now"}</p>
          ) : (
            <>
              {!query.trim() && (
                <p className="px-2 pt-1 pb-2 text-xs font-semibold uppercase tracking-wider text-white/40">Latest songs</p>
              )}
              {results.map((track) => (
            <div
              key={track.trackId}
              className={`flex items-center gap-3 p-2 rounded-xl transition ${selectedTrack?.trackId === track.trackId ? "bg-tide-500/20 ring-1 ring-tide-500/40" : "hover:bg-white/5"}`}
            >
              <button type="button" onClick={() => handlePreview(track)} className="shrink-0 w-12 h-12 rounded-lg overflow-hidden relative group">
                {track.artworkUrl && <img src={track.artworkUrl} alt="" className="w-full h-full object-cover" />}
                <div className={`absolute inset-0 flex items-center justify-center ${previewingId === track.trackId ? "bg-black/40" : "bg-black/20 group-hover:bg-black/30"}`}>
                  {previewingId === track.trackId ? (
                    <div className="flex items-end gap-0.5 h-4">
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="w-0.5 bg-white animate-pulse" style={{ height: `${8 + i * 3}px`, animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  ) : (
                    <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  )}
                </div>
              </button>
              <button type="button" onClick={() => handleSelect(track)} className="flex-1 min-w-0 text-left py-1">
                <p className="text-sm font-medium text-white truncate">{track.trackName}</p>
                <p className="text-xs text-white/50 truncate">{track.artistName}</p>
              </button>
              <button
                type="button"
                onClick={() => handleSelect(track)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${selectedTrack?.trackId === track.trackId ? "bg-tide-500 text-white" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
              >
                {selectedTrack?.trackId === track.trackId ? "Added" : "Add"}
              </button>
            </div>
              ))}
            </>
          )}
        </div>
      </div>
      <audio ref={previewAudioRef} onEnded={() => setPreviewingId(null)} />
    </div>
  );
}
