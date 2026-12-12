(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const menuButton = document.querySelector(".menu-toggle");
  const navLinks = Array.from(header.querySelectorAll(".site-nav a"));
  const chapters = navLinks.map(link => document.querySelector(link.hash));
  const paperSound = document.querySelector("#chapter-cue");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  paperSound.volume = 0.35;

  function setMenu(open) {
    header.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  }

  header.classList.add("menu-ready");
  menuButton.hidden = false;
  menuButton.addEventListener("click", () => setMenu(!header.classList.contains("menu-open")));

  function updateNavigation() {
    const threshold = header.offsetHeight + 0.28 * innerHeight;
    let active = 0;
    chapters.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) active = index;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) active = chapters.length - 1;
    if (navLinks[active].hasAttribute("aria-current")) return;
    navLinks.forEach(link => link.removeAttribute("aria-current"));
    navLinks[active].setAttribute("aria-current", "location");
  }

  window.addEventListener("scroll", updateNavigation, { passive: true });
  window.addEventListener("resize", updateNavigation);
  window.addEventListener("load", updateNavigation);
  updateNavigation();

  document.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (link || !header.contains(event.target)) setMenu(false);
    if (!link || !link.getAttribute("href")?.startsWith("#") ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.hash !== location.hash) {
      paperSound.currentTime = 0;
      paperSound.play().catch(() => {});
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && header.classList.contains("menu-open")) {
      setMenu(false);
      menuButton.focus();
    }
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
        event.shiftKey || document.querySelector("dialog[open]") ||
        event.target.closest("a,button,summary,video,input,select,textarea,[contenteditable],.scroll-viewport")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const current = navLinks.findIndex(link => link.hasAttribute("aria-current"));
    const target = navLinks[current + (event.key === "ArrowLeft" ? -1 : 1)];
    if (target) {
      event.preventDefault();
      target.click();
    }
  });

  const film = document.querySelector("#project-film");
  const timeline = document.querySelector(".film-chapters");
  const moments = Array.from(timeline.querySelectorAll("button"));

  function updateMoment() {
    const current = moments.filter(button => Number(button.dataset.time) <= film.currentTime).pop();
    if (!current || current.hasAttribute("aria-current")) return;
    moments.forEach(button => button.removeAttribute("aria-current"));
    current.setAttribute("aria-current", "time");
  }

  timeline.hidden = false;
  timeline.addEventListener("click", event => {
    const moment = event.target.closest("[data-time]");
    if (!moment) return;
    film.currentTime = Number(moment.dataset.time);
    film.play().catch(() => {});
    if (film.getBoundingClientRect().top < header.offsetHeight) {
      film.closest("figure").scrollIntoView({ block: "start" });
    }
  });
  film.addEventListener("timeupdate", updateMoment);
  updateMoment();

  // Respect explicit pauses when the visitor scrolls away and comes back.
  let autoPlay = !reducedMotion.matches && ["", "#top", "#overview", "#film"].includes(location.hash);
  const filmVisibility = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      film.pause();
    } else if (autoPlay && entry.intersectionRatio >= 0.18 && !document.querySelector("dialog[open]")) {
      autoPlay = false;
      film.play().catch(error => {
        // Some browsers require muted autoplay even for this silent film.
        if (error.name === "NotAllowedError" && !document.querySelector("dialog[open]")) {
          film.muted = true;
          film.play().catch(() => {});
        }
      });
    }
  }, { threshold: [0, 0.18] });
  film.addEventListener("play", () => { autoPlay = false; });
  filmVisibility.observe(film);

  const steps = Array.from(document.querySelectorAll(".method-steps details"));
  const diagrams = document.querySelectorAll(".method-figures figure");
  function showDiagram(index) {
    steps.forEach((step, position) => {
      step.open = position === index;
      diagrams[position].hidden = position !== index;
    });
  }
  steps.forEach((step, index) => {
    step.querySelector("summary").addEventListener("click", event => {
      event.preventDefault();
      showDiagram(index);
    });
  });
  showDiagram(0);

  const copy = document.querySelector("#copy-bib");
  const citation = document.querySelector("#bibtex");
  const feedback = copy.querySelector("span");
  let resetLabel;
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(citation.textContent);
      feedback.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(citation);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = "Select & copy";
    }
    clearTimeout(resetLabel);
    resetLabel = setTimeout(() => { feedback.textContent = "Copy BibTeX"; }, 2600);
  });
})();
