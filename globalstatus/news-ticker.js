/* Bottom ticker. Types one headline, then carries it to the right edge of the bar.
   The bar keeps its font and colors. Layer counts must not replace this text. */
(function () {
  var headlines = [
    "Power outages expand across region as storm moves in",
    "Multiple counties report widespread internet outages",
    "Live air traffic layer updated with 900+ aircraft",
    "Global conflict tracker showing elevated activity",
    "Earthquake detected off the coast of Japan",
    "Scanner feed active across 400+ channels"
  ];
  var track = document.getElementById("status-track");
  if (!track) return;
  track.dataset.news = "1";
  track.style.animation = "none";
  track.style.paddingLeft = "0";
  track.style.transform = "translateX(0)";

  var prompt = document.createElement("span");
  prompt.textContent = "> ";
  prompt.style.opacity = "0.7";
  var textEl = document.createElement("span");
  var cursor = document.createElement("span");
  cursor.textContent = "|";
  cursor.style.display = "inline-block";
  cursor.style.width = "8px";
  cursor.style.marginLeft = "1px";
  track.replaceChildren(prompt, textEl, cursor);

  var cursorOn = true;
  setInterval(function () {
    cursorOn = !cursorOn;
    cursor.style.opacity = cursorOn ? "1" : "0";
  }, 500);

  var index = 0;
  var charIndex = 0;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function nextHeadline() {
    track.style.transition = "none";
    track.style.transform = "translateX(0)";
    textEl.textContent = "";
    charIndex = 0;
    index = (index + 1) % headlines.length;
    typeHeadline();
  }

  function slideAcross() {
    var line = track.parentElement;
    var room = Math.max(0, line.clientWidth - track.offsetWidth);
    if (reduce || room < 8) {
      setTimeout(nextHeadline, 3750);
      return;
    }
    var ms = Math.max(6000, Math.round(room / 70 * 1000));
    track.style.transition = "transform " + ms + "ms linear";
    track.style.transform = "translateX(" + room + "px)";
    setTimeout(nextHeadline, ms + 700);
  }

  function typeHeadline() {
    var current = headlines[index];
    if (charIndex < current.length) {
      textEl.textContent += current.charAt(charIndex);
      charIndex += 1;
      setTimeout(typeHeadline, 60);
    } else {
      slideAcross();
    }
  }

  typeHeadline();
})();
