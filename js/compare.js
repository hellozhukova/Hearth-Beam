/**
 * Before/after comparison slider.
 * A native <input type="range"> covers the image, so it works with mouse,
 * touch and keyboard (arrow keys, Home/End, Page Up/Down) out of the box.
 */

export function initCompare(root = document) {
  root.querySelectorAll('.compare').forEach((compare) => {
    const range = compare.querySelector('.compare__range');
    if (!range) return;

    const update = () => {
      const value = Number(range.value);
      compare.style.setProperty('--pos', `${value}%`);
      range.setAttribute('aria-valuetext', `${value}% before photo, ${100 - value}% after photo`);
    };

    range.addEventListener('input', update);
    update();
  });
}
