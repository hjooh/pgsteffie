// Everything you can see behind the text bubble.
import { ART, CHARACTER, DRINK_COLORS, FAMILIARS, FLAVORS, FOODS, OUTFITS, PLAIN_BREW, ROOMS, SPOTS, UTENSILS } from "./config.js";

const stage = document.querySelector("#stage");
const scene = document.querySelector("#scene");
const fx = document.querySelector("#fx");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

export function make(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  const { style, data, ...rest } = props;
  for (const [k, v] of Object.entries(rest)) k in el ? (el[k] = v) : el.setAttribute(k, v);
  if (style) Object.assign(el.style, style);
  el.append(...kids.filter((k) => k != null));
  return el;
}
const px = (n) => `${n}px`;

function img(src, style, className = "") {
  const el = make("img", { src, alt: "", className, style });
  el.onerror = () => { console.warn("Missing art:", src); el.style.visibility = "hidden"; };
  return el;
}

// Colors a white and gray PNG: the PNG is both the mask and a multiply layer.
function tint(src, color, style = {}, className = "") {
  const mask = `url("${new URL(src, document.baseURI)}") 0 0 / 100% 100% no-repeat`;
  const el = make("div", { className: `tint ${className}`, style: { backgroundColor: color, ...style } }, img(src));
  el.style.webkitMask = mask;
  el.style.mask = mask;
  return el;
}

/* ---- fitting art that has empty space around it ---- */

const boxes = new Map();
function drawnBox(src) { // the part of a PNG that isn't transparent
  if (!boxes.has(src)) boxes.set(src, (async () => {
    const im = new Image();
    im.src = src;
    await im.decode();
    const W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 200 / Math.max(W, H));
    const all = { x: 0, y: 0, w: W, h: H, W, H };
    try {
      const c = make("canvas", { width: Math.round(W * k), height: Math.round(H * k) });
      const g = c.getContext("2d");
      g.drawImage(im, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      if (x1 < 0) return all;
      return { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k, W, H };
    } catch { return all; }
  })());
  return boxes.get(src);
}

// Fits the drawn part of src into a w x h box, standing on the bottom edge.
export async function fit(holder, src, w, h, middle = false) {
  const el = img(src, { visibility: "hidden" }); // shown once it's sized, so it never flashes big
  holder.prepend(el);
  try {
    const b = await drawnBox(src);
    const s = Math.min(w / b.w, h / b.h);
    Object.assign(el.style, {
      width: px(b.W * s), height: px(b.H * s),
      left: px((w - b.w * s) / 2 - b.x * s),
      top: px((middle ? (h - b.h * s) / 2 : h - b.h * s) - b.y * s),
      visibility: "",
    });
  } catch { el.style.visibility = "hidden"; }
}

const tagFor = (text) => make("div", { className: "tag", style: { bottom: "-6px" } }, text);

function prop(name, src, text, pop) {
  const { x, y, w, h } = SPOTS[name];
  const el = make("div", { id: name, className: "layer" + (pop ? " pop" : ""), style: { left: px(x - w / 2), top: px(y - h), width: px(w), height: px(h) } });
  if (text) el.append(tagFor(text));
  fit(el, src, w, h);
  return el;
}

/* ---- drawing the current scene ---- */

const under = make("div"), front = make("div"), over = make("div"); // behind, counter, in front of counter
scene.append(under, front, over);
const swap = (parent, id, el) => { document.getElementById(id)?.remove(); if (el) parent.append(el); };

let room = "";
export async function setRoom(name) {
  if (name === room) return;
  const first = !room;
  if (!first) { scene.classList.add("out"); await new Promise((r) => setTimeout(r, 330)); }
  room = name;
  document.body.dataset.room = name;
  under.replaceChildren(img(ROOMS[name].back, {}, "full"));
  front.replaceChildren(...(ROOMS[name].front ? [img(ROOMS[name].front, {}, "full")] : []));
  over.replaceChildren();
  try { await under.firstChild.decode(); } catch { /* onerror already warned */ }
  scene.classList.remove("out");
}

