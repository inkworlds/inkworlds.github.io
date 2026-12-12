(() => {
  "use strict";

  // Labels describe the views in each collection. The two sets have distinct source frames.
  const collections = {
    slow: {
      label: "InkWorld",
      scenes: [
        "The misty shore", "Peaks in blue ink", "The far bank", "Willows by the bridge",
        "A village in the pines", "Crossing the lake", "Sails in the distance",
        "A rocky headland", "Boats in the gorge", "Through the pass", "The valley path",
        "Beyond the river bend", "Hillside gardens", "The cliff path"
      ]
    },
    quick: {
      label: "Standard MSE",
      scenes: [
        "The mountain path", "A narrow gorge", "A courtyard in the pines", "Jade pinnacles",
        "Boats in the mist", "Wooded slopes", "Snow on the river",
        "River rapids", "Beneath the cliffs", "The riverside hut", "Mountain shadows",
        "Pavilions in the hills", "Autumn light", "The mountain ridge"
      ]
    }
  };
  const gallery = document.querySelector("#gallery");
  const group = document.querySelector(".collection-switch");
  const galleryFooter = document.querySelector(".gallery-footer");
  const status = document.querySelector(".gallery-status");
  const previousPage = document.querySelector("#earlier-scenes");
  const nextPage = document.querySelector("#later-scenes");
  const dialog = document.querySelector("#theater");
  const player = document.querySelector("#example-player");
  const title = document.querySelector("#scene-title");
  const detail = document.querySelector("#scene-detail");
  const speeds = dialog.querySelectorAll("[data-speed]");
  const playerArrows = dialog.querySelector(".gallery-actions");
  const replay = document.querySelector(".watch-controls");
  const film = document.querySelector("#project-film");
  const pageSize = 7;
  const canPreview = matchMedia("(hover: hover) and (pointer: fine)");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let collection = "slow";
  let first = 0;
  let selected = 0;
  let rate = 1;
  let inView = false;
  let previewTimer;

  // Only one compact preview can play. Full-size files load on explicit selection.
  const preview = document.createElement("video");
  preview.loop = true;
  preview.muted = true;
  preview.playsInline = true;
  preview.setAttribute("aria-hidden", "true");
  preview.addEventListener("playing", () => preview.classList.add("ready"));

  function stopPreview() {
    clearTimeout(previewTimer);
    preview.pause();
    preview.classList.remove("ready");
    preview.remove();
    preview.removeAttribute("src");
    preview.load();
  }

  function previewScene(button) {
    clearTimeout(previewTimer);
    if (!inView || dialog.open || reduceMotion.matches || navigator.connection?.saveData || document.hidden) return;
    if (!button || button === preview.parentElement) return;
    previewTimer = setTimeout(() => {
      preview.classList.remove("ready");
      preview.src = `static/art/previews/${collection}/${button.dataset.index}.mp4`;
      button.append(preview);
      preview.play().catch(() => {});
    }, 150);
  }

  const visible = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) previewScene(gallery.firstElementChild);
    else stopPreview();
  });
  visible.observe(gallery);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPreview();
    else previewScene(gallery.firstElementChild);
  });

  function renderGallery() {
    stopPreview();
    const { label, scenes } = collections[collection];
    const end = Math.min(first + pageSize, scenes.length);
    const fragment = document.createDocumentFragment();
    for (let index = first; index < end; index++) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "scene";
      button.dataset.index = index;
      button.setAttribute("aria-label", `Play ${scenes[index]}, ${label}`);
      button.setAttribute("aria-haspopup", "dialog");
      const image = document.createElement("img");
      image.alt = "";
      image.loading = "lazy";
      image.src = `static/art/demos/${collection}/${index}.webp`;
      const name = document.createElement("span");
      name.className = "scene-label";
      name.textContent = scenes[index];
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = '<use href="#play"/>';
      name.append(icon);
      button.append(image, name);
      button.addEventListener("pointerenter", () => {
        if (canPreview.matches) previewScene(button);
      });
      button.addEventListener("focus", () => previewScene(button));
      button.addEventListener("click", () => openScene(index));
      fragment.append(button);
    }
    gallery.replaceChildren(fragment);
    previousPage.disabled = first === 0;
    nextPage.disabled = end === scenes.length;
    status.textContent = `${label} · ${first + 1}–${end} of ${scenes.length}`;
    previewScene(gallery.firstElementChild);
  }

  function changePage(start) {
    first = start;
    renderGallery();
    if (gallery.getBoundingClientRect().top < 0) {
      document.querySelector("#demos").scrollIntoView({ block: "start" });
    }
  }

  group.addEventListener("click", event => {
    const target = event.target.closest("button[data-collection]");
    if (!target || target.dataset.collection === collection) return;
    collection = target.dataset.collection;
    group.querySelectorAll("button").forEach(option => {
      option.setAttribute("aria-pressed", String(option === target));
    });
    changePage(0);
  });
  previousPage.addEventListener("click", () => changePage(first - pageSize));
  nextPage.addEventListener("click", () => changePage(first + pageSize));
  gallery.addEventListener("pointerleave", () => previewScene(gallery.firstElementChild));
  group.hidden = false;
  galleryFooter.hidden = false;
  renderGallery();

  function updateSpeed(value) {
    rate = value;
    player.defaultPlaybackRate = rate;
    player.playbackRate = rate;
    speeds.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.speed) === rate)));
  }

  function showVideo(source, poster, heading, description) {
    if (!dialog.open) {
      stopPreview();
      film.pause();
      dialog.showModal();
    }
    title.textContent = heading;
    detail.textContent = description;
    player.setAttribute("aria-label", heading);
    if (poster) player.poster = poster;
    else player.removeAttribute("poster");
    player.src = source;
    updateSpeed(rate);
    player.play().catch(() => {});
  }

  function openScene(index) {
    const { label, scenes } = collections[collection];
    selected = (index + scenes.length) % scenes.length;
    playerArrows.hidden = false;
    showVideo(
      `static/videos/${collection}/${selected}.mp4`,
      `static/art/demos/${collection}/${selected}.webp`,
      scenes[selected],
      `${label} · ${selected + 1} of ${scenes.length} · 5 s`
    );
  }

  replay.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    playerArrows.hidden = true;
    showVideo(replay.href, null, "Camera control replay", "Follow W for forward motion and W + D for a diagonal path.");
  });

  document.querySelector("#prev-video").addEventListener("click", () => openScene(selected - 1));
  document.querySelector("#next-video").addEventListener("click", () => openScene(selected + 1));
  document.querySelector("#close-theater").addEventListener("click", () => dialog.close());
  speeds.forEach(button => {
    button.addEventListener("click", () => updateSpeed(Number(button.dataset.speed)));
  });
  player.addEventListener("ratechange", () => {
    if (player.readyState && player.playbackRate !== rate) updateSpeed(player.playbackRate);
  });
  dialog.addEventListener("keydown", event => {
    if (playerArrows.hidden || event.target === player || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    openScene(selected + (event.key === "ArrowLeft" ? -1 : 1));
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    player.pause();
    player.removeAttribute("src");
    player.load();
    previewScene(gallery.firstElementChild);
  });
})();

