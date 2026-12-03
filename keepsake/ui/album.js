const { photos, letter } = JSON.parse(document.getElementById("gift-data").textContent);
const byId = (name) => document.getElementById(name);
const greeting = byId("greeting");
const album = byId("album");
const letterView = byId("letter");
const picture = byId("picture");
const missing = byId("missing");
const nextLabel = byId("next-label");
const position = byId("position");
const previous = byId("previous");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

let index = 0;
let activeImage;
let nextImage;
let transition;
let opening = false;
let touchStart;

if (photos.length) {
  nextImage = byId("peek");
  nextImage.src = photos[0].url;
  byId("back").hidden = false;
}
for (const paragraph of letter.trim().split(/\r?\n\s*\r?\n/)) {
  const p = document.createElement("p");
  p.textContent = paragraph;
  byId("letter-text").append(p);
}

function show(view, focusTarget) {
  for (const section of [greeting, album, letterView]) section.hidden = section !== view;
  focusTarget.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function showPhoto(newIndex, animate = false) {
  const direction = newIndex >= index ? 1 : -1;
  const photo = photos[newIndex];
  const url = new URL(photo.url, location.href).href;
  const image = nextImage?.src === url ? nextImage : new Image();
  index = newIndex;
  activeImage?.remove();
  activeImage = image;
  image.removeAttribute("id");
  image.alt = photo.alt;
  image.draggable = false;
  missing.hidden = true;
  image.hidden = false;
  image.onerror = () => {
    if (activeImage !== image) return;
    image.hidden = true;
    missing.textContent = [photo.alt, "This photo couldn’t load."].filter(Boolean).join(" ");
    missing.hidden = false;
  };
  if (image.src !== url) image.src = url;
  picture.append(image);
  if (image.complete && !image.naturalWidth) image.onerror();
  byId("caption").textContent = photo.caption;
  position.textContent = (index + 1) + " of " + photos.length;
  previous.disabled = index === 0;
  const hasNext = index + 1 < photos.length;
  nextLabel.textContent = hasNext ? "Next" : "Read my letter";
  document.querySelector(".stack").classList.toggle("has-next", hasNext);

  transition?.cancel();
  if (animate && !reduceMotion.matches) {
    transition = byId("print").animate([
      { transform: "translateX(" + 14 * direction + "px) rotate(" + direction + "deg)", opacity: .8 },
      { transform: "translateX(0) rotate(0deg)", opacity: 1 },
    ], { duration: 210, easing: "cubic-bezier(.22,1,.36,1)" });
  }
  nextImage = undefined;
  if (hasNext) {
    nextImage = new Image();
    nextImage.src = photos[index + 1].url;
  }
}

function advance(animate) {
  if (index + 1 < photos.length) showPhoto(index + 1, animate);
  else show(letterView, letterView);
}

byId("open").addEventListener("click", (event) => {
  if (opening) return;
  opening = true;
  const open = () => {
    if (!photos.length) return show(letterView, letterView);
    show(album, position);
    showPhoto(0, event.detail !== 0);
  };
  if (reduceMotion.matches || !event.detail) open();
  else {
    greeting.classList.add("opening");
    window.setTimeout(open, 450);
  }
});
previous.addEventListener("click", (event) => {
  if (index > 0) showPhoto(index - 1, event.detail !== 0);
});
byId("next").addEventListener("click", (event) => advance(event.detail !== 0));
byId("back").addEventListener("click", () => show(album, position));
document.addEventListener("keydown", (event) => {
  if (album.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowLeft" && index > 0) {
    event.preventDefault();
    showPhoto(index - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    advance(false);
  }
});
picture.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" || !event.isPrimary) {
    touchStart = undefined;
    return;
  }
  touchStart = { x: event.clientX, y: event.clientY };
  picture.setPointerCapture(event.pointerId);
});
picture.addEventListener("pointercancel", () => { touchStart = undefined; });
picture.addEventListener("pointerup", (event) => {
  if (!touchStart) return;
  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  touchStart = undefined;
  if (Math.abs(dx) < 45 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
  if (dx < 0) advance(true);
  else if (index > 0) showPhoto(index - 1, true);
});
