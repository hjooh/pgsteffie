// The story, scene by scene. To change what the narrator says, edit it here.
import { ALL_ART, FAMILIARS, FLAVORS, FOODS, OUTFITS, PLAIN_BREW, SAVE_KEY, UTENSILS } from "./config.js";
import * as stage from "./stage.js";
import * as ui from "./ui.js";
import { loadSong, muteSong, playSong, stopSong } from "./songs.js";
import { copy, drinkText, pickText, share, songText, summary } from "./share.js";

const { make } = stage;
const $ = (s) => document.querySelector(s);
const card = $("#card"), backButton = $("#back"), muteButton = $("#mute");

/* ---- saving ---- */

let save = { step: 0, a: {} };
try { save = JSON.parse(localStorage.getItem(SAVE_KEY)) || save; } catch { /* private mode */ }
const a = save.a;
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* fine */ } };

/* ---- scenes ---- */

const scenes = [
  start,

  async function getDressed() {
    await ui.say("rise and shine! you’ve been hired as a part timer at the potion shop.", "first, pick an outfit for the day.");
    a.outfit = await ui.choose({
      text: "wear something that makes you feel confident (you’ll need it).",
      options: OUTFITS, onPick: (o) => stage.setOutfit(o.id, true), confirm: () => "wear this",
    });
    await ui.say("you’ll definitely be the best dressed on the job!");
  },

  async function breakfast() {
    await ui.say("perfect! you’ve got a little time before your shift.");
    a.food = await ui.choose({
      text: "to prepare you for the long day ahead, go ahead and pick out your favorite breakfast (on me).",
      options: FOODS, columns: 3, onPick: (o) => stage.setFood(o, true), confirm: (o) => o.label, ask: "what are you having?",
    });
  },

  async function drinkOrder() {
    a.drink = await buildDrink();
    await ui.say("one perfect drink for the new hire!");
  },

  async function pickFamiliar() {
    await ui.say("welcome to the potion shop!\n(it’s always midnight in here. we don’t talk about it.)");
    a.familiar = await ui.choose({
      text: "store policy: nobody works alone (safety reasons). pick a familiar.",
      options: FAMILIARS, columns: 4, onPick: (o) => stage.setFamiliar(o, true), confirm: (o) => o.label, ask: "what is it?",
    });
    await ui.say("it already likes you more than the boss.");
  },

  async function uhOh() {
    await ui.say(
      "shoot! it’s your first day and we’re already out of *essence of stefanie*!\n...don’t ask why we stock that.",
      "it’s up to you to make a new batch. here’s the recipe:",
    );
    await ui.sayThen("“step 1: pick whatever feels most like you.”\nhuh. that’s the whole recipe.", "roll up my sleeves and get started");
  },

  async function stirring() {
    const u = await ui.choose({
      text: "let’s start simple. for some mysterious reason, the ladle is missing. what are you stirring with?",
      options: UTENSILS, columns: 5, onPick: (o) => stage.setUtensil(o.id), confirm: (o) => o.label,
    });
    a.utensil = u.id;
    stage.stir();
    await ui.say(UTENSILS.find((x) => x.id === u.id).says);
  },

  async function favoriteColor() {
    a.color = await ui.askColor({ text: "it’s looking a little plain. what’s your color?", confirm: "pour it in", onInput: stage.setBrew });
    stage.splash();
    await ui.say("much better.");
  },

  async function hatedColor() {
    a.hated = await ui.askColor({ text: "now a color you absolutely despise. for science.", confirm: "drop it in" });
    stage.setBrew(a.hated);
    await ui.mutter("...");
    await ui.wait(700);
    stage.gag();
    await ui.wait(800);
    stage.splash(a.hated);
    stage.setBrew(a.color);
    await ui.wait(500);
    stage.setJar(a.hated, true);
    await ui.say("just making sure.");
  },

  textScene("character", "it needs some personality. if you could be any character for a day, who would you be?", "any character"),
  textScene("rewatch", "now something to let simmer. what movie or show could you rewatch forever?", "movie or show"),
  textScene("secret", "almost there. every good potion has a secret ingredient. what’s something you’re weirdly obsessed with?", "the more specific, the better"),

  async function goToSong() {
    a.song = await ui.askSong({ text: "last step! even potions brew better with music. what’s your go to song?", confirm: "drop it in" });
    await ui.mutter("...");
    await ui.alive(stage.plop(songText(a.song)));
    await ui.say("plop.");
    stage.flash(true);
    await ui.wait(1000);
  },

  ending,
];

function textScene(key, text, placeholder) {
  return async () => {
    a[key] = await ui.askText({ text, placeholder, confirm: "drop it in" });
    await ui.mutter("...");
    await ui.alive(stage.plop(a[key]));
    await ui.say("plop.");
  };
}

