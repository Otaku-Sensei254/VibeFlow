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

// Resolves an iTunes selection to a persisted MusicTrack id (deduped
// server-side by itunes_track_id). Returns null when nothing selected.
export async function createMusicTrack(track) {
  if (!track) return null;
  const res = await api.post("/music/tracks", {
    music_track: {
      title: track.trackName,
      artist: track.artistName,
      audio_url: track.previewUrl,
      cover_art: track.artworkUrl,
      itunes_track_id: String(track.trackId),
      duration_ms: String(track.durationMs || 0),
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
