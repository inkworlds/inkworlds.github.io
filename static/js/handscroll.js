"use strict";

const example = document.querySelector("#example-player");

function playVideo(video) {
  video.play().catch(() => {
    // The native controls remain available if the browser defers playback.
  });
}

const collections = { slow: "InkWorld", quick: "Standard MSE" };
const clipCount = 14;
const controls = document.querySelector(".example-switch");
const toolbar = document.querySelector(".example-toolbar");
const status = document.querySelector("#example-status");
const strip = document.querySelector("#example-strip");
const previous = document.querySelector("#example-prev");
const next = document.querySelector("#example-next");
let collection = "slow";
let selected = 1;

function updateScrollButtons() {
  previous.disabled = strip.scrollLeft < 2;
  next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
}

function renderThumbnails() {
  const thumbnails = document.createDocumentFragment();
  for (let index = 0; index < clipCount; index += 1) {
    const thumb = document.createElement("button");
    thumb.type = "button";
    thumb.className = "example-thumb";
    thumb.dataset.clip = index;
    thumb.setAttribute("aria-pressed", String(index === selected));

    const img = document.createElement("img");
    img.src = `static/art/demos/${collection}/${index}.webp`;
    img.alt = "";
    img.loading = "lazy";
    img.width = 480;
    img.height = 270;

    const label = document.createElement("span");
    label.textContent = `Example ${index + 1}`;
    thumb.append(img, label);
    thumbnails.append(thumb);
  }
  strip.replaceChildren(thumbnails);
  strip.scrollLeft = 0;
  updateScrollButtons();
}

function loadExample(index, play = false) {
  selected = index;
  example.pause();
  example.poster = `static/art/demos/${collection}/${index}.webp`;
  example.src = `static/videos/${collection}/${index}.mp4`;
  example.setAttribute("aria-label", `${collections[collection]} example ${index + 1}`);
  status.textContent = `${collections[collection]} · Example ${index + 1} of ${clipCount}`;
  for (const button of strip.querySelectorAll("[data-clip]")) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.clip) === index));
  }
  if (play) playVideo(example);
}

for (const button of controls.querySelectorAll("[data-collection]")) {
  button.addEventListener("click", () => {
    if (collection === button.dataset.collection) return;
    collection = button.dataset.collection;
    selected = 0;
    for (const option of controls.querySelectorAll("[data-collection]")) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    renderThumbnails();
    loadExample(selected);
  });
}

strip.addEventListener("click", (event) => {
  const thumb = event.target.closest("[data-clip]");
  if (thumb) {
    const index = Number(thumb.dataset.clip);
    if (index === selected) {
      playVideo(example);
    } else {
      loadExample(index, true);
    }
  }
});
strip.addEventListener("scroll", updateScrollButtons, { passive: true });
new ResizeObserver(updateScrollButtons).observe(strip);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
previous.addEventListener("click", () => {
  strip.scrollBy({ left: -strip.clientWidth * 0.84, behavior: reduceMotion.matches ? "auto" : "smooth" });
});
next.addEventListener("click", () => {
  strip.scrollBy({ left: strip.clientWidth * 0.84, behavior: reduceMotion.matches ? "auto" : "smooth" });
});

controls.hidden = false;
toolbar.hidden = false;
strip.hidden = false;
renderThumbnails();
