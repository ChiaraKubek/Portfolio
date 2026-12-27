const bed = document.querySelector(".flower-bed");
const target = document.getElementById("diela");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function shuffle(items) {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function scatterFlowers(root) {
  const flowers = [...root.querySelectorAll(".flower")];
  const slots = shuffle(flowers.map((_, index) => index));

  flowers.forEach((flower, index) => {
    const lane = ((slots[index] + 0.5) / flowers.length) * 94 + 3;
    const x = Math.min(97.5, Math.max(1.8, lane + rand(-2.4, 2.4)));
    flower.style.setProperty("--x", `${x.toFixed(2)}%`);
    flower.style.setProperty("--b", `${rand(0.15, 2.15).toFixed(2)}rem`);
  });
}

function prepareFlowers(root) {
  const flowers = [...root.querySelectorAll(".flower")];
  const order = shuffle(flowers);
  const span = 980;

  flowers.forEach((flower) => {
    const x = Number.parseFloat(flower.style.getPropertyValue("--x")) || 50;
    const outward = x < 50 ? -1 : 1;
    const spread = Math.abs(50 - x) / 50;
    flower.style.setProperty("--dx", `${(outward * rand(16, 40 + spread * 32)).toFixed(1)}px`);
    flower.style.setProperty("--dy", `${(-rand(145, 270)).toFixed(1)}px`);
    flower.style.setProperty("--rot", `${rand(-22, 22).toFixed(1)}deg`);
    flower.style.setProperty("--duration", `${rand(2.35, 3.05).toFixed(2)}s`);
  });

  order.forEach((flower, slot) => {
    const even = (slot / Math.max(1, order.length - 1)) * span;
    const delay = Math.max(0, even + rand(-18, 18));
    flower.style.setProperty("--delay", `${delay.toFixed(0)}ms`);
  });
}

if (bed) scatterFlowers(bed);

if (bed && target && !reduceMotion && "IntersectionObserver" in window) {
  prepareFlowers(bed);

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      bed.classList.add("is-drifting");
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0 }
  );

  observer.observe(target);
}
