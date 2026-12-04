import { pixelWave } from "./pixel-wave";

// Snapshot tiles (src/components/snapshots/): Pixel Wave plays once as it comes into view and again under the pointer, and a
// clip plays only while it's in view. With reduced motion, the words rest resolved and clips show their poster.

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function resetWave(container: HTMLElement) {
  container.querySelectorAll<HTMLElement>("[data-pw-char]").forEach((wrapper) => {
    const pixel = wrapper.querySelector<HTMLElement>("[data-pw-pixel]");
    const sans = wrapper.querySelector<HTMLElement>("[data-pw-sans]");
    if (!pixel || !sans) return;
    sans.style.opacity = "0";
    pixel.style.opacity = "1";
    pixel.textContent = sans.textContent;
  });
}

function resolveWave(container: HTMLElement) {
  container.querySelectorAll<HTMLElement>("[data-pw-pixel]").forEach((el) => {
    el.style.opacity = "0";
  });
  container.querySelectorAll<HTMLElement>("[data-pw-sans]").forEach((el) => {
    el.style.opacity = "1";
  });
}

function playWave(container: HTMLElement) {
  if (container.dataset.animating === "true") return;
  container.dataset.animating = "true";
  resetWave(container);
  pixelWave(container, 0);
  const duration = container.querySelectorAll("[data-pw-char]").length * 80 + 700;
  window.setTimeout(() => {
    container.dataset.animating = "false";
  }, duration);
}

function initPixelWaves() {
  document.querySelectorAll<HTMLElement>('[data-pixel-wave="snapshot-pixel-wave"]').forEach((container) => {
    if (container.dataset.snapshotReady === "true") return;
    container.dataset.snapshotReady = "true";
    resolveWave(container);
    if (reducedMotion()) return;

    container.closest("a")?.addEventListener("pointerenter", () => playWave(container));
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        playWave(container);
      },
      { threshold: 0.6 },
    );
    observer.observe(container);
  });
}

function initClips() {
  document.querySelectorAll<HTMLVideoElement>("[data-snapshot-clip]").forEach((video) => {
    if (video.dataset.snapshotReady === "true") return;
    video.dataset.snapshotReady = "true";
    if (reducedMotion()) return;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }).observe(video);
  });
}

function initSnapshots() {
  initPixelWaves();
  initClips();
}

initSnapshots();
document.addEventListener("astro:after-swap", initSnapshots);
