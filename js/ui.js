// The text bubble and every kind of question.
import { fit, make } from "./stage.js";
import { debug, lastProblem, searchSongs } from "./songs.js";

const $ = (s) => document.querySelector(s);
const stage = $("#stage"), panel = $("#panel"), line = $("#line"), controls = $("#controls"), live = $("#live");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// The text box only ever holds the text and the buttons that move things along.
// Everything she picks from or types into floats above the scene.
const float = make("div", { id: "float" });
panel.before(float);
const show = (choices, buttons) => { float.replaceChildren(...choices); controls.replaceChildren(...buttons); };
const clear = () => show([], []);

// Going back abandons the scene that was running. Bumping this number makes sure
// nothing left over from that scene (timers, taps) can carry on.
let run = 0;
export function reset() {
  run++;
  onTap = null;
  panel.hidden = true;
  clear();
}
const promise = (fn) => {
  const mine = run;
  return new Promise((done) => fn((v) => mine === run && done(v)));
};
export const alive = (p) => promise((done) => p.then(done, () => done()));
export const wait = (ms) => promise((done) => setTimeout(done, calm.matches ? Math.min(ms, 300) : ms));

let onTap = null;
stage.addEventListener("click", (e) => { if (!e.target.closest("button, input, label, textarea")) onTap?.(); });

const TRIM = 60;
const clean = (s) => s.trim().replace(/\s+/g, " ").slice(0, TRIM);

/* ---- talking ---- */

// Wrap words in *stars* in a line to make them bold and sparkly.
const pieces = (text) => text.split(/(\*[^*]+\*)/).filter(Boolean)
  .map((t) => (t.startsWith("*") ? { t: t.slice(1, -1), fancy: true } : { t, fancy: false }));

// Draws the first n letters, with the rest there but invisible so lines don't jump.
function draw(parts, n) {
  let left = n;
  return parts.map(({ t, fancy }) => {
    const shown = t.slice(0, Math.max(0, left));
    left -= t.length;
    return make("span", { className: fancy ? "sparkle" : "" }, shown, make("span", { className: "rest" }, t.slice(shown.length)));
  });
}

function type(text) {
  const parts = pieces(text), plain = parts.map((p) => p.t).join("");
  panel.hidden = false;
  clear();
  live.textContent = plain;
  return promise((done) => {
    const mine = run;
    let i = 0;
    const finish = () => { line.replaceChildren(...draw(parts, plain.length)); onTap = null; clearInterval(timer); done(); };
    const timer = setInterval(() => {
      if (mine !== run) return clearInterval(timer);
      line.replaceChildren(...draw(parts, ++i));
      if (i >= plain.length) finish();
    }, 24);
    line.replaceChildren(...draw(parts, 0));
    onTap = finish;
    if (calm.matches) finish();
  });
}

// Says each line and waits for "next" after every one.
// Tapping elsewhere only finishes the typing, it never moves on.
export async function say(...lines) {
  for (const text of lines) {
    await type(text);
    await button("next", { plain: true });
  }
}
// Says one line, does something the moment it finishes, then waits for "next".
export async function sayAnd(text, action) { await type(text); action(); await button("next", { plain: true }); }
// Says a line with nothing to tap, for moments that move on by themselves.
export const mutter = (text) => type(text);

function button(label, { plain = false } = {}) {
  return promise((done) => {
    const go = () => { clear(); done(); };
    const b = make("button", { className: "btn" + (plain ? " plain" : ""), onclick: go }, label);
    show([], [b]);
    focusOn(b);
  });
}
export async function sayThen(text, label) { await type(text); await button(label); }

// Desktop only: on phones this would pop the keyboard open.
function focusOn(el) { if (matchMedia("(pointer: fine)").matches) el.focus({ preventScroll: true, focusVisible: false }); }

/* ---- questions ---- */

// Pick one, see it in the scene, then confirm.
// Give it a number of columns to show the pictures instead of the words.
export async function choose({ text, options, columns = 0, onPick, confirm, ask }) {
  await type(text);
  return promise((done) => {
    let picked = null;
    const field = make("input", { className: "field", maxLength: TRIM, hidden: true, placeholder: ask || "", "aria-label": ask || "your answer" });
    const go = make("button", { className: "btn", disabled: true }, "pick one");
    const other = () => picked?.id === "other";
    const update = () => {
      go.disabled = !picked || (other() && !clean(field.value));
      go.textContent = picked ? (other() ? "that one" : confirm(picked)) : "pick one";
    };
    const answer = () => ({ id: picked.id, label: picked.label, ...(other() && { text: clean(field.value) }) });
    const buttons = options.map((o) => {
      const b = make("button", { className: columns ? "tile" : "pill", "aria-pressed": "false", "aria-label": o.label, title: o.label }, columns ? null : o.label);
      if (columns) requestAnimationFrame(() => fit(b, o.img, b.clientWidth - 28, b.clientHeight - 28, true).then(() => {
        const im = b.querySelector("img"); if (im) im.style.translate = "14px 14px";
      }));
      b.onclick = () => {
        picked = o;
        buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        field.hidden = !other();
        update();
        onPick(answer());
        if (other()) field.focus({ preventScroll: true });
      };
      return b;
    });
    field.oninput = () => { update(); onPick(answer()); };
    field.onkeydown = (e) => { if (e.key === "Enter" && !go.disabled) go.click(); };
    go.onclick = () => { const a = answer(); clear(); done(a); };
    show([make("div", { className: columns ? "tiles" : "pills", style: { gridTemplateColumns: `repeat(${columns}, 1fr)` } }, ...buttons), field], [go]);
  });
}

