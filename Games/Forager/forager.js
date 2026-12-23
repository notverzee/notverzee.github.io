const canvas = document.getElementById("star-canvas");
const context = canvas.getContext("2d");
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
function drawStars() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 140; i++) {
    const x = (i * 97.31) % canvas.width;
    const y = (i * 193.17) % canvas.height;
    context.fillStyle = `rgba(255,255,255,${0.2 + ((i * 17) % 70) / 100})`;
    context.fillRect(x, y, 1.5, 1.5);
  }
}
window.addEventListener("resize", () => { resizeCanvas(); drawStars(); });
resizeCanvas();
drawStars();
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.add("revealed");
      observer.unobserve(entry.target);
    }
  }
});
document.querySelectorAll(".reveal").forEach(card => observer.observe(card));

// screenshots open full size
const view = document.querySelector(".fg-view");
if (view) {
  const big = view.querySelector("img");
  document.querySelectorAll(".fg-shot button").forEach(b => b.addEventListener("click", () => {
    big.src = b.dataset.full;
    big.alt = b.querySelector("img").alt;
    view.showModal();
  }));
  view.addEventListener("click", e => { if (e.target !== big) view.close(); });
}
