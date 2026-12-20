// Optional demo helper: positions the floating .fh-ui-range-value bubble.
// Form validation is handled natively in CSS via :user-invalid / :user-valid.
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".fh-ui-range").forEach((slider) => {
    const bubble = slider.nextElementSibling;
    if (!bubble || !bubble.classList.contains("fh-ui-range-value")) return;

    const min = Number(slider.min || 0);
    const max = Number(slider.max || 100);
    const sync = () => {
      const pct = max > min ? ((Number(slider.value) - min) / (max - min)) * 100 : 0;
      bubble.textContent = `${slider.value}%`;
      bubble.style.left = `${pct}%`;
    };

    sync();
    slider.addEventListener("input", sync);
    slider.addEventListener("mouseenter", () => { bubble.style.opacity = "1"; });
    slider.addEventListener("focus", () => { bubble.style.opacity = "1"; });
    slider.addEventListener("mouseleave", () => { if (document.activeElement !== slider) bubble.style.opacity = "0"; });
    slider.addEventListener("blur", () => { if (!slider.matches(":hover")) bubble.style.opacity = "0"; });
  });
});
