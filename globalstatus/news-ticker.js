/* Bottom ticker. Types one headline at a time inside the existing status line.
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
  track.style.transform = "none";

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

  function typeHeadline() {
    var current = headlines[index];
    if (charIndex < current.length) {
      textEl.textContent += current.charAt(charIndex);
      charIndex += 1;
      setTimeout(typeHeadline, 40);
    } else {
      setTimeout(function () {
        textEl.textContent = "";
        charIndex = 0;
        index = (index + 1) % headlines.length;
        typeHeadline();
      }, 2500);
    }
  }

  typeHeadline();
})();