export const clearFx = () => fx.replaceChildren();

// Each of these leaves the art alone if it's already on screen, so nothing blinks or
// bounces between scenes. pop = true is for the moment she picks something.
export function setOutfit(id, pop = false) {
  const o = OUTFITS.find((x) => x.id === id);
  const now = document.querySelector("#character");
  if (now && o && now.dataset.outfit === id) return;
  const p = CHARACTER[room];
  const el = o && img(o.img, { left: px(p.left), top: px(p.top), width: px(800 * p.scale) }, pop ? "pop" : "");
  if (el) { el.id = "character"; el.dataset.outfit = id; }
  swap(under, "character", el);
}
function setPick(name, options, pick, pop) {
  const now = document.getElementById(name);
  if (now && pick && now.dataset.pick === pick.id) { // same thing, maybe a new name on the tag
    now.querySelector(".tag")?.remove();
    if (pick.text) now.append(tagFor(pick.text));
    return;
  }
  const el = pick && prop(name, options.find((f) => f.id === pick.id).img, pick.text, pop);
  if (el) el.dataset.pick = pick.id;
  swap(over, name, el);
}
export const setFood = (pick, pop) => setPick("food", FOODS, pick, pop);
export const setFamiliar = (pick, pop) => setPick("familiar", FAMILIARS, pick, pop);

// Everyone jumps. She goes first, and her familiar reacts a beat later.
export function surprise() {
  if (calm.matches) return;
  const jump = (el, up, delay) => {
    if (!el) return;
    el.style.transformOrigin = "50% 100%";
    el.animate([
      { transform: "none", easing: "ease-out" },
      { transform: "scale(1.06, .92)", offset: .1, easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: `translateY(${-up}px) scale(.96, 1.06) rotate(-3deg)`, offset: .3, easing: "ease-in" },
      { transform: "scale(1.07, .92)", offset: .5, easing: "ease-out" },
      { transform: `translateY(${-up * .35}px) rotate(2deg)`, offset: .66, easing: "ease-in" },
      { transform: "scale(1.03, .97)", offset: .82, easing: "ease-out" },
      { transform: "none" },
    ], { duration: 950, delay });
  };
  jump(document.querySelector("#character"), 95, 0);
  jump(document.querySelector("#familiar"), 150, 130);
}

/* ---- drink ---- */

const ICE = [[180, 318, -8], [300, 326, 14], [236, 410, 22], [350, 424, -12], [196, 498, 6], [306, 514, -20]];
const CUBES = { light: 2, regular: 4, extra: 6 };
const SIZES = { small: 0.85, medium: 1, large: 1.15 };

function mix(a, b, t) {
  const n = (c, i) => parseInt(c.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) => Math.round(n(a, i) * (1 - t) + n(b, i) * t).toString(16).padStart(2, "0")).join("");
}

export function setDrink(d) {
  if (!d?.temp) return swap(over, "drink");
  const el = drinkArt(d);
  el.id = "drink";
  el.classList.add("layer");
  Object.assign(el.style, { left: px(d.temp === "iced" ? 430 : 450), top: px(1300 - 855), transform: `scale(${0.56 * (SIZES[d.size] || 1)})` });
  swap(over, "drink", el);
}

