// Song search and 30 second previews from Apple's public iTunes Search API. No key needed.

const url = (q) => "https://itunes.apple.com/search?" + new URLSearchParams({ term: q, media: "music", entity: "song", limit: 3 });

// Loads the results as a script (JSONP), which Apple supports for web pages.
function viaScript(q) {
  return new Promise((done, fail) => {
    const name = "song_" + Math.random().toString(36).slice(2);
    const s = document.createElement("script");
    const end = (fn, v) => { clearTimeout(timer); s.remove(); window[name] = () => {}; fn(v); };
    const timer = setTimeout(() => end(fail, new Error("too slow")), 6000);
    window[name] = (data) => end(done, data);
    s.onerror = () => end(fail, new Error("blocked"));
    s.src = `${url(q)}&callback=${name}`;
    document.head.append(s);
  });
}

export async function searchSongs(q) {
  const data = await viaScript(q).catch(async () => (await fetch(url(q))).json());
  return (data.results || []).map((r) => ({
    title: r.trackName, artist: r.artistName, art: r.artworkUrl100, preview: r.previewUrl || "",
  }));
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
