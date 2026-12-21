// Turning her answers into text and sending it.

export const drinkText = (d) => [
  d.temp, d.size,
  d.base === "other" ? d.text : d.flavor ? `${d.flavor}${d.base === "tea" && d.flavor !== "chai" ? " tea" : ""}` : d.base,
  d.ice && `${d.ice} ice`,
  d.milk && (d.milk === "none" ? "no milk" : `${d.milk} milk`),
  d.sweet === "none" ? "not sweet" : d.sweet === "a little" ? "a little sweet" : d.sweet === "regular" ? "regular sweetness" : d.sweet,
].filter(Boolean).join(", ");

export const songText = (s) => (s.artist ? `${s.title} by ${s.artist}` : s.title);
export const pickText = (p) => p.text || p.label;

export function summary(a) {
  return [
    "essence of stefanie: the recipe",
    "",
    `outfit: ${a.outfit.label}`,
    `breakfast: ${pickText(a.food)}`,
    `drink: ${drinkText(a.drink)}`,
    `familiar: ${pickText(a.familiar)}`,
    `stirred with: ${a.utensil}`,
    `favorite color: ${a.color}`,
    `hated color: ${a.hated}`,
    `character for a day: ${a.character}`,
    `could rewatch forever: ${a.rewatch}`,
    `weirdly obsessed with: ${a.secret}`,
    `go to song: ${songText(a.song)}`,
  ].join("\n");
}

// Opens the phone's share menu, or a text message if there isn't one.
// Returns "sent", "cancelled" or "failed".
export async function share(text) {
  if (navigator.share) {
    try { await navigator.share({ text }); return "sent"; }
    catch (e) { if (e.name === "AbortError") return "cancelled"; }
  }
  if (matchMedia("(pointer: coarse)").matches) {
    location.href = `sms:?&body=${encodeURIComponent(text)}`;
    return "cancelled"; // no way to know if she sent it, so don't claim she did
  }
  return "failed";
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
