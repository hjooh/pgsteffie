// File paths, options and positions. If you rename or add art, this is the file to edit.
// File names are case sensitive on GitHub Pages, even though they aren't on a Mac.

const A = "assets/";
const SHOP = A + "backgrounds/potion-shop/";

export const SAVE_KEY = "essence-of-stefanie";
export const PLAIN_BREW = "#cfc7b8"; // the brew before she picks her color

export const ROOMS = {
  bedroom: { back: A + "backgrounds/bedroom/bedroom.png" },
  cafe:    { back: A + "backgrounds/cafe/cafe-green.png", front: A + "backgrounds/cafe/cafe-green-counter.png" },
  shop:    { back: SHOP + "potion-shop-spooky.png",       front: SHOP + "potion-shop-spooky-counter.png" },
};

// Where the 800 x 1200 character art goes in each room.
export const CHARACTER = {
  bedroom: { left: 191, top: 550, scale: 0.85 },
  cafe:    { left: 50,  top: 389, scale: 0.95 },
  shop:    { left: -28, top: 518, scale: 0.8 },
};

// Smaller art gets centered on x, standing on y, and shrunk to fit w and h.
export const SPOTS = {
  food:     { x: 205, y: 1312, w: 290, h: 220 },
  familiar: { x: 462, y: 1316, w: 220, h: 215 },
};

export const OUTFITS = [
  { id: "cute",   label: "floof! cute and cozy",   img: A + "characters/outfit-cute.png" },
  { id: "hot",    label: "dangerously hot and sexy", img: A + "characters/outfit-hot.png" },
  { id: "casual", label: "comfort is key",         img: A + "characters/outfit-casual.png" },
];

export const FOODS = [
  { id: "pancakes", label: "pancakes",          img: A + "foods/pancakes.png" },
  { id: "waffles",  label: "waffles",           img: A + "foods/waffles.png" },
  { id: "bagel",    label: "bagel sandwich",    img: A + "foods/bagel-sandwich.png" },
  { id: "toast",    label: "avocado egg toast", img: A + "foods/avocado-egg-toast.png" },
  { id: "other",    label: "something else",    img: A + "foods/takeout-container.png" },
];

export const FAMILIARS = [
  { id: "alien-cat",     label: "alien cat",      img: A + "familiars/alien-cat.png" },
  { id: "concerned-dog", label: "concerned dog",  img: A + "familiars/concerned-dog.png" },
  { id: "dapper-bunny",  label: "dapper bunny",   img: A + "familiars/dapper-bunny.png" },
  { id: "mr-fox",        label: "mr. fox",        img: A + "familiars/mr-fox.png" },
  { id: "party-frog",    label: "party frog",     img: A + "familiars/party-frog.png" },
  { id: "odd",           label: "something odd",  img: A + "familiars/not-a-minion.png" },
  { id: "other",         label: "something else", img: A + "familiars/mystery-animal.png" },
];

export const UTENSILS = [
  { id: "fork",       says: "bold. leaky, but bold." },
  { id: "spoon",      says: "a professional." },
  { id: "spork",      says: "gotta have the best of both worlds, huh?" },
  { id: "knife",      says: "okay! we’re a little scared of you." },
  { id: "chopsticks", says: "your ancestors gaze upon you proudly." },
].map((u) => ({ ...u, label: u.id, img: `${A}utensils/${u.id}.png` }));

export const FLAVORS = {
  tea:    ["black", "green", "jasmine", "earl grey", "chai"],
  fruity: ["strawberry", "mango", "peach", "lemon"],
};

export const DRINK_COLORS = {
  coffee: "#7a4e34", matcha: "#a9c46c",
  black: "#b5653a", green: "#cfd48a", jasmine: "#e6d596", "earl grey": "#a9704a", chai: "#c98f58",
  strawberry: "#ee7f8b", mango: "#f7b045", peach: "#f8b08a", lemon: "#f6df6a",
  tea: "#c98f58", fruity: "#f6a06a", other: "#b79be0",
};

export const ART = {
  jar: SHOP + "jar-spooky.png", jarBlob: SHOP + "jar-spooky-blob.png",
  cauldron: A + "cauldron/cauldron.png", brew: A + "cauldron/brew.png",
  bubble: A + "cauldron/bubble.png", splash: A + "cauldron/splash.png",
  bottle: A + "potion/potion-bottle.png", liquid: A + "potion/potion-liquid.png",
  cork: A + "potion/potion-cork.png", sparkle: A + "potion/sparkle.png", price: A + "potion/price-tag.png",
  drink: (name) => `${A}drinks/${name}.png`,
};

export const ALL_ART = [
  ...Object.values(ROOMS).flatMap((r) => [r.back, r.front]),
  ...[OUTFITS, FOODS, FAMILIARS, UTENSILS].flat().map((o) => o.img),
  ...["cold-cup", "cold-liquid", "cold-milk", "straw", "hot-cup", "hot-liquid", "hot-milk", "steam", "ice-cube", "order-label"].map(ART.drink),
  ...Object.values(ART).filter((v) => typeof v === "string"),
].filter(Boolean);