(() => {
  "use strict";

  const viewer = document.querySelector(".viewer");
  const viewport = document.querySelector(".scroll-viewport");
  const painting = document.querySelector("#painting");
  const choices = document.querySelectorAll(".scroll-picker a");
  const slider = document.querySelector("#scroll-slider");
  const finder = document.querySelector(".viewfinder");
  const track = document.querySelector(".scroll-position");
  const full = document.querySelector("#full-scroll");
  const tip = document.querySelector("#scroll-tip");
  let position = 0;
  let drag = null;

  function setPosition(fraction) {
    position = Math.max(0, Math.min(fraction, 1));
    const available = viewport.scrollWidth - viewport.clientWidth;
    viewport.scrollLeft = available * position;
    updateFinder();
  }

  function updateFinder() {
    const width = viewport.scrollWidth;
    const span = viewport.clientWidth;
    if (!width || width <= span) return;
    position = viewport.scrollLeft / (width - span);
    finder.style.width = 100 * span / width + "%";
    finder.style.left = 100 * viewport.scrollLeft / width + "%";
    slider.value = Math.round(position * slider.max);
    slider.setAttribute("aria-valuetext", Math.round(position * 100) + "%");
  }

  function selectScroll(link) {
    const name = link.querySelector("cite").textContent;
    choices.forEach(choice => {
      if (link === choice) choice.setAttribute("aria-current", "true");
      else choice.removeAttribute("aria-current");
    });
    const initialPosition = Number(link.dataset.start) / 100;
    tip.textContent = "Loading " + name + "…";
    full.href = link.href;
    painting.alt = name;
    slider.disabled = true;
    viewport.setAttribute("aria-busy", "true");
    painting.onload = () => {
      track.style.backgroundImage = `url("${link.href}")`;
      slider.disabled = false;
      viewport.setAttribute("aria-busy", "false");
      setPosition(initialPosition);
      tip.textContent = "Drag the painting or move the slider to explore.";
    };
    painting.onerror = () => {
      viewport.setAttribute("aria-busy", "false");
      tip.textContent = "The image could not load. Open the full scroll or select it again.";
    };
    painting.src = link.href;
  }

  // Reserve space before a long anchor jump, even while the full scroll loads.
  viewer.hidden = false;
  slider.disabled = true;
  const lazyLoad = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    lazyLoad.disconnect();
    selectScroll(choices[0]);
  }, { rootMargin: "500px 0px" });
  lazyLoad.observe(document.querySelector("#dataset"));

  choices.forEach(link => link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    lazyLoad.disconnect();
    selectScroll(link);
  }));

  slider.addEventListener("input", () => setPosition(Number(slider.value) / slider.max));
  viewport.addEventListener("scroll", updateFinder, { passive: true });
  viewport.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    drag = { x: event.clientX, scrollLeft: viewport.scrollLeft };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add("dragging");
  });
  viewport.addEventListener("pointermove", event => {
    if (drag) viewport.scrollLeft = drag.scrollLeft + drag.x - event.clientX;
  });
  viewport.addEventListener("lostpointercapture", () => {
    drag = null;
    viewport.classList.remove("dragging");
  });
  viewport.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Home" || event.key === "End") setPosition(event.key === "Home" ? 0 : 1);
    else viewport.scrollLeft += (event.key === "ArrowLeft" ? -1 : 1) * viewport.clientWidth * .25;
  });
  new ResizeObserver(() => {
    if (!slider.disabled && painting.naturalWidth) setPosition(position);
  }).observe(viewport);
})();
