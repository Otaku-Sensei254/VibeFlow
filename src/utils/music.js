import api from "./api";

// Same iTunes mapping Waves (CreateWave) already uses.
export async function searchItunesMusic(query) {
  const q = (query || "").trim();
  if (!q) return [];
  const res = await fetch(
    `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=12&entity=song`
  );
  const data = await res.json();
  return (data.results || [])
    .filter((r) => r.previewUrl)
    .map((r) => ({
      trackId: String(r.trackId),
      trackName: r.trackName,
      artistName: r.artistName,
      artworkUrl: r.artworkUrl100?.replace("100x100", "300x300"),
      previewUrl: r.previewUrl,
      collectionName: r.collectionName,
      durationMs: r.trackTimeMillis,
    }));
}

// Latest songs from the iTunes top-songs chart (used as the picker's
// empty state). Same track shape as searchItunesMusic, preview included.
export async function fetchLatestSongs(limit = 12) {
  const res = await fetch(`https://itunes.apple.com/us/rss/topsongs/limit=${limit}/json`);
  const data = await res.json();
  return (data.feed?.entry || [])
    .map((e) => {
      const preview = (e.link || []).find((l) => l.attributes?.rel === "enclosure");
      const images = e["im:image"] || [];
      const art = images.length ? images[images.length - 1].label : null;
      return {
        trackId: String(e.id?.attributes?.["im:id"] || ""),
        trackName: e["im:name"]?.label,
        artistName: e["im:artist"]?.label,
        artworkUrl: art?.replace(/\d+x\d+bb\./, "300x300bb."),
        previewUrl: preview?.attributes?.href,
        durationMs: Number(preview?.["im:duration"]?.label || 30000),
      };
    })
    .filter((r) => r.trackId && r.previewUrl);
}

// Formats track duration in milliseconds as m:ss (e.g. 0:30, 3:14).
export function formatDuration(ms) {
  const totalSec = Math.max(0, Math.round(Number(ms || 0) / 1000));
  if (!totalSec) return "";
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

// Resolves a library or uploaded track to a persisted MusicTrack id
// (deduped server-side by itunes_track_id). Returns null when nothing selected.
export async function createMusicTrack(track) {
  if (!track) return null;
  const fallbackArt =
    typeof window !== "undefined" ? `${window.location.origin}/No4.png` : "/No4.png";
  const res = await api.post("/music/tracks", {
    music_track: {
      title: track.trackName || "Untitled Audio",
      artist: track.artistName || "Original Audio",
      audio_url: track.previewUrl,
      cover_art: track.artworkUrl || fallbackArt,
      itunes_track_id: String(track.trackId),
      duration_ms: String(Math.round(Number(track.durationMs || 0))),
    },
  });
  return res.data.data?.music_track?.id || null;
}

// Music accompanying a post/current: `music_track` from the API, falling
// back to the legacy shape (audio entry carrying music_track_id in
// media_files, created by older Currents).
export function getPostMusic(post) {
  if (!post) return null;
  if (post.music_track?.audio_url) return post.music_track;
  const legacy = (post.media_files || []).find(
    (f) => f.type === "audio" && f.music_track_id
  );
  if (legacy) {
    return {
      id: legacy.music_track_id,
      title: legacy.title || "Music",
      artist: legacy.artist || "",
      audio_url: legacy.url,
      cover_art: legacy.cover_art || null,
    };
  }
  return null;
}

// Accompaniment entries are not carousel slides; plain uploaded audio
// files (no music_track_id) still are.
export function stripMusicMediaFiles(files) {
  return (files || []).filter((f) => !f.music_track_id);
}