// The whole cup as one 600 x 900 piece, used on the counter and on the recipe card.
export function drinkArt(d) {
  const cold = d.temp === "iced", kind = cold ? "cold" : "hot";
  const milky = d.milk && d.milk !== "none";
  const el = make("div", { className: "drink" });
  el.append(img(ART.drink(cold ? "straw" : "steam")));
  if (d.base && (d.flavor || !FLAVORS[d.base])) { // tea and fruity stay empty until she picks which one
    const color = DRINK_COLORS[d.flavor] || DRINK_COLORS[d.base];
    el.append(tint(ART.drink(kind + "-liquid"), milky ? mix(color, "#fff3e2", 0.3) : color, { left: 0, top: 0, width: "600px", height: "900px" }));
  }
  if (milky) el.append(img(ART.drink(kind + "-milk")));
  if (cold) for (const [x, y, r] of ICE.slice(0, CUBES[d.ice] || 0))
    el.append(img(ART.drink("ice-cube"), { left: px(x - 20), top: px(y - 10), width: "124px", transform: `rotate(${r}deg)` }));
  el.append(img(ART.drink(kind + "-cup")));
  if (d.base === "other" && d.text) el.append(make("div", { className: "order", style: { left: px(cold ? 165 : 124), top: px(cold ? 590 : 570) } },
    img(ART.drink("order-label")), make("span", {}, d.text)));
  return el;
}

/* ---- cauldron ---- */

let brewColor = PLAIN_BREW;
export function setCauldron(on, color = PLAIN_BREW) {
  brewColor = color;
  if (!on) return swap(over, "rig");
  if (document.querySelector("#rig")) { setBrew(color); setUtensil(null); return; }
  const rig = make("div", { id: "rig", className: "layer" },
    tint(ART.brew, color, { left: 0, top: 0, width: "900px", height: "800px" }, "brewed"),
    img(ART.cauldron, { left: 0, top: 0 }),
    make("div", { id: "dip", className: "layer" }));
  [[250, 100, 0], [340, 62, 1.1], [470, 84, 2.1], [590, 90, .6], [660, 56, 1.7]].forEach(([x, s, delay]) =>
    rig.append(tint(ART.bubble, color, { left: px(x), top: "60px", width: px(s), height: px(s), animationDelay: `-${delay}s` }, "brewed bub")));
  const sp = tint(ART.splash, color, {});
  sp.id = "splash";
  rig.append(sp);
  swap(over, "rig", rig);
}
export function setBrew(color) {
  brewColor = color;
  document.querySelectorAll(".brewed").forEach((el) => (el.style.backgroundColor = color));
}
export function setUtensil(id) {
  const dip = document.querySelector("#dip");
  document.querySelector("#ripple")?.remove();
  dip.replaceChildren();
  if (!id) return;
  dip.append(img(UTENSILS.find((u) => u.id === id).img));
  dip.after(make("div", { id: "ripple", className: "layer" }));
}
function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
export const stir = () => replay(document.querySelector("#dip"), "stir");
export const gag = () => replay(document.querySelector("#rig"), "gag");
export function splash(color = brewColor) {
  const el = document.querySelector("#splash");
  el.style.backgroundColor = color;
  replay(el, "go");
}

// Her typed answer falls into the pot.
export async function plop(text) {
  const el = make("div", { className: "falling" }, text);
  fx.append(el);
  if (!calm.matches) await el.animate([
    { transform: "translateX(-50%) scale(.4)", opacity: 0 },
    { transform: "translateX(-50%) scale(1)", opacity: 1, offset: .25 },
    { transform: "translateX(-50%) scale(1)", opacity: 1, offset: .55, easing: "ease-in" },
    { transform: "translate(-50%, 540px) scale(.25)", opacity: 1 },
  ], { duration: 1500 }).finished.catch(() => {});
  el.remove();
  splash();
}

// The jar and potion are used in the scene and again, smaller, on the recipe card.
export const jarArt = (color) => {
  const size = { left: 0, top: 0, width: "176px", height: "220px" };
  return [tint(ART.jarBlob, color, size), img(ART.jar, size)];
};
export function setJar(color, falling = false) {
  const now = document.querySelector("#jar");
  if (now && now.dataset.color === color) return;
  const el = color && make("div", { id: "jar", className: "layer" + (falling ? " drop" : ""), style: { left: "784px", top: "596px", width: "176px", height: "220px" } }, ...jarArt(color));
  if (el) el.dataset.color = color;
  swap(under, "jar", el);
}

