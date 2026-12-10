/* Bottom ticker. The status lines scroll the full width of the bar at the
   original marquee speed. No letter-by-letter typing.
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
  track.style.paddingLeft = "";
  track.style.transform = "";
  track.style.transition = "";

  var frag = document.createDocumentFragment();
  headlines.forEach(function (line, i) {
    if (i) frag.appendChild(document.createTextNode("   •   "));
    var prompt = document.createElement("span");
    prompt.textContent = "> ";
    prompt.style.opacity = "0.7";
    frag.appendChild(prompt);
    frag.appendChild(document.createTextNode(line));
  });
  track.replaceChildren(frag);

  track.style.animation = "none";
  void track.offsetWidth;
  track.style.animation = "";
})();
