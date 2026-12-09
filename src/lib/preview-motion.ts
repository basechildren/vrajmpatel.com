/*
 * Play-once entrance for the project preview cards.
 *
 * The cards are static HTML. Only when motion is allowed do we mark them "pending"
 * (CSS moves their parts to a start state), then flip them to "play" once a card is
 * well into view, and CSS transitions carry each part to its natural state. When the
 * longest transition ends the attribute is removed, leaving the original markup.
 */
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function settle(card: HTMLElement) {
  delete card.dataset.previewMotion;
}

function play(card: HTMLElement) {
  if (card.dataset.previewMotion !== "pending") return;
  card.dataset.previewMotion = "play";
  // Longest delay + duration in the card, then hand back to the static state.
  let longest = 0;
  card.querySelectorAll<HTMLElement>("[data-pm]").forEach((el) => {
    const style = getComputedStyle(el);
    const delays = style.transitionDelay.split(",").map(parseFloat);
    const durations = style.transitionDuration.split(",").map(parseFloat);
    durations.forEach((d, i) => {
      longest = Math.max(longest, (d + (delays[i] ?? delays[0] ?? 0)) * 1000);
    });
  });
  window.setTimeout(() => settle(card), longest + 1800);
}

const cards = [...document.querySelectorAll<HTMLElement>("[data-preview-motion]")];

if (!reducedMotion.matches && "IntersectionObserver" in window && cards.length) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          observer.unobserve(entry.target);
          play(entry.target as HTMLElement);
        }
      });
    },
    { threshold: [0, 0.6] },
  );

  cards.forEach((card) => {
    // A card already on screen at load plays from the start state rather than jumping to it.
    card.dataset.previewMotion = "pending";
    observer.observe(card);
  });

  const finishAll = () =>
    cards.forEach((card) => {
      observer.unobserve(card);
      settle(card);
    });
  reducedMotion.addEventListener("change", () => reducedMotion.matches && finishAll());
  window.addEventListener("beforeprint", finishAll);
  document.addEventListener("focusin", (event) => {
    const card = (event.target as Element | null)?.closest?.<HTMLElement>("[data-preview-motion]");
    if (card) {
      observer.unobserve(card);
      settle(card);
    }
  });
}

export {};
