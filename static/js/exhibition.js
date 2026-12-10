(() => {
  "use strict";

  const root = document.documentElement;
  const exhibition = document.querySelector("#exhibition");
  const main = document.querySelector("#main");
  const film = document.querySelector("#project-film");
  const preview = document.querySelector("#example-player");
  const chapterCue = document.querySelector("#chapter-cue");
  chapterCue.volume = 0.35;
  const chapters = Array.from(main.querySelectorAll("[data-panel]"));
  const nav = Array.from(exhibition.querySelectorAll(".site-nav a"));
  const rail = document.querySelector(".chapter-rail");
  const previous = document.querySelector("#chapter-prev");
  const next = document.querySelector("#chapter-next");
  const count = document.querySelector("#chapter-count");
  const curtain = document.querySelector("#scroll-curtain");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let current = 0;
  let transitioning = false;
  let pendingLocation = false;

  function chapterIndex(hash) {
    return chapters.findIndex((chapter) => `#${chapter.id}` === hash);
  }

  function requestedChapter() {
    return Math.max(0, chapterIndex(location.hash));
  }

  function select(index, focus) {
    current = index;
    chapters.forEach((chapter, position) => { chapter.hidden = position !== index; });
    nav.forEach((link, position) => {
      if (position === index) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
    previous.disabled = index === 0;
    next.disabled = index === chapters.length - 1;
    if (previous.disabled) previous.removeAttribute("aria-label");
    else previous.setAttribute("aria-label", `Previous chapter: ${nav[index - 1].textContent.trim()}`);
    if (next.disabled) next.removeAttribute("aria-label");
    else next.setAttribute("aria-label", `Next chapter: ${nav[index + 1].textContent.trim()}`);

    const twoDigits = (value) => String(value).padStart(2, "0");
    count.textContent = `${twoDigits(index + 1)} / ${twoDigits(chapters.length)}`;
    count.setAttribute("aria-label", `Chapter ${index + 1} of ${chapters.length}`);
    main.scrollTop = 0;
    if (focus) {
      const heading = document.getElementById(chapters[index].getAttribute("aria-labelledby"));
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  async function turnPage(change, backwards) {
    if (transitioning) return;
    transitioning = true;
    const animate = !reduceMotion.matches && typeof curtain.animate === "function";
    const sign = backwards ? -1 : 1;
    const start = `translateX(${sign * 102}%)`;
    const end = `translateX(${-sign * 102}%)`;

    try {
      if (animate) {
        curtain.hidden = false;
        await curtain.animate(
          [{ transform: start }, { transform: "translateX(0)" }],
          { duration: 260, easing: "cubic-bezier(.65,.05,.35,1)", fill: "forwards" }
        ).finished;
      }

      change();

      if (animate) {
        const revealed = chapters[current];
        revealed.animate(
          [{ opacity: 0.7, transform: `translateX(${sign * 15}px)` }, { opacity: 1, transform: "none" }],
          { duration: 360, easing: "ease-out" }
        );
        await curtain.animate(
          [{ transform: "translateX(0)" }, { transform: end }],
          { duration: 330, easing: "cubic-bezier(.42,0,.24,1)", fill: "forwards" }
        ).finished;
      }
    } finally {
      curtain.hidden = true;
      curtain.getAnimations?.().forEach((animation) => animation.cancel());
      transitioning = false;
      if (pendingLocation) {
        pendingLocation = false;
        followLocation();
      }
    }
  }

  function goTo(index, updateHistory = true) {
    if (index < 0 || index >= chapters.length || index === current || transitioning) return;
    film.pause();
    preview.pause();
    chapterCue.currentTime = 0;
    chapterCue.play().catch(() => {
      // Browser audio restrictions must never delay navigation.
    });
    void turnPage(() => {
      if (updateHistory) history.pushState(null, "", `#${chapters[index].id}`);
      select(index, true);
    }, index < current);
  }

  function followLocation() {
    if (transitioning) {
      pendingLocation = true;
      return;
    }
    goTo(requestedChapter(), false);
  }

  exhibition.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

    const index = chapterIndex(link.getAttribute("href"));
    if (index < 0) return;
    event.preventDefault();
    goTo(index);
  });

  previous.addEventListener("click", () => goTo(current - 1));
  next.addEventListener("click", () => goTo(current + 1));

  document.addEventListener("keydown", (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.target.closest("a, button, input, select, textarea, video, [contenteditable]")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      goTo(current + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });

  window.addEventListener("hashchange", followLocation);
  root.classList.add("deck-ready");
  rail.hidden = false;
  select(requestedChapter(), false);
  root.classList.remove("deck-pending");
  window.scrollTo(0, 0);

  if (chapters[current].id === "film") {
    film.play().catch(() => {
      // If audible autoplay is blocked, the native play button remains available.
    });
  }
})();
