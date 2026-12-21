// Song search and 30 second previews. Tries Apple's iTunes Search API two ways, then
// Deezer's public search, since phones and networks block these differently.
// Add ?debug to the page's address to see why a search came back empty.

export const debug = new URLSearchParams(location.search).has("debug");
export let lastProblem = "";

const itunes = (q) => "https://itunes.apple.com/search?" +
  new URLSearchParams({ term: q, country: "US", media: "music", entity: "song", limit: 3 });
const deezer = (q) => "https://api.deezer.com/search?" + new URLSearchParams({ q, limit: 3, output: "jsonp" });

// Loads the results as a script, which works even where the browser blocks fetch.
function viaScript(url) {
  return new Promise((done, fail) => {
    const name = "song_" + Math.random().toString(36).slice(2);
    const s = document.createElement("script");
    const end = (fn, v) => { clearTimeout(timer); s.remove(); window[name] = () => {}; fn(v); };
    const timer = setTimeout(() => end(fail, new Error("timed out")), 7000);
    window[name] = (data) => end(done, data);
    s.onerror = () => end(fail, new Error("blocked"));
    s.src = `${url}&callback=${name}`;
    document.head.append(s);
  });
}

async function viaFetch(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout?.(7000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

const fromItunes = (data) => (data.results || []).map((r) => ({
  title: r.trackName, artist: r.artistName, art: r.artworkUrl100, preview: r.previewUrl || "",
}));
const fromDeezer = (data) => {
  if (data.error) throw new Error(data.error.message || "error");
  return (data.data || []).map((r) => ({
    title: r.title, artist: r.artist?.name, art: r.album?.cover_medium, preview: r.preview || "",
  }));
};

const cache = new Map();

export async function searchSongs(q) {
  const key = q.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  const tries = [
    ["apple (fetch)", () => viaFetch(itunes(q)).then(fromItunes)],
    ["apple (script)", () => viaScript(itunes(q)).then(fromItunes)],
    ["deezer", () => viaScript(deezer(q)).then(fromDeezer)],
  ];
  const problems = [];
  for (const [name, run] of tries) {
    try {
      const found = (await run()).filter((s) => s.title);
      if (found.length) { lastProblem = ""; cache.set(key, found); return found; }
      problems.push(`${name}: no results`);
    } catch (e) {
      problems.push(`${name}: ${e.message || e.name}`);
    }
  }
  lastProblem = problems.join(" · ");
  console.warn("Song search:", lastProblem);
  return [];
}

let player = null;
export function loadSong(song) {
  player?.pause();
  player = song?.preview ? new Audio(song.preview) : null;
  if (player) player.preload = "auto";
  return Boolean(player);
}
// Has to be called straight from a tap, or phones will block it.
export const playSong = () => player?.play().catch((e) => console.warn("Song didn't play:", e.message));
export const stopSong = () => player?.pause();
export const muteSong = (on) => { if (player) player.muted = on; };
