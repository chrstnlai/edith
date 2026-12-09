const overlay = document.getElementById("overlay");
const enter = document.getElementById("enter");
const list = document.getElementById("list");
const frame = document.getElementById("frame");
const loading = document.getElementById("loading");
const nowIndex = document.getElementById("now-index");
const nowTitle = document.getElementById("now-title");
const nowNote = document.getElementById("now-note");
const back = document.getElementById("back");
const pause = document.getElementById("pause");
const next = document.getElementById("next");
const seek = document.getElementById("seek");
const seekTime = document.getElementById("seek-time");
const seekDuration = document.getElementById("seek-duration");
const cornerPhoto = document.querySelector(".corner-photo");
const cornerDefault = {
  src: "images/edith-corner.png",
  alt: "Edith holding a slice of pizza",
};
const cornerHeart = {
  src: "images/my-heart.png",
  alt: "Edith and Christine hugging",
};
const cornerDnm = {
  src: "images/dnm.png",
  alt: "Edith smiling beside a bass",
};
const cornerIWant = {
  src: "images/i-want.png",
  alt: "Edith in a cream puffer jacket and fuzzy hat",
};
const cornerLookingUp = {
  src: "images/looking-up.png",
  alt: "Edith in a red Equest sweatshirt looking up",
};
const cornerCandy = {
  src: "images/candy.png",
  alt: "Edith eating dessert with a yellow spoon",
};
const cornerByTitle = {
  "My Heart Will Go On": cornerHeart,
  DNM: cornerDnm,
  "I Want": cornerIWant,
  "Are You Looking Up": cornerLookingUp,
  Candy: cornerCandy,
};
let seeking = false;

document.getElementById("kicker").textContent = SITE.kicker || "";
const overlayTitle = document.getElementById("overlay-title");
const titleWords = SITE.title.trim().split(/\s+/);
const titleLast = titleWords.pop();
overlayTitle.replaceChildren(titleWords.join(" "));
if (titleLast) {
  overlayTitle.append(document.createElement("br"), titleLast);
}
document.getElementById("dedication").textContent = SITE.dedication;
const signature = document.getElementById("signature");
signature.replaceChildren();
const credit = document.createElement("span");
credit.className = "signature-line";
credit.textContent = SITE.credit;
const creditName = document.createElement("span");
creditName.className = "signature-name";
creditName.textContent = SITE.creditName;
signature.append(credit, creditName);
enter.textContent = SITE.enter;
document.title = "mk.geedith";
document.body.classList.add("covered");

let current = 0;

function pad(n) {
  return String(n).padStart(2, "0");
}

