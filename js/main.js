"use strict";

document.documentElement.classList.add("js");

/* Mobile menu */
const navToggle = document.querySelector(".nav-toggle");
const navigation = document.querySelector(".site-nav");

if (navToggle && navigation) {
  const setOpen = (open) => {
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    navigation.classList.toggle("is-open", open);
  };

  navToggle.addEventListener("click", () => {
    setOpen(navToggle.getAttribute("aria-expanded") !== "true");
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      navToggle.focus();
    }
  });
}

/* Footer year and resume printing */
document.querySelectorAll("[data-year]").forEach((year) => {
  year.textContent = String(new Date().getFullYear());
});

document.querySelector("[data-print]")?.addEventListener("click", () => window.print());

/* "Download Resume" in the game links to resume.html?print, which opens the
   print dialog (with its "Save as PDF" option) straight away. */
if (document.querySelector("[data-print]") && new URLSearchParams(location.search).has("print")) {
  window.addEventListener("load", () => window.print());
}

/* Scroll reveal: only elements below the fold are ever hidden, and they are
   all shown again if the observer does not report back. */
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const waiting = [...document.querySelectorAll("[data-reveal]")].filter(
    (element) => element.getBoundingClientRect().top > window.innerHeight
  );
  const showAll = () => waiting.forEach((element) => element.classList.remove("reveal-wait"));
  let observerWorks = false;

  const observer = new IntersectionObserver((entries) => {
    observerWorks = true;
    entries.forEach(({ isIntersecting, boundingClientRect, target }) => {
      // Also show anything already scrolled past, e.g. after following a #link.
      if (!isIntersecting && boundingClientRect.top > 0) return;
      target.classList.remove("reveal-wait");
      if (isIntersecting) target.classList.add("reveal-in");
      observer.unobserve(target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });

  waiting.forEach((element) => {
    element.classList.add("reveal-wait");
    observer.observe(element);
  });

  window.setTimeout(() => { if (!observerWorks) showAll(); }, 1500);
  window.addEventListener("beforeprint", showAll);
  reducedMotion.addEventListener?.("change", showAll);
}