/* ---- final potion ---- */

export function potionArt(color) {
  const glints = [[170, 580], [300, 640], [430, 560], [240, 760], [390, 740], [500, 660], [330, 830], [140, 690]];
  return [
    tint(ART.liquid, color), img(ART.cork, {}, "cork"),
    ...glints.map(([x, y], i) => img(ART.sparkle, { left: px(x), top: px(y), animationDelay: `-${i * .37}s` }, "glint")),
    img(ART.bottle), img(ART.price, {}, "price"),
  ];
}
export function setPotion(color) {
  const el = color && make("button", { id: "potion", className: "layer potion", disabled: true, "aria-label": "open the potion" }, ...potionArt(color));
  swap(over, "potion", el);
  return el;
}
export function burst() {
  if (calm.matches) return;
  for (let i = 0; i < 34; i++) {
    const a = Math.PI * (1.05 + Math.random() * .9), d = 200 + Math.random() * 620, s = 30 + Math.random() * 70;
    const el = img(ART.sparkle, { left: px(807 - s / 2), top: px(826 - s / 2), width: px(s) });
    fx.append(el);
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    el.animate([
      { transform: "scale(.2)", opacity: 1 },
      { transform: `translate(${x}px, ${y}px) rotate(90deg)`, opacity: 1, offset: .6 },
      { transform: `translate(${x * 1.05}px, ${y + 220}px) rotate(160deg) scale(.4)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 1200, easing: "cubic-bezier(.15,.8,.4,1)" }).finished.then(() => el.remove(), () => {});
  }
}
// Paper bits, dots and stars, with extra in her favorite color.
export function confetti(color) {
  if (calm.matches) return;
  const colors = [color, color, "#f8b9c0", "#f6c945", "#b9d08b", "#c9b0ea", "#fffaf0"];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  for (let i = 0; i < 130; i++) {
    const kind = pick(["", "", "dot", "starry"]);
    const size = 18 + Math.random() * 20;
    const el = make("div", { className: `confetti ${kind}`, style: {
      left: px(Math.random() * 1080), background: pick(colors),
      width: px(kind === "starry" ? size * 1.7 : size), height: px(kind === "starry" ? size * 1.7 : kind ? size : size * 1.6),
    } });
    fx.append(el);
    const sway = () => (Math.random() - .5) * 220, turn = (Math.random() - .5) * 1400, flip = kind ? 0 : 900;
    el.animate([
      { transform: "none" },
      { transform: `translate(${sway()}px, 700px) rotate(${turn * .35}deg) rotateX(${flip * .35}deg)`, offset: .35 },
      { transform: `translate(${sway()}px, 1400px) rotate(${turn * .7}deg) rotateX(${flip * .7}deg)`, offset: .7 },
      { transform: `translate(${sway()}px, 2020px) rotate(${turn}deg) rotateX(${flip}deg)` },
    ], { duration: 2800 + Math.random() * 1900, delay: Math.random() * 1100, fill: "backwards" }).finished.then(() => el.remove(), () => {});
  }
}
export const flash = (on) => document.querySelector("#flash").classList.toggle("on", on);

/* ---- fit the stage to the screen ---- */

const frame = document.querySelector("#frame");
let lastWidth = 0;
function resize() {
  const w = frame.clientWidth, h = frame.clientHeight;
  // A phone keyboard changes the height only. Don't shrink the page for that.
  if (document.activeElement?.matches("input:not([type=color])") && w === lastWidth) return;
  lastWidth = w;
  const s = Math.min(w / 1080, h / 1920);
  stage.style.transform = `translate(${(w - 1080 * s) / 2}px, ${(h - 1920 * s) / 2}px) scale(${s})`;
}
addEventListener("resize", resize);
addEventListener("focusout", () => setTimeout(resize, 100));
resize();