async function buildDrink() {
  let d = {};
  const asked = []; // what d looked like before each question, for "go back!"
  const nextQuestion = () => {
    if (!d.temp) return ["temp", "and to drink? go ahead, be picky.", ["hot", "iced"]];
    if (!d.size) return ["size", "what size?", ["small", "medium", "large"]];
    if (!d.base) return ["base", "what kind?", ["coffee", "matcha", "tea", "fruity"]];
    if (FLAVORS[d.base] && !d.flavor) return ["flavor", d.base === "tea" ? "which tea?" : "which fruit?", FLAVORS[d.base]];
    if (d.temp === "iced" && !d.ice) return ["ice", "how much ice?", ["light", "regular", "extra"]];
    if (d.base !== "fruity" && !d.milk) return ["milk", "milk?", ["regular", "oat", "almond", "none"]];
    if (!d.sweet) return ["sweet", "how sweet?", ["none", "a little", "regular", "extra sweet"]];
    return null;
  };
  stage.setDrink(d);
  for (let q; (q = nextQuestion());) {
    const [key, text, options] = q;
    const pick = await ui.quick({
      text, options, back: asked.length > 0, other: key === "base" ? "what’s your order?" : "",
      onPick: (v) => stage.setDrink(v.text !== undefined ? { ...d, base: "other", text: v.text } : { ...d, [key]: v }),
    });
    if (pick === "back") { d = asked.pop(); stage.setDrink(d); continue; }
    asked.push({ ...d });
    d = pick.text !== undefined ? { ...d, base: "other", text: pick.text } : { ...d, [key]: pick };
  }
  await ui.sayThen("coming right up...", "order up");
  return d;
}

function start() {
  card.hidden = false;
  const spark = (left, top) => make("img", { src: "assets/potion/sparkle.png", alt: "", className: "spark", style: { left, top } });
  const begin = make("button", { className: "btn", onclick: () => go(canResume ? save.step : 1) }, canResume ? "back to work" : "i’ll take it");
  card.replaceChildren(make("div", { className: "poster" },
    spark("-40px", "-46px"), spark("770px", "60px"), spark("60px", "88%"),
    make("h1", {}, "now hiring: one (1) part timer"),
    make("p", {}, "no potion experience needed. must have opinions."),
    begin,
    canResume ? make("button", { className: "link", onclick: () => { for (const k in a) delete a[k]; go(1); } }, "start over") : null));
}

/* TODO: the full ending scene.
   This version only shows her outfit, familiar, colors, jar and song. The real one should
   put every choice on screen: breakfast and drink on the counter too, plus the final group
   picture from the script. All of her answers are in `a`, and stage.setFood and
   stage.setDrink already draw the last two, but they need spots in the shop. */
async function ending() {
  const potion = stage.setPotion(a.color);
  const hasSong = loadSong(a.song);
  await ui.wait(400);
  stage.flash(false);
  await ui.wait(700);
  await ui.mutter("one fresh batch of *essence of stefanie*. go on, open it.");
  await ui.alive(new Promise((done) => {
    potion.disabled = false;
    potion.classList.add("ready");
    potion.onclick = () => {
      playSong(); // first, while we're still inside her tap
      potion.disabled = true;
      potion.classList.replace("ready", "open");
      stage.burst();
      muteButton.hidden = !hasSong;
      done();
    };
  }));
  await ui.wait(1500);
  await ui.sayAnd("wait. it can't be... YOU’RE stefanie?", stage.surprise);
  stage.confetti(a.color);
  await ui.sayThen("no wonder it came out perfect.", "see what’s in it");
  showLabel();
}

const star = (full) => {
  const el = make("span", { className: "star" });
  el.innerHTML = `<svg viewBox="0 0 44 42"><path d="M22 4 27.4 15.2 39.6 16.8 30.7 25.3 32.9 37.4 22 31.5 11.1 37.4 13.3 25.3 4.4 16.8 16.6 15.2Z" fill="${full ? "#f6c945" : "none"}" stroke="#54393a" stroke-width="4" stroke-linejoin="round"/></svg>`;
  return el;
};
const flower = (color, style) => {
  const f = make("span", { className: "flower", "aria-hidden": "true", style });
  const petals = [0, 72, 144, 216, 288].map((r) => `<ellipse cx="50" cy="25" rx="17" ry="20" transform="rotate(${r} 50 50)"/>`).join("");
  f.innerHTML = `<svg viewBox="0 0 100 100"><g fill="${color}" stroke="#fff" stroke-width="5">${petals}</g><circle cx="50" cy="50" r="13" fill="#fff"/></svg>`;
  return f;
};

