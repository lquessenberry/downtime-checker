/* globalbiblehistory.app only (GS-251, Will Dec 24 2026): BIBLICAL FOOTSTEPS category with the
 * JESUS layer. sites/build.py copies this file into the globalbiblehistory build only and loads it
 * between extra-layers-registry.js and extra-layers.js, so globalstatus/ and every other site never
 * contain it. Places follow the list of places Jesus visited on the about-jesus.org Jesus places map
 * (34 map markers; Mount of Olives is listed twice there) plus the four regions that page names as
 * "not shown on map" (Galilee, Judea, Perea, Samaria). Descriptions are written for this site.
 * Everything is plain text: no links of any kind.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY;
  if (!REG || !REG.layers) return;
  var KEY = "bf-jesus";
  var GROUP = "biblical-footsteps";

  // Chronological order used to sort the events on a pin card.
  var ORDER = {
    "Sept 11, 3 BC": 0, "c. 6–4 BC": 1, "c. 5–4 BC": 2, "c. 4 BC – AD 27": 3, "c. AD 6–8": 4,
    "c. AD 26–27": 5, "c. AD 27": 6, "c. AD 27–29": 7, "c. AD 28": 8, "c. AD 29": 9,
    "c. AD 29–30": 10, "AD 30 / 33": 11, "AD 30 / 33, Passion Week": 12,
    "AD 30 / 33, after the resurrection": 13
  };

  // [name, { lat, lon, region, yearStart, yearEnd }, [{ yearStart, yearEnd, dateLabel, event, scripture }, ...]]
  // Every pin and every event carries yearStart, yearEnd (negative = BC, positive = AD, no year 0)
  // and dateLabel, for a future Timeline Player.
  var PLACES = [
    ["Ein Karem (Hill Country of Judea)", { lat: 31.7667, lon: 35.1628, region: "Judea", yearStart: -6, yearEnd: -5 }, [
      { yearStart: -6, yearEnd: -5, dateLabel: "c. 6–4 BC", event: "After the angel Gabriel announces Jesus's birth, Mary journeys from Nazareth into the hill country of Judea to visit Elizabeth and Zechariah and sings the Magnificat.", scripture: "Luke 1:39-56" } ]],
    ["East (Journey of the Magi)", { lat: 32.5363, lon: 44.4208, region: "Babylonia / Persia (the East)", yearStart: -6, yearEnd: -4 }, [
      { yearStart: -6, yearEnd: -4, dateLabel: "c. 6–4 BC", event: "Wise men (Magi) from the East see Jesus's star, travel to Jerusalem asking for the newborn King of the Jews, and follow the star to Bethlehem with gifts of gold, frankincense, and myrrh before returning home by another route.", scripture: "Matthew 2:1-12" } ]],
    ["Bethlehem", { lat: 31.70539, lon: 35.20989, region: "Judea", yearStart: -3, yearEnd: -3 }, [
      { yearStart: -3, yearEnd: -3, dateLabel: "Sept 11, 3 BC", event: "Jesus is born in Bethlehem, the town of David, during the census under Caesar Augustus. Shepherds come to see him, and later wise men from the east arrive with gifts.", scripture: "Luke 2:1-20; Matthew 2:1-12; Micah 5:2" } ]],
    ["Egypt", { lat: 30.10809, lon: 31.33822, region: "Egypt", yearStart: -5, yearEnd: -4 }, [
      { yearStart: -5, yearEnd: -4, dateLabel: "c. 5–4 BC", event: "Warned in a dream that King Herod wants to kill the child, Joseph takes Mary and the infant Jesus to Egypt. After Herod dies, the family returns and settles in Nazareth.", scripture: "Matthew 2:13-23" } ]],
    ["Nazareth", { lat: 32.70693, lon: 35.30165, region: "Galilee", yearStart: -4, yearEnd: 29 }, [
      { yearStart: -4, yearEnd: 27, dateLabel: "c. 4 BC – AD 27", event: "The small Galilean town where Jesus grows up with Mary and Joseph and works as a carpenter.", scripture: "Matthew 2:23; Luke 2:39-40; Mark 6:3" },
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Jesus reads from Isaiah in the Nazareth synagogue and says the Scripture is fulfilled. The townspeople turn against him and he leaves.", scripture: "Luke 4:16-30; Matthew 13:54-58" } ]],
    ["Jerusalem", { lat: 31.77641, lon: 35.23487, region: "Judea", yearStart: 6, yearEnd: 33 }, [
      { yearStart: 6, yearEnd: 8, dateLabel: "c. AD 6–8", event: "At about twelve years old, Jesus stays behind in Jerusalem after the Passover. His parents find him in the Temple, sitting among the teachers.", scripture: "Luke 2:41-50" },
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Jesus teaches in Jerusalem at the festivals, including the Feast of Tabernacles and the Feast of Dedication.", scripture: "John 7:14; John 10:22-23" },
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, Passion Week", event: "Jesus is crucified by the Romans outside the city and is raised from the dead on the third day.", scripture: "Matthew 27-28; Luke 23-24" } ]],
    ["Jordan River", { lat: 31.76678, lon: 35.55330, region: "Jordan Valley", yearStart: 26, yearEnd: 27 }, [
      { yearStart: 26, yearEnd: 27, dateLabel: "c. AD 26–27", event: "John the Baptist baptizes Jesus in the Jordan River. The Spirit descends like a dove and a voice from heaven calls Jesus God's beloved Son.", scripture: "Matthew 3:13-17; Mark 1:9-11; Luke 3:21-22" } ]],
    ["Bethany Beyond the Jordan", { lat: 31.83753, lon: 35.54993, region: "East of the Jordan", yearStart: 26, yearEnd: 27 }, [
      { yearStart: 26, yearEnd: 27, dateLabel: "c. AD 26–27", event: "The place at the Jordan where John baptizes. John points to Jesus as the Lamb of God, and Jesus begins his public ministry, which runs from about late AD 26 to early AD 30.", scripture: "John 1:28-34" } ]],
    ["Judean Desert", { lat: 31.65171, lon: 35.32823, region: "Judea", yearStart: 26, yearEnd: 27 }, [
      { yearStart: 26, yearEnd: 27, dateLabel: "c. AD 26–27", event: "After his baptism, Jesus is led into the wilderness, where he fasts forty days and answers each of the devil's temptations with Scripture.", scripture: "Matthew 4:1-11; Mark 1:12-13; Luke 4:1-13" } ]],
    ["Cana", { lat: 32.74397, lon: 35.34164, region: "Galilee", yearStart: 27, yearEnd: 29 }, [
      { yearStart: 27, yearEnd: 27, dateLabel: "c. AD 27", event: "At a wedding in Cana, Jesus performs his first recorded miracle, turning water into wine.", scripture: "John 2:1-11" },
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "From Cana, Jesus heals the son of a royal official who is lying ill in Capernaum.", scripture: "John 4:46-54" } ]],
    ["Sychar", { lat: 32.20308, lon: 35.31192, region: "Samaria", yearStart: 27, yearEnd: 27 }, [
      { yearStart: 27, yearEnd: 27, dateLabel: "c. AD 27", event: "At Jacob's well near Sychar, Jesus talks with a Samaritan woman, offers her living water and tells her that he is the Messiah. Many Samaritans believe.", scripture: "John 4:5-42" } ]],
    ["Capernaum", { lat: 32.88067, lon: 35.57545, region: "Galilee, north shore of the Sea of Galilee", yearStart: 27, yearEnd: 29 }, [
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Jesus makes Capernaum his base in Galilee after leaving Nazareth. He calls Peter, Andrew, James and John by the lake, and later calls Matthew the tax collector.", scripture: "Matthew 4:13-22; Matthew 9:9" },
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Jesus teaches in the synagogue, drives out an unclean spirit, heals Peter's mother-in-law, heals a paralyzed man let down through the roof, and heals a centurion's servant.", scripture: "Mark 1:21-34; Mark 2:1-12; Matthew 8:5-13" },
      { yearStart: 28, yearEnd: 28, dateLabel: "c. AD 28", event: "In the synagogue Jesus gives the bread of life discourse.", scripture: "John 6:24-59" } ]],
    ["Sea of Galilee", { lat: 32.82000, lon: 35.59000, region: "Galilee", yearStart: 27, yearEnd: 33 }, [
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Jesus calms a storm while his disciples are in the boat.", scripture: "Mark 4:35-41" },
      { yearStart: 28, yearEnd: 28, dateLabel: "c. AD 28", event: "Jesus feeds about five thousand people with five loaves and two fish, then walks on the water toward the disciples' boat.", scripture: "John 6:1-21; Matthew 14:13-33; Mark 6:45-52" },
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, after the resurrection", event: "The risen Jesus appears to his disciples by the lake, shares breakfast with them and restores Peter.", scripture: "John 21:1-23" } ]],
    ["Chorazin", { lat: 32.91214, lon: 35.56264, region: "Galilee", yearStart: 27, yearEnd: 29 }, [
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Jesus performed miracles in Chorazin. He later rebukes the town, with Bethsaida and Capernaum, for not repenting.", scripture: "Matthew 11:21; Luke 10:13" } ]],
    ["Bethsaida", { lat: 32.90748, lon: 35.62660, region: "North shore of the Sea of Galilee", yearStart: 28, yearEnd: 29 }, [
      { yearStart: 28, yearEnd: 28, dateLabel: "c. AD 28", event: "Near Bethsaida, Jesus feeds the five thousand.", scripture: "Luke 9:10-17" },
      { yearStart: 29, yearEnd: 29, dateLabel: "c. AD 29", event: "A blind man is brought to Jesus, who leads him outside the village and restores his sight.", scripture: "Mark 8:22-26" } ]],
    ["Gennesaret", { lat: 32.85883, lon: 35.50970, region: "North-west shore of the Sea of Galilee", yearStart: 28, yearEnd: 28 }, [
      { yearStart: 28, yearEnd: 28, dateLabel: "c. AD 28", event: "After Jesus walks on the water, he and the disciples land at Gennesaret, where people bring the sick to him and all who touch the fringe of his cloak are healed.", scripture: "Matthew 14:34-36; Mark 6:53-56" } ]],
    ["Gadarenes (also called Gerasenes or Gergesenes)", { lat: 32.85000, lon: 35.65000, region: "East shore of the Sea of Galilee", yearStart: 27, yearEnd: 29 }, [
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Jesus calms the storm on the way across the lake, then heals a man (two men in Matthew) possessed by a legion of demons. The demons go into a herd of pigs.", scripture: "Mark 5:1-20; Matthew 8:28-34; Luke 8:26-39" } ]],
    ["Magadan", { lat: 32.84450, lon: 35.51800, region: "West shore of the Sea of Galilee", yearStart: 28, yearEnd: 28 }, [
      { yearStart: 28, yearEnd: 28, dateLabel: "c. AD 28", event: "After healing many and feeding four thousand, Jesus goes by boat to the region of Magadan.", scripture: "Matthew 15:29-39" } ]],
    ["Dalmanutha", { lat: 32.85000, lon: 35.52750, region: "West shore of the Sea of Galilee", yearStart: 28, yearEnd: 28 }, [
      { yearStart: 28, yearEnd: 28, dateLabel: "c. AD 28", event: "After feeding the four thousand, Jesus goes to the region of Dalmanutha, possibly another name for Magadan, where the Pharisees ask him for a sign.", scripture: "Mark 8:10-12" } ]],
    ["Decapolis", { lat: 32.71947, lon: 35.61670, region: "East and south-east of the Sea of Galilee", yearStart: 28, yearEnd: 28 }, [
      { yearStart: 28, yearEnd: 28, dateLabel: "c. AD 28", event: "In the Decapolis (the Ten Cities), Jesus heals a man who is deaf and can hardly speak.", scripture: "Mark 7:31-37" },
      { yearStart: 28, yearEnd: 28, dateLabel: "c. AD 28", event: "In this region Jesus feeds about four thousand people with seven loaves and a few small fish.", scripture: "Mark 8:1-9" } ]],
    ["Region of Tyre and Sidon", { lat: 33.09854, lon: 35.23866, region: "Phoenicia, north of Galilee", yearStart: 28, yearEnd: 29 }, [
      { yearStart: 28, yearEnd: 29, dateLabel: "c. AD 28–29", event: "Jesus withdraws to the region of Tyre and Sidon, where he heals the demon-possessed daughter of a Canaanite (Syrophoenician) woman because of her faith.", scripture: "Matthew 15:21-28; Mark 7:24-30" } ]],
    ["Caesarea Philippi", { lat: 33.24795, lon: 35.69462, region: "North of Galilee, at the foot of Mount Hermon", yearStart: 29, yearEnd: 29 }, [
      { yearStart: 29, yearEnd: 29, dateLabel: "c. AD 29", event: "Peter declares, \"You are the Christ.\" Jesus then tells the disciples for the first time that he will suffer, be killed and rise again.", scripture: "Matthew 16:13-28; Mark 8:27-30" },
      { yearStart: 29, yearEnd: 29, dateLabel: "c. AD 29", event: "Coming down from the mountain, Jesus heals a boy with an evil spirit that the disciples could not drive out.", scripture: "Matthew 17:14-20; Mark 9:14-29" } ]],
    ["Mount Hermon", { lat: 33.41616, lon: 35.85726, region: "North of Galilee", yearStart: 29, yearEnd: 29 }, [
      { yearStart: 29, yearEnd: 29, dateLabel: "c. AD 29", event: "Many scholars place the Transfiguration on Mount Hermon, near Caesarea Philippi. Jesus is transfigured before Peter, James and John, and a voice from heaven says, \"This is my beloved Son.\"", scripture: "Matthew 17:1-8; Mark 9:2-8; Luke 9:28-36" } ]],
    ["Mount Tabor", { lat: 32.68696, lon: 35.39091, region: "Galilee", yearStart: 29, yearEnd: 29 }, [
      { yearStart: 29, yearEnd: 29, dateLabel: "c. AD 29", event: "Other scholars place the Transfiguration on Mount Tabor, where Jesus appears in glory before Peter, James and John and talks with Moses and Elijah.", scripture: "Matthew 17:1-8; Mark 9:2-8; Luke 9:28-36" } ]],
    ["Ephraim", { lat: 31.95379, lon: 35.29913, region: "Judea, near the wilderness", yearStart: 29, yearEnd: 30 }, [
      { yearStart: 29, yearEnd: 30, dateLabel: "c. AD 29–30", event: "After Jesus raises Lazarus, the council plots to kill him. He withdraws with his disciples to a town called Ephraim and stays there for a while.", scripture: "John 11:53-54" } ]],
    ["Jericho", { lat: 31.87056, lon: 35.44361, region: "Jordan Valley", yearStart: 30, yearEnd: 33 }, [
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33", event: "On his final journey to Jerusalem, Jesus heals blind Bartimaeus near Jericho and stays at the house of Zacchaeus, the tax collector.", scripture: "Mark 10:46-52; Luke 18:35-43; Luke 19:1-10" } ]],
    ["Bethany", { lat: 31.77138, lon: 35.26161, region: "Judea, east slope of the Mount of Olives", yearStart: 29, yearEnd: 33 }, [
      { yearStart: 29, yearEnd: 30, dateLabel: "c. AD 29–30", event: "Jesus raises his friend Lazarus from the dead.", scripture: "John 11:1-44" },
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, Passion Week", event: "Six days before the Passover, Mary anoints Jesus at a dinner in Bethany.", scripture: "John 12:1-8" },
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, after the resurrection", event: "Jesus leads his disciples out as far as Bethany, blesses them and is carried up into heaven.", scripture: "Luke 24:50-51; Acts 1:9-12" } ]],
    ["Bethphage", { lat: 31.79045, lon: 35.25667, region: "Mount of Olives, near Jerusalem", yearStart: 30, yearEnd: 33 }, [
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, Passion Week", event: "At Bethphage Jesus sends two disciples to bring a donkey, and he rides it into Jerusalem as the crowds shout \"Hosanna,\" fulfilling Zechariah 9:9.", scripture: "Matthew 21:1-11; Mark 11:1-10; Luke 19:29-38" } ]],
    ["Mount of Olives", { lat: 31.77812, lon: 35.24723, region: "East of Jerusalem", yearStart: 30, yearEnd: 33 }, [
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, Passion Week", event: "Jesus teaches on the Mount of Olives, including the Olivet Discourse about the end times.", scripture: "Matthew 24:3; Luke 21:37" },
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, after the resurrection", event: "The risen Jesus ascends into heaven from the Mount of Olives, and the disciples return to Jerusalem.", scripture: "Acts 1:9-12" } ]],
    ["Temple Mount", { lat: 31.77812, lon: 35.23341, region: "Jerusalem", yearStart: 6, yearEnd: 33 }, [
      { yearStart: 6, yearEnd: 8, dateLabel: "c. AD 6–8", event: "The boy Jesus is found in the Temple, listening to the teachers and asking them questions.", scripture: "Luke 2:46" },
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Jesus visits and teaches in the Temple during his public ministry.", scripture: "John 7:14; John 8:2" },
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, Passion Week", event: "Jesus drives the merchants out of the Temple and teaches there each day. The Temple was destroyed by the Romans in AD 70.", scripture: "Matthew 21:12-13; Luke 19:45-47" } ]],
    ["Pool of Bethesda", { lat: 31.78130, lon: 35.23620, region: "Jerusalem, north of the Temple Mount", yearStart: 27, yearEnd: 29 }, [
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "At the Pool of Bethesda, Jesus heals a man who had been unable to walk for thirty-eight years.", scripture: "John 5:1-18" } ]],
    ["Gethsemane", { lat: 31.77940, lon: 35.23960, region: "Foot of the Mount of Olives, Jerusalem", yearStart: 30, yearEnd: 33 }, [
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, Passion Week", event: "After the Last Supper, Jesus prays in Gethsemane. Judas arrives with a crowd, and Jesus is betrayed with a kiss and arrested.", scripture: "Matthew 26:36-56; Mark 14:32-50; Luke 22:39-53" } ]],
    ["Gabbatha", { lat: 31.78000, lon: 35.23400, region: "Jerusalem", yearStart: 30, yearEnd: 33 }, [
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, Passion Week", event: "At the stone pavement called Gabbatha, Jesus stands trial before Pontius Pilate, the Roman governor.", scripture: "John 19:13" } ]],
    ["Golgotha (Calvary)", { lat: 31.77850, lon: 35.22970, region: "Jerusalem", yearStart: 30, yearEnd: 33 }, [
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, Passion Week", event: "Golgotha, \"the place of the skull,\" also called Calvary, is where Jesus is crucified. He is buried nearby in a new tomb.", scripture: "Matthew 27:33-60; Mark 15:22; Luke 23:33; John 19:17-42" } ]],
    ["Emmaus", { lat: 31.83949, lon: 34.98947, region: "West of Jerusalem", yearStart: 30, yearEnd: 33 }, [
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, after the resurrection", event: "On the road to Emmaus, about seven miles from Jerusalem, the risen Jesus walks with Cleopas and another disciple and explains the Scriptures. They recognize him when he breaks bread.", scripture: "Luke 24:13-35" } ]],
    ["Galilee (region)", { lat: 32.80000, lon: 35.30000, region: "Northern Israel", yearStart: -4, yearEnd: 33 }, [
      { yearStart: -4, yearEnd: 27, dateLabel: "c. 4 BC – AD 27", event: "The region where Jesus grows up in Nazareth.", scripture: "Luke 2:39" },
      { yearStart: 27, yearEnd: 29, dateLabel: "c. AD 27–29", event: "Most of Jesus's public ministry takes place in Galilee, which was ruled by Herod Antipas. He preaches, teaches and heals throughout its towns and villages.", scripture: "Matthew 4:23; Mark 1:14" },
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33, after the resurrection", event: "The risen Jesus tells the disciples he will go ahead of them to Galilee, where he appears to them.", scripture: "Matthew 28:7, 16-20" } ]],
    ["Judea (region)", { lat: 31.55000, lon: 35.10000, region: "Southern Israel", yearStart: -6, yearEnd: 33 }, [
      { yearStart: -6, yearEnd: -4, dateLabel: "c. 6–4 BC", event: "Jesus is born in Bethlehem of Judea.", scripture: "Matthew 2:1" },
      { yearStart: 27, yearEnd: 27, dateLabel: "c. AD 27", event: "Jesus spends time in the Judean countryside, where his disciples baptize.", scripture: "John 3:22" },
      { yearStart: 30, yearEnd: 33, dateLabel: "AD 30 / 33", event: "Jesus travels through Judea on his way to Jerusalem for his final Passover. Judea was governed by Pontius Pilate.", scripture: "Matthew 19:1; Mark 10:1" } ]],
    ["Perea (region)", { lat: 31.90000, lon: 35.70000, region: "East of the Jordan River", yearStart: 26, yearEnd: 30 }, [
      { yearStart: 26, yearEnd: 27, dateLabel: "c. AD 26–27", event: "Bethany beyond the Jordan, where Jesus is baptized, is in this area.", scripture: "John 1:28" },
      { yearStart: 29, yearEnd: 30, dateLabel: "c. AD 29–30", event: "Jesus teaches crowds in the region across the Jordan, which was ruled by Herod Antipas.", scripture: "Matthew 19:1; Mark 10:1; John 10:40" } ]],
    ["Samaria (region)", { lat: 32.28000, lon: 35.19000, region: "Central Israel", yearStart: 27, yearEnd: 30 }, [
      { yearStart: 27, yearEnd: 27, dateLabel: "c. AD 27", event: "Traveling between Judea and Galilee, Jesus passes through Samaria and stays two days in Sychar.", scripture: "John 4:4-42" },
      { yearStart: 29, yearEnd: 30, dateLabel: "c. AD 29–30", event: "On his way to Jerusalem, Jesus passes along the border between Samaria and Galilee and heals ten men with leprosy.", scripture: "Luke 17:11-19" } ]],
  ];

  function eventsOf(p) {
    return p[2].slice().sort(function (a, b) { return (ORDER[a.dateLabel] || 99) - (ORDER[b.dateLabel] || 99); });
  }
  // Human-readable span for a pin: its earliest to latest event.
  function spanLabel(ev) {
    if (!ev.length) return "";
    var first = ev[0].dateLabel.replace(/, .*$/, "");
    var last = ev[ev.length - 1].dateLabel.replace(/, .*$/, "");
    return first === last ? first : first + " – " + last;
  }

  if (!REG.newGroups.some(function (g) { return g.id === GROUP; })) {
    REG.newGroups.push({ id: GROUP, label: "5 BC – AD 33 · Life of Jesus" });
  }
  if (!REG.layers.some(function (l) { return l.key === KEY; })) {
    REG.layers.push({
      key: KEY, name: "Jesus", group: GROUP, sub: "Biblical Footsteps", kind: "biblical-footsteps",
      color: "#f2c14e", count: PLACES.length,
      desc: "Places from the life and ministry of Jesus, from his birth in Bethlehem to the ascension near Bethany. Each pin card gives the historical date, what happened there, and the Scripture references.",
      credit: "Dates are approximate and follow the traditional chronology of the Gospels."
    });
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function flyToPins(viewer, items) {
    if (!viewer || viewer.isDestroyed() || !root.Cesium || !items || !items.length) return;
    if (root.__gsaTimelineStepping) return;
    try {
      var Cesium = root.Cesium;
      var pts = [];
      for (var i = 0; i < items.length; i += 1) {
        if (Number.isFinite(items[i].lat) && Number.isFinite(items[i].lon)) {
          pts.push(Cesium.Cartesian3.fromDegrees(items[i].lon, items[i].lat, 0));
        }
      }
      if (!pts.length) return;
      var sphere = Cesium.BoundingSphere.fromPoints(pts);
      var range = Math.max(sphere.radius * 2.8, 700000);
      viewer.camera.cancelFlight();
      viewer.camera.flyToBoundingSphere(sphere, {
        duration: 1.1,
        offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, range)
      });
      if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
    } catch (e) {}
  }

  var loader = {
    add: function (L, s, api) {
      var items = PLACES.map(function (p) {
        var ev = eventsOf(p);
        var m = p[1];
        return { lat: m.lat, lon: m.lon, name: p[0], region: m.region, events: ev,
          yearStart: m.yearStart, yearEnd: m.yearEnd, dateLabel: spanLabel(ev), bf: true, size: 11 };
      });
      var h = api.drawPins(L, s, items);
      flyToPins(api.viewer(), items);
      return h;
    },
    remove: function (L, s, api) { api.removePins(L); },
    popupHtml: function (item) {
      var ev = item.events || [];
      var out = [];
      out.push('<span class="bf-kicker">5 BC – AD 33 · LIFE OF JESUS · JESUS</span>');
      if (item.region) out.push('<span class="gsx-card-region">' + esc(item.region) + "</span>");
      if (item.dateLabel) out.push('<span class="bf-date-main" data-year-start="' + esc(item.yearStart) + '" data-year-end="' + esc(item.yearEnd) + '">' + esc(item.dateLabel) + "</span>");
      ev.forEach(function (e) {
        out.push('<span class="bf-event" data-year-start="' + esc(e.yearStart) + '" data-year-end="' + esc(e.yearEnd) + '"><span class="bf-date">' + esc(e.dateLabel) + "</span>" +
          '<span class="bf-text">' + esc(e.event) + "</span>" +
          '<span class="bf-ref">Scripture: ' + esc(e.scripture) + "</span></span>");
      });
      if (item.name === "Bethlehem" || item.name === "East (Journey of the Magi)" || item.name === "Judea (region)") {
        if (item.name !== "Bethlehem") out.push((root.GsaRev12BirthSkyHtml ? root.GsaRev12BirthSkyHtml() : ""));
      }
      if (item.name === "Bethlehem") {
        out.push('<span class="bf-alt-note" data-year-start="-3" data-year-end="-3"><span class="bf-alt-title">Birth of Jesus: September 11, 3 BC (Tishri 1 — Feast of Trumpets) · Revelation 12:1–5 Celestial Sign</span>' +
          '<span class="bf-text">This site dates the birth of Jesus to September 11, 3 BC, Tishri 1, the Feast of Trumpets (the chronology proposed by Ernest L. Martin and supported in various forms by Michael Heiser and Andrew Steinmann). The traditional view places the birth in c. 6–4 BC, before the death of Herod the Great in 4 BC.</span>' +
          (root.GsaRev12BirthSkyHtml ? root.GsaRev12BirthSkyHtml() : "") +
          '<span class="bf-text"><b>Astronomical alignment (Sept 11, 3 BC):</b> proponents point to the sky on Tishri 1: the sun in Virgo (the virgin), a crescent moon at Virgo’s feet, and a Jupiter–Regulus conjunction in Leo (the lion, the tribe of Judah). They compare this with Revelation 12:1–5, the woman “clothed with the sun, and the moon under her feet,” who brings forth a man child.</span>' +
          '<span class="bf-text"><b>Fit with Daniel’s 70 Weeks:</b> counting from Artaxerxes I’s decree in 457 BC to the baptism in the fall of AD 27 gives 483 years (69 weeks). A birth on Tishri 1, 3 BC makes Jesus 29, turning 30, at his baptism, matching Luke 3:23 (“about thirty years of age”). A September birth also fits shepherds staying in the fields at night (Luke 2:8).</span>' +
          '<span class="bf-text"><b>Scholarly debates:</b> most scholars date the death of Herod the Great to 4 BC, which would place a 3 BC birth after Herod’s death; the minority view dates Herod’s death to early 1 BC. Many interpreters also read Revelation 12 symbolically, with the woman as Israel (or God’s people) echoing Joseph’s dream of the sun, moon and eleven stars in Genesis 37:9, rather than as a literal sky sign of the nativity.</span></span>');
      }
      out.push('<span class="gsx-card-credit">Dates are approximate and follow the traditional chronology of the Gospels.</span>');
      return out.map(function (x) { return "<br>" + x; }).join("");
    }
  };

  // biblical-footsteps.js loads before extra-layers.js, and a shared link (?on=x:bf-jesus) can
  // switch the layer on before DOMContentLoaded, so register as soon as extra-layers.js exists
  // and re-apply the layer if it was switched on before its loader was registered.
  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register("biblical-footsteps", loader);
    registered = true;
    var s = root.GsaExtraLayers.state && root.GsaExtraLayers.state[KEY];
    if (s && s.on && s.error) { root.GsaExtraLayers.setActive(KEY, false); root.GsaExtraLayers.setActive(KEY, true); }
  }
  register();
  var tries = 0;
  var poll = setInterval(function () { register(); if (registered || ++tries > 400) clearInterval(poll); }, 25);
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBiblicalFootsteps = { places: PLACES, key: KEY, group: GROUP, name: "Jesus", color: "#f2c14e", eventsOf: eventsOf, spanLabel: spanLabel, popupHtml: loader.popupHtml };
})(window);