function youtubeId(url) {
  try {
    const parsed = new URL(url, window.location.href);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return parsed.pathname.split("/").filter(Boolean)[0] || null;
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      if (parsed.pathname.startsWith("/embed/")) return parsed.pathname.split("/")[2] || null;
      if (parsed.pathname.startsWith("/shorts/")) return parsed.pathname.split("/")[2] || null;
      return parsed.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

function showTrack(index, play = true) {
  current = index;
  const track = PLAYLIST[index];
  nowIndex.textContent = pad(index + 1);
  nowTitle.textContent = track.title;
  nowNote.textContent = track.note || "";
  nowNote.hidden = !track.note;
  const corner = cornerByTitle[track.title] || cornerDefault;
  cornerPhoto.src = corner.src;
  cornerPhoto.alt = corner.alt;

  const buttons = list.querySelectorAll(".track");
  buttons.forEach((button, i) => {
    if (i === index) {
      button.setAttribute("aria-current", "true");
      button.scrollIntoView({ block: "nearest" });
    } else button.removeAttribute("aria-current");
  });

  frame.querySelectorAll("video, iframe").forEach((el) => el.remove());
  setLoading(false);
  syncTransport();
  const src = (track.video || "").trim();
  if (!src || !play) return;
  setLoading(true);

  const id = youtubeId(src);
  if (id) {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    iframe.title = track.title;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    frame.append(iframe);
    return;
  }

  const video = document.createElement("video");
  video.controls = false;
  video.autoplay = true;
  video.playsInline = true;
  video.setAttribute("aria-label", track.title);
  video.addEventListener("play", syncTransport);
  video.addEventListener("pause", syncTransport);
  video.addEventListener("waiting", () => setLoading(true));
  video.addEventListener("playing", () => setLoading(false));
  video.addEventListener("canplay", () => setLoading(false));
  video.addEventListener("error", () => setLoading(false));
  video.addEventListener("ended", () => {
    if (current < PLAYLIST.length - 1) showTrack(current + 1);
    else syncTransport();
  });
  video.addEventListener("click", togglePlay);
  video.addEventListener("timeupdate", syncSeek);
  video.addEventListener("loadedmetadata", syncSeek);
  video.addEventListener("durationchange", syncSeek);
  video.src = src;
  frame.append(video);
  if (video.readyState >= 3) setLoading(false);
  syncTransport();
}

function currentVideo() {
  return frame.querySelector("video");
}

function setLoading(on) {
  loading.hidden = !on;
}

function togglePlay() {
  const video = currentVideo();
  if (!video) return;
  if (video.paused) video.play();
  else video.pause();
}

function syncTransport() {
  back.disabled = current <= 0;
  next.disabled = current >= PLAYLIST.length - 1;
  const video = currentVideo();
  if (!video) {
    pause.disabled = true;
    pause.textContent = "pause";
    pause.setAttribute("aria-label", "Pause");
    syncSeek();
    return;
  }
  pause.disabled = false;
  const playing = !video.paused;
  pause.textContent = playing ? "pause" : "play";
  pause.setAttribute("aria-label", playing ? "Pause" : "Play");
  syncSeek();
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remainder = String(total % 60).padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function syncSeek() {
  const video = currentVideo();
  if (!video || !Number.isFinite(video.duration)) {
    seek.disabled = true;
    seek.max = 0;
    seek.value = 0;
    seekTime.textContent = "0:00";
    seekDuration.textContent = "0:00";
    return;
  }
  seek.disabled = false;
  seek.max = video.duration;
  if (!seeking) seek.value = video.currentTime;
  seekTime.textContent = formatTime(seeking ? Number(seek.value) : video.currentTime);
  seekDuration.textContent = formatTime(video.duration);
}

PLAYLIST.forEach((track, index) => {
  if (track.encore) {
    const divider = document.createElement("li");
    divider.className = "encore";
    divider.textContent = "Encore";
    list.append(divider);
  }

  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "track";
  if ((track.video || "").trim()) button.classList.add("has-video");

  const num = document.createElement("span");
  num.className = "num";
  num.textContent = pad(index + 1);

  const name = document.createElement("span");
  name.className = "name";
  name.textContent = track.title;
  if (track.note) {
    const note = document.createElement("span");
    note.className = "note";
    note.textContent = track.note;
    name.append(note);
  }

  const mark = document.createElement("span");
  mark.className = "mark";
  mark.setAttribute("aria-hidden", "true");

  button.append(num, name, mark);
  button.addEventListener("click", () => showTrack(index));
  item.append(button);
  list.append(item);
});

showTrack(0, false);

back.addEventListener("click", () => {
  if (current > 0) showTrack(current - 1);
});

pause.addEventListener("click", togglePlay);

next.addEventListener("click", () => {
  if (current < PLAYLIST.length - 1) showTrack(current + 1);
});

seek.addEventListener("pointerdown", () => {
  seeking = true;
});

seek.addEventListener("input", () => {
  const video = currentVideo();
  if (!video) return;
  seeking = true;
  video.currentTime = Number(seek.value);
  seekTime.textContent = formatTime(Number(seek.value));
});

seek.addEventListener("change", () => {
  seeking = false;
  syncSeek();
});

function openPlaylist() {
  overlay.classList.add("is-gone");
  overlay.inert = true;
  document.body.classList.remove("covered");
  showTrack(0);
}

overlay.addEventListener("click", openPlaylist);

document.addEventListener("keydown", (event) => {
  if (!overlay.classList.contains("is-gone")) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPlaylist();
    }
    return;
  }

  if (event.key === " " || event.code === "Space") {
    if (event.repeat) return;
    event.preventDefault();
    togglePlay();
    return;
  }

  if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    event.preventDefault();
    if (current > 0) showTrack(current - 1);
  } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    event.preventDefault();
    if (current < PLAYLIST.length - 1) showTrack(current + 1);
  }
});