function showLabel() {
  ui.reset(); // puts the text bubble away
  const text = summary(a);
  const familiar = FAMILIARS.find((f) => f.id === a.familiar.id);
  const spoon = UTENSILS.find((u) => u.id === a.utensil);
  const row = (name, ...value) => make("div", { className: "fact" }, make("span", {}, name), make("b", {}, ...value));
  const sweet = ["none", "a little", "regular", "extra sweet"].indexOf(a.drink.sweet);

  const status = make("p", { className: "status", role: "status" });
  const send = make("button", { className: "btn wide", onclick: async () => {
    const result = await share(text);
    if (result === "sent") status.textContent = "delivered! claire has your recipe now. see you at the party.";
    if (result === "failed") status.textContent = "oops... the owl got lost. tap “copy my answers” and text them to claire instead.";
  } }, "share w/ claire pls");
  const copyButton = make("button", { className: "btn wide plain", onclick: async () => {
    if (await copy(text)) { status.textContent = "copied! now paste it in a text to claire."; return; }
    status.textContent = "select this and copy it:";
    if (!card.querySelector("textarea")) status.after(make("textarea", { readOnly: true, value: text, "aria-label": "your answers" }));
    card.querySelector("textarea").select();
  } }, "copy my answers");

  // Her potion and familiar stand on the top edge of the card
  const pet = make("div", { className: "sitter pet", "aria-hidden": "true" });
  stage.fit(pet, familiar.img, 220, 190);
  const plate = make("span", { className: "plate", "aria-hidden": "true" });
  stage.fit(plate, FOODS.find((f) => f.id === a.food.id).img, 130, 120);
  const tool = make("span", { className: "tool", "aria-hidden": "true" });
  stage.fit(tool, spoon.img, 40, 150, true);

  card.replaceChildren(make("div", { className: "recipe" },
    make("div", { className: "sitter mini", "aria-hidden": "true" }, make("div", { className: "potion open" }, ...stage.potionArt(a.color))),
    pet,
    make("header", {}, flower("#f8b9c0", { left: "150px", top: "104px" }), flower("#f5d675", { right: "150px", top: "104px" }),
      make("h2", {}, "essence of stefanie"), make("p", {}, "nutrition facts")),
    row("serving size", "one (1) stefanie"),
    row("sugar", a.drink.sweet, make("span", { className: "stars", "aria-hidden": "true" }, ...[1, 2, 3].map((n) => star(n <= sweet)))),
    make("div", { className: "mix" }, make("span", {}, "ingredients"),
      make("ul", {}, ...[a.character, a.rewatch, a.secret, songText(a.song)].map((x) => make("li", {}, x)))),
    make("div", { className: "cafe-order" }, make("div", {}, plate, make("p", {}, "breakfast", make("b", {}, pickText(a.food)))),
      make("div", {}, make("span", { className: "cup", role: "img", "aria-label": "her drink" }, stage.drinkArt(a.drink)), make("p", {}, "to drink", make("b", {}, drinkText(a.drink))))),
    make("div", { className: "pair" },
      make("div", {}, tool, make("p", {}, "stirred with", make("b", {}, a.utensil))),
      make("div", {}, make("span", { className: "tinyjar", role: "img", "aria-label": `a jar of ${a.hated}` }, make("span", {}, ...stage.jarArt(a.hated))),
        make("p", {}, "contains absolutely", make("b", {}, "none of this")))),
    make("div", { className: "actions" }, status, send, copyButton)));
  card.hidden = false;
}

/* ---- moving between scenes ---- */

const LAST = scenes.length - 1;
let current = 0;

// Puts everything from earlier answers back on screen, so back and resume both work.
async function setUp(step) {
  await stage.setRoom(step === 0 || step >= 4 ? "shop" : step === 1 ? "bedroom" : "cafe");
  stage.clearFx();
  const has = (from, value) => (step >= from ? value : null);
  stage.setOutfit(has(2, a.outfit?.id)); // the bedroom is empty until she picks
  stage.setFood(step === 3 ? a.food : null);
  stage.setDrink(null);
  stage.setFamiliar(has(5, a.familiar));
  stage.setCauldron(step > 4 && step < LAST, has(8, a.color) || PLAIN_BREW);
  stage.setJar(has(9, a.hated));
  stage.setPotion(null);
}

async function go(step) {
  current = step;
  ui.reset();
  stopSong();
  card.hidden = true;
  card.replaceChildren();
  muteButton.hidden = true;
  backButton.hidden = step === 0;
  if (step > 0) { save.step = step; store(); }
  if (step < LAST) stage.flash(false);
  await setUp(step);
  if (current !== step) return; // she tapped back while the room was fading in
  await scenes[step]();
  if (step === 0 || step === LAST) return;
  store();
  go(step + 1);
}

backButton.onclick = () => go(current - 1);
muteButton.onclick = () => {
  const on = muteButton.getAttribute("aria-pressed") !== "true";
  muteButton.setAttribute("aria-pressed", String(on));
  muteButton.textContent = on ? "unmute" : "mute";
  muteSong(on);
};

const canResume = save.step > 1 && Boolean(a.outfit);
go(0);
// Load the rest of the art quietly so later scenes don't pop in.
addEventListener("load", () => ALL_ART.forEach((src) => { new Image().src = src; }));