// Short question with word buttons. Tapping one previews it, and "next" moves on.
// Resolves to the option, { text } for "something else", or "back".
export async function quick({ text, options, other, back, onPick }) {
  await type(text);
  return promise((done) => {
    const OTHER = "something else";
    let picked = null;
    const field = make("input", { className: "field", maxLength: TRIM, hidden: true, placeholder: other || "", "aria-label": other || "your answer" });
    const go = make("button", { className: "btn", disabled: true }, "next");
    const answer = () => (picked === OTHER ? { text: clean(field.value) } : picked);
    const update = () => { go.disabled = !picked || (picked === OTHER && !clean(field.value)); onPick(answer()); };
    const pills = [...options, ...(other ? [OTHER] : [])].map((o) => {
      const b = make("button", { className: "pill", "aria-pressed": "false" }, o);
      b.onclick = () => {
        picked = o;
        pills.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        field.hidden = o !== OTHER;
        update();
        if (o === OTHER) field.focus({ preventScroll: true });
      };
      return b;
    });
    field.oninput = update;
    field.onkeydown = (e) => { if (e.key === "Enter" && !go.disabled) go.click(); };
    go.onclick = () => { const v = answer(); clear(); done(v); };
    const undo = make("button", { className: "link", onclick: () => { clear(); done("back"); } }, "change the last one");
    show([make("div", { className: "pills" }, ...pills), field], back ? [undo, go] : [go]);
  });
}

export async function askColor({ text, confirm, onInput }) {
  await type(text);
  return promise((done) => {
    let color = "";
    const word = make("span", {}, "tap to pick a color");
    const input = make("input", { type: "color", value: "#cccccc", "aria-label": "pick a color" });
    const swatch = make("label", { className: "swatch", style: { background: "#e9e2f2" } }, input, word);
    const go = make("button", { className: "btn", disabled: true }, confirm);
    const pick = () => { color = input.value; swatch.style.background = color; word.textContent = color; go.disabled = false; onInput?.(color); };
    input.oninput = pick;
    input.onchange = pick;
    go.onclick = () => { clear(); done(color); };
    show([swatch], [go]);
  });
}

export async function askText({ text, placeholder, confirm }) {
  await type(text);
  return promise((done) => {
    const field = make("input", { className: "field", maxLength: TRIM, placeholder, "aria-label": text, enterKeyHint: "done", autocomplete: "off" });
    const go = make("button", { className: "btn", disabled: true }, confirm);
    field.oninput = () => (go.disabled = !clean(field.value));
    field.onkeydown = (e) => { if (e.key === "Enter" && !go.disabled) go.click(); };
    go.onclick = () => { const v = clean(field.value); field.blur(); clear(); done(v); };
    show([field], [go]);
    focusOn(field);
  });
}

export async function askSong({ text, confirm }) {
  await type(text);
  return promise((done) => {
    let song = null, timer = 0, latest = 0;
    const field = make("input", { className: "field", maxLength: TRIM, placeholder: "song or artist", "aria-label": "search for a song", enterKeyHint: "search", autocomplete: "off" });
    const list = make("div", { className: "songs" });
    const hint = make("p", { className: "hint", role: "status" });
    const go = make("button", { className: "btn", disabled: true }, confirm);

    const search = async () => {
      const q = clean(field.value), mine = ++latest;
      if (q.length < 2) return list.replaceChildren();
      hint.textContent = "looking...";
      let found = [];
      try { found = await searchSongs(q); } catch { /* typed answer still works */ }
      if (mine !== latest) return;
      hint.textContent = found.length ? "tap yours, or keep what you typed." : "couldn’t find it, but what you typed works too.";
      if (debug && !found.length) hint.textContent += `\n(${lastProblem})`;
      const rows = found.map((s) => {
        const b = make("button", { className: "song", "aria-pressed": "false" },
          make("img", { src: s.art, alt: "" }), make("div", {}, make("b", {}, s.title), make("small", {}, s.artist)));
        b.onclick = () => { song = s; field.blur(); rows.forEach((r) => r.setAttribute("aria-pressed", String(r === b))); };
        return b;
      });
      list.replaceChildren(...rows);
    };
    field.oninput = () => { song = null; go.disabled = !clean(field.value); clearTimeout(timer); timer = setTimeout(search, 700); };
    field.onkeydown = (e) => { if (e.key === "Enter") { clearTimeout(timer); search(); field.blur(); } };
    go.onclick = () => { latest++; clearTimeout(timer); const v = song || { title: clean(field.value) }; clear(); done(v); };
    show([field, hint, list], [go]);
    focusOn(field);
  });
}
