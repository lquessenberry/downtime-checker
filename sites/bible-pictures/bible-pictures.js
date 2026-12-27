/* Bible Scene Pictures (GS-302) — globalbiblehistory.app only.
 * Reusable framed 16:9 illustration cards for Bible history popups, with Title,
 * Scripture / Historical Reference, Caption and an Enlarge button that opens a
 * full-screen lightbox (Escape, backdrop or × closes it).
 *   window.GsaBibleScenePicHtml({ src, title, ref, caption, alt })
 *   window.GsaBibleSceneGalleryHtml([item, item, ...], { title })
 *   window.GsaBibleScenesHtml("<module>:<pin id>")  // GS-309 Batches 3-5 lookup
 * Images are served locally from /bible-pictures/img/. Zero outbound links. */
(function (root) {
  "use strict";
  var BASE = "/bible-pictures/img/";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function srcOf(src) {
    src = String(src || "");
    if (src.charAt(0) === "/") return src;
    return BASE + src;
  }

  function picHtml(o) {
    o = o || {};
    var src = srcOf(o.src);
    var title = o.title || "";
    var ref = o.ref || "";
    var caption = o.caption || "";
    return '<figure class="bsp-card" data-bsp-src="' + esc(src) + '" data-bsp-title="' + esc(title) + '" data-bsp-ref="' + esc(ref) + '" data-bsp-caption="' + esc(caption) + '">' +
      '<button type="button" class="bsp-imgbtn" data-bsp-enlarge="1" title="Enlarge: ' + esc(title) + '" aria-label="Enlarge: ' + esc(title) + '">' +
        '<img class="bsp-img" src="' + esc(src) + '" alt="' + esc(o.alt || title) + '" loading="lazy" decoding="async" width="1280" height="720" />' +
      '</button>' +
      '<figcaption class="bsp-cap">' +
        (title ? '<div class="bsp-title">' + esc(title) + '</div>' : "") +
        (ref ? '<div class="bsp-ref">&#128220; ' + esc(ref) + '</div>' : "") +
        (caption ? '<div class="bsp-text">' + esc(caption) + '</div>' : "") +
        '<button type="button" class="bsp-enlarge" data-bsp-enlarge="1">&#9974; Enlarge</button>' +
      '</figcaption>' +
    '</figure>';
  }

  function galleryHtml(items, opts) {
    items = items || [];
    opts = opts || {};
    return '<div class="bsp-gallery' + (items.length === 2 ? " bsp-gallery-2" : "") + '">' +
      (opts.title ? '<div class="bsp-gallery-title">' + esc(opts.title) + '</div>' : "") +
      '<div class="bsp-gallery-grid">' + items.map(picHtml).join("") + '</div>' +
    '</div>';
  }

  function closeLightbox() {
    var z = document.getElementById("bsp-lightbox");
    if (z && z.parentNode) z.parentNode.removeChild(z);
    document.documentElement.classList.remove("bsp-lb-open");
  }

  function openLightbox(card) {
    if (!card) return;
    closeLightbox();
    var src = card.getAttribute("data-bsp-src") || "";
    var title = card.getAttribute("data-bsp-title") || "";
    var ref = card.getAttribute("data-bsp-ref") || "";
    var caption = card.getAttribute("data-bsp-caption") || "";
    var z = document.createElement("div");
    z.id = "bsp-lightbox";
    z.setAttribute("role", "dialog");
    z.setAttribute("aria-modal", "true");
    z.setAttribute("aria-label", (title || "Bible scene picture") + ", enlarged");
    z.innerHTML = '<div class="bsp-lb-bar"><span class="bsp-lb-title">' + esc(title) + '</span>' +
        '<button type="button" class="bsp-lb-close" data-bsp-close="1" title="Close" aria-label="Close">&times;</button></div>' +
      '<div class="bsp-lb-body" data-bsp-backdrop="1">' +
        '<img class="bsp-lb-img" src="' + esc(src) + '" alt="' + esc(title) + '" />' +
        '<div class="bsp-lb-cap">' +
          (ref ? '<div class="bsp-ref">&#128220; ' + esc(ref) + '</div>' : "") +
          (caption ? '<div class="bsp-text">' + esc(caption) + '</div>' : "") +
        '</div>' +
      '</div>';
    document.body.appendChild(z);
    document.documentElement.classList.add("bsp-lb-open");
    var c = z.querySelector(".bsp-lb-close");
    if (c) { try { c.focus({ preventScroll: true }); } catch (_) { c.focus(); } }
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var lb = document.getElementById("bsp-lightbox");
    if (lb && lb.contains(t)) {
      if (t.closest("[data-bsp-close]") || t.hasAttribute("data-bsp-backdrop")) {
        ev.preventDefault();
        ev.stopPropagation();
        closeLightbox();
      }
      return;
    }
    var b = t.closest("[data-bsp-enlarge]");
    if (!b) return;
    var card = b.closest(".bsp-card");
    if (!card) return;
    ev.preventDefault();
    ev.stopPropagation();
    openLightbox(card);
  }, true);

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && document.getElementById("bsp-lightbox")) {
      ev.preventDefault();
      ev.stopPropagation();
      closeLightbox();
    }
  }, true);


  // GS-309: Batches 3, 4 & 5 of Will's original illustrations (copyright-free).
  // Catalog of scene pictures + lookup by "<module>:<pin id>" or "<era layer>|<pin name>".
  var SCENE_CATALOG = {
    // GS-344: Early Church & Revelation (AD 30 – AD 100).
    "early-church-ashdod.jpg": ["The Ancient Fortress of Ashdod-Yam", "Acts 8:40", "Philip was found at Azotus, ancient Ashdod, and preached in all the cities as he traveled to Caesarea."],
    "early-church-aeneas-lydda.jpg": ["Peter Heals Aeneas at Lydda", "Acts 9:32–35", "Peter healed Aeneas, who had been bedridden for eight years, and all who lived in Lydda and Sharon turned to the Lord."],
    "early-church-tabitha-joppa.jpg": ["Peter Raises Tabitha at Joppa", "Acts 9:36–42", "At Joppa, Peter prayed and raised Tabitha, also called Dorcas, from the dead, and many in the city believed in the Lord."],
    "early-church-peter-vision-joppa.jpg": ["Peter's Vision at Joppa", "Acts 10:9–16", "While staying at Joppa, Peter saw a great sheet let down from heaven, a vision that prepared him to take the gospel to the Gentiles."],
    "early-church-antioch-church.jpg": ["The Church of Saint Peter at Antioch", "Acts 11:19–26; 13:1–3", "This cave church at Antioch is traditionally associated with the early Christian community there, where the disciples were first called Christians."],
    "early-church-tarsus-roman-road.jpg": ["The Ancient Roman Road of Tarsus", "Acts 9:30; 11:25–26; 21:39", "Tarsus in Cilicia was the hometown of Paul. Barnabas went there to bring Paul to Antioch."],
    "early-church-seleucia-pieria.jpg": ["The Ancient Tunnel of Seleucia Pieria", "Acts 13:4", "Seleucia Pieria was the port from which Barnabas and Saul sailed to Cyprus on the first missionary journey."],
    "early-church-salamis-cyprus.jpg": ["The Roman Gymnasium at Salamis", "Acts 13:5", "Barnabas and Saul preached the word of God in the synagogues of Salamis on Cyprus, with John Mark as their helper."],
    "early-church-paphos-elymas.jpg": ["Paul, Elymas, and Sergius Paulus at Paphos", "Acts 13:6–12", "At Paphos, Elymas the sorcerer was struck blind, and the proconsul Sergius Paulus believed."],
    "early-church-paphos.jpg": ["The Ancient Odeon of Paphos", "Acts 13:6–13", "Paphos was the Roman administrative center of Cyprus, the island where Barnabas and Paul began their first missionary journey."],
    "early-church-perga.jpg": ["The Ancient City of Perga", "Acts 13:13–14; 14:24–25", "Paul and his companions came to Perga in Pamphylia, where John Mark left them. On the return journey, Paul and Barnabas preached in Perga."],
    "early-church-pisidian-antioch.jpg": ["The Western Gate of Pisidian Antioch", "Acts 13:14–52", "In the synagogue of Pisidian Antioch, Paul proclaimed Jesus as the promised Savior."],
    "early-church-iconium.jpg": ["Historical View of Iconium", "Acts 14:1–6; 16:1–2", "Paul and Barnabas spoke boldly in Iconium, and a great multitude of Jews and Greeks believed."],
    "early-church-lystra.jpg": ["Paul and Barnabas at Lystra", "Acts 14:8–20", "After Paul healed a lame man at Lystra, the crowd tried to offer sacrifice to Paul and Barnabas, who urged them to turn to the living God."],
    "early-church-derbe.jpg": ["Historical View of the Site of Derbe", "Acts 14:20–21; 16:1", "Paul and Barnabas preached the gospel at Derbe and made many disciples before returning through the cities they had visited."],
    "early-church-attalia.jpg": ["Hadrian's Gate at Attalia", "Acts 14:25–26", "This Roman gate stands in Attalia, the port from which Paul and Barnabas sailed back to Antioch at the end of their first journey."],
    "early-church-troas.jpg": ["Ruins of the Ancient Baths at Troas", "Acts 16:8–11; 20:5–12", "At Troas, Paul saw a vision of a man of Macedonia calling him to come and help."],
    "early-church-thessalonica-inscription.jpg": ["Ancient Inscription of the Rulers of Thessalonica", "Acts 17:1–9", "This inscription names the city rulers of Thessalonica by the same title used in Acts, which records Paul's preaching and the uproar in the city."],
    "early-church-berea.jpg": ["The Historic Synagogue of Berea", "Acts 17:10–12", "The Bereans received the word with all readiness of mind and searched the Scriptures daily."],
    "early-church-ephesus-paul-preaching.jpg": ["Paul Preaching at Ephesus", "Acts 19:1–20", "Paul taught for an extended time at Ephesus, the leading city of the Roman province of Asia."],
    "early-church-miletus.jpg": ["Historical View of Miletus", "Acts 20:15–38", "Paul called the elders of the church at Ephesus to Miletus and gave them his farewell charge."],
    "early-church-sidon.jpg": ["Historical View of the Port of Sidon", "Acts 27:3", "On the voyage to Rome, Paul's ship stopped at Sidon, where the centurion Julius allowed him to visit his friends."],
    "early-church-myra.jpg": ["Rock-Cut Tombs of Myra", "Acts 27:5–6", "At Myra in Lycia, the centurion found a ship of Alexandria sailing for Italy and put the prisoners aboard."],
    "early-church-fair-havens.jpg": ["Historical View of Fair Havens, Crete", "Acts 27:7–13", "At Fair Havens on Crete, Paul warned that the voyage would be dangerous, but the ship continued on its way."],
    "early-church-syracuse.jpg": ["Historical View of the Ancient Theatre of Syracuse", "Acts 28:12", "After leaving Malta, Paul and his companions landed at Syracuse in Sicily and stayed there three days."],
    "early-church-puteoli.jpg": ["Historical View of the Bay of Puteoli", "Acts 28:13–14", "Paul landed at Puteoli in Italy, found brethren there, and stayed with them seven days."],
    "early-church-cappadocia.jpg": ["The Landscape of Cappadocia", "Acts 2:9; 1 Peter 1:1", "Cappadocia was a highland region of central Asia Minor. People from Cappadocia were among those gathered in Jerusalem at Pentecost."],
    "early-church-pontus.jpg": ["The Ancient Citadel of Amasya in Pontus", "Acts 2:9; 1 Peter 1:1", "Amasya was an ancient royal center of Pontus, the region along the southern shore of the Black Sea."],
    "early-church-phrygia.jpg": ["Phrygian Soldiers", "Acts 2:10; 16:6; 18:23", "This reconstruction depicts soldiers from Phrygia, an inland region of Asia Minor whose people were present in Jerusalem at Pentecost."],
    "early-church-pamphylia.jpg": ["The Roman Aqueduct of Aspendos in Pamphylia", "Acts 2:10; 13:13", "Pamphylia lay on the southern coast of Asia Minor and included the cities of Aspendos and Perga."],
    "early-church-cyrene.jpg": ["The Ancient Ruins of Cyrene", "Acts 2:10; 11:20; 13:1", "Cyrene was the principal city of the region of Libya west of Egypt. People from this region were in Jerusalem at Pentecost."],
    "early-church-crete-gortyn.jpg": ["The Ancient Law Code of Gortyn, Crete", "Acts 2:11; 27:7–13; Titus 1:5", "Gortyn became the capital of the Roman province that included Crete, where Paul later left Titus."],
    "early-church-luke-writing.jpg": ["Luke the Evangelist", "Luke 1:1–4; Acts 1:1–3", "Luke wrote an orderly account of the life of Jesus and continued the history of the early church in the Acts of the Apostles."],
    "early-church-john-writing.jpg": ["John Dictating His Gospel", "John 21:24; 1 John 1:1–4", "John, accompanied by his scribe Prochorus, is shown recording the gospel."],
    "early-church-galatia.jpg": ["The Record of Augustus at Ancyra in Galatia", "Acts 16:6; 18:23; Galatians 1:1–2", "The Temple of Augustus at Ancyra preserves the account of Augustus's deeds. Ancyra was the capital of the Roman province of Galatia."],
    "early-church-bithynia.jpg": ["Ancient City Walls of Nicaea in Bithynia", "Acts 16:7; 1 Peter 1:1", "Nicaea was one of the principal cities of Bithynia, a region addressed in Peter's first letter."],
    "early-church-peter-prison.jpg": ["Peter Delivered from Prison", "Acts 12:5–11", "An angel of the Lord freed Peter from the prison where Herod had confined him."],
    "early-church-peter-martyrdom.jpg": ["The Martyrdom of Peter", "John 21:18–19; 2 Peter 1:14", "Early Christian tradition records that Peter was crucified in Rome during the persecution under Nero."],
    "early-church-gaya.jpg": ["Pottery of the Gaya Confederacy", "Gaya · Korean Peninsula", "Earthenware vessels associated with the Gaya confederacy of the southern Korean Peninsula."],
    "early-church-kushan.jpg": ["A Gold Coin of the Kushan Empire", "Kushan Empire · Central and South Asia", "A gold coin of Kanishka, one of the best-known rulers of the Kushan Empire, which linked trade routes between Rome, Central Asia, and India."],
    "early-church-baekje.jpg": ["A Gilt-Bronze Crown of Baekje", "Baekje · Korean Peninsula", "A gilt-bronze crown from the kingdom of Baekje in southwestern Korea."],
    "early-church-yayoi.jpg": ["A Reconstructed Yayoi Settlement", "Yayoi period · Japan", "Reconstructed buildings at Yoshinogari preserve the appearance of a settlement from the Yayoi period in Japan."],
    "early-church-pydna.jpg": ["The Aftermath of the Battle of Pydna · 168 BC", "Daniel 2:40; 8:5–8", "Rome's victory over Perseus of Macedon at Pydna ended the power of the Macedonian kingdom."],
    "early-church-constantinople.jpg": ["Historical Reconstruction of Constantinople", "Constantinople · from AD 330", "Constantine established his new imperial capital at Constantinople, which became the capital of the eastern Roman Empire."],
    "early-church-ravenna.jpg": ["The Mausoleum of Theodoric at Ravenna", "Ravenna · AD 493", "Theodoric defeated Odoacer, king of the Heruli and ruler of Italy, at Ravenna in AD 493. Theodoric's mausoleum still stands in the city."],
    "early-church-vandals-carthage.jpg": ["The Vandal King Gelimer before Justinian", "AD 533–534", "After the imperial victory over the Vandals in North Africa, their king Gelimer was brought before the emperor Justinian."],
    "early-church-ostrogoths-rome.jpg": ["Belisarius and the Ostrogoths at Rome", "AD 536–538", "Imperial forces under Belisarius fought the Ostrogoths for control of Rome and Italy."],
    "early-church-gregory-rome.jpg": ["Gregory I of Rome", "Rome · AD 590–604", "A medieval manuscript depicts Gregory I, bishop of Rome, whose ministry strengthened the Western Church in the early Middle Ages."],
    "early-church-aachen.jpg": ["The Cathedral of Aachen", "Aachen · c. AD 800", "The Palatine Chapel at the heart of Aachen Cathedral was built for Charlemagne's court."],
    "early-church-hagia-sophia.jpg": ["Christ Enthroned in Hagia Sophia", "Constantinople · AD 1054", "Hagia Sophia was the great church of Constantinople, where representatives of the Western and Eastern Churches exchanged excommunications in AD 1054."],
    "early-church-legio-x-fretensis.jpg": ["Inscription of Legio X Fretensis", "Luke 21:20", "An inscription left by the Tenth Legion, which took part in the siege of Jerusalem in AD 70 and afterward remained in Judea."],
    "early-church-legio-xii-fulminata.jpg": ["Rock Inscription of Legio XII Fulminata", "Luke 21:20", "A Roman inscription recording the presence of the Twelfth Legion Fulminata, which served in Syria and in the Judean war."],
    "early-church-legio-iii-gallica.jpg": ["Tombstone of a Centurion of Legio III Gallica", "Acts 21:31", "The tombstone of the centurion Titus Flavius Magnus records his service in Legio III Gallica."],
    "early-church-legio-vi-ferrata.jpg": ["Inscription of Legio VI Ferrata", "Acts 15:23", "A stone inscription of Legio VI Ferrata, the Ironclad Legion, found in the land of Israel."],
    "early-church-legio-xv-apollinaris.jpg": ["Memorial Stele of a Soldier of Legio XV Apollinaris", "Acts 23:23–33", "A Roman memorial stele associated with Legio XV Apollinaris, which served under Titus in the Judean campaign."],
    "early-church-legio-v-macedonica.jpg": ["Stamped Brick of Legio V Macedonica", "Luke 21:20", "A Roman brick bearing the stamp of Legio V Macedonica, which fought in Judea during the First Jewish–Roman War."],
    "early-church-legio-iii-cyrenaica.jpg": ["Inscription of Legio III Cyrenaica", "Acts 18:24", "A Latin inscription of Legio III Cyrenaica, a legion that guarded Roman Egypt before moving to Arabia."],
    "early-church-legio-xxii-deiotariana.jpg": ["The Colossi of Memnon in Roman Egypt", "Acts 27:6", "Soldiers of Legio XXII Deiotariana, which garrisoned Roman Egypt, left inscriptions on the Colossi of Memnon."],
    "early-church-caligula.jpg": ["A Coin of the Emperor Caligula", "Josephus, Antiquities 18.8", "Caligula ordered his statue to be set up in the Temple at Jerusalem in AD 40, provoking widespread Jewish protests."],
    "early-church-claudius.jpg": ["The Emperor Claudius", "Acts 18:1–2", "During the reign of Claudius, Jews were expelled from Rome, and Aquila and Priscilla came from Italy to Corinth."],
    "early-church-gallio-delphi.jpg": ["The Gallio Inscription at Delphi", "Acts 18:12–17", "This fragment of a letter of Claudius names Gallio as proconsul of Achaia, helping to date Paul's stay in Corinth."],
    "early-church-temple-artemis.jpg": ["The Temple of Artemis at Ephesus", "Acts 19:23–41", "An early engraving imagining the Temple of Artemis, whose worship the silversmiths of Ephesus defended against Paul's preaching."],
    "early-church-paul-agrippa.jpg": ["Paul before King Agrippa", "Acts 25:13–26:32", "At Caesarea, Paul defended himself before King Agrippa and the governor Festus and appealed to Caesar."],
    "early-church-great-fire-rome.jpg": ["The Great Fire of Rome · AD 64", "Tacitus, Annals 15.38–44", "After a great fire devastated Rome in AD 64, Nero blamed the Christians and subjected them to cruel persecution."],
    "early-church-mamertine-prison.jpg": ["Historical View of the Mamertine Prison", "2 Timothy 4:6–8", "Roman tradition associates this ancient prison with the imprisonment of Peter and Paul before their deaths in Rome."],
    "early-church-nero-death.jpg": ["The Death of Nero · AD 68", "Tacitus, Histories 1.1–11", "Nero's death in AD 68 was followed by civil war and the rapid succession of Galba, Otho, Vitellius, and Vespasian."],
    "early-church-arch-titus.jpg": ["The Temple Treasures on the Arch of Titus", "Josephus, Wars 7.5.5", "The relief on the Arch of Titus shows Roman soldiers carrying the menorah and other treasures taken from the Temple in Jerusalem."],
    "early-church-sebastoi-ephesus.jpg": ["Ruins of the Temple of Domitian at Ephesus", "Revelation 2:1–7; 13:15", "Ephesus honored the Flavian emperors with a provincial temple, reflecting the spread of the imperial cult in Asia."],
    "early-church-seven-churches.jpg": ["The Seven Churches of Asia", "Revelation 1:4, 11", "A mosaic representing the seven churches of Asia to which John sent the Revelation."],
    "early-church-corinth.jpg": ["Historical View of Corinth and Acrocorinth", "Acts 18:1–18; 1 Corinthians 1:2", "Ancient Corinth lay beneath the fortified hill of Acrocorinth and served as the capital of the Roman province of Achaia."],
    "early-church-media.jpg": ["A Horseman in Median Dress", "Acts 2:9; Daniel 5:31", "An ancient figurine of a horseman dressed in Median clothing. The Medes lived in the highlands east of Mesopotamia."],
    "early-church-western-rome-fall.jpg": ["The End of the Western Roman Empire · AD 476", "Daniel 2:41–43; 7:7, 24", "Romulus Augustulus, the last emperor in the West, surrenders the imperial crown to Odoacer."],
    "early-church-alans.jpg": ["An Alanic Axe from the Northern Caucasus", "Alans · Northern Caucasus", "An axe recovered from a burial at Klin-Yar, a cemetery associated with the Alans and their predecessors in the northern Caucasus."],
    "early-church-southern-xiongnu.jpg": ["An Iron Cauldron of the Xiongnu", "Southern Xiongnu · Eastern Han period", "An iron cauldron from the Eastern Han period, when the Southern Xiongnu lived along the northern frontier of Han China."],
    "early-church-yueban.jpg": ["The Territory of the Yueban", "Yueban · Central Asian Steppe", "A map showing the lands associated with the Yueban, a people of the Central Asian steppe related to the Xiongnu."],
    "early-church-medieval-christendom.jpg": ["A Medieval Christian Church", "Medieval Christendom · AD 476–1500", "Churches and monasteries stood at the center of religious and community life throughout medieval Western Christendom."],
    "early-church-imperial-cult.jpg": ["The Temple of Augustus and Livia at Vienne", "Revelation 13:4, 15", "Temples dedicated to the Roman emperors spread throughout the provinces as part of the imperial cult."],
    "early-church-philip-samaria.jpg": ["Peter, John, and Philip among the Believers in Samaria", "Acts 8:5–17", "Philip preached Christ in Samaria, and Peter and John came from Jerusalem and laid their hands on the new believers, who received the Holy Spirit."],
    "early-church-erastus-corinth.jpg": ["The Erastus Inscription at Corinth", "Romans 16:23; 2 Timothy 4:20", "A Latin inscription near the theater at Corinth records that Erastus laid a pavement at his own expense."],
    // GS-343: Life of Jesus (5 BC – AD 33).
    "life-jesus-visitation-mary-elizabeth.jpg": ["Mary Visits Elizabeth", "Luke 1:39–56", "Mary traveled from Nazareth to the hill country of Judea to visit Elizabeth. There she praised God in the song known as the Magnificat."],
    "life-jesus-flight-into-egypt.jpg": ["The Flight into Egypt", "Matthew 2:13–15", "Warned in a dream, Joseph took Mary and the young child to Egypt by night to escape Herod."],
    "life-jesus-john-lamb-of-god.jpg": ["John the Baptist Points to Jesus", "John 1:28–36", "Beyond the Jordan, John the Baptist pointed to Jesus and declared, Behold the Lamb of God, which taketh away the sin of the world."],
    "life-jesus-temptation-in-wilderness.jpg": ["The Temptation of Jesus in the Wilderness", "Matthew 4:1–11", "After fasting forty days in the wilderness, Jesus answered each temptation of the devil with the words of Scripture."],
    "life-jesus-capernaum-synagogue.jpg": ["The Ancient Synagogue at Capernaum", "Matthew 4:13; Mark 1:21–28", "Capernaum, on the northern shore of the Sea of Galilee, became the center of much of Jesus's ministry. He taught in its synagogue and healed many who were brought to him."],
    "life-jesus-chorazin.jpg": ["Ruins of the Synagogue at Chorazin", "Matthew 11:20–24", "Basalt ruins remain at Chorazin, a town of Galilee where Jesus performed mighty works and which he later rebuked for not repenting."],
    "life-jesus-gennesaret-healing.jpg": ["The Plain of Gennesaret", "Matthew 14:34–36; Mark 6:53–56", "The northwestern shore of the Sea of Galilee near Gennesaret, where Jesus and his disciples landed. The people brought their sick to him, and all who touched the hem of his garment were made whole."],
    "life-jesus-gadarene-demoniac.jpg": ["Jesus Delivers the Gadarene Demoniac", "Mark 5:1–20; Matthew 8:28–34", "On the eastern side of the Sea of Galilee, Jesus cast out the legion of unclean spirits, which entered a herd of swine and ran down into the sea."],
    "life-jesus-feeding-four-thousand.jpg": ["Jesus Multiplies the Bread and Fish", "Matthew 15:29–39; Mark 8:1–10", "Jesus gave thanks for the loaves and fishes and fed the multitude. After feeding four thousand, he crossed the lake by boat toward Magadan and Dalmanutha."],
    "life-jesus-magdala.jpg": ["Historical View of Magdala", "Matthew 15:39; Mark 8:10", "A nineteenth-century view of Magdala on the western shore of the Sea of Galilee, the area often associated with Magadan and Dalmanutha."],
    "life-jesus-decapolis-gerasa.jpg": ["The Colonnaded Street of Gerasa", "Matthew 4:25; Mark 7:31–37", "The main colonnaded street of Gerasa, one of the cities of the Decapolis east of the Jordan, where Jesus healed and taught."],
    "life-jesus-canaanite-woman.jpg": ["Jesus and the Canaanite Woman", "Matthew 15:21–28; Mark 7:24–30", "In the region of Tyre and Sidon, Jesus praised the great faith of a Canaanite woman and healed her daughter."],
    "life-jesus-peters-confession.jpg": ["Jesus Gives Peter the Keys of the Kingdom", "Matthew 16:13–19", "At Caesarea Philippi, Peter confessed that Jesus is the Christ, the Son of the living God. Jesus then spoke of building his church and gave Peter the keys of the kingdom of heaven."],
    "life-jesus-mount-tabor.jpg": ["Mount Tabor", "Matthew 17:1–8; Mark 9:2–8", "Mount Tabor rises above the Jezreel Valley in Galilee. Christian tradition identifies it as the mountain of the Transfiguration."],
    "life-jesus-ephraim-taybeh.jpg": ["Taybeh, Identified with Ancient Ephraim", "John 11:53–54", "After the raising of Lazarus, Jesus withdrew with his disciples to a town called Ephraim, near the wilderness. The hill town of Taybeh is commonly identified with this place."],
    "life-jesus-healing-blind-bartimaeus.jpg": ["Jesus Heals Blind Bartimaeus near Jericho", "Mark 10:46–52", "Bartimaeus cried out, Jesus, thou Son of David, have mercy on me. Jesus told him that his faith had made him whole, and immediately he received his sight."],
    "life-jesus-zacchaeus.jpg": ["Jesus Calls Zacchaeus", "Luke 19:1–10", "Zacchaeus, a chief tax collector in Jericho, climbed a sycamore tree to see Jesus. Jesus called him down and stayed at his house, declaring that salvation had come to it."],
    "life-jesus-olivet-discourse.jpg": ["Jerusalem Seen from the Mount of Olives", "Matthew 24:1–3; Luke 19:41–44", "From the Mount of Olives, overlooking Jerusalem and its Temple, Jesus taught his disciples about the coming destruction of the Temple and the signs of his coming."],
    "life-jesus-pool-of-bethesda.jpg": ["Jesus Heals the Man at the Pool of Bethesda", "John 5:1–9", "At the pool of Bethesda in Jerusalem, Jesus healed a man who had been unable to walk for thirty-eight years, telling him to rise, take up his bed, and walk."],
    "life-jesus-trial-before-pilate.jpg": ["Jesus before Pontius Pilate", "John 18:28–19:16", "Jesus stood before the Roman governor Pontius Pilate, who questioned him and later sat on the judgment seat at the place called the Pavement, or Gabbatha."],
    "life-jesus-galilee-landscape.jpg": ["A Fishing Boat on the Sea of Galilee", "Matthew 4:18–23", "A historical photograph of fishermen and a boat on the Sea of Galilee, where Jesus called his first disciples and taught the crowds along the shore."],
    "life-jesus-judean-hills.jpg": ["The Hills of Judea", "Luke 2:4; John 3:22", "The countryside of Judea, the southern region of Bethlehem and Jerusalem, where Jesus was born and where he later ministered."],
    "life-jesus-machaerus.jpg": ["Machaerus, East of the Dead Sea", "Matthew 14:3–12; Mark 6:17–29", "The hilltop fortress of Machaerus, where, according to Josephus, Herod Antipas imprisoned John the Baptist before having him executed."],
    "life-jesus-raising-son-of-nain.jpg": ["Jesus Raises the Widow's Son at Nain", "Luke 7:11–17", "Moved with compassion for a widow of Nain, Jesus stopped her son's funeral procession and said, Young man, I say unto thee, Arise."],
    "life-jesus-healing-man-born-blind.jpg": ["Jesus Heals the Man Born Blind", "John 9:1–11", "Jesus anointed the eyes of a man born blind and sent him to wash in the Pool of Siloam. He went, washed, and came seeing."],
    "life-jesus-paralytic-capernaum.jpg": ["The Paralytic Let Down through the Roof", "Mark 2:1–12", "At Capernaum, friends lowered a paralyzed man through the roof to Jesus. Jesus forgave his sins and healed him, and he rose and carried away his bed."],
    "life-jesus-anointing-at-bethany.jpg": ["Mary Anoints Jesus at Bethany", "John 12:1–8", "Six days before the Passover, Mary of Bethany anointed the feet of Jesus with costly ointment of spikenard. Jesus said she had kept it for the day of his burial."],
    "life-jesus-tribute-penny.jpg": ["The Tribute Money", "Matthew 22:15–22", "When his opponents tried to trap him with a question about paying tribute to Caesar, Jesus answered, Render therefore unto Caesar the things which are Caesar's; and unto God the things that are God's."],
    "life-jesus-caiaphas-trial.jpg": ["Jesus before Caiaphas", "Matthew 26:57–68; John 18:13–24", "After his arrest, Jesus was brought before the high priest and the council, while outside Peter denied three times that he knew him."],
    "life-jesus-city-of-david.jpg": ["The City of David and the Temple Mount", "2 Samuel 5:6–9; Luke 1:32", "An aerial view of the City of David, the ancient ridge south of the Temple Mount where David established his capital, and of the Temple Mount beyond it."],
    "life-jesus-pool-of-siloam.jpg": ["The Pool of Siloam", "John 9:7; Nehemiah 3:15", "A nineteenth-century view of the lower pool in the area of Siloam, at the southern end of the City of David."],
    "life-jesus-kidron-valley.jpg": ["The Kidron Valley", "2 Samuel 15:23; John 18:1", "The Kidron Valley separates Jerusalem from the Mount of Olives. After the Last Supper, Jesus crossed the brook with his disciples on the way to Gethsemane."],
    "life-jesus-census-of-bethlehem.jpg": ["The Census at Bethlehem", "Luke 2:1–5", "Joseph and Mary went to Bethlehem to be enrolled in the census decreed by Caesar Augustus, when Quirinius was governor of Syria."],
    "life-jesus-sepphoris.jpg": ["Historical View of Sepphoris", "Luke 3:1", "A historical photograph of Sepphoris, a major city of Galilee near Nazareth. Herod Antipas rebuilt Sepphoris and later founded Tiberias as his capital."],
    "life-jesus-pilate-stone.jpg": ["The Pilate Stone from Caesarea", "Luke 3:1; Matthew 27:2", "This limestone inscription found at Caesarea names Pontius Pilate as prefect of Judea under the emperor Tiberius."],
    "life-jesus-caiaphas-ossuary.jpg": ["The Ossuary of Caiaphas", "John 11:49–53; John 18:13–14", "A decorated limestone bone box found south of Jerusalem, bearing the name Caiaphas. It is associated with the family of the high priest who presided at the trial of Jesus."],
    "life-jesus-centurion.jpg": ["Jesus and the Centurion", "Matthew 8:5–13; Luke 7:1–10", "A Roman centurion asked Jesus to heal his servant, saying that Jesus needed only to speak a word. Jesus marveled at his faith."],
    "life-jesus-herod-the-great.jpg": ["A Coin of Herod the Great", "Matthew 2:1; Luke 1:5", "A coin of Herod the Great, who ruled as king of Judea from 37 to 4 BC and carried out great building projects throughout his kingdom."],
    "life-jesus-armenia.jpg": ["The Temple of Garni in Armenia", "Jeremiah 51:27", "The ancient temple of Garni stands in the Armenian highlands. Armenia lay between Rome and Parthia, which competed for influence over its throne."],
    "life-jesus-boihaenum.jpg": ["A Coin of the Boii", "Central Europe · 1st century BC", "A Celtic coin of the Boii, the people from whom Boiohaemum, later Bohemia, took its name. Around the beginning of the common era, the Marcomanni under Maroboduus established their kingdom there."],
    "life-jesus-copena.jpg": ["Carved Owl Pipe Associated with the Copena Culture", "North America · Middle Woodland period", "A carved stone pipe in the form of an owl, catalogued as possibly belonging to the Copena culture of northern Alabama and the surrounding Tennessee River region."],
    "life-jesus-dacia.jpg": ["Sarmizegetusa Regia, Capital of Dacia", "Dacia · 1st century BC – AD 1st century", "The sacred area of Sarmizegetusa Regia, the mountain capital of the Dacian kingdom north of the Danube."],
    "life-jesus-dumnonii.jpg": ["Castle Dore in the Land of the Dumnonii", "Southwestern Britain · Iron Age", "Castle Dore is an ancient hillfort in Cornwall, within the territory of the Dumnonii of southwestern Britain."],
    "life-jesus-fourche-maline.jpg": ["Stone Axes of the Fourche Maline Culture", "North America · Woodland period", "Stone axes made by the people of the Fourche Maline culture, who lived along the rivers of eastern Oklahoma, western Arkansas, and neighboring lands."],
    "life-jesus-goodall-focus.jpg": ["Norton Mounds of the Goodall Focus", "North America · Middle Woodland period", "The Norton Mound group in western Michigan, a burial mound site of the Goodall focus, a regional culture connected with the wider Hopewell world."],
    "life-jesus-hainan.jpg": ["Li People of Hainan", "Hainan · Historical photograph, 1962", "Li people planting rice in Hainan in a twentieth-century photograph. The Li are the indigenous people of the island, which came under Han Chinese administration in 110 BC."],
    "life-jesus-himyar.jpg": ["A Himyarite Coin", "Southern Arabia · 1st century AD", "A coin of the Himyarite Kingdom of southwestern Arabia, a trading power that controlled important routes for incense and other goods."],
    "life-jesus-hopewell.jpg": ["Hopewell Mounds in Ohio", "North America · Middle Woodland period", "Earthwork mounds built by the Hopewell peoples, whose communities were linked by extensive trade networks across eastern North America."],
    "life-jesus-indian-kingdoms.jpg": ["A Buddhist Stupa at Sanchi", "India · Early centuries AD", "One of the ancient stupas of Sanchi in central India, a major religious center during the time of the kingdoms that followed the Mauryan Empire."],
    "life-jesus-kalinga.jpg": ["Rock-Cut Caves of Ancient Kalinga", "Kalinga · 2nd–1st century BC", "The rock-cut caves of Udayagiri and Khandagiri in ancient Kalinga, in present-day Odisha, were enlarged under King Kharavela."],
    "life-jesus-aksum.jpg": ["The Great Obelisk of Aksum", "Acts 8:27; Aksum · Early centuries AD", "An early nineteenth-century view of a monumental stone obelisk at Aksum, capital of the trading kingdom in the Ethiopian highlands."],
    "life-jesus-koguryo.jpg": ["Hunting Scene from a Goguryeo Tomb", "Goguryeo · Founded 37 BC", "A mural from a Goguryeo tomb showing mounted hunters. Goguryeo, founded in the first century BC, grew into a powerful kingdom in Manchuria and northern Korea."],
    "life-jesus-laurel-complex.jpg": ["Kay-Nah-Chi-Wah-Nung on the Rainy River", "North America · Middle Woodland period", "Kay-Nah-Chi-Wah-Nung, a burial mound site on the Rainy River in northwestern Ontario, lies in the homeland of the Laurel people, who lived by fishing, hunting, and gathering."],
    "life-jesus-marksville.jpg": ["A Mound at Marksville", "North America · Middle Woodland period", "An earthwork mound at Marksville in Louisiana, the site that gives its name to the Marksville culture of the lower Mississippi Valley."],
    "life-jesus-mascat.jpg": ["Historical View of Muscat", "Oman · Early 19th century", "A historical view of Muscat and its harbor on the coast of Oman, a region long connected to the maritime trade of Arabia and the Indian Ocean."],
    "life-jesus-mill-creek.jpg": ["The Mill Creek Culture of Eastern Texas", "North America · c. 200 BC – AD 800", "A map showing the Mill Creek culture of eastern Texas and the neighboring Fourche Maline and Mossy Grove cultures."],
    "life-jesus-miller.jpg": ["Pharr Mounds of the Miller Culture", "North America · c. 100 BC – AD 200", "The Pharr Mounds in northeastern Mississippi were built by people of the Miller culture during the Middle Woodland period."],
    "life-jesus-moche.jpg": ["A Moche Portrait Vessel", "Peru · Early centuries AD", "A ceramic portrait vessel of the Moche people, who built irrigation works and monumental temples on the northern coast of Peru."],
    "life-jesus-nazca.jpg": ["A Nazca Lobster Vessel", "Peru · Early centuries AD", "A painted ceramic vessel in the form of a lobster, made by the Nazca people of the southern coast of Peru."],
    "life-jesus-odrysian.jpg": ["Thracian Warriors", "Thrace · Ancient Odrysian Kingdom", "A Thracian mural depicting two warriors. The Odrysian Kingdom was the principal kingdom of ancient Thrace, north of the Aegean Sea."],
    "life-jesus-paleo-inuit.jpg": ["Dorset Ivory Carving", "Arctic North America · Dorset culture", "An ivory carving of a swimming bear made by the Dorset people, a Paleo-Inuit culture of the Canadian Arctic."],
    "life-jesus-point-peninsula.jpg": ["Serpent Mounds of the Point Peninsula Culture", "North America · Middle Woodland period", "The Serpent Mounds near Rice Lake in Ontario were built by people of the Point Peninsula culture."],
    "life-jesus-porter.jpg": ["The Mobile–Tensaw Delta", "Alabama · Middle Woodland period", "The waterway leading to the Bottle Creek mounds in the Mobile–Tensaw delta of Alabama, the region where the earlier Porter phase communities lived during the Middle Woodland period."],
    "life-jesus-saka.jpg": ["A Coin of the Indo-Scythian King Azes II", "Indo-Scythian Kingdom · 1st century BC – 1st century AD", "A coin of Azes II, one of the Saka rulers whose kingdom extended across parts of northwestern India."],
    "life-jesus-satavahana.jpg": ["A Satavahana Coin", "Deccan, India · Satavahana dynasty", "A coin of the Satavahana dynasty, which ruled much of the Deccan in central and southern India and controlled important trade routes."],
    "life-jesus-saugeen.jpg": ["The Saugeen and Point Peninsula Cultures", "Ontario · Middle Woodland period", "A map showing the regions of the Saugeen complex around the southeastern shores of Lake Huron and the neighboring Point Peninsula complex."],
    "life-jesus-silla.jpg": ["Royal Tombs of Silla", "Korea · Silla founded 57 BC", "Grassy burial mounds of the Silla kingdom in southeastern Korea, one of the Three Kingdoms of Korea."],
    "life-jesus-suren.jpg": ["Coins of the Indo-Parthian King Abdagases", "Indo-Parthian Kingdom · 1st century AD", "Coins of Abdagases, an Indo-Parthian king of the first century AD. The Indo-Parthian rulers are often associated with the Suren family of Parthia."],
    "life-jesus-swift-creek.jpg": ["Swift Creek Stamped Pottery", "North America · Middle Woodland period", "Fragments of pottery decorated with carved paddles, characteristic of the Swift Creek culture of Georgia and neighboring parts of the southeastern United States."],
    "life-jesus-couture-complex.jpg": ["The Shore of Lake St. Clair", "Ontario · Middle Woodland period", "Swans along the shore of Lake St. Clair. The people of the Couture Complex lived around this lake and the western end of Lake Erie."],
    // GS-342: Return, Empires & Maccabees (586–5 BC).
    "intertest-pella-lion-hunt.jpg": ["The Lion Hunt Mosaic of Pella", "Daniel 8:5–8, 21", "This pebble mosaic from ancient Pella, the capital of Macedon, depicts a lion hunt. Alexander the Great began his reign from Macedon in 336 BC."],
    "intertest-battle-of-ipsus.jpg": ["The Battle of Ipsus · 301 BC", "Daniel 8:8, 22; Daniel 11:4", "The Battle of Ipsus in 301 BC ended the struggle among Alexander's leading successors and confirmed the division of his empire into separate kingdoms."],
    "intertest-banias-temple-of-pan.jpg": ["The Sanctuary of Pan at Banias", "Daniel 11:13–16", "Antiochus III defeated the Ptolemaic army at Panium in 200 BC, bringing Judea under Seleucid rule. Herod later built a temple here, and his son Philip founded Caesarea Philippi at the site."],
    "intertest-antiochus-iv.jpg": ["Antiochus IV Epiphanes", "Daniel 8:9–12; Daniel 11:31", "Antiochus IV Epiphanes profaned the Temple in Jerusalem in 167 BC, stopping the daily sacrifices and setting up a pagan altar."],
    "intertest-hasmonean-coin.jpg": ["A Hasmonean Coin of Judea", "John 10:22; Hasmonean Judea · 142–63 BC", "A bronze coin issued by the last Hasmonean ruler, Mattathias Antigonus. The Hasmonean kingdom remained independent from 142 BC until Pompey captured Jerusalem in 63 BC."],
    "intertest-great-isaiah-scroll.jpg": ["The Great Isaiah Scroll from Qumran", "Isaiah 40:3; Isaiah 53", "Columns of the Great Isaiah Scroll, discovered among the Dead Sea Scrolls near Qumran. It preserves the book of Isaiah in a copy made more than a century before the birth of Jesus."],
    "intertest-pompey-jerusalem.jpg": ["Pompey in the Temple at Jerusalem · 63 BC", "Josephus, Antiquities 14.4", "After capturing Jerusalem in 63 BC, the Roman general Pompey entered the Temple, ending the independence of the Hasmonean kingdom."],
    "intertest-antioch-tyche.jpg": ["The Tyche of Antioch", "Daniel 11:5–6", "An ancient statue representing the city of Antioch on the Orontes, founded about 300 BC as the principal capital of the Seleucid Empire."],
    "intertest-maresha.jpg": ["Tel Maresha in Hellenistic Judea", "Daniel 11:5–16", "Maresha in the Judean lowlands was an important town while Judea and its neighboring lands were ruled first by the Ptolemies and then by the Seleucids."],
    "intertest-alexander-jannaeus-coin.jpg": ["Coin of Alexander Jannaeus", "Hasmonean Judea · 103–76 BC", "A bronze coin of Alexander Jannaeus, the Hasmonean king and high priest under whom the kingdom reached its greatest extent."],
    "intertest-malachi.jpg": ["The Prophet Malachi", "Malachi 1:1; Malachi 4:5–6", "Malachi called the people to honor God in worship and announced the coming messenger. His book closes the Old Testament in the traditional Christian order."],
    "intertest-mount-gerizim.jpg": ["Ruins on Mount Gerizim", "John 4:20; Deuteronomy 11:29", "Ruins on the summit of Mount Gerizim, above Shechem, where the Samaritans maintained their own temple and place of worship."],
    "intertest-alexander-babylon.jpg": ["Alexander the Great at the End of His Life", "Daniel 8:8; Daniel 11:4", "Alexander the Great died in Babylon in 323 BC. His generals soon divided the empire among themselves."],
    "intertest-essene-qumran-quarters.jpg": ["Communal Buildings at Qumran", "Hasmonean Judea · 142–63 BC", "Remains of the communal settlement at Qumran, commonly associated with the Essenes. During the Hasmonean period the Pharisees, Sadducees, and Essenes became distinct groups within Judaism."],
    "intertest-euphrates-babylonia.jpg": ["The Euphrates Valley", "Ezra 8:15, 21–23, 31", "The Euphrates valley of Mesopotamia, where waterways and canals connected the lands of the exiles. Ezra gathered the returning company beside the river that runs to Ahava."],
    "intertest-ecbatana-gold.jpg": ["Achaemenid Gold Ornament from Ecbatana", "Ezra 6:1–5", "A Persian gold ornament reported to have been found at Ecbatana, the Median capital where the scroll recording Cyrus's decree to rebuild the Temple was discovered."],
    "intertest-damascus.jpg": ["Historical View of Damascus", "Nehemiah 2:7–9", "An early photograph of Damascus, a principal city of Syria in the Persian province Beyond the River. Nehemiah carried royal letters to the governors of this province."],
    "intertest-samaria-ostraca.jpg": ["Ancient Ivory Inlays from Samaria", "Ezra 4:1–5; Nehemiah 4:1–3", "Carved ivory furniture inlays excavated at Samaria, the center of the district whose inhabitants and officials later opposed the rebuilding of Jerusalem's Temple and walls."],
    "intertest-sebaste-columns.jpg": ["The Colonnaded Street of Sebaste", "Samaria · rebuilt by Herod c. 27 BC", "The colonnaded street among the ruins of Samaria, which Herod the Great rebuilt as Sebaste in honor of Augustus."],
    "intertest-zerubbabel-temple.jpg": ["The Second Temple under Zerubbabel", "Ezra 3:8–13; Ezra 6:14–16", "A historical illustration of the Temple rebuilt by the exiles under Zerubbabel. Its foundation was laid after the first return, and it was completed in 516 BC."],
    "intertest-elephantine-papyrus.jpg": ["Aramaic Papyrus from Elephantine · 449 BC", "Elephantine, Egypt · 5th century BC", "An Aramaic marriage document from the Jewish community at Elephantine in southern Egypt, where a garrison lived under Persian rule."],
    "intertest-persian-daric.jpg": ["Persian Gold Daric", "Esther 3:13; Esther 8:10–14", "A gold daric of the Achaemenid Persian Empire. The Royal Road linked Susa with Sardis and carried the king's couriers and trade across the empire."],
    "intertest-battle-of-gaugamela.jpg": ["The Battle of Gaugamela · 331 BC", "Daniel 8:5–7, 20–21", "Alexander the Great defeated Darius III at Gaugamela, near Arbela, in 331 BC, bringing the Achaemenid Persian Empire to its end."],
    "intertest-masada-northern-palace.jpg": ["Model of Herod's Northern Palace at Masada", "Masada · c. 37–31 BC", "A model of the terraced northern palace that Herod the Great built on the desert fortress of Masada above the Dead Sea."],
    "intertest-herodium.jpg": ["Herodium · Herod's Fortress and Tomb", "Herodium · c. 23–4 BC", "Herod the Great built this fortified palace on a raised hill south of Bethlehem and was buried at Herodium."],
    "intertest-jericho-herodian.jpg": ["Herod's Winter Palaces at Jericho", "Jericho · c. 30–4 BC", "Remains of the winter palace complex at Jericho, where Herod the Great maintained his residence in the warm Jordan Valley."],
    "intertest-alexandria-pharos.jpg": ["Alexandria and Its Lighthouse", "Daniel 11:5; Acts 18:24", "An old view of Alexandria and its lighthouse. Alexander founded the city in 331 BC, and it became the capital of Ptolemaic Egypt."],
    "intertest-cassander-coin.jpg": ["Coin of Cassander, King of Macedon", "Daniel 8:8, 22", "A coin of Cassander, who ruled Macedon and Greece after Alexander's death and founded Thessalonica about 315 BC."],
    "intertest-lysimachus-coin.jpg": ["Coin of Lysimachus", "Daniel 8:8, 22", "A silver tetradrachm of Lysimachus, who took Thrace and later parts of Asia Minor, including Pergamum, after the division of Alexander's empire."],
    "intertest-yehud-coins.jpg": ["Coins of Yehud, the Persian Province of Judah", "Ezra 5:1–2; Nehemiah 1:2–3", "Small coins inscribed YHD, issued in the Persian province of Yehud, where the returned exiles rebuilt the Temple and the walls of Jerusalem."],
    "intertest-adena-mound.jpg": ["The Adena Mound in Ohio", "Adena culture · North America", "The Adena Mound near Chillicothe, Ohio. The Adena people built earthen burial mounds and ceremonial earthworks in the Ohio Valley."],
    "intertest-ainu-ceremony.jpg": ["Ainu Ceremony in Northern Japan", "Ainu · Hokkaido and northern Japan", "A historical painting of an Ainu ceremony. The Ainu are the indigenous people of Hokkaido and the neighboring northern islands."],
    "intertest-tayma-stele.jpg": ["Stele from the Oasis of Tayma", "Isaiah 21:13–14; Ezekiel 27:21", "An ancient inscribed stele from Tayma, an oasis in northern Arabia on the caravan routes used by Arab tribes."],
    "intertest-bactria-ai-khanoum.jpg": ["Decorated Plate from Ai Khanoum", "Bactria · 3rd century BC", "A plate from Ai Khanoum in Bactria, where Greek and Central Asian artistic traditions met in the Hellenistic kingdoms."],
    "intertest-bosporan-panticapaeum.jpg": ["Panticapaeum, Capital of the Bosporan Kingdom", "Bosporan Kingdom · northern Black Sea", "Ruins at Panticapaeum, the capital of the Bosporan Kingdom, which controlled the strait between the Black Sea and the Sea of Azov."],
    "intertest-carthage-tophet.jpg": ["Punic Stele at Carthage", "Carthaginian Empire · North Africa", "A carved stele from the Tophet of Carthage, the Phoenician city in North Africa that became Rome's great rival in the western Mediterranean."],
    "intertest-celtic-gundestrup.jpg": ["The Celtic Gundestrup Cauldron", "Celts · Iron Age Europe", "A decorated silver panel of the Gundestrup Cauldron, one of the best-known works associated with the Iron Age Celts of Europe."],
    "intertest-chavin-vessel.jpg": ["Chavín Ceramic Vessel", "Chavín culture · Peru", "A ceramic vessel of the Chavín culture, centered at Chavín de Huántar in the highlands of Peru."],
    "intertest-chorrera-figurine.jpg": ["Chorrera Ceramic Figurine", "Chorrera culture · Ecuador", "A ceramic figurine of the Chorrera culture of ancient Ecuador."],
    "intertest-glades-southern-florida-mask.jpg": ["Ancient Wooden Mask from Southern Florida", "Glades culture · southern Florida", "A carved wooden mask preserved in southern Florida, where the peoples of the Glades region lived by fishing, hunting, and gathering among coastal wetlands."],
    "intertest-guanches.jpg": ["Guanches of Gran Canaria", "Guanches · Canary Islands", "A sixteenth-century depiction of the indigenous people of Gran Canaria, the Guanches of the Canary Islands."],
    "intertest-hadramaut-shabwa.jpg": ["Capital from the Royal Palace of Shabwa", "Hadramaut · southern Arabia", "A decorated architectural capital from the royal palace at Shabwa, capital of the ancient incense-trading kingdom of Hadramaut."],
    "intertest-han-pottery-manor.jpg": ["Han Dynasty Pottery Manor", "Han dynasty · 206 BC–AD 220", "A ceramic model of a manor house from Han dynasty China, whose empire connected East Asia with Central Asia."],
    "intertest-san-rock-paintings.jpg": ["San Rock Paintings", "Khoisan · southern Africa", "Rock paintings made by San artists in southern Africa, preserving scenes from the lives and beliefs of Khoisan hunter-gatherers."],
    "intertest-masinissa.jpg": ["Masinissa, Son of Gala of Numidia", "Numidia · 3rd–2nd century BC", "An ancient bust identified as Masinissa, son of Gala, king of the eastern Numidian Massylii. Masinissa later united the Numidian kingdoms."],
    "intertest-syphax.jpg": ["Syphax, King of Western Numidia", "Western Numidia · died 203 BC", "A historical tapestry depicting the death of Syphax, king of the western Numidian Masaesyli, who allied with Carthage during the Second Punic War."],
    "intertest-mauretania-mausoleum.jpg": ["Royal Mausoleum of Mauretania", "Mauretania · North Africa", "The great circular royal tomb of the kings of ancient Mauretania, west of Numidia in North Africa."],
    "intertest-maurya-lion-capital.jpg": ["Lion Capital of Ashoka at Sarnath", "Mauryan Empire · 3rd century BC", "The Lion Capital erected by the Mauryan emperor Ashoka at Sarnath, a symbol of the empire that united much of the Indian subcontinent."],
    "intertest-maya-el-mirador.jpg": ["La Danta Pyramid at El Mirador", "Maya civilization · Mesoamerica", "La Danta, a monumental pyramid at El Mirador, one of the largest cities of the early Maya civilization."],
    "intertest-minyue-palace.jpg": ["Model of a Minyue Palace", "Minyue · southeastern China", "A museum model of a palace of the Minyue kingdom, which ruled in present-day Fujian in southeastern China."],
    "intertest-monte-alban.jpg": ["Carved Stele at Monte Albán", "Monte Albán · Oaxaca, Mexico", "A carved stone stele at Monte Albán, the hilltop Zapotec capital overlooking the Valley of Oaxaca."],
    "intertest-nabataean-petra.jpg": ["Petra, Capital of the Nabataeans", "Galatians 1:17", "The rock-cut monument of Ad Deir at Petra, capital of the Nabataean Kingdom, which controlled the incense trade routes through Arabia."],
    "intertest-nanyue-jade.jpg": ["Jade from the Tomb of a Nanyue King", "Nanyue · 204–111 BC", "A jade carving from the tomb of a king of Nanyue, the kingdom that ruled southern China and northern Vietnam."],
    "intertest-paracas-textile.jpg": ["Embroidered Paracas Textile", "Paracas culture · coastal Peru", "Detail of an embroidered mantle of the Paracas culture, known for its richly colored textiles on the southern coast of Peru."],
    "intertest-parthian-cataphract.jpg": ["Parthian Armored Horseman", "Acts 2:9", "A Parthian armored horseman fighting a lion. The Parthian Empire stretched across Iran and Mesopotamia and was Rome's principal eastern rival."],
    "intertest-pergamon-acropolis.jpg": ["The Acropolis of Pergamon", "Revelation 2:12–13", "A reconstruction of the acropolis of Pergamon, capital of the Attalid kingdom in western Asia Minor."],
    "intertest-pomeranian-face-urn.jpg": ["Pomeranian Face Urn", "Pomeranian culture · 500–400 BC", "A face urn of the Pomeranian culture, an Iron Age culture of northern and central Poland."],
    "intertest-qataban-inscription.jpg": ["Qatabanian Inscription", "Qataban · southern Arabia", "An inscription in the script of Qataban, an ancient kingdom of southern Arabia that prospered through the incense trade."],
    "intertest-roman-forum.jpg": ["The Roman Forum", "Roman Republic · Italy", "The Roman Forum, the political and public center of Rome during the Roman Republic."],
    "intertest-saami-lavvu.jpg": ["Saami Tents in Northern Scandinavia", "Saami · northern Scandinavia", "A historical photograph of Saami people beside their lavvu tents in northern Scandinavia."],
    "intertest-saba-inscription.jpg": ["Sabaean Inscription", "1 Kings 10:1–2; Ezekiel 27:22–23", "An inscription in the ancient South Arabian script of Saba, the kingdom of southwestern Arabia associated with biblical Sheba."],
    "intertest-scythian-pectoral.jpg": ["Scythian Gold Pectoral", "Colossians 3:11", "A gold neck ornament of the Scythians, nomadic horse-riding peoples of the Eurasian steppe."],
    "intertest-teotihuacan-moon.jpg": ["Pyramid of the Moon at Teotihuacan", "Teotihuacan · Valley of Mexico", "The Pyramid of the Moon at Teotihuacan, the great city in the Valley of Mexico whose earliest monumental buildings date to the centuries around the beginning of the common era."],
    "intertest-tungus-evenk.jpg": ["Evenk Family of Siberia", "Tungusic peoples · Siberia and the Amur", "An early twentieth-century photograph of an Evenk family, one of the Tungusic peoples of Siberia and northeastern Asia."],
    "intertest-pazyryk-carpet.jpg": ["The Pazyryk Carpet", "Altai Mountains · 5th–3rd century BC", "A woolen carpet preserved in a frozen burial mound of the Pazyryk culture in the Altai region of southern Siberia and Central Asia."],
    "intertest-xiongnu-buckle.jpg": ["Bronze Belt Buckle from Mongolia or Southern Siberia", "Xiongnu · 2nd–1st century BC", "A bronze belt buckle from Mongolia or southern Siberia, the homeland of the Xiongnu, the nomadic confederation north of Han China."],
    "intertest-papuan-kuk.jpg": ["Ancient Agricultural Site of Kuk", "Papuan highlands · New Guinea", "The Kuk agricultural site in the highlands of New Guinea, where people cultivated drained fields for thousands of years."],
    "intertest-pampas-querandi.jpg": ["Querandí People of the Pampas", "Pampas · South America", "A historical depiction of the Querandí, indigenous inhabitants of the Pampas grasslands of South America."],
    "intertest-simhala-anuradhapura.jpg": ["Ruwanwelisaya at Anuradhapura", "Sri Lanka · 2nd century BC", "The great stupa of Ruwanwelisaya at Anuradhapura, begun under King Dutugamunu in the second century BC."],
    "intertest-malay-people.jpg": ["Malay Women of Sumatra", "Malay peoples · Southeast Asia", "A historical photograph of Malay women in Sumatra, part of the maritime peoples of the Southeast Asian islands."],
    "intertest-sa-huynh.jpg": ["Sa Huỳnh Pottery of Mainland Southeast Asia", "Sa Huỳnh culture · Southeast Asia", "A pottery vase of the Sa Huỳnh culture, an Iron Age culture of mainland Southeast Asia. Early Mon-Khmer-speaking communities lived in this region during the same broad period."],
    "intertest-carchemish-euphrates.jpg": ["The Euphrates at Carchemish", "Ezra 7:9; Jeremiah 46:2", "The Euphrates seen from the mound of Carchemish, an ancient crossing point on the upper Euphrates along the route between Mesopotamia and the lands to the west."],
    "intertest-gamla.jpg": ["Ancient Gamla", "Luke 4:16–17; Acts 15:21", "The site of ancient Gamla, east of the Sea of Galilee, where an early synagogue from the Second Temple period was excavated. Synagogues became centers of Scripture reading and teaching in Galilee and throughout the Diaspora."],
    "intertest-arakan-coins.jpg": ["Coins of Arakan", "Arakan · Bay of Bengal", "Coins from the early kingdom of Arakan, on the eastern coast of the Bay of Bengal in present-day western Myanmar."],
    "intertest-beja-shield.jpg": ["Shield of the Beja People", "Blemmyes · Eastern Desert", "A shield of the Beja people of the Eastern Desert between the Nile and the Red Sea. The ancient Blemmyes of this region are generally regarded as ancestors of the Beja."],
    "intertest-curonian-apuole.jpg": ["The Curonian Fortress of Apuolė", "Curonians · eastern Baltic coast", "A reconstruction of part of the fortified settlement of Apuolė in Lithuania, later a stronghold of the Curonians, a Baltic people of the eastern Baltic coast."],
    "intertest-dardanian-coin.jpg": ["Coin of King Monunius", "Dardania · 3rd century BC", "A silver coin of Monunius, a king associated with the Dardanians and Illyrians of the central Balkans."],
    "intertest-adichanallur.jpg": ["Iron Age Finds from Adichanallur", "Iron Age · southern India", "Objects excavated at Adichanallur in southern India, an important burial site of the South Indian Iron Age."],
    "intertest-kush-meroe.jpg": ["Pyramid of Meroe", "Acts 8:27", "A royal pyramid at Meroe, capital of the Kingdom of Kush in Nubia, drawn in 1821."],
    "intertest-minaean-stele.jpg": ["Minaean Inscribed Stele", "Maʽin · southern Arabia", "A stele inscribed in the language of Maʽin, found at al-Ula. The Minaean kingdom of southern Arabia traded incense along caravan routes through Arabia."],
    "intertest-milograd-vessel.jpg": ["Milograd Culture Pottery", "Milograd culture · 6th–5th century BC", "A clay vessel of the Milograd culture, an Iron Age culture of the forest and river regions of present-day Belarus and northern Ukraine."],
    "intertest-scandinavian-iron-age.jpg": ["The Hjortspring Boat", "Scandinavia · c. 350 BC", "The Hjortspring boat, a wooden war canoe deposited in Denmark during the early Iron Age, before the later Viking Age of the Norse peoples."],
    "intertest-tai-dai.jpg": ["Dai People of Yunnan", "Tai peoples · 1935", "Members of the Dai ethnic group in Dehong, Yunnan. The Dai are a Tai-speaking people of southwestern China and neighboring Southeast Asia."],
    "intertest-wankarani-llama.jpg": ["Wankarani Stone Llama Head", "Wankarani culture · Bolivian Altiplano", "A carved stone llama head attributed to the Wankarani culture, whose herding villages occupied the high plains of Bolivia."],
    "intertest-yuezhi-coin.jpg": ["Coin of the Yuezhi", "Yuezhi · 1st century BC", "A coin issued by the Yuezhi, a people who migrated from the borders of China into Central Asia and Bactria."],
    "intertest-zhangzhung-kailash.jpg": ["Mount Kailash in Western Tibet", "Zhangzhung · western Tibet", "Mount Kailash in western Tibet, a sacred mountain in the region associated with the ancient kingdom of Zhangzhung."],
    // GS-340: pictures for every parable in Parables of Jesus.
    "parable-wheat-and-tares.jpg": ["The Wheat and the Tares", "Matthew 13:24–30, 36–43", "While men slept, an enemy sowed tares among the wheat. Both grow together until the harvest, when the tares are gathered to be burned and the wheat gathered into the barn."],
    "parable-mustard-seed.jpg": ["The Mustard Seed", "Matthew 13:31–32; Mark 4:30–32; Luke 13:18–19", "The Kingdom of Heaven is like a grain of mustard seed, the least of all seeds, which grows into a tree so that the birds of the air lodge in its branches."],
    "parable-leaven.jpg": ["The Leaven", "Matthew 13:33; Luke 13:20–21", "A woman hid leaven in three measures of meal until the whole was leavened. The Kingdom of God quietly spreads and fills the whole."],
    "parable-hidden-treasure.jpg": ["The Hidden Treasure", "Matthew 13:44", "The Kingdom of Heaven is like treasure hidden in a field. When a man finds it, he sells all that he has and buys that field."],
    "parable-pearl-of-great-price.jpg": ["The Pearl of Great Price", "Matthew 13:45–46", "A merchant seeking goodly pearls found one pearl of great price, sold all that he had, and bought it."],
    "parable-dragnet.jpg": ["The Dragnet", "Matthew 13:47–50", "The Kingdom of Heaven is like a net cast into the sea that gathered every kind of fish. The good were gathered into vessels, and the bad were cast away."],
    "parable-two-debtors.jpg": ["The Two Debtors", "Luke 7:36–50", "In the house of Simon the Pharisee, a woman washed Jesus' feet with her tears. The one forgiven much loves much."],
    "parable-unforgiving-servant.jpg": ["The Unforgiving Servant", "Matthew 18:21–35", "A king forgave his servant a great debt, but that servant refused to forgive a fellow servant a small debt. So likewise shall the Heavenly Father do, if ye forgive not everyone his brother from your hearts."],
    "parable-friend-at-midnight.jpg": ["The Friend at Midnight", "Luke 11:5–8", "A man went to his friend at midnight asking for three loaves. Because of his persistence the friend rose and gave him as many as he needed. Ask, and it shall be given you."],
    "parable-rich-fool.jpg": ["The Rich Fool", "Luke 12:16–21", "A rich man planned to pull down his barns and build bigger ones, but God said, Thou fool, this night thy soul shall be required of thee. So is he that layeth up treasure for himself and is not rich toward God."],
    "parable-barren-fig-tree.jpg": ["The Barren Fig Tree", "Luke 13:6–9", "A man found no fruit on his fig tree for three years. The vinedresser asked for one more year to dig about it, a call to repent while there is still time."],
    "parable-great-banquet.jpg": ["The Great Banquet", "Luke 14:15–24", "Those invited to the great supper made excuses, so the master brought in the poor, the maimed, the halt and the blind from the streets and the highways."],
    "parable-lost-coin.jpg": ["The Lost Coin", "Luke 15:8–10", "A woman who lost one of her ten silver coins lit a lamp, swept the house and searched diligently until she found it, then called her friends to rejoice with her."],
    "parable-shrewd-manager.jpg": ["The Shrewd Manager", "Luke 16:1–13", "A steward called to give account acted wisely for his future. Make friends by using worldly wealth well, for no servant can serve God and mammon."],
    "parable-rich-man-and-lazarus.jpg": ["The Rich Man and Lazarus", "Luke 16:19–31", "Lazarus lay at the rich man's gate, desiring the crumbs from his table. After death Lazarus was comforted and the rich man was in torment, for they have Moses and the prophets."],
    "parable-persistent-widow.jpg": ["The Persistent Widow and the Unjust Judge", "Luke 18:1–8", "A widow kept coming to an unjust judge until he granted her justice. Men ought always to pray and not to faint."],
    "parable-pharisee-and-tax-collector.jpg": ["The Pharisee and the Tax Collector", "Luke 18:9–14", "The Pharisee boasted of his own goodness, but the tax collector prayed, God be merciful to me a sinner, and went down to his house justified."],
    "parable-workers-in-the-vineyard.jpg": ["The Workers in the Vineyard", "Matthew 20:1–16", "The householder hired workers through the day and paid each a penny, even those hired at the eleventh hour. So the last shall be first, and the first last."],
    "parable-ten-minas.jpg": ["The Ten Minas", "Luke 19:11–27", "A nobleman gave his servants minas and said, Occupy till I come. Each servant was rewarded according to how faithfully he used what he was given."],
    "parable-two-sons.jpg": ["The Two Sons", "Matthew 21:28–32", "A father asked his two sons to work in his vineyard. The first said he would not, but later repented and went; the second said he would go, but did not."],
    "parable-wicked-tenants.jpg": ["The Wicked Tenants", "Matthew 21:33–46; Mark 12:1–12; Luke 20:9–19", "The tenants of the vineyard beat the owner's servants and killed his son. The stone which the builders rejected became the head of the corner."],
    "parable-wedding-feast.jpg": ["The Wedding Feast", "Matthew 22:1–14", "A king made a marriage feast for his son, and when the invited guests refused, his servants gathered everyone they found. One guest without a wedding garment was cast out."],
    "parable-ten-virgins.jpg": ["The Ten Virgins", "Matthew 25:1–13", "Five wise virgins took oil with their lamps, but five foolish took none. Watch therefore, for ye know neither the day nor the hour wherein the Son of man cometh."],
    "parable-talents.jpg": ["The Talents", "Matthew 25:14–30", "A man traveling into a far country entrusted talents to his servants. Those who used them faithfully heard, Well done, thou good and faithful servant."],
    "parable-sheep-and-goats.jpg": ["The Sheep and the Goats", "Matthew 25:31–46", "When the Son of man comes in His glory, He separates the sheep from the goats. Inasmuch as ye have done it unto one of the least of these my brethren, ye have done it unto me."],
    "abraham-covenant-stars.jpg": ["God's Covenant with Abram under the Stars", "Genesis 15:5\u20136", "The LORD brought Abram outside and said, \"Look now toward heaven, and tell the stars, if thou be able to number them: so shall thy seed be.\" And he believed in the LORD; and he counted it to him for righteousness."],
    "abraham-isaac-moriah.jpg": ["Abraham Offers Isaac on Mount Moriah", "Genesis 22:1\u201314", "Abraham bound Isaac on the altar on Mount Moriah, and the angel of the LORD stayed his hand. Abraham called the place Jehovah-jireh, \"In the mount of the LORD it shall be seen.\""],
    "ark-entering-jerusalem-david.jpg": ["David Brings the Ark of the Covenant into Jerusalem", "2 Samuel 6:12\u201315", "David brought up the ark of the LORD from the house of Obed-edom into the city of David with gladness, and David danced before the LORD with all his might."],
    "brazen-serpent-wilderness.jpg": ["The Brazen Serpent Lifted Up in the Wilderness", "Numbers 21:6\u20139; John 3:14\u201315", "Fiery serpents bit the people, and Moses made a serpent of brass and put it upon a pole; everyone who looked upon it lived. Jesus said, \"Even so must the Son of man be lifted up.\""],
    "calvary-three-crosses-golgotha.jpg": ["The Crucifixion at Golgotha \u00b7 Three Crosses", "Luke 23:33\u201343; John 19:17\u201318", "At Calvary, the place called Golgotha, they crucified Jesus between two malefactors. He prayed, \"Father, forgive them; for they know not what they do.\""],
    "council-of-nicaea-ad325.jpg": ["The Council of Nicaea \u00b7 AD 325", "John 1:1; Colossians 2:9", "Emperor Constantine called the bishops to Nicaea, where the council confessed that the Son is true God, of one substance with the Father."],
    "declaration-of-arbroath-1320.jpg": ["The Declaration of Arbroath \u00b7 April 6, 1320", "Declaration of Arbroath (1320)", "The Scottish barons wrote to Pope John XXII declaring that they fought \"not for glory, nor riches, nor honours but for freedom alone.\""],
    "elijah-mount-carmel-fire.jpg": ["Elijah and the Fire on Mount Carmel", "1 Kings 18:30\u201339", "Elijah repaired the altar of the LORD, and the fire of the LORD fell and consumed the burnt sacrifice. The people fell on their faces and said, \"The LORD, he is the God.\""],
    "elisha-chariots-of-fire-dothan.jpg": ["Elisha and the Chariots of Fire at Dothan", "2 Kings 6:13\u201317", "The mountain around Dothan was full of horses and chariots of fire round about Elisha, and Elisha prayed, \"LORD, open his eyes, that he may see.\""],
    "esther-before-king-susa.jpg": ["Esther Comes before King Ahasuerus in Susa", "Esther 4:14\u201316; 5:1\u20133", "Queen Esther went in to the king in the inner court, and the king held out the golden sceptre. \"Who knoweth whether thou art come to the kingdom for such a time as this?\""],
    "ezekiel-valley-dry-bones.jpg": ["Ezekiel's Vision of the Valley of Dry Bones", "Ezekiel 37:1\u201314", "The LORD set Ezekiel down in the valley full of dry bones and said, \"O ye dry bones, hear the word of the LORD.\" Breath came into them, and they lived, an exceeding great army."],
    "feeding-five-thousand-galilee.jpg": ["Jesus Feeds the Five Thousand", "Matthew 14:15\u201321; John 6:5\u201313", "Jesus blessed five loaves and two fishes, and the disciples gave them to the multitude. They all ate and were filled, and twelve baskets of fragments remained."],
    "fiery-furnace-babylon.jpg": ["The Fiery Furnace in Babylon", "Daniel 3:19\u201327", "Shadrach, Meshach and Abed-nego were cast into the burning fiery furnace, and the king saw four men loose, walking in the fire, \"and the form of the fourth is like the Son of God.\""],
    "garden-of-eden-creation.jpg": ["The Garden of Eden", "Genesis 1:31; 2:8\u201315", "God planted a garden eastward in Eden and put the man there to dress it and to keep it. \"And God saw every thing that he had made, and, behold, it was very good.\""],
    "gethsemane-olive-trees.jpg": ["Jesus Prays in the Garden of Gethsemane", "Matthew 26:36\u201346; Luke 22:39\u201344", "Among the olive trees Jesus prayed, \"O my Father, if it be possible, let this cup pass from me: nevertheless not as I will, but as thou wilt.\""],
    "gideon-300-midian.jpg": ["Gideon and the Three Hundred against Midian", "Judges 7:16\u201322", "Gideon's three hundred men blew the trumpets, broke the pitchers and cried, \"The sword of the LORD, and of Gideon,\" and the LORD set every man's sword against his fellow."],
    "hezekiah-sennacherib-jerusalem.jpg": ["Hezekiah, Jerusalem and the Assyrian Army of Sennacherib", "2 Kings 18:13\u201319:36; Isaiah 37", "Hezekiah spread Sennacherib's letter before the LORD and prayed. That night the angel of the LORD smote the Assyrian camp, and Jerusalem was delivered."],
    "isaiah-temple-vision.jpg": ["Isaiah's Vision of the LORD in the Temple", "Isaiah 6:1\u20138", "Isaiah saw the Lord sitting upon a throne, high and lifted up, and the seraphim cried, \"Holy, holy, holy, is the LORD of hosts.\" Isaiah answered, \"Here am I; send me.\""],
    "jacobs-ladder-bethel.jpg": ["Jacob's Ladder at Bethel", "Genesis 28:10\u201322", "Jacob dreamed of a ladder set up on the earth reaching to heaven, with the angels of God ascending and descending on it. He said, \"This is none other but the house of God.\""],
    "jeremiah-weeping-jerusalem-586bc.jpg": ["Jeremiah Weeps over Jerusalem \u00b7 586 BC", "Jeremiah 9:1; Lamentations 1:1; 2 Kings 25:8\u201310", "\"Oh that my head were waters, and mine eyes a fountain of tears, that I might weep day and night for the slain of the daughter of my people!\" In 586 BC Nebuchadnezzar burned the house of the LORD."],
    "jesus-calming-storm-galilee.jpg": ["Jesus Calms the Storm on the Sea of Galilee", "Mark 4:37\u201341", "Jesus arose, rebuked the wind and said unto the sea, \"Peace, be still.\" The wind ceased, and there was a great calm."],
    "job-whirlwind-uz.jpg": ["The LORD Answers Job out of the Whirlwind", "Job 38:1\u20134; 42:5\u20136", "Then the LORD answered Job out of the whirlwind: \"Where wast thou when I laid the foundations of the earth? declare, if thou hast understanding.\""],
    "john-patmos-revelation.jpg": ["John Receives the Revelation on the Island of Patmos", "Revelation 1:9\u201311", "John was on the isle called Patmos for the word of God, and heard behind him a great voice saying, \"What thou seest, write in a book.\""],
    "jonah-nineveh-gates.jpg": ["Jonah Preaches at the Gates of Nineveh", "Jonah 3:1\u201310", "Jonah entered Nineveh and cried, \"Yet forty days, and Nineveh shall be overthrown.\" The people of Nineveh believed God and turned from their evil way."],
    "joseph-pharaoh-egypt.jpg": ["Joseph Stands before Pharaoh in Egypt", "Genesis 41:14\u201341", "Pharaoh told Joseph his dreams, and Joseph said, \"God shall give Pharaoh an answer of peace.\" Pharaoh set Joseph over all the land of Egypt."],
    "last-supper-upper-room.jpg": ["The Last Supper in the Upper Room", "Matthew 26:26\u201328; Luke 22:19\u201320", "Jesus took bread and blessed it, and took the cup, saying, \"This is my blood of the new testament, which is shed for many for the remission of sins.\""],
    "moses-burning-bush-horeb.jpg": ["Moses and the Burning Bush at Horeb", "Exodus 3:1\u20136", "The angel of the LORD appeared to Moses in a flame of fire out of the midst of a bush, and God said, \"Put off thy shoes from off thy feet, for the place whereon thou standest is holy ground.\""],
    "nativity-bethlehem-shepherds.jpg": ["The Birth of Jesus in Bethlehem \u00b7 The Shepherds", "Luke 2:8\u201316", "The angel said to the shepherds, \"Unto you is born this day in the city of David a Saviour, which is Christ the Lord.\" They found Mary and Joseph, and the babe lying in a manger."],
    "nebuchadnezzar-statue-dream.jpg": ["Nebuchadnezzar's Dream of the Great Statue", "Daniel 2:31\u201345", "Daniel told the king of the great image of gold, silver, brass, iron and clay, and of the stone cut out without hands that became a great mountain and filled the whole earth."],
    "nehemiah-rebuilding-walls.jpg": ["Nehemiah Rebuilds the Walls of Jerusalem", "Nehemiah 2:17\u201318; 6:15", "Nehemiah said, \"Come, and let us build up the wall of Jerusalem, that we be no more a reproach.\" The wall was finished in fifty and two days."],
    "passover-egypt-night.jpg": ["The Passover Night in Egypt", "Exodus 12:7\u201313", "Israel put the blood of the lamb on the two side posts and the upper door post. \"When I see the blood, I will pass over you,\" and at midnight the LORD struck the firstborn of Egypt."],
    "paul-shipwreck-malta.jpg": ["Paul's Shipwreck on the Island of Malta", "Acts 27:41\u201344; 28:1\u20132", "The ship ran aground, and all escaped safe to land on the island called Melita, where the barbarous people shewed them no little kindness."],
    "road-to-damascus-paul.jpg": ["Saul Meets the Risen Jesus on the Road to Damascus", "Acts 9:3\u20136", "Suddenly there shined round about Saul a light from heaven, and he heard a voice saying, \"Saul, Saul, why persecutest thou me?\""],
    "ruth-boaz-bethlehem.jpg": ["Ruth and Boaz in the Fields of Bethlehem", "Ruth 2:8\u201312", "Boaz said to Ruth, \"The LORD recompense thy work, and a full reward be given thee of the LORD God of Israel, under whose wings thou art come to trust.\""],
    "samson-temple-dagon.jpg": ["Samson Pulls Down the Temple of Dagon at Gaza", "Judges 16:23\u201330", "Samson took hold of the two middle pillars and bowed himself with all his might, and the house fell upon the lords and all the people."],
    "sodom-gomorrah-judgment.jpg": ["The Judgment of Sodom and Gomorrah", "Genesis 19:24\u201328", "Then the LORD rained upon Sodom and upon Gomorrah brimstone and fire from the LORD out of heaven, and the smoke of the country went up as the smoke of a furnace."],
    "tabernacle-wilderness-sinai.jpg": ["The Tabernacle in the Wilderness at Sinai", "Exodus 25:8\u20139; 40:34\u201338", "\"Let them make me a sanctuary; that I may dwell among them.\" When the tabernacle was finished, the glory of the LORD filled it, and the cloud rested upon it."],
    "transfiguration-mount-hermon.jpg": ["The Transfiguration of Jesus", "Matthew 17:1\u20135", "Jesus was transfigured before Peter, James and John: \"his face did shine as the sun, and his raiment was white as the light.\" Moses and Elijah appeared, and the voice said, \"This is my beloved Son.\""],
    "triumphal-entry-palm-sunday.jpg": ["The Triumphal Entry into Jerusalem \u00b7 Palm Sunday", "Matthew 21:8\u20139; Zechariah 9:9", "The multitudes spread their garments and branches in the way and cried, \"Hosanna to the Son of David: Blessed is he that cometh in the name of the Lord.\""],
    "wycliffe-tyndale-bible-translation.jpg": ["Wycliffe and Tyndale Translate the Bible into English", "Psalm 119:105", "John Wycliffe's followers produced the first English Bible (c. 1382), and William Tyndale translated the New Testament from Greek (1526), so ordinary people could read God's Word."],
    "alexander-great-jerusalem-332bc.jpg": ["Alexander the Great Comes to Jerusalem \u00b7 332 BC", "Daniel 8:5\u20138, 21; Josephus, Antiquities 11.8.5", "After taking Tyre and Gaza, Alexander came to Jerusalem. Josephus records that the high priest showed him the prophecy of Daniel, and Alexander offered sacrifice in the Temple."],
    "arsareth-carpathian-valley.jpg": ["Arsareth \u00b7 The Far Country beyond the River", "2 Esdras (4 Ezra) 13:40\u201346", "The ten tribes taken captive by Assyria went to a far country, \"where never mankind dwelt,\" called Arsareth, through the narrow passages of the river."],
    "ascension-mount-of-olives.jpg": ["The Ascension of Jesus from the Mount of Olives", "Acts 1:9\u201312", "While the disciples beheld, Jesus was taken up, and a cloud received Him out of their sight. The angels said He would come again in like manner."],
    "assyrian-exile-samaria-722bc.jpg": ["The Assyrian Exile of Israel from Samaria \u00b7 722 BC", "2 Kings 17:5\u20136, 18", "The king of Assyria took Samaria and carried Israel away into Assyria, because they obeyed not the voice of the LORD their God."],
    "balaam-angel-vineyard-path.jpg": ["Balaam, the Donkey and the Angel in the Vineyard Path", "Numbers 22:22\u201331", "The angel of the LORD stood in a narrow path of the vineyards, and the donkey saw him. Then the LORD opened the eyes of Balaam, and he saw the angel standing in the way."],
    "battle-of-emmaus-maccabees-165bc.jpg": ["Judas Maccabeus Defeats the Greeks at Emmaus \u00b7 165 BC", "1 Maccabees 4:1\u201325", "Judas and his small army fell upon the camp at Emmaus, and the Gentile host fled into the plain, opening the way to cleanse the Temple."],
    "behistun-rock-inscription-media.jpg": ["The Behistun Inscription of Darius I", "Ezra 5\u20136; Behistun Inscription (c. 520 BC)", "High on the rock at Behistun, Darius recorded his victories in Old Persian, Elamite and Babylonian, the key that later unlocked cuneiform writing."],
    "caucasus-dariel-gorge-migration.jpg": ["The Dariel Gorge through the Caucasus Mountains", "2 Kings 17:6; 2 Esdras 13:40\u201345", "The mountain passes of the Caucasus, including the Dariel Gorge, were ancient routes between the lands of the Assyrian exile and the northern steppes."],
    "cyrus-decree-babylon-539bc.jpg": ["The Decree of Cyrus \u00b7 Babylon, 539 BC", "Ezra 1:1\u20134; Isaiah 44:28; 45:1", "Cyrus king of Persia proclaimed, \"The LORD God of heaven... hath charged me to build him an house at Jerusalem,\" and let the exiles return."],
    "danite-phoenician-mediterranean-ships.jpg": ["Danite and Phoenician Ships on the Mediterranean", "Judges 5:17; Genesis 49:13", "\"Why did Dan remain in ships?\" Phoenician and Danite seafarers carried trade and settlers across the Mediterranean."],
    "david-hiding-en-gedi-caves.jpg": ["David Hiding from Saul in the Caves of En-gedi", "1 Samuel 24:1\u20137", "Saul went into the cave at En-gedi where David and his men were hiding. David cut off the skirt of Saul's robe but would not stretch forth his hand against the LORD's anointed."],
    "dead-sea-scrolls-qumran-caves.jpg": ["The Dead Sea Scrolls in the Caves of Qumran", "Isaiah 40:8", "Scrolls hidden in caves near Qumran preserved copies of the Hebrew Scriptures, including the Great Isaiah Scroll, more than a thousand years older than previously known manuscripts."],
    "deborah-barak-kishon-river.jpg": ["Deborah and Barak at the Kishon River", "Judges 4:4\u201316; 5:20\u201321", "Deborah judged Israel and sent Barak against Sisera. The LORD discomfited Sisera, and the river of Kishon swept them away."],
    "eleazar-war-elephant-beth-zechariah.jpg": ["Eleazar and the War Elephant at Beth-zechariah", "1 Maccabees 6:43\u201346", "Eleazar ran under the elephant he thought carried the king, slew it, and was crushed beneath it, \"and gave his life to save his people.\""],
    "elijah-brook-cherith-ravens.jpg": ["Elijah Fed by Ravens at the Brook Cherith", "1 Kings 17:2\u20136", "Elijah hid by the brook Cherith, and the ravens brought him bread and flesh in the morning and in the evening, and he drank of the brook."],
    "ephesus-seven-churches-revelation.jpg": ["Ephesus \u00b7 The Church That Left Its First Love", "Revelation 2:1\u20137", "To the church of Ephesus the risen Christ said, \"Thou hast left thy first love. Remember therefore from whence thou art fallen, and repent.\""],
    "ezra-reading-law-water-gate.jpg": ["Ezra Reads the Law at the Water Gate", "Nehemiah 8:1\u20138", "Ezra the scribe brought the law before the congregation, read it from morning until midday, and gave the sense so that the people understood the reading."],
    "great-awakening-open-air-preaching.jpg": ["The Great Awakening \u00b7 Open-Air Preaching", "Acts 2:37\u201338", "In the 1730s and 1740s preachers such as George Whitefield and Jonathan Edwards preached in the open air, and multitudes were awakened to repent and believe the gospel."],
    "hannah-praying-shiloh-tabernacle.jpg": ["Hannah Prays at the Tabernacle in Shiloh", "1 Samuel 1:9\u201318", "Hannah, in bitterness of soul, prayed unto the LORD and wept sore, vowing to give her son to the LORD. Eli answered, \"Go in peace.\""],
    "herod-rebuilding-second-temple.jpg": ["Herod the Great Rebuilds the Second Temple", "John 2:20; Josephus, Antiquities 15.11", "Herod began rebuilding and enlarging the Temple in Jerusalem. \"Forty and six years was this temple in building,\" the Jews told Jesus."],
    "amos-tekoa-shepherd-prophet.jpg": ["Amos of Tekoa, the Shepherd Prophet", "Amos 1:1; 7:14\u201315", "Amos was a herdman and gatherer of sycomore fruit from Tekoa. \"The LORD took me as I followed the flock, and the LORD said unto me, Go, prophesy unto my people Israel.\""],
    "belshazzar-handwriting-on-wall.jpg": ["Belshazzar and the Handwriting on the Wall", "Daniel 5:1\u201328", "At Belshazzar's feast fingers of a man's hand wrote on the plaster of the wall: MENE, MENE, TEKEL, UPHARSIN. That night Babylon fell."],
    "cain-abel-altars.jpg": ["Cain and Abel Bring Their Offerings", "Genesis 4:3\u20138", "The LORD had respect unto Abel and to his offering, but unto Cain and to his offering he had not respect. By faith Abel offered a more excellent sacrifice (Hebrews 11:4)."],
    "constantine-milvian-bridge-ad312.jpg": ["Constantine at the Milvian Bridge \u00b7 AD 312", "Eusebius, Life of Constantine 1.28\u201331", "Before the battle of the Milvian Bridge Constantine saw a sign in the sky, and after his victory he favored the Christian church."],
    "crossing-jordan-ark-gilgal.jpg": ["Israel Crosses the Jordan \u00b7 The Ark and the Memorial at Gilgal", "Joshua 3:14\u201317; 4:19\u201324", "The priests bearing the ark stood on dry ground in the midst of Jordan, and all Israel passed over. At Gilgal they set up twelve stones as a memorial."],
    "doubting-thomas-upper-room.jpg": ["Thomas Sees the Risen Jesus", "John 20:26\u201329", "Jesus said to Thomas, \"Reach hither thy finger, and behold my hands... and be not faithless, but believing.\" Thomas answered, \"My Lord and my God.\""],
    "elijah-chariot-of-fire-jordan.jpg": ["Elijah Taken Up by a Chariot of Fire at the Jordan", "2 Kings 2:8\u201311", "Elijah and Elisha crossed the Jordan, and \"there appeared a chariot of fire, and horses of fire... and Elijah went up by a whirlwind into heaven.\""],
    "good-samaritan-jericho-road.jpg": ["The Good Samaritan on the Road to Jericho", "Luke 10:30\u201337", "A certain man went down from Jerusalem to Jericho and fell among thieves. A Samaritan had compassion, bound up his wounds and took care of him."],
    "gutenberg-bible-printing-press-1455.jpg": ["Gutenberg's Printing Press and the Bible \u00b7 c. 1455", "Psalm 119:130", "Johann Gutenberg printed the Bible with movable type at Mainz, the first major book printed in the West, opening the way for Scripture to spread widely."],
    "habakkuk-watchtower-judah.jpg": ["Habakkuk on His Watchtower", "Habakkuk 2:1\u20134", "\"I will stand upon my watch... and will watch to see what he will say unto me.\" The LORD answered, \"The just shall live by his faith.\""],
    "hosea-prophesying-samaria-market.jpg": ["Hosea Prophesies in Samaria", "Hosea 4:6; 14:1", "Hosea called Israel to return to the LORD: \"My people are destroyed for lack of knowledge.\" \"O Israel, return unto the LORD thy God.\""],
    "jacob-wrestling-angel-peniel.jpg": ["Jacob Wrestles with the Angel at Peniel", "Genesis 32:24\u201330", "Jacob wrestled until the breaking of the day and said, \"I will not let thee go, except thou bless me.\" He called the place Peniel, \"for I have seen God face to face.\""],
    "jesus-cleansing-temple-court.jpg": ["Jesus Cleanses the Temple Court", "Matthew 21:12\u201313; John 2:14\u201316", "Jesus cast out all them that sold and bought in the temple and said, \"My house shall be called the house of prayer; but ye have made it a den of thieves.\""],
    "joshua-sun-stand-still-gibeon.jpg": ["The Sun Stands Still over Gibeon", "Joshua 10:12\u201314", "Joshua said, \"Sun, stand thou still upon Gibeon,\" and the sun stood still until the people had avenged themselves upon their enemies."],
    "josiah-rediscovering-book-of-law.jpg": ["Josiah Hears the Rediscovered Book of the Law", "2 Kings 22:8\u201311; 23:1\u20133", "Hilkiah the high priest found the book of the law in the house of the LORD. When King Josiah heard it, he rent his clothes and renewed the covenant."],
    "king-james-bible-translators-1611.jpg": ["The King James Bible Translators \u00b7 1611", "Psalm 12:6\u20137", "About fifty scholars, meeting at Westminster, Oxford and Cambridge, translated the Authorized Version published in 1611."],
    "laodicea-lukewarm-aqueduct-ruins.jpg": ["Laodicea \u00b7 The Lukewarm Church", "Revelation 3:14\u201320", "Laodicea received water by aqueduct and was known for lukewarm water. Christ said, \"Because thou art lukewarm... I will spue thee out of my mouth.\""],
    "manna-quail-wilderness-sin.jpg": ["Manna and Quail in the Wilderness of Sin", "Exodus 16:4\u201315", "At evening the quails came up and covered the camp, and in the morning the dew left a small round thing, manna, which Israel ate forty years."],
    "melchizedek-blessing-abraham.jpg": ["Melchizedek Blesses Abram at Salem", "Genesis 14:18\u201320; Hebrews 7:1\u20133", "Melchizedek king of Salem brought forth bread and wine, and blessed Abram. Abram gave him tithes of all."],
    "micah-bethlehem-prophecy-hills.jpg": ["Micah Foretells the Ruler from Bethlehem", "Micah 5:2", "\"But thou, Bethlehem Ephratah... out of thee shall he come forth unto me that is to be ruler in Israel; whose goings forth have been from of old, from everlasting.\""],
    "paul-corinth-tentmaking-agora.jpg": ["Paul Makes Tents and Preaches in Corinth", "Acts 18:1\u20134", "Paul stayed with Aquila and Priscilla in Corinth, and because he was of the same craft he worked with them as tentmakers, reasoning in the synagogue every sabbath."],
    "paul-rome-house-arrest-letters.jpg": ["Paul under House Arrest in Rome", "Acts 28:30\u201331", "Paul dwelt two whole years in his own hired house, receiving all that came in unto him, preaching the kingdom of God with all confidence."],
    "pergamum-acropolis-altar-hill.jpg": ["Pergamum \u00b7 Where Satan's Seat Is", "Revelation 2:12\u201317", "Christ wrote to Pergamum, \"I know thy works, and where thou dwellest, even where Satan's seat is,\" and commended Antipas, His faithful martyr."],
    "peter-cornelius-caesarea-maritima.jpg": ["Peter and Cornelius at Caesarea", "Acts 10:34\u201345", "Peter said, \"Of a truth I perceive that God is no respecter of persons,\" and the Holy Ghost fell on the Gentiles who heard the word."],
    "philadelphia-open-door-archway.jpg": ["Philadelphia \u00b7 The Open Door", "Revelation 3:7\u20138", "\"Behold, I have set before thee an open door, and no man can shut it: for thou hast a little strength, and hast kept my word.\""],
    "prodigal-son-father-embrace.jpg": ["The Prodigal Son Welcomed by His Father", "Luke 15:20\u201324", "When the son was yet a great way off, his father saw him, had compassion, ran, fell on his neck and kissed him."],
    "sardis-acropolis-temple-artemis.jpg": ["Sardis \u00b7 \"Thou Hast a Name That Thou Livest\"", "Revelation 3:1\u20133", "To Sardis Christ said, \"Thou hast a name that thou livest, and art dead. Be watchful, and strengthen the things which remain.\""],
    "smyrna-polycarp-roman-arena.jpg": ["Smyrna and the Martyrdom of Polycarp", "Revelation 2:8\u201310", "\"Fear none of those things which thou shalt suffer... be thou faithful unto death, and I will give thee a crown of life.\" Polycarp, bishop of Smyrna, was martyred there about AD 155."],
    "solomon-wisdom-judgment-court.jpg": ["Solomon's Wise Judgment", "1 Kings 3:16\u201328", "Two women claimed one living child. Solomon's judgment revealed the true mother, and all Israel feared the king, for they saw that the wisdom of God was in him."],
    "stephen-first-martyr-jerusalem.jpg": ["Stephen, the First Martyr", "Acts 7:55\u201360", "Stephen, full of the Holy Ghost, looked up and saw the glory of God and Jesus standing on the right hand of God. As he was stoned he prayed, \"Lord, lay not this sin to their charge.\""],
    "thyatira-purple-dye-guild-market.jpg": ["Thyatira \u00b7 Trade Guilds and Purple Dye", "Revelation 2:18\u201329; Acts 16:14", "Thyatira was known for its trade guilds and purple dye; Lydia, a seller of purple from Thyatira, heard Paul at Philippi."],
    "twelve-spies-eschol-grapes.jpg": ["The Twelve Spies Return with Grapes from Eshcol", "Numbers 13:23\u201327", "The spies came to the brook of Eshcol and cut down a branch with one cluster of grapes, which they carried between two on a staff."],
    "us-supreme-court-moses-ten-commandments.jpg": ["Moses and the Ten Commandments at the U.S. Supreme Court", "Exodus 20:1\u201317", "The courtroom frieze of the U.S. Supreme Court includes Moses holding the tablets of the Ten Commandments among the great lawgivers of history."],
    "waldensians-alpine-valley-preachers.jpg": ["The Waldensians in the Alpine Valleys", "Matthew 5:14\u201316", "The followers of Peter Waldo preached in the common tongue and carried Scripture into the Alpine valleys of Piedmont, enduring persecution for centuries."],
    "zechariah-golden-lampstand-vision.jpg": ["Zechariah's Vision of the Golden Lampstand", "Zechariah 4:2\u20136", "Zechariah saw a candlestick all of gold with two olive trees beside it. \"Not by might, nor by power, but by my spirit, saith the LORD of hosts.\""],
    // GS-312: Biblical World Empires museum busts, reliefs and ruins photographs.
    "empire-assur-ziggurat-ruins.jpg": ["The Ziggurat and City Walls of Assur", "2 Kings 15:19\u201329; Isaiah 10:5\u201312", "The ancient ziggurat and ruins of Assur (Qal'at Sherqat, Iraq), the religious heartland of the Neo-Assyrian Empire whose kings Tiglath-Pileser III, Shalmaneser V and Sargon II conquered the northern kingdom of Israel."],
    "empire-nineveh-lamassu-sennacherib.jpg": ["Assyrian Siege Relief from Sennacherib's Palace at Nineveh", "2 Kings 17:6; 2 Kings 19:36; Nahum 1\u20133", "A gypsum wall relief from the South-West Palace of Sennacherib at Nineveh (about 700\u2013692 BC, now in the British Museum) showing Assyrian siege engines attacking the walls of Lachish in Judah."],
    "empire-babylon-ishtar-gate.jpg": ["The Ishtar Gate of Babylon", "Daniel 2:37\u201338; Daniel 4:30; Daniel 5:30\u201331", "The blue-glazed Ishtar Gate of Babylon, built by Nebuchadnezzar II and rebuilt in the Pergamon Museum, Berlin. Babylon, the head of gold in Daniel's vision, destroyed Jerusalem in 586 BC and fell to Persia in 539 BC."],
    "empire-susa-palace-darius-ruins.jpg": ["Persian Immortal Archers from the Palace of Darius at Susa", "Daniel 8:2, 20; Esther 1:2; Nehemiah 1:1", "The glazed-brick frieze of Persian royal guards (the Immortals) from the Palace of Darius I at Susa, now in the Louvre. Susa was the Persian winter capital and the setting of the Book of Esther."],
    "empire-persepolis-gate-of-all-nations.jpg": ["The Gate of All Nations at Persepolis", "Daniel 2:39; Esther 1:1; Ezra 1:1\u20134", "The ruins of the Gate of All Nations at Persepolis, the ceremonial capital begun by Darius I and completed by Xerxes, with its colossal guardian bulls."],
    "empire-alexander-the-great-bust.jpg": ["Alexander the Great \u00b7 The Azara Herm", "Daniel 8:5\u20138, 21; Daniel 11:3\u20134", "The Azara Herm, a Roman marble copy of a portrait of Alexander the Great, inscribed with his name (Louvre Ma 436). From Pella, the royal capital of Macedonia, Alexander launched the Greek conquest of Persia."],
    "empire-battle-of-issus-alexander-mosaic.jpg": ["The Alexander Mosaic \u00b7 Battle of Issus", "Daniel 8:5\u20137", "The Alexander Mosaic from the House of the Faun at Pompeii (Naples National Archaeological Museum) shows Alexander the Great charging King Darius III of Persia at the Battle of Issus in 333 BC."],
    "empire-tyre-causeway-ruins.jpg": ["The Ancient Ruins of Tyre", "Ezekiel 26:3\u201314; Zechariah 9:3\u20134", "The hippodrome among the ruins of ancient Tyre, Lebanon. In 332 BC Alexander built a causeway from the mainland to the island fortress, and the silted causeway joined the island to the coast."],
    "empire-alexandria-ptolemy-bust-ruins.jpg": ["Marble Bust of Ptolemy I Soter", "Daniel 11:4\u20135; Acts 18:24", "A marble bust of Ptolemy I Soter (Louvre Ma 849), Alexander's general who founded the Ptolemaic dynasty of Egypt. Alexandria became the Ptolemaic capital and the home of the Greek translation of the Hebrew Scriptures, the Septuagint."],
    "empire-gaugamela-battle-darius-alexander.jpg": ["Greeks and Persians in Battle \u00b7 The Alexander Sarcophagus", "Daniel 8:5\u20138, 20\u201321", "A battle relief of Greeks and Persians on the Alexander Sarcophagus (Istanbul Archaeological Museums, late 4th century BC), the closest ancient depiction of Alexander's war with Persia, which ended at Gaugamela in 331 BC."],
    "empire-seleucus-i-nicator-bust.jpg": ["Bronze Bust of Seleucus I Nicator", "Daniel 11:6\u201331; Acts 11:19\u201326", "The bronze bust of Seleucus I Nicator from the Villa of the Papyri at Herculaneum (Naples National Archaeological Museum). Seleucus founded Antioch on the Orontes, capital of the Seleucid Empire and later a launchpad for the early church."],
    "empire-augustus-prima-porta-rome.jpg": ["Augustus of Prima Porta", "Daniel 2:40; Daniel 7:7; Luke 2:1; Acts 28:16", "The marble statue of Caesar Augustus from Prima Porta (Vatican Museums), shown addressing his troops. Augustus issued the census decree at the time of Jesus's birth (Luke 2:1)."],
    "empire-caesarea-maritima-ruins.jpg": ["The Roman Aqueduct at Caesarea Maritima", "Luke 3:1; Acts 23:23\u201333; Acts 25:1\u201312", "The Roman aqueduct on the Mediterranean beach at Caesarea Maritima, the deep-water harbor city Herod the Great built in honor of Augustus and the seat of the Roman governors of Judea."],
    // GS-317: 65 new pictures from Will (Batch 4 remainder + all 16 categories).
    "samuel-anointing-david-bethlehem.jpg": ["Samuel Anoints Young David at Bethlehem", "1 Samuel 16:1\u201313", "The LORD sent Samuel to Bethlehem to the house of Jesse, and Samuel anointed the young shepherd David in the midst of his brothers; and the Spirit of the LORD came upon David from that day forward."],
    "queen-of-sheba-solomon-jerusalem.jpg": ["The Queen of Sheba Visits King Solomon in Jerusalem", "1 Kings 10:1\u201313; 2 Chronicles 9:1\u201312", "The queen of Sheba came to Jerusalem with a very great train, camels bearing spices, gold and precious stones, to test Solomon with hard questions, and she saw that the half had not been told her."],
    "naaman-healed-jordan-river.jpg": ["Naaman the Syrian Healed in the Jordan River", "2 Kings 5:1\u201314", "Naaman, captain of the host of Syria, dipped himself seven times in the Jordan as the prophet Elisha directed, and his flesh came again like the flesh of a little child, and he was clean."],
    "scythian-cimmerian-steppe-riders.jpg": ["Scythian and Cimmerian Riders on the Eurasian Steppe", "Genesis 10:2\u20133; Jeremiah 51:27; Josephus, Antiquities 1.6.1", "The Bible names Gomer and Ashkenaz among the sons of Japheth. Josephus identifies Gomer with the peoples the Greeks called Galatians and later writers linked the northern steppe riders, the Cimmerians and Scythians, with these early migrations."],
    "stone-of-scone-tara-coronation.jpg": ["The Stone of Scone and the Hill of Tara", "Genesis 28:18\u201322; Declaration of Arbroath (1320)", "Medieval Scottish and Irish tradition linked the coronation stone of Scone and Tara with Jacob's pillar stone at Bethel, carried west by the wanderings of God's people."],
    "septuagint-alexandria-library.jpg": ["The Septuagint Translated in Alexandria", "Letter of Aristeas; Psalm 119:105", "In the third century BC, Jewish scholars in Alexandria translated the Hebrew Scriptures into Greek. This translation, the Septuagint, was widely read by Greek-speaking Jews and quoted often in the New Testament."],
    "mattathias-modein-revolt-167bc.jpg": ["Mattathias Begins the Maccabean Revolt at Modi'in \u00b7 167 BC", "1 Maccabees 2:1\u201328", "When the king's officers ordered sacrifice to idols at Modi'in, the aged priest Mattathias refused, cried out for all who were zealous for the law to follow him, and fled with his sons to the mountains."],
    "judas-maccabeus-beth-horon-166bc.jpg": ["Judas Maccabeus at the Pass of Beth-horon \u00b7 166 BC", "1 Maccabees 3:13\u201324", "Judas Maccabeus met the army of Seron at the going up of Beth-horon with a small company, trusted the LORD who saves by many or by few, and won the victory."],
    "wise-men-magi-star-bethlehem.jpg": ["The Wise Men Follow the Star to Bethlehem", "Matthew 2:1\u201312", "Wise men from the east saw His star and came to worship the newborn King of the Jews. They rejoiced with exceeding great joy, fell down and worshipped Him, and opened their treasures of gold, frankincense and myrrh."],
    "wedding-at-cana-water-to-wine.jpg": ["Jesus Turns Water into Wine at the Wedding in Cana", "John 2:1\u201311", "At a wedding in Cana of Galilee, Jesus told the servants to fill six stone water jars with water, and the water became wine. This beginning of miracles manifested His glory, and His disciples believed on Him."],
    "jesus-woman-at-jacobs-well.jpg": ["Jesus and the Samaritan Woman at Jacob's Well", "John 4:5\u201326", "Jesus, wearied with His journey, sat on Jacob's well at Sychar and told the Samaritan woman of living water: \"Whosoever drinketh of the water that I shall give him shall never thirst.\""],
    "jesus-walking-on-water-galilee.jpg": ["Jesus Walks on the Sea of Galilee and Reaches Out to Peter", "Matthew 14:22\u201333", "In the fourth watch of the night Jesus went to His disciples walking on the sea. Peter walked on the water to go to Jesus, and when he was afraid and began to sink, Jesus caught him and said, \"O thou of little faith, wherefore didst thou doubt?\""],
    "raising-of-lazarus-bethany.jpg": ["Jesus Raises Lazarus from the Tomb at Bethany", "John 11:38\u201344", "Before the open tomb at Bethany Jesus cried with a loud voice, \"Lazarus, come forth,\" and he that was dead came forth, bound hand and foot with graveclothes."],
    "road-to-emmaus-sunset.jpg": ["The Risen Jesus Walks with Two Disciples on the Road to Emmaus", "Luke 24:13\u201335", "On resurrection day the risen Jesus drew near and walked with two disciples going to Emmaus, and beginning at Moses and all the prophets He expounded the things concerning Himself."],
    "philip-ethiopian-eunuch-gaza-road.jpg": ["Philip and the Ethiopian Official on the Gaza Road", "Acts 8:26\u201339", "Philip joined the Ethiopian official reading Isaiah in his chariot, preached unto him Jesus, and baptized him in water along the desert road that goes down from Jerusalem to Gaza."],
    "paul-silas-philippi-prison-earthquake.jpg": ["Paul and Silas in the Philippian Prison \u00b7 The Earthquake", "Acts 16:25\u201334", "At midnight Paul and Silas prayed and sang praises unto God. Suddenly there was a great earthquake, the prison doors opened and everyone's bands were loosed, and the jailer believed in God with all his house."],
    "iona-abbey-early-celtic-church.jpg": ["Iona Abbey and the Early Celtic Church", "Psalm 96:3; Matthew 28:19\u201320", "Columba founded a monastery on the island of Iona in AD 563, and from Iona missionaries carried the Gospel across Scotland and northern England, copying the Scriptures by hand."],
    "martin-luther-wittenberg-1517.jpg": ["Martin Luther and the Ninety-Five Theses at Wittenberg \u00b7 1517", "Romans 1:17; Habakkuk 2:4", "On October 31, 1517, Martin Luther posted his Ninety-Five Theses on the door of the Castle Church in Wittenberg, calling the church back to Scripture and to salvation by faith alone."],
    "mayflower-compact-plymouth-1620.jpg": ["The Pilgrims Sign the Mayflower Compact \u00b7 1620", "Psalm 105:8\u201311; Hebrews 11:13\u201316", "Before landing at Plymouth, the Pilgrim leaders signed the Mayflower Compact in the ship's cabin, covenanting together for the glory of God and the advancement of the Christian faith."],
    "liberty-bell-independence-hall-1776.jpg": ["The Liberty Bell at Independence Hall, Philadelphia \u00b7 1776", "Leviticus 25:10", "The bell in the Pennsylvania State House, later called the Liberty Bell, carries the words \"Proclaim liberty throughout all the land unto all the inhabitants thereof\" (Leviticus 25:10)."],
    "daniel-70-weeks-jerusalem-decree.jpg": ["Daniel's Seventy Weeks \u00b7 The Decree to Restore and Build Jerusalem", "Daniel 9:24\u201327; Ezra 7:11\u201313", "Seventy weeks are determined upon thy people and upon thy holy city. From the going forth of the commandment to restore and to build Jerusalem unto the Messiah the Prince shall be seven weeks, and threescore and two weeks."],
    "fall-of-jerusalem-ad70-temple.jpg": ["The Fall of Jerusalem and the Temple \u00b7 AD 70", "Matthew 24:1\u20132; Luke 21:20\u201324; Daniel 9:26", "Jesus foretold that Jerusalem would be compassed with armies and that not one stone of the Temple would be left upon another. In AD 70 the Roman armies of Titus besieged Jerusalem and the Temple was burned."],
    "four-beasts-daniel-7-vision.jpg": ["Daniel's Vision of the Four Beasts", "Daniel 7:1\u201314", "Daniel saw four great beasts come up from the sea: a lion with eagle's wings, a bear, a leopard with four wings, and a dreadful fourth beast. Then the Son of man came with the clouds of heaven, and His dominion is an everlasting dominion."],
    "bible-timeline-eras-panorama.jpg": ["The Bible Timeline from Creation to the Early Church", "2 Timothy 3:16\u201317; Luke 24:27", "From Creation, the Flood and Babel, through the patriarchs, the Exodus, the kingdoms, the exile and return, to the life of Jesus and the early church, the Bible tells one unfolding story of God's plan."],
    "adam-to-jesus-generations-scroll.jpg": ["From Adam to Jesus \u00b7 Generations and Lifespans", "Genesis 5; Genesis 11:10\u201332; Luke 3:23\u201338", "Scripture records the generations from Adam to Noah, from Shem to Abraham, and on to David and Jesus, with the long lifespans before the Flood and the shorter lifespans after Babel."],
    "noahs-ark-mount-ararat-rainbow.jpg": ["Noah's Ark Rests on the Mountains of Ararat beneath the Rainbow", "Genesis 8:4; 9:12\u201316", "The ark rested upon the mountains of Ararat, and God set His bow in the cloud as the token of His covenant that the waters would never again become a flood to destroy all flesh."],
    "tower-of-babel-shinar-plain.jpg": ["The Tower of Babel on the Plain of Shinar", "Genesis 11:1\u20139", "The whole earth was of one language, and the people built a city and a tower on the plain of Shinar. The LORD confounded their language and scattered them abroad upon the face of all the earth."],
    "abraham-leaving-ur-caravan.jpg": ["Abraham's Family Leaves Ur of the Chaldeans", "Genesis 11:31; 12:1\u20134; Hebrews 11:8", "Terah took Abram his son and Lot and Sarai, and they went forth from Ur of the Chaldees toward Canaan. Later the LORD called Abram to leave Haran for the land He would show him, and Abram went out by faith."],
    "joseph-coat-of-many-colors.jpg": ["Joseph's Coat of Many Colours", "Genesis 37:3\u201328", "Israel loved Joseph more than all his children and made him a coat of many colours. His brothers envied him, sold him to Ishmeelite traders, and Joseph was carried down into Egypt."],
    "job-restored-land-of-uz.jpg": ["Job Restored in the Land of Uz", "Job 42:10\u201317", "The LORD turned the captivity of Job when he prayed for his friends, and the LORD gave Job twice as much as he had before. So the LORD blessed the latter end of Job more than his beginning."],
    "parting-of-the-red-sea-exodus.jpg": ["Israel Crosses the Parted Red Sea", "Exodus 14:21\u201329", "Moses stretched out his hand over the sea, and the LORD made the sea dry land, and the children of Israel went into the midst of the sea upon the dry ground, the waters a wall unto them."],
    "ten-commandments-mount-sinai.jpg": ["The Ten Commandments Given on Mount Sinai", "Exodus 19:16\u201320; 20:1\u201317; 31:18", "The LORD descended upon Mount Sinai in fire and spoke the Ten Commandments to Israel, and He gave Moses two tables of testimony, tables of stone, written with the finger of God."],
    "walls-of-jericho-joshua-trumpets.jpg": ["The Trumpets Sound and the Walls of Jericho Fall", "Joshua 6:1\u201320", "On the seventh day the priests blew the trumpets of rams' horns, the people shouted with a great shout, and the wall of Jericho fell down flat."],
    "cities-of-refuge-levitical-gates.jpg": ["The Levitical Cities and the Cities of Refuge", "Numbers 35:6\u201314; Joshua 20:1\u20139; 21:41", "Israel gave the Levites forty-eight cities with their suburbs, and six of them were cities of refuge, where someone who killed a person by accident could flee for safety."],
    "deborah-palm-tree-ephraim.jpg": ["Deborah the Prophetess under Her Palm Tree", "Judges 4:4\u201314", "Deborah, a prophetess, dwelt under the palm tree of Deborah between Ramah and Bethel in mount Ephraim, and the children of Israel came up to her for judgment. She called Barak to lead Israel against Sisera."],
    "david-and-goliath-elah-valley.jpg": ["David Faces Goliath in the Valley of Elah", "1 Samuel 17:40\u201350", "David took his staff, chose five smooth stones out of the brook, and with his sling struck the Philistine champion Goliath, so that all the earth would know there is a God in Israel."],
    "david-cave-of-adullam-judea.jpg": ["David in the Cave of Adullam", "1 Samuel 22:1\u20132; Psalm 57; Psalm 142", "David escaped to the cave Adullam, and everyone that was in distress, in debt, or discontented gathered themselves unto him, and he became a captain over them."],
    "solomons-temple-dedication-jerusalem.jpg": ["Solomon Dedicates the Temple in Jerusalem", "1 Kings 8:10\u201311, 22\u201330; 2 Chronicles 7:1\u20133", "When Solomon finished praying at the dedication of the Temple, the fire came down from heaven and the glory of the LORD filled the house."],
    "daniel-in-the-lions-den.jpg": ["Daniel Kept Safe in the Lions' Den", "Daniel 6:16\u201323", "Daniel was cast into the den of lions for praying to his God, and God sent His angel and shut the lions' mouths, because Daniel believed in his God."],
    "amos-shepherd-prophet-tekoa.jpg": ["Amos, the Shepherd Prophet of Tekoa", "Amos 1:1; 7:14\u201315", "Amos was a herdman of Tekoa and a gatherer of sycomore fruit. The LORD took him as he followed the flock and said, \"Go, prophesy unto my people Israel.\""],
    "hosea-samaria-northern-kingdom.jpg": ["Hosea Calls the Northern Kingdom Back to the LORD", "Hosea 1:1; 6:1\u20133; 14:1\u20134", "Hosea prophesied in the days of Jeroboam son of Joash, king of Israel, calling Samaria and the northern kingdom to return to the LORD, for He will heal and love them freely."],
    "ezra-reads-law-water-gate-platform.jpg": ["Ezra Reads the Law from the Wooden Pulpit at the Water Gate", "Nehemiah 8:1\u20138", "Ezra the scribe stood upon a pulpit of wood at the water gate, opened the book in the sight of all the people, and read in the law of God distinctly, giving the sense."],
    "cyrus-decree-return-babylon.jpg": ["Cyrus's Decree Sends the Exiles Home to Rebuild the Temple", "Ezra 1:1\u20134; 2 Chronicles 36:22\u201323; Isaiah 44:28", "The LORD stirred up the spirit of Cyrus king of Persia to make a proclamation: whoever among His people wished to go up to Jerusalem could go and build the house of the LORD."],
    "boy-jesus-in-the-temple.jpg": ["The Boy Jesus in the Temple", "Luke 2:41\u201352", "When Jesus was twelve years old, His parents found Him in the Temple sitting in the midst of the doctors, both hearing them and asking them questions, and all that heard Him were astonished."],
    "jesus-calling-fishermen-galilee.jpg": ["Jesus Calls the Fishermen by the Sea of Galilee", "Matthew 4:18\u201322; Mark 1:16\u201320", "Walking by the Sea of Galilee, Jesus saw Peter and Andrew casting a net into the sea and said, \"Follow me, and I will make you fishers of men.\" He also called James and John, who left their boat and their father and followed Him."],
    "empty-tomb-resurrection-morning.jpg": ["Resurrection Morning at the Empty Tomb", "Matthew 28:1\u20136; John 20:1\u20138", "At dawn on the first day of the week the stone was rolled away from the tomb, and the angel said to the women, \"He is not here: for he is risen, as he said.\""],
    "ancient-jerusalem-second-temple-model.jpg": ["First-Century Jerusalem and Herod's Second Temple", "Luke 21:5; John 2:20; Matthew 24:1\u20132", "In the time of Jesus, Jerusalem was crowned by Herod's great Temple, built of white stone and gold on the Temple Mount, with its courts, colonnades and the Antonia Fortress."],
    "day-of-pentecost-upper-room.jpg": ["The Day of Pentecost in Jerusalem", "Acts 2:1\u20134", "When the day of Pentecost was fully come, the disciples were all with one accord in one place. There came a sound from heaven as of a rushing mighty wind, and they were all filled with the Holy Ghost."],
    "paul-preaching-mars-hill-athens.jpg": ["Paul Preaches on Mars Hill in Athens", "Acts 17:22\u201331", "Paul stood in the midst of Mars' hill and declared to the Athenians the God whom they ignorantly worshipped, the Lord of heaven and earth who gives to all life and breath."],
    "where-bible-books-were-written-scrolls.jpg": ["Where the Books of the Bible Were Written", "2 Peter 1:21; 2 Timothy 3:16", "Holy men of God spoke as they were moved by the Holy Ghost. The books of the Bible were written in many places, from Sinai and Jerusalem to Babylon, Corinth, Rome and the island of Patmos."],
    "new-jerusalem-revelation-vision.jpg": ["The New Jerusalem Coming Down from God", "Revelation 21:1\u20134, 10\u201323", "John saw the holy city, new Jerusalem, coming down from God out of heaven, prepared as a bride adorned for her husband, with a wall of jasper and a city of pure gold like clear glass."],
    "women-of-god-faith-history.jpg": ["Women of God Who Shaped History", "Proverbs 31:30; Acts 16:14\u201315; 2 Timothy 1:5", "Across the centuries, faithful Christian women prayed, taught their children the Scriptures, and encouraged the church, from the early church to the missionaries of modern times."],
    "american-frontier-circuit-rider.jpg": ["A Frontier Circuit Rider Carries the Bible", "Romans 10:14\u201315; 2 Timothy 4:2", "Circuit-riding preachers rode horseback through the American frontier, carrying the Bible to cabins, camp meetings and new settlements, preaching the Gospel wherever people gathered."],
    "law-and-legal-theory-ten-commandments.jpg": ["Biblical Law and the Foundations of Law in America", "Exodus 20:1\u201317; Deuteronomy 16:18\u201320", "The Ten Commandments and the laws God gave Israel shaped ideas of justice for centuries, and American founders and courts often looked to biblical law as a foundation of righteous judgment."],
    "ancient-roman-road-via-maris.jpg": ["The Via Maris \u00b7 The Ancient Way of the Sea", "Isaiah 9:1; Matthew 4:15", "The Via Maris, the Way of the Sea, was the great ancient road linking Egypt with Syria and Mesopotamia along the coast and through Galilee, \"by the way of the sea, beyond Jordan, in Galilee of the nations.\""],
    "jordan-river-sea-of-galilee-waters.jpg": ["The Jordan River Flowing from the Sea of Galilee", "Joshua 3:14\u201317; Matthew 3:13; Mark 1:9", "The Jordan River flows south from the Sea of Galilee toward the Dead Sea. Israel crossed it on dry ground, Naaman was healed in it, and John baptized Jesus in the Jordan."],
    "promised-land-covenant-borders-vista.jpg": ["The Promised Land Seen from Mount Nebo", "Deuteronomy 34:1\u20134; Genesis 15:18", "The LORD showed Moses from Mount Nebo all the land which He swore to give Abraham, Isaac and Jacob, from the river of Egypt unto the great river, the river Euphrates."],
    "parable-of-the-sower-galilee.jpg": ["The Parable of the Sower", "Matthew 13:3\u201323; Mark 4:3\u201320", "A sower went forth to sow. Some seeds fell by the way side, some upon stony places, some among thorns, and some into good ground and brought forth fruit. The seed is the word of God."],
    "parable-of-the-lost-sheep-shepherd.jpg": ["The Parable of the Lost Sheep", "Luke 15:3\u20137; Matthew 18:12\u201314", "The shepherd leaves the ninety and nine and goes after the one lost sheep until he finds it, and lays it on his shoulders rejoicing. There is joy in heaven over one sinner that repenteth."],
    "covenant-rainbow-altar-stones.jpg": ["God's Covenant Remembered at the Stone Altar beneath the Rainbow", "Genesis 8:20; 9:12\u201316; 12:7", "Noah built an altar to the LORD after the Flood, and God set His rainbow in the cloud as the token of His covenant. The patriarchs later built altars wherever God renewed His promises."],
    "hebrew-feasts-menorah-shofar.jpg": ["The Hebrew Feasts \u00b7 Menorah, Shofar and Unleavened Bread", "Leviticus 23:1\u201344; Exodus 25:31\u201337", "The LORD appointed holy feasts for Israel: Passover, Unleavened Bread, Firstfruits, Weeks, Trumpets, the Day of Atonement and Tabernacles, celebrated with the menorah, the shofar and unleavened bread."],
    "ancient-biblical-coins-weights-shekel.jpg": ["Ancient Biblical Coins and Stone Weights", "Exodus 30:13; Leviticus 19:36; Mark 12:42", "Israel used the shekel as a weight of silver, with the gerah, bekah and talent, and in New Testament times people used coins such as the denarius and the widow's two mites."],
    "dead-sea-scrolls-qumran-jar-caves.jpg": ["Scroll Jars in the Caves of Qumran above the Dead Sea", "Isaiah 40:8; Psalm 119:89", "In caves near Qumran, clay jars preserved the Dead Sea Scrolls, including copies of the Hebrew Scriptures more than a thousand years older than previously known manuscripts."],
    "biblical-languages-hebrew-greek-scroll.jpg": ["The Biblical Languages \u00b7 Hebrew and Greek Manuscripts", "John 19:20; Luke 4:17; Daniel 2:4", "The Old Testament was written mostly in Hebrew, with some Aramaic, and the New Testament in Greek. Faithful copyists preserved these manuscripts so we can read God's Word today."],
    "twelve-tribes-camp-banners-wilderness.jpg": ["The Twelve Tribes Encamped around the Tabernacle", "Numbers 2:1\u201334", "The children of Israel pitched their tents by their own standard, with the ensign of their father's house, round about the tabernacle of the congregation."],
    // GS-326: 16 dedicated historical and biblical illustrations.
    "battle-of-tours-ad732.jpg": ["The Battle of Tours · AD 732", "Battle of Tours (AD 732)", "Between Tours and Poitiers in Francia, the Frankish army of Charles Martel met the advancing Umayyad force. The battle checked the northward advance into western Europe and became a turning point in the early medieval West."],
    "first-crusade-jerusalem-1099.jpg": ["The First Crusade at the Walls of Jerusalem · AD 1099", "First Crusade, capture of Jerusalem (July 15, 1099)", "After the long march from Europe and the sieges of Antioch and Jerusalem, the First Crusade took Jerusalem in July 1099. Crusader banners rose over the city walls, and the Latin Kingdom of Jerusalem was established."],
    "hattin-third-crusade-levant.jpg": ["Hattin and the Third Crusade in the Levant · AD 1187–1192", "Battle of Hattin (AD 1187); Third Crusade (AD 1189–1192)", "In 1187 Saladin defeated the crusader army at the Horns of Hattin and retook Jerusalem. The Third Crusade followed, with the siege of Acre and the battle of Arsuf, and the coastal cities remained contested until Acre fell in 1291."],
    "fall-of-constantinople-1453.jpg": ["The Fall of Constantinople at the Theodosian Walls · AD 1453", "Fall of Constantinople (May 29, 1453)", "In May 1453 the Ottoman army besieged Constantinople and broke through the Theodosian Walls. The city fell on May 29, ending the Byzantine Empire and closing a long chapter of Christian rule on the Bosporus."],
    "battle-of-lepanto-1571.jpg": ["The Battle of Lepanto · AD 1571", "Battle of Lepanto (October 7, 1571)", "On October 7, 1571, the fleet of the Holy League met the Ottoman fleet in the Gulf of Patras near Lepanto. The Christian galleys won a major naval victory that checked Ottoman expansion in the western Mediterranean."],
    "battle-of-vienna-1683.jpg": ["The Relief of Vienna · AD 1683", "Battle of Vienna (September 12, 1683)", "In 1683 an Ottoman army besieged Vienna. On September 12 a relief army, led in the final charge by the Polish king, broke the siege and turned back the advance into central Europe."],
    "john-writing-revelation-patmos.jpg": ["The Apostle John Writing the Revelation on Patmos", "Revelation 1:9–11", "John was on the isle called Patmos for the word of God and for the testimony of Jesus Christ. He heard a great voice saying, \"What thou seest, write in a book, and send it unto the seven churches.\""],
    "wilderness-tabernacle-camp-sinai.jpg": ["The Wilderness Tabernacle and the Camp of Israel at Sinai", "Exodus 25:8–9; 40:34–38; Numbers 2:1–2", "\"Let them make me a sanctuary; that I may dwell among them.\" The tabernacle stood in the midst of the camp, and the tribes of Israel pitched their tents round about it while the cloud of the LORD rested upon the sanctuary."],
    "lex-rex-law-is-king-1644.jpg": ["Lex, Rex · \"The Law Is King\" · 1644", "Lex, Rex (1644); Deuteronomy 17:18–20", "In 1644 the book Lex, Rex argued that the law is king, and that rulers are under the law rather than above it. The open Bible, the quill, and the volumes of law recall the biblical principle that government is bound by a higher law."],
    "colonial-pastors-preaching-liberty.jpg": ["Colonial Pastors Preaching Liberty · 1760s–1775", "Colonial sermons on liberty (1760s–1775); Galatians 5:1", "In colonial meetinghouses, pastors preached that liberty is a gift of God and that conscience must not be bound by tyranny. Their sermons helped prepare the colonies for the stand taken in 1775."],
    "lexington-concord-dawn-1775.jpg": ["Lexington and Concord at Dawn · April 19, 1775", "Battles of Lexington and Concord (April 19, 1775)", "At dawn on April 19, 1775, colonial militia faced British regulars on Lexington Green and later at Concord. The fighting that morning opened the American Revolution."],
    "constitutional-convention-1787.jpg": ["The Constitutional Convention and the Bill of Rights · 1787–1791", "U.S. Constitution (1787); Bill of Rights (1791)", "Delegates met in Philadelphia in 1787 and framed the Constitution, with separation of powers and checks and balances. The Bill of Rights, ratified in 1791, secured freedoms of religion, speech, and conscience."],
    "ruth-and-naomi-bethlehem-fields.jpg": ["Ruth and Naomi in the Barley Fields of Bethlehem", "Ruth 1:19–22; 2:2–3", "Ruth and Naomi came to Bethlehem at the beginning of the barley harvest. Ruth went to glean in the field, and her hap was to light on a part of the field belonging unto Boaz."],
    "queen-esther-before-king-susa.jpg": ["Queen Esther before King Ahasuerus in Susa", "Esther 5:1–3", "On the third day Esther put on her royal apparel and stood in the inner court. The king held out the golden sceptre and said, \"What wilt thou, queen Esther? and what is thy request?\""],
    "hannah-praying-at-shiloh.jpg": ["Hannah Praying at Shiloh", "1 Samuel 1:9–18", "Hannah rose up after they had eaten in Shiloh and prayed unto the LORD in bitterness of soul, and wept sore. Eli the priest sat upon a seat by a post of the temple of the LORD and answered, \"Go in peace.\""],
    "lydia-by-river-philippi.jpg": ["Lydia by the River at Philippi", "Acts 16:13–15", "On the sabbath Paul and his companions went out of the city by a river side, where prayer was wont to be made, and spoke to the women. The Lord opened the heart of Lydia, a seller of purple of Thyatira, and she and her household were baptized."],
    // GS-327: 9 dedicated paintings for the Ten Plagues of Egypt (Exodus 7-12).
    "plague-01-nile-blood.jpg": ["Plague 1 · The Nile Turned to Blood", "Exodus 7:14–25", "Aaron stretched out his rod and struck the waters of the Nile, and all the waters in the river were turned to blood. The fish died, the river stank, and the Egyptians could not drink its water. The plague judged the gods of the Nile."],
    "plague-02-frogs-egypt.jpg": ["Plague 2 · Frogs Covering the Land of Egypt", "Exodus 8:1–15", "Frogs came up from the river and covered the land of Egypt, entering the houses, bedchambers, ovens and kneading troughs. The plague was a judgment on Heqet, the frog-headed goddess of fertility."],
    "plague-03-gnats-dust.jpg": ["Plague 3 · Gnats from the Dust of the Earth", "Exodus 8:16–19", "Aaron struck the dust of the earth, and it became gnats on man and beast throughout Egypt. The magicians could not do the same and confessed, \"This is the finger of God.\""],
    "plague-04-swarms-flies.jpg": ["Plague 4 · Swarms of Flies over Egypt", "Exodus 8:20–32", "Swarms of flies filled the houses of the Egyptians and corrupted the land, but the LORD set apart the land of Goshen, where His people lived, so that no swarms of flies were there."],
    "plague-05-livestock-egypt.jpg": ["Plague 5 · The Death of Egypt's Livestock", "Exodus 9:1–7", "A very grievous pestilence struck the horses, donkeys, camels, cattle and sheep of Egypt in the field, a judgment on the sacred Apis bull and Hathor. Of the cattle of the children of Israel not one died."],
    "plague-06-boils-ashes.jpg": ["Plague 6 · Boils from the Ashes of the Furnace", "Exodus 9:8–12", "Moses sprinkled ashes of the furnace toward heaven in the sight of Pharaoh, and it became a boil breaking forth on man and beast. The magicians could not stand before Moses because of the boils."],
    "plague-07-hail-and-fire.jpg": ["Plague 7 · Hail and Fire Mingled over Egypt", "Exodus 9:13–35", "The LORD sent thunder and hail, and fire ran along upon the ground, the worst storm since Egypt became a nation. Only in the land of Goshen, where the children of Israel were, was there no hail."],
    "plague-08-locusts-egypt.jpg": ["Plague 8 · Locusts Strip the Land of Egypt", "Exodus 10:1–20", "An east wind brought locusts that covered the face of the whole earth and ate every plant and fruit of the trees that the hail had left, so that nothing green remained in Egypt."],
    "plague-09-three-days-darkness.jpg": ["Plague 9 · Three Days of Darkness over Egypt", "Exodus 10:21–29", "Moses stretched out his hand toward heaven, and there was a thick darkness in all the land of Egypt for three days, a darkness which may be felt, a judgment on Ra, the sun god. But all the children of Israel had light in their dwellings."],
    // GS-328: earlier illustrations, included so the gallery catalog contains every painting.
    "antonia-retaining-wall.jpg": ["Herod's Temple, the Outer Retaining Wall & the Antonia Fortress", "Josephus, Wars 5.5.8; 7.1.1", "The white-and-gold Temple sanctuary stood in the center of the platform, the four-towered Antonia Fortress joined its northwest corner, and massive retaining walls held up the platform. The Temple itself was thrown down; the wall standing in Jerusalem today is part of that outer retaining wall, not the Temple."],
    "babel-tower-scattering.jpg": ["The Tower of Babel & the Scattering of the Nations", "Genesis 11:1–9", "The whole earth was of one language, and the people built a city and a tower whose top reached unto heaven. The LORD confounded their language and scattered them abroad upon the face of all the earth."],
    "cestius-gallus-retreat-pella.jpg": ["Cestius Gallus Withdraws · Jerusalem's Christians Flee to Pella", "Luke 21:20–21; Eusebius, Church History 3.5.3", "When the Roman army surrounding Jerusalem suddenly withdrew in November AD 66, Jerusalem's Christians took the open window Jesus foretold and fled across the Jordan to Pella, before Vespasian (AD 67) and Titus (AD 70) returned."],
    "daniel-lions-den-babylon.jpg": ["Daniel in the Lions' Den in Babylon", "Daniel 6:16–23", "In Babylon, Daniel was cast into the den of lions for praying to his God, and God sent His angel to shut the lions' mouths so that they did not hurt him."],
    "david-goliath-elah.jpg": ["David & Goliath in the Valley of Elah", "1 Samuel 17:40–50", "Young shepherd David took his sling and a stone from the brook and struck down the Philistine champion Goliath, while the armies of Israel and the Philistines watched from the hillsides."],
    "empty-tomb-resurrection.jpg": ["Resurrection Morning · The Empty Tomb", "Matthew 28:1–6; Luke 24:1–6", "At dawn on the first day of the week the stone was rolled away, and the angel said, \"He is not here: for he is risen, as he said.\""],
    "jericho-walls-falling.jpg": ["The Walls of Jericho Fall Flat", "Joshua 6:1–20", "On the seventh day the priests blew the trumpets, the people shouted with a great shout, and the wall of Jericho fell down flat, so that the people went up into the city."],
    "jesus-baptism-jordan.jpg": ["The Baptism of Jesus at the Jordan River · AD 27", "Matthew 3:13–17; Luke 3:21–22; Daniel 9:25", "John baptized Jesus in the Jordan, and the heavens were opened: the Spirit of God descended like a dove and the voice from heaven said, \"This is my beloved Son, in whom I am well pleased.\" This begins the 70th week of Daniel 9."],
    "maccabees-temple-hanukkah.jpg": ["Rededication of the Temple · The First Hanukkah, December 164 BC", "1 Maccabees 4:52–59; John 10:22", "Judas Maccabeus and the priests cleansed the sanctuary and lit the golden menorah again. The Feast of Dedication (Hanukkah) that Jesus attended in John 10:22 commemorates this rededication."],
    "magna-carta-runnymede.jpg": ["Magna Carta Sealed at Runnymede, June 15, 1215", "Magna Carta (1215), clauses 1 & 39", "King John sealed Magna Carta at Runnymede beside the Thames, with Archbishop Stephen Langton mediating. It affirmed that the king is under the law — a principle rooted in the biblical higher law given at Sinai."],
    "masada-roman-ramp.jpg": ["Masada · The Roman Siege Ramp & Camps, AD 73–74", "Josephus, Wars 7.8–9", "Flavius Silva surrounded Masada with a wall and camps and built a great earthen siege ramp up the western cliff. When the Romans broke through, the revolt's last fortress had fallen."],
    "mount-sinai-ten-commandments.jpg": ["Mount Sinai · The LORD Descends in Fire & Gives the Law", "Exodus 19:16–20; 20:1–17", "Mount Sinai was altogether on a smoke, because the LORD descended upon it in fire, and the LORD spoke the Ten Commandments to Israel and made His covenant with them."],
    "noahs-ark-ararat.jpg": ["Noah's Ark Rests on the Mountains of Ararat", "Genesis 8:4; 9:13", "\"And the ark rested in the seventh month, on the seventeenth day of the month, upon the mountains of Ararat.\" (Gen 8:4) After the Flood, God set His bow in the cloud as the token of His covenant."],
    "paul-mars-hill-athens.jpg": ["Paul on Mars Hill (the Areopagus), Athens", "Acts 17:16–34", "Paul stood in the midst of Mars' hill and declared to the Athenians the God \"whom therefore ye ignorantly worship\", the Lord of heaven and earth who \"giveth to all life, and breath, and all things.\""],
    "pentecost-upper-room.jpg": ["The Day of Pentecost · The Holy Spirit in the Upper Room", "Acts 2:1–4", "When the day of Pentecost was fully come, there came a sound from heaven as of a rushing mighty wind, and cloven tongues like as of fire sat upon each of them, and they were all filled with the Holy Ghost."],
    "red-sea-crossing.jpg": ["Israel Crosses the Red Sea on Dry Ground", "Exodus 14:21–29", "Moses stretched out his hand over the sea, and the LORD caused the sea to go back and made the sea dry land. The children of Israel went through the midst of the sea on dry ground, with the waters a wall unto them on their right hand and on their left."],
    "sermon-on-the-mount-galilee.jpg": ["The Sermon on the Mount Overlooking the Sea of Galilee", "Matthew 5–7; Luke 6:20–49", "Seeing the multitudes, Jesus went up into a mountain and taught His disciples the Beatitudes, the Lord's Prayer and the way of the Kingdom, ending with the wise man who built his house upon a rock."],
    "solomons-temple-jerusalem.jpg": ["Solomon's Temple on Mount Moriah, Jerusalem", "1 Kings 6–8; 2 Chronicles 7:1–3", "Solomon built the First Temple with its two bronze pillars and the bronze Sea in the courtyard; at its dedication the glory of the LORD filled the house."],
    "temple-burning-ad70.jpg": ["Herod's Temple Burning · August AD 70", "Matthew 24:2; Luke 19:44; Josephus, Wars 6.4–7.1", "In August AD 70 the walls were breached and Herod's Temple was set on fire and fully destroyed, fulfilling Jesus's words that not one stone would be left upon another."],
    "temple-veil-torn.jpg": ["The Temple Veil Torn at the Crucifixion", "Matthew 27:50–51; Hebrews 10:19–20", "When Jesus gave up His spirit, the veil of the Temple was torn in two from the top to the bottom, opening the way into God's presence through His sacrifice."],
  };

  var SCENE_KEYS = {
    // GS-344: Early Church & Revelation (AD 30 – AD 100).
    "era:be-apostles|Damascus": ["road-to-damascus-paul.jpg"],
    "era:be-apostles|Samaria": ["early-church-philip-samaria.jpg"],
    "era:be-apostles|Azotus (Ashdod)": ["early-church-ashdod.jpg"],
    "era:be-apostles|Lydda": ["early-church-aeneas-lydda.jpg"],
    "era:be-apostles|Joppa": ["early-church-tabitha-joppa.jpg"],
    "era:be-apostles|Antioch (Syria)": ["early-church-antioch-church.jpg"],
    "era:be-paul|Jerusalem": ["stephen-first-martyr-jerusalem.jpg"],
    "era:be-paul|Arabia (Nabataea)": ["intertest-nabataean-petra.jpg"],
    "era:be-paul|Tarsus": ["early-church-tarsus-roman-road.jpg"],
    "era:be-paul|Antioch (Syria)": ["early-church-antioch-church.jpg"],
    "era:be-paul|Seleucia": ["early-church-seleucia-pieria.jpg"],
    "era:be-paul|Salamis (Cyprus)": ["early-church-salamis-cyprus.jpg"],
    "era:be-paul|Paphos (Cyprus)": ["early-church-paphos-elymas.jpg"],
    "era:be-paul|Perga": ["early-church-perga.jpg"],
    "era:be-paul|Pisidian Antioch": ["early-church-pisidian-antioch.jpg"],
    "era:be-paul|Iconium": ["early-church-iconium.jpg"],
    "era:be-paul|Lystra": ["early-church-lystra.jpg"],
    "era:be-paul|Derbe": ["early-church-derbe.jpg"],
    "era:be-paul|Attalia": ["early-church-attalia.jpg"],
    "era:be-paul|Troas": ["early-church-troas.jpg"],
    "era:be-paul|Thessalonica": ["early-church-thessalonica-inscription.jpg"],
    "era:be-paul|Berea": ["early-church-berea.jpg"],
    "era:be-paul|Ephesus": ["early-church-ephesus-paul-preaching.jpg"],
    "era:be-paul|Miletus": ["early-church-miletus.jpg"],
    "era:be-paul|Tyre": ["empire-tyre-causeway-ruins.jpg"],
    "era:be-paul|Caesarea": ["empire-caesarea-maritima-ruins.jpg"],
    "era:be-paul|Sidon": ["early-church-sidon.jpg"],
    "era:be-paul|Myra": ["early-church-myra.jpg"],
    "era:be-paul|Fair Havens (Crete)": ["early-church-fair-havens.jpg"],
    "era:be-paul|Syracuse": ["early-church-syracuse.jpg"],
    "era:be-paul|Puteoli": ["early-church-puteoli.jpg"],
    "era:be-pentecost|Parthia": ["intertest-parthian-cataphract.jpg"],
    "era:be-pentecost|Media": ["early-church-media.jpg"],
    "era:be-pentecost|Elam": ["empire-susa-palace-darius-ruins.jpg"],
    "era:be-pentecost|Mesopotamia": ["intertest-euphrates-babylonia.jpg"],
    "era:be-pentecost|Judea": ["life-jesus-judean-hills.jpg"],
    "era:be-pentecost|Cappadocia": ["early-church-cappadocia.jpg"],
    "era:be-pentecost|Pontus": ["early-church-pontus.jpg"],
    "era:be-pentecost|Asia": ["early-church-ephesus-paul-preaching.jpg"],
    "era:be-pentecost|Phrygia": ["early-church-phrygia.jpg"],
    "era:be-pentecost|Pamphylia": ["early-church-pamphylia.jpg"],
    "era:be-pentecost|Egypt": ["intertest-alexandria-pharos.jpg"],
    "era:be-pentecost|Libya near Cyrene": ["early-church-cyrene.jpg"],
    "era:be-pentecost|Rome": ["intertest-roman-forum.jpg"],
    "era:be-pentecost|Crete": ["early-church-crete-gortyn.jpg"],
    "era:be-pentecost|Arabia": ["intertest-nabataean-petra.jpg"],
    "era:be-bible-books|Mount Sinai & Plains of Moab (Pentateuch)": ["ten-commandments-mount-sinai.jpg"],
    "era:be-bible-books|Anathoth & Egypt (Jeremiah & Lamentations)": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "era:be-bible-books|Antioch of Syria (Galatians & Gospel of Matthew)": ["early-church-antioch-church.jpg"],
    "era:be-bible-books|Corinth (1 & 2 Thessalonians, Romans)": ["early-church-corinth.jpg"],
    "era:be-bible-books|Ephesus (1 Corinthians, Gospel & Letters of John)": ["early-church-john-writing.jpg"],
    "era:be-bible-books|Caesarea Maritima (Luke's Research)": ["early-church-luke-writing.jpg"],
    "bt-terr-roman|Roman Province of Judea": ["ancient-jerusalem-second-temple-model.jpg"],
    "bt-terr-roman|Roman Province of Syria": ["intertest-antioch-tyche.jpg"],
    "bt-terr-roman|Cilicia (Tarsus)": ["early-church-tarsus-roman-road.jpg"],
    "bt-terr-roman|Cyprus": ["early-church-paphos.jpg"],
    "bt-terr-roman|Roman Province of Galatia": ["early-church-galatia.jpg"],
    "bt-terr-roman|Roman Province of Asia (Seven Churches)": ["early-church-seven-churches.jpg"],
    "bt-terr-roman|Roman Province of Macedonia": ["intertest-pella-lion-hunt.jpg"],
    "bt-terr-roman|Roman Province of Achaia (Greece)": ["early-church-corinth.jpg"],
    "bt-terr-roman|Crete": ["early-church-crete-gortyn.jpg"],
    "bt-terr-roman|Italia (Rome)": ["intertest-roman-forum.jpg"],
    "bt-terr-roman|Roman Province of Egypt (Alexandria)": ["intertest-alexandria-pharos.jpg"],
    "bt-wk-era-6|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-6|Alans": ["early-church-alans.jpg"],
    "bt-wk-era-6|Arakan": ["intertest-arakan-coins.jpg"],
    "bt-wk-era-6|Armenia": ["life-jesus-armenia.jpg"],
    "bt-wk-era-6|Blemmyes": ["intertest-beja-shield.jpg"],
    "bt-wk-era-6|Boihaenum": ["life-jesus-boihaenum.jpg"],
    "bt-wk-era-6|Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "bt-wk-era-6|Copena": ["life-jesus-copena.jpg"],
    "bt-wk-era-6|Couture Complex": ["life-jesus-couture-complex.jpg"],
    "bt-wk-era-6|Curonians": ["intertest-curonian-apuole.jpg"],
    "bt-wk-era-6|Dacia": ["life-jesus-dacia.jpg"],
    "bt-wk-era-6|Dumnonii": ["life-jesus-dumnonii.jpg"],
    "bt-wk-era-6|Fourche Maline Culture": ["life-jesus-fourche-maline.jpg"],
    "bt-wk-era-6|Gaya": ["early-church-gaya.jpg"],
    "bt-wk-era-6|Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "bt-wk-era-6|Goodall Focus": ["life-jesus-goodall-focus.jpg"],
    "bt-wk-era-6|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-era-6|Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "bt-wk-era-6|Hainan": ["life-jesus-hainan.jpg"],
    "bt-wk-era-6|Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "bt-wk-era-6|Himyarite Kingdom": ["life-jesus-himyar.jpg"],
    "bt-wk-era-6|Hopewell Culture": ["life-jesus-hopewell.jpg"],
    "bt-wk-era-6|Indian Kingdoms": ["life-jesus-indian-kingdoms.jpg"],
    "bt-wk-era-6|Kalinga": ["life-jesus-kalinga.jpg"],
    "bt-wk-era-6|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-6|Kingdom of Aksum": ["life-jesus-aksum.jpg"],
    "bt-wk-era-6|Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "bt-wk-era-6|Koguryo": ["life-jesus-koguryo.jpg"],
    "bt-wk-era-6|Kushan Empire": ["early-church-kushan.jpg"],
    "bt-wk-era-6|Laurel complex": ["life-jesus-laurel-complex.jpg"],
    "bt-wk-era-6|Marksville Culture": ["life-jesus-marksville.jpg"],
    "bt-wk-era-6|Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "bt-wk-era-6|Mill Creek Culture": ["life-jesus-mill-creek.jpg"],
    "bt-wk-era-6|Miller": ["life-jesus-miller.jpg"],
    "bt-wk-era-6|Milograd culture": ["intertest-milograd-vessel.jpg"],
    "bt-wk-era-6|Moche Civilization": ["life-jesus-moche.jpg"],
    "bt-wk-era-6|Monte Albán": ["intertest-monte-alban.jpg"],
    "bt-wk-era-6|Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "bt-wk-era-6|Nazca Culture": ["life-jesus-nazca.jpg"],
    "bt-wk-era-6|Paekche": ["early-church-baekje.jpg"],
    "bt-wk-era-6|Paleo-Inuit": ["life-jesus-paleo-inuit.jpg"],
    "bt-wk-era-6|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-era-6|Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "bt-wk-era-6|Point Peninsula": ["life-jesus-point-peninsula.jpg"],
    "bt-wk-era-6|Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "bt-wk-era-6|Porter": ["life-jesus-porter.jpg"],
    "bt-wk-era-6|Roman Empire": ["intertest-roman-forum.jpg"],
    "bt-wk-era-6|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-era-6|Saka Kingdom": ["life-jesus-saka.jpg"],
    "bt-wk-era-6|Satavahana Empire": ["life-jesus-satavahana.jpg"],
    "bt-wk-era-6|Saugeen Complex": ["life-jesus-saugeen.jpg"],
    "bt-wk-era-6|Scythians": ["intertest-scythian-pectoral.jpg"],
    "bt-wk-era-6|Silla": ["life-jesus-silla.jpg"],
    "bt-wk-era-6|Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "bt-wk-era-6|Southern Xiongnu": ["early-church-southern-xiongnu.jpg"],
    "bt-wk-era-6|Suren Kingdom": ["life-jesus-suren.jpg"],
    "bt-wk-era-6|Swift Creek Culture": ["life-jesus-swift-creek.jpg"],
    "bt-wk-era-6|Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "bt-wk-era-6|Yayoi": ["early-church-yayoi.jpg"],
    "bt-wk-era-6|Yueban": ["early-church-yueban.jpg"],
    "ba-jrn-peter|1. Jerusalem (Pentecost & Early Church)": ["pentecost-upper-room.jpg"],
    "ba-jrn-peter|2. Samaria (Confirming Philip's Mission)": ["early-church-philip-samaria.jpg"],
    "ba-jrn-peter|3. Lydda (Aeneas Healed)": ["early-church-aeneas-lydda.jpg"],
    "ba-jrn-peter|4. Joppa (Tabitha Raised & Sheet Vision)": ["early-church-peter-vision-joppa.jpg"],
    "ba-jrn-peter|5. Caesarea Maritima (Cornelius's Household)": ["peter-cornelius-caesarea-maritima.jpg"],
    "ba-jrn-peter|6. Jerusalem (Prison Escape & Council)": ["early-church-peter-prison.jpg"],
    "ba-jrn-peter|7. Antioch of Syria": ["early-church-antioch-church.jpg"],
    "ba-jrn-peter|8. Pontus & Galatia (1 Peter Audience)": ["early-church-pontus.jpg"],
    "ba-jrn-peter|9. Bithynia & Asia (1 Peter Audience)": ["early-church-bithynia.jpg"],
    "ba-jrn-peter|10. Corinth (Cephas Party Mentioned)": ["early-church-corinth.jpg"],
    "ba-jrn-peter|11. Rome ('Babylon' — 1 & 2 Peter, Martyrdom)": ["early-church-peter-martyrdom.jpg"],
    "bp-age-rome-divided|Roman Republic to Peak Imperial Rome": ["nebuchadnezzar-statue-dream.jpg"],
    "bp-age-rome-divided|Rome (Capital of the Iron Monarchy)": ["empire-augustus-prima-porta-rome.jpg"],
    "bp-age-rome-divided|Pydna (Rome Defeats Greece)": ["early-church-pydna.jpg"],
    "bp-age-rome-divided|Jerusalem (Under Roman Rule)": ["intertest-pompey-jerusalem.jpg"],
    "bp-age-rome-divided|Constantinople (Eastern Capital)": ["early-church-constantinople.jpg"],
    "bp-age-rome-divided|10 Kingdoms of Western Rome & 3 Plucked-Up Arian Kingdoms": ["early-church-western-rome-fall.jpg"],
    "bp-age-rome-divided|Ravenna — Heruli Plucked Up (#1)": ["early-church-ravenna.jpg"],
    "bp-age-rome-divided|Carthage — Vandals Plucked Up (#2)": ["early-church-vandals-carthage.jpg"],
    "bp-age-rome-divided|Rome — Ostrogoths Driven Out (#3)": ["early-church-ostrogoths-rome.jpg"],
    "bp-age-rome-divided|Medieval Christendom after the Western Roman Empire": ["early-church-medieval-christendom.jpg"],
    "bp-age-rome-divided|Rome — Medieval Church Center": ["early-church-gregory-rome.jpg"],
    "bp-age-rome-divided|Aachen — Court of Charlemagne": ["early-church-aachen.jpg"],
    "bp-age-rome-divided|Constantinople — East–West Church Split": ["early-church-hagia-sophia.jpg"],
    "bp-roman-legions|Legio X Fretensis": ["early-church-legio-x-fretensis.jpg"],
    "bp-roman-legions|Legio XII Fulminata": ["early-church-legio-xii-fulminata.jpg"],
    "bp-roman-legions|Legio III Gallica": ["early-church-legio-iii-gallica.jpg"],
    "bp-roman-legions|Legio VI Ferrata": ["early-church-legio-vi-ferrata.jpg"],
    "bp-roman-legions|Legio XV Apollinaris": ["early-church-legio-xv-apollinaris.jpg"],
    "bp-roman-legions|Legio V Macedonica": ["early-church-legio-v-macedonica.jpg"],
    "bp-roman-legions|Legio III Cyrenaica": ["early-church-legio-iii-cyrenaica.jpg"],
    "bp-roman-legions|Legio XXII Deiotariana": ["early-church-legio-xxii-deiotariana.jpg"],
    "bgr:antioch-christians": ["early-church-antioch-church.jpg"],
    "bgr:caligula-statue": ["early-church-caligula.jpg"],
    "bgr:claudius-expulsion": ["early-church-claudius.jpg"],
    "bgr:gallio-delphi": ["early-church-gallio-delphi.jpg"],
    "bgr:erastus-corinth": ["early-church-erastus-corinth.jpg"],
    "bgr:ephesus-artemis": ["early-church-temple-artemis.jpg"],
    "bgr:caesarea-paul-trial": ["early-church-paul-agrippa.jpg"],
    "bgr:puteoli-landing": ["early-church-puteoli.jpg"],
    "bgr:rome-great-fire": ["early-church-great-fire-rome.jpg"],
    "bgr:mamertine-martyrdom": ["early-church-mamertine-prison.jpg"],
    "bgr:nero-four-emperors": ["early-church-nero-death.jpg"],
    "bgr:roman-empire": ["intertest-roman-forum.jpg"],
    "brc:rome-nero": ["early-church-great-fire-rome.jpg"],
    "brc:jerusalem": ["temple-burning-ad70.jpg"],
    "brc:pella": ["cestius-gallus-retreat-pella.jpg"],
    "brc:masada": ["masada-roman-ramp.jpg"],
    "brc:rome-flavian": ["early-church-arch-titus.jpg"],
    "brc:ephesus-sebastoi": ["early-church-sebastoi-ephesus.jpg"],
    "brc:asia-seven-churches": ["early-church-seven-churches.jpg"],
    "brc:imperial-cult-sphere": ["early-church-imperial-cult.jpg"],
    "ba-jrn-gospel-harmony|Phase 4: Early Judean Ministry & Cana": ["wedding-at-cana-water-to-wine.jpg"],
    "ba-jrn-gospel-harmony|Phase 9: Later Perean Ministry & Raising Lazarus": ["raising-of-lazarus-bethany.jpg"],
    "ba-jrn-gospel-harmony|Phase 11: Crucifixion & Resurrection": ["empty-tomb-resurrection-morning.jpg"],
    // GS-343: Life of Jesus (5 BC – AD 33).
    "bg:mount-beatitudes": ["sermon-on-the-mount-galilee.jpg"],
    "bg:nain-widow": ["life-jesus-raising-son-of-nain.jpg"],
    "bg:kursi-legion": ["life-jesus-gadarene-demoniac.jpg"],
    "bg:bethesda-pool": ["life-jesus-pool-of-bethesda.jpg"],
    "bg:caesarea-philippi": ["life-jesus-peters-confession.jpg"],
    "bg:siloam-blind": ["life-jesus-healing-man-born-blind.jpg"],
    "bg:jericho-bartimaeus": ["life-jesus-healing-blind-bartimaeus.jpg", "life-jesus-zacchaeus.jpg"],
    "bg:olives-parables": ["parable-ten-virgins.jpg", "parable-talents.jpg"],
    "bg:pw-bethany-anointing": ["life-jesus-anointing-at-bethany.jpg"],
    "bg:pw-olivet-discourse": ["life-jesus-tribute-penny.jpg", "life-jesus-olivet-discourse.jpg"],
    "bg:pw-caiaphas": ["life-jesus-caiaphas-trial.jpg"],
    "bg:pw-pilate": ["life-jesus-trial-before-pilate.jpg"],
    "era:be-miracles-jesus|Capernaum (Paralytic & Centurion's Servant)": ["life-jesus-paralytic-capernaum.jpg", "life-jesus-centurion.jpg"],
    "era:be-miracles-jesus|Nain (Raising the Widow's Son)": ["life-jesus-raising-son-of-nain.jpg"],
    "era:be-miracles-jesus|Gadara / Gerasa (Casting Out Legion)": ["life-jesus-gadarene-demoniac.jpg"],
    "era:be-miracles-jesus|Region of Tyre & Sidon (Canaanite Woman's Daughter)": ["life-jesus-canaanite-woman.jpg"],
    "era:be-miracles-jesus|Pool of Siloam, Jerusalem (Man Born Blind)": ["life-jesus-healing-man-born-blind.jpg"],
    "era:be-miracles-jesus|Jericho (Healing Blind Bartimaeus)": ["life-jesus-healing-blind-bartimaeus.jpg"],
    "era:be-jerusalem-3d|City of David": ["life-jesus-city-of-david.jpg"],
    "era:be-jerusalem-3d|Antonia Fortress": ["antonia-retaining-wall.jpg"],
    "era:be-jerusalem-3d|Pool of Siloam": ["life-jesus-pool-of-siloam.jpg"],
    "era:be-jerusalem-3d|Pool of Bethesda": ["life-jesus-pool-of-bethesda.jpg"],
    "era:be-jerusalem-3d|Kidron Valley": ["life-jesus-kidron-valley.jpg"],
    "bt-terr-jesus|Roman Province of Judea (Judea, Samaria & Idumea)": ["empire-caesarea-maritima-ruins.jpg"],
    "bt-terr-jesus|Galilee (Herod Antipas)": ["life-jesus-galilee-landscape.jpg"],
    "bt-terr-jesus|Perea (Herod Antipas)": ["life-jesus-machaerus.jpg"],
    "bt-terr-jesus|Iturea, Trachonitis & Gaulanitis (Philip)": ["intertest-gamla.jpg"],
    "bt-terr-jesus|The Decapolis": ["life-jesus-decapolis-gerasa.jpg"],
    "bt-terr-jesus|Phoenicia (Tyre & Sidon)": ["empire-tyre-causeway-ruins.jpg"],
    "bt-terr-jesus|Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "ba-jrn-gospel-harmony|Phase 1: Birth in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "ba-jrn-gospel-harmony|Phase 2: Flight to Egypt & Childhood in Nazareth": ["life-jesus-flight-into-egypt.jpg"],
    "ba-jrn-gospel-harmony|Phase 3: Baptism & Temptation": ["jesus-baptism-jordan.jpg", "life-jesus-temptation-in-wilderness.jpg"],
    "ba-jrn-gospel-harmony|Phase 5: Great Galilean Ministry I (Capernaum)": ["life-jesus-capernaum-synagogue.jpg"],
    "ba-jrn-gospel-harmony|Phase 6: Great Galilean Ministry II (Parables & 5,000)": ["feeding-five-thousand-galilee.jpg"],
    "ba-jrn-gospel-harmony|Phase 7: Northern Retirement (Tyre, Caesarea Philippi & Transfiguration)": ["transfiguration-mount-hermon.jpg"],
    "ba-jrn-gospel-harmony|Phase 8: Later Judean Ministry (Feast of Tabernacles)": ["life-jesus-healing-man-born-blind.jpg"],
    "ba-jrn-gospel-harmony|Phase 10: Passion Week in Jerusalem": ["triumphal-entry-palm-sunday.jpg"],
    "ba-jrn-gospel-harmony|Phase 12: 40 Days & Ascension (Mount of Olives)": ["ascension-mount-of-olives.jpg"],
    "bgr:rome-augustus": ["empire-augustus-prima-porta-rome.jpg"],
    "bgr:census-augustus": ["life-jesus-census-of-bethlehem.jpg"],
    "bgr:caesarea-maritima": ["empire-caesarea-maritima-ruins.jpg"],
    "bgr:masada": ["intertest-masada-northern-palace.jpg"],
    "bgr:herodium": ["intertest-herodium.jpg"],
    "bgr:sepphoris-tiberias": ["life-jesus-sepphoris.jpg"],
    "bgr:machaerus-john": ["life-jesus-machaerus.jpg"],
    "bgr:pilate-stone": ["life-jesus-pilate-stone.jpg"],
    "bgr:caiaphas-ossuary": ["life-jesus-caiaphas-ossuary.jpg"],
    "bgr:capernaum-centurion": ["life-jesus-centurion.jpg", "life-jesus-capernaum-synagogue.jpg"],
    "bgr:antonia-praetorium": ["antonia-retaining-wall.jpg"],
    "bgr:roman-roads-sealanes": ["ancient-roman-road-via-maris.jpg"],
    "bgr:herodian-kingdom": ["life-jesus-herod-the-great.jpg"],
    "bt-wk-jesus|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-jesus|Arakan": ["intertest-arakan-coins.jpg"],
    "bt-wk-jesus|Armenia": ["life-jesus-armenia.jpg"],
    "bt-wk-jesus|Blemmyes": ["intertest-beja-shield.jpg"],
    "bt-wk-jesus|Boihaenum": ["life-jesus-boihaenum.jpg"],
    "bt-wk-jesus|Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "bt-wk-jesus|Copena": ["life-jesus-copena.jpg"],
    "bt-wk-jesus|Couture Complex": ["life-jesus-couture-complex.jpg"],
    "bt-wk-jesus|Curonians": ["intertest-curonian-apuole.jpg"],
    "bt-wk-jesus|Dacia": ["life-jesus-dacia.jpg"],
    "bt-wk-jesus|Dumnonii": ["life-jesus-dumnonii.jpg"],
    "bt-wk-jesus|Fourche Maline Culture": ["life-jesus-fourche-maline.jpg"],
    "bt-wk-jesus|Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "bt-wk-jesus|Goodall Focus": ["life-jesus-goodall-focus.jpg"],
    "bt-wk-jesus|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-jesus|Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "bt-wk-jesus|Hainan": ["life-jesus-hainan.jpg"],
    "bt-wk-jesus|Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "bt-wk-jesus|Himyarite Kingdom": ["life-jesus-himyar.jpg"],
    "bt-wk-jesus|Hopewell Culture": ["life-jesus-hopewell.jpg"],
    "bt-wk-jesus|Indian Kingdoms": ["life-jesus-indian-kingdoms.jpg"],
    "bt-wk-jesus|Judea (Herodian / Roman)": ["ancient-jerusalem-second-temple-model.jpg"],
    "bt-wk-jesus|Kalinga": ["life-jesus-kalinga.jpg"],
    "bt-wk-jesus|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-jesus|Kingdom of Aksum": ["life-jesus-aksum.jpg"],
    "bt-wk-jesus|Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "bt-wk-jesus|Koguryo": ["life-jesus-koguryo.jpg"],
    "bt-wk-jesus|Laurel complex": ["life-jesus-laurel-complex.jpg"],
    "bt-wk-jesus|Marksville Culture": ["life-jesus-marksville.jpg"],
    "bt-wk-jesus|Mascat": ["life-jesus-mascat.jpg"],
    "bt-wk-jesus|Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "bt-wk-jesus|Mill Creek Culture": ["life-jesus-mill-creek.jpg"],
    "bt-wk-jesus|Miller": ["life-jesus-miller.jpg"],
    "bt-wk-jesus|Milograd culture": ["intertest-milograd-vessel.jpg"],
    "bt-wk-jesus|Moche Civilization": ["life-jesus-moche.jpg"],
    "bt-wk-jesus|Monte Albán": ["intertest-monte-alban.jpg"],
    "bt-wk-jesus|Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "bt-wk-jesus|Nazca Culture": ["life-jesus-nazca.jpg"],
    "bt-wk-jesus|Odrysian Kingdom": ["life-jesus-odrysian.jpg"],
    "bt-wk-jesus|Paleo-Inuit": ["life-jesus-paleo-inuit.jpg"],
    "bt-wk-jesus|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-jesus|Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "bt-wk-jesus|Point Peninsula": ["life-jesus-point-peninsula.jpg"],
    "bt-wk-jesus|Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "bt-wk-jesus|Porter": ["life-jesus-porter.jpg"],
    "bt-wk-jesus|Roman Empire": ["intertest-roman-forum.jpg"],
    "bt-wk-jesus|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-jesus|Saka Kingdom": ["life-jesus-saka.jpg"],
    "bt-wk-jesus|Satavahana Empire": ["life-jesus-satavahana.jpg"],
    "bt-wk-jesus|Saugeen Complex": ["life-jesus-saugeen.jpg"],
    "bt-wk-jesus|Silla": ["life-jesus-silla.jpg"],
    "bt-wk-jesus|Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "bt-wk-jesus|Suren Kingdom": ["life-jesus-suren.jpg"],
    "bt-wk-jesus|Swift Creek Culture": ["life-jesus-swift-creek.jpg"],
    "bt-wk-jesus|Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "bt-wk-jesus|Xiongnu": ["intertest-xiongnu-buckle.jpg"],
    // GS-342: Return, Empires & Maccabees (586–5 BC).
    "bgr:pella-alexander": ["empire-alexander-the-great-bust.jpg"],
    "bgr:issus-tyre": ["empire-battle-of-issus-alexander-mosaic.jpg", "empire-tyre-causeway-ruins.jpg"],
    "bgr:diadochi-ipsus": ["intertest-battle-of-ipsus.jpg"],
    "bgr:panium-syrian-wars": ["intertest-banias-temple-of-pan.jpg"],
    "bgr:antiochus-desecration": ["intertest-antiochus-iv.jpg"],
    "bgr:hanukkah": ["maccabees-temple-hanukkah.jpg"],
    "bgr:hasmonean-independence": ["intertest-hasmonean-coin.jpg"],
    "bgr:qumran-scrolls": ["intertest-great-isaiah-scroll.jpg"],
    "bgr:pompey-jerusalem": ["intertest-pompey-jerusalem.jpg"],
    "bgr:antioch-seleucid": ["intertest-antioch-tyche.jpg"],
    "bgr:hellenistic-judea": ["intertest-maresha.jpg"],
    "bgr:hasmonean": ["intertest-alexander-jannaeus-coin.jpg"],
    "bsy:malachi": ["intertest-malachi.jpg"],
    "bsy:gerizim": ["intertest-mount-gerizim.jpg"],
    "bsy:alexander": ["empire-tyre-causeway-ruins.jpg", "empire-battle-of-issus-alexander-mosaic.jpg"],
    "bsy:diadochi": ["intertest-battle-of-ipsus.jpg"],
    "bsy:synagogue": ["intertest-gamla.jpg"],
    "bsy:panium": ["intertest-banias-temple-of-pan.jpg"],
    "bsy:antiochus": ["intertest-antiochus-iv.jpg"],
    "bsy:hanukkah": ["maccabees-temple-hanukkah.jpg"],
    "bsy:hasmonean": ["intertest-hasmonean-coin.jpg", "intertest-essene-qumran-quarters.jpg"],
    "bsy:pompey": ["intertest-pompey-jerusalem.jpg"],
    "bsy:pax-romana": ["empire-augustus-prima-porta-rome.jpg"],
    "era:be-return-exile|Ahava Canal": ["intertest-euphrates-babylonia.jpg"],
    "era:be-return-exile|Ecbatana (Achmetha)": ["intertest-ecbatana-gold.jpg"],
    "era:be-return-exile|Carchemish (Euphrates Crossing)": ["intertest-carchemish-euphrates.jpg"],
    "era:be-return-exile|Damascus (Province Beyond the River)": ["intertest-damascus.jpg"],
    "era:be-return-exile|Samaria (Opposition to Rebuilding)": ["intertest-samaria-ostraca.jpg"],
    "bec:second-temple": ["intertest-zerubbabel-temple.jpg"],
    "bec:persepolis": ["empire-persepolis-gate-of-all-nations.jpg"],
    "bec:elephantine": ["intertest-elephantine-papyrus.jpg"],
    "bec:royal-road": ["intertest-persian-daric.jpg"],
    "bec:gaugamela": ["intertest-battle-of-gaugamela.jpg"],
    "bec:ecbatana": ["intertest-ecbatana-gold.jpg"],
    "bec:achaemenid": ["empire-persepolis-gate-of-all-nations.jpg", "empire-susa-palace-darius-ruins.jpg"],
    "era:be-maccabees-herod|Masada (Herod's Desert Fortress)": ["intertest-masada-northern-palace.jpg"],
    "era:be-maccabees-herod|Sebaste (Herod's Rebuilt Samaria)": ["intertest-sebaste-columns.jpg"],
    "era:be-maccabees-herod|Herodium (Herod's Fortress & Tomb)": ["intertest-herodium.jpg"],
    "era:be-maccabees-herod|Caesarea Maritima (Herod's Harbor City)": ["empire-caesarea-maritima-ruins.jpg"],
    "era:be-maccabees-herod|Jericho (Herod's Winter Palace)": ["intertest-jericho-herodian.jpg"],
    "era:be-maccabees-herod|Caesarea Philippi (Tetrarchy of Philip)": ["intertest-banias-temple-of-pan.jpg"],
    "bp-age-greece-diadochi|Macedonian Empire — Alexander's Swift Conquest": ["empire-alexander-the-great-bust.jpg"],
    "bp-age-greece-diadochi|Pella (Macedon — Origin of the He-Goat)": ["intertest-pella-lion-hunt.jpg"],
    "bp-age-greece-diadochi|Gaugamela / Arbela (Decisive Victory)": ["intertest-battle-of-gaugamela.jpg"],
    "bp-age-greece-diadochi|Alexandria (Founded by Alexander)": ["intertest-alexandria-pharos.jpg"],
    "bp-age-greece-diadochi|Babylon (Death of Alexander)": ["empire-babylon-ishtar-gate.jpg", "intertest-alexander-babylon.jpg"],
    "bp-age-greece-diadochi|The 4 Greek Diadochi Kingdoms (4 Heads / 4 Horns)": ["intertest-battle-of-ipsus.jpg"],
    "bp-age-greece-diadochi|Thessalonica (Cassander)": ["intertest-cassander-coin.jpg"],
    "bp-age-greece-diadochi|Pergamum / Thrace (Lysimachus)": ["intertest-lysimachus-coin.jpg"],
    "bp-age-greece-diadochi|Alexandria (Ptolemy — King of the South)": ["empire-alexandria-ptolemy-bust-ruins.jpg"],
    "bp-age-greece-diadochi|Antioch (Seleucus — King of the North)": ["empire-seleucus-i-nicator-bust.jpg", "intertest-antioch-tyche.jpg"],
    "bt-terr-empires|Achaemenid Persian Empire": ["empire-persepolis-gate-of-all-nations.jpg"],
    "bt-terr-empires|Macedonian / Greek Empire (Alexander)": ["empire-alexander-the-great-bust.jpg"],
    "bt-terr-empires|Seleucid Empire (Syria & Mesopotamia)": ["empire-seleucus-i-nicator-bust.jpg"],
    "bt-terr-empires|Ptolemaic Kingdom (Egypt & Judea)": ["empire-alexandria-ptolemy-bust-ruins.jpg"],
    "bt-terr-empires|Hasmonean (Maccabean) Kingdom": ["intertest-hasmonean-coin.jpg"],
    "bt-terr-empires|Kingdom of Herod the Great": ["herod-rebuilding-second-temple.jpg"],
    "bt-terr-empires|Yehud Medinata (Persian Province of Judah)": ["intertest-yehud-coins.jpg"],
    "bt-wk-era-5|Adena Culture": ["intertest-adena-mound.jpg"],
    "bt-wk-era-5|Ainu": ["intertest-ainu-ceremony.jpg"],
    "bt-wk-era-5|Arabs": ["intertest-tayma-stele.jpg"],
    "bt-wk-era-5|Arakan": ["intertest-arakan-coins.jpg"],
    "bt-wk-era-5|Bactria": ["intertest-bactria-ai-khanoum.jpg"],
    "bt-wk-era-5|Blemmyes": ["intertest-beja-shield.jpg"],
    "bt-wk-era-5|Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "bt-wk-era-5|Carthaginian Empire": ["intertest-carthage-tophet.jpg"],
    "bt-wk-era-5|Celts": ["intertest-celtic-gundestrup.jpg"],
    "bt-wk-era-5|Chavin Culture": ["intertest-chavin-vessel.jpg"],
    "bt-wk-era-5|Chorrera": ["intertest-chorrera-figurine.jpg"],
    "bt-wk-era-5|Curonians": ["intertest-curonian-apuole.jpg"],
    "bt-wk-era-5|Dardania": ["intertest-dardanian-coin.jpg"],
    "bt-wk-era-5|Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "bt-wk-era-5|Guanches": ["intertest-guanches.jpg"],
    "bt-wk-era-5|Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "bt-wk-era-5|Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "bt-wk-era-5|Iron Age chieftainships": ["intertest-adichanallur.jpg"],
    "bt-wk-era-5|Khoisan": ["intertest-san-rock-paintings.jpg"],
    "bt-wk-era-5|Kingdom of Gala": ["intertest-masinissa.jpg"],
    "bt-wk-era-5|Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "bt-wk-era-5|Kingdom of Syphax": ["intertest-syphax.jpg"],
    "bt-wk-era-5|Maan": ["intertest-minaean-stele.jpg"],
    "bt-wk-era-5|Macedon & Greece": ["intertest-pella-lion-hunt.jpg"],
    "bt-wk-era-5|Malays": ["intertest-malay-people.jpg"],
    "bt-wk-era-5|Mauretania": ["intertest-mauretania-mausoleum.jpg"],
    "bt-wk-era-5|Mauryan Empire": ["intertest-maurya-lion-capital.jpg"],
    "bt-wk-era-5|Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "bt-wk-era-5|Milograd culture": ["intertest-milograd-vessel.jpg"],
    "bt-wk-era-5|Min-Yue": ["intertest-minyue-palace.jpg"],
    "bt-wk-era-5|Mon-Khmer": ["intertest-sa-huynh.jpg"],
    "bt-wk-era-5|Monte Albán": ["intertest-monte-alban.jpg"],
    "bt-wk-era-5|Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "bt-wk-era-5|Nan-Yue": ["intertest-nanyue-jade.jpg"],
    "bt-wk-era-5|Norsemen": ["intertest-scandinavian-iron-age.jpg"],
    "bt-wk-era-5|Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "bt-wk-era-5|Papuan": ["intertest-papuan-kuk.jpg"],
    "bt-wk-era-5|Paracas": ["intertest-paracas-textile.jpg"],
    "bt-wk-era-5|Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "bt-wk-era-5|Pergamon": ["intertest-pergamon-acropolis.jpg"],
    "bt-wk-era-5|Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "bt-wk-era-5|Ptolemaic Kingdom": ["empire-alexandria-ptolemy-bust-ruins.jpg"],
    "bt-wk-era-5|Qataban": ["intertest-qataban-inscription.jpg"],
    "bt-wk-era-5|Roman Republic": ["intertest-roman-forum.jpg"],
    "bt-wk-era-5|Saami": ["intertest-saami-lavvu.jpg"],
    "bt-wk-era-5|Saba": ["intertest-saba-inscription.jpg"],
    "bt-wk-era-5|Scythians": ["intertest-scythian-pectoral.jpg"],
    "bt-wk-era-5|Seleucid Kingdom": ["empire-seleucus-i-nicator-bust.jpg"],
    "bt-wk-era-5|Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "bt-wk-era-5|Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "bt-wk-era-5|Thai": ["intertest-tai-dai.jpg"],
    "bt-wk-era-5|Tungus": ["intertest-tungus-evenk.jpg"],
    "bt-wk-era-5|Turkic Tribes": ["intertest-pazyryk-carpet.jpg"],
    "bt-wk-era-5|Wankarani": ["intertest-wankarani-llama.jpg"],
    "bt-wk-era-5|Xiongnu": ["intertest-xiongnu-buckle.jpg"],
    "bt-wk-era-5|Yuezhi": ["intertest-yuezhi-coin.jpg"],
    "bt-wk-era-5|Zhangzhung Kingdom": ["intertest-zhangzhung-kailash.jpg"],
    // Creation & Flood
    "bcf:eden-rivers": ["garden-of-eden-creation.jpg"],
    "era:be-creation-eden|Garden of Eden (traditional region)": ["garden-of-eden-creation.jpg"],
    "era:be-creation-eden|Land of Nod (East of Eden)": ["cain-abel-altars.jpg"],
    // Patriarchs
    "era:be-patriarchs|Hebron (Mamre)": ["abraham-covenant-stars.jpg"],
    "bgc:hebron": ["abraham-covenant-stars.jpg"],
    "era:be-patriarchs|Mount Moriah": ["abraham-isaac-moriah.jpg"],
    "era:be-patriarchs|Salem (Jerusalem)": ["melchizedek-blessing-abraham.jpg"],
    "era:be-patriarchs|Bethel": ["jacobs-ladder-bethel.jpg"],
    "era:be-patriarchs|Jabbok River (Peniel)": ["jacob-wrestling-angel-peniel.jpg"],
    "era:be-patriarchs|Dead Sea region (Sodom and Gomorrah)": ["sodom-gomorrah-judgment.jpg"],
    "era:be-sodom|Bab edh-Dhra (southern proposal)": ["sodom-gomorrah-judgment.jpg"],
    "era:be-patriarchs|Egypt (Nile Valley)": ["joseph-pharaoh-egypt.jpg"],
    "bej:vizier": ["joseph-pharaoh-egypt.jpg"],
    "bjb:whirlwind": ["job-whirlwind-uz.jpg"],
    // Exodus, conquest & judges
    "era:cp-exodus-route-traditional-sites|Wilderness of Sin": ["manna-quail-wilderness-sin.jpg"],
    "era:cp-exodus-route-traditional-sites|Mount Sinai (Jabal Musa)": ["wilderness-tabernacle-camp-sinai.jpg", "ten-commandments-mount-sinai.jpg", "tabernacle-wilderness-sinai.jpg"],
    "era:cp-exodus-route-traditional-sites|Mount Hor": ["brazen-serpent-wilderness.jpg"],
    "era:cp-exodus-route-traditional-sites|Pi-Ramesses (Raamses)": ["passover-egypt-night.jpg"],
    "bej:rameses": ["passover-egypt-night.jpg"],
    "bej:moses-flees": ["moses-burning-bush-horeb.jpg"],
    "era:cp-exodus-route-traditional-sites|Plains of Moab": ["balaam-angel-vineyard-path.jpg"],
    "era:be-joshua|Hebron (Valley of Eshcol)": ["twelve-spies-eschol-grapes.jpg"],
    "era:be-joshua|Gilgal (Jordan crossing)": ["crossing-jordan-ark-gilgal.jpg"],
    "era:be-joshua|Gibeon": ["joshua-sun-stand-still-gibeon.jpg"],
    "era:be-judges|Kishon River": ["deborah-palm-tree-ephraim.jpg", "deborah-barak-kishon-river.jpg"],
    "era:be-judges|Spring of Harod": ["gideon-300-midian.jpg"],
    "era:be-judges|Gaza": ["samson-temple-dagon.jpg"],
    "era:be-ruth-samuel|Bethlehem": ["ruth-and-naomi-bethlehem-fields.jpg", "ruth-boaz-bethlehem.jpg"],
    "era:be-ruth-samuel|Shiloh": ["hannah-praying-at-shiloh.jpg", "hannah-praying-shiloh-tabernacle.jpg"],
    // United & divided kingdom
    "era:be-kings|En-gedi": ["david-hiding-en-gedi-caves.jpg"],
    "bld:engedi-abigail": ["david-hiding-en-gedi-caves.jpg"],
    "era:be-kings|Jerusalem (City of David)": ["ark-entering-jerusalem-david.jpg"],
    "bld:jerusalem-city-of-david": ["ark-entering-jerusalem-david.jpg"],
    "bld:gibeon-wisdom": ["solomon-wisdom-judgment-court.jpg"],
    "era:be-prophets|Brook Cherith": ["elijah-brook-cherith-ravens.jpg"],
    "era:be-prophets|Mount Carmel": ["elijah-mount-carmel-fire.jpg"],
    "era:be-prophets|Dothan": ["elisha-chariots-of-fire-dothan.jpg"],
    "era:be-prophets|Jericho": ["elijah-chariot-of-fire-jordan.jpg"],
    "bwp:amos": ["amos-shepherd-prophet-tekoa.jpg", "amos-tekoa-shepherd-prophet.jpg"],
    "bwp:hosea": ["hosea-samaria-northern-kingdom.jpg", "hosea-prophesying-samaria-market.jpg"],
    "bwp:isaiah": ["isaiah-temple-vision.jpg"],
    "bwp:micah": ["micah-bethlehem-prophecy-hills.jpg"],
    "bwp:habakkuk": ["habakkuk-watchtower-judah.jpg"],
    "bwp:jonah": ["jonah-nineveh-gates.jpg"],
    "bwp:jeremiah": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "bwp:fall-samaria": ["assyrian-exile-samaria-722bc.jpg"],
    "era:be-exile|Samaria": ["assyrian-exile-samaria-722bc.jpg", "hosea-prophesying-samaria-market.jpg"],
    "era:be-exile|Megiddo (death of Josiah)": ["josiah-rediscovering-book-of-law.jpg"],
    "era:be-exile|Jerusalem": ["hezekiah-sennacherib-jerusalem.jpg"],
    "bec:jerusalem-siloam": ["hezekiah-sennacherib-jerusalem.jpg"],
    "era:be-exile|Babylon": ["daniel-in-the-lions-den.jpg", "fiery-furnace-babylon.jpg", "nebuchadnezzar-statue-dream.jpg"],
    "bec:babylon-city": ["daniel-in-the-lions-den.jpg", "fiery-furnace-babylon.jpg", "nebuchadnezzar-statue-dream.jpg"],
    "bec:tema": ["belshazzar-handwriting-on-wall.jpg"],
    "bec:ezekiel-chebar": ["ezekiel-valley-dry-bones.jpg"],
    // Return, empires & silent years
    "era:be-return-exile|Babylon (Cyrus's Decree)": ["cyrus-decree-return-babylon.jpg", "cyrus-decree-babylon-539bc.jpg"],
    "bec:cyrus-cylinder": ["cyrus-decree-return-babylon.jpg", "cyrus-decree-babylon-539bc.jpg"],
    "era:be-return-exile|Susa (Shushan \u2014 Esther & Nehemiah)": ["queen-esther-before-king-susa.jpg", "esther-before-king-susa.jpg"],
    "bec:susa": ["queen-esther-before-king-susa.jpg", "esther-before-king-susa.jpg"],
    "era:be-return-exile|Jerusalem (Rebuilt Temple & Walls)": ["ezra-reading-law-water-gate.jpg", "ezra-reads-law-water-gate-platform.jpg", "zechariah-golden-lampstand-vision.jpg", "nehemiah-rebuilding-walls.jpg"],
    "bec:nehemiah": ["nehemiah-rebuilding-walls.jpg"],
    "bec:ezra-return": ["ezra-reading-law-water-gate.jpg", "ezra-reads-law-water-gate-platform.jpg"],
    "bec:behistun": ["behistun-rock-inscription-media.jpg"],
    "bm:ev-behistun": ["behistun-rock-inscription-media.jpg"],
    "bgr:alexander-jerusalem": ["alexander-great-jerusalem-332bc.jpg"],
    // GS-312: Biblical World Empires (all 13 pins).
    "era:be-world-empires|Assur (Assyrian Heartland)": ["empire-assur-ziggurat-ruins.jpg"],
    "era:be-world-empires|Nineveh (Neo-Assyrian Capital)": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "era:be-world-empires|Babylon (Neo-Babylonian Capital)": ["empire-babylon-ishtar-gate.jpg"],
    "era:be-world-empires|Susa (Persian Winter Capital)": ["empire-susa-palace-darius-ruins.jpg"],
    "era:be-world-empires|Persepolis (Persian Ceremonial Capital)": ["empire-persepolis-gate-of-all-nations.jpg"],
    "era:be-world-empires|Pella (Macedonia \u2014 Alexander's Capital)": ["empire-alexander-the-great-bust.jpg", "alexander-great-jerusalem-332bc.jpg"],
    "era:be-world-empires|Issus (Alexander Defeats Persia)": ["empire-battle-of-issus-alexander-mosaic.jpg"],
    "era:be-world-empires|Tyre (Alexander's Siege)": ["empire-tyre-causeway-ruins.jpg"],
    "era:be-world-empires|Alexandria (Ptolemaic Center & Septuagint)": ["septuagint-alexandria-library.jpg", "empire-alexandria-ptolemy-bust-ruins.jpg"],
    "era:be-world-empires|Gaugamela (Fall of Persia)": ["empire-gaugamela-battle-darius-alexander.jpg"],
    "era:be-world-empires|Antioch on the Orontes (Seleucid & Roman East)": ["empire-seleucus-i-nicator-bust.jpg"],
    "era:be-world-empires|Rome (Roman Empire Capital)": ["empire-augustus-prima-porta-rome.jpg"],
    "era:be-world-empires|Caesarea Maritima (Roman Seat in Judea)": ["empire-caesarea-maritima-ruins.jpg"],
    "bsy:beth-horon": ["judas-maccabeus-beth-horon-166bc.jpg", "battle-of-emmaus-maccabees-165bc.jpg"],
    "era:be-maccabees-herod|Emmaus (Maccabean Victory)": ["battle-of-emmaus-maccabees-165bc.jpg", "eleazar-war-elephant-beth-zechariah.jpg"],
    "bsy:qumran": ["dead-sea-scrolls-qumran-caves.jpg", "dead-sea-scrolls-qumran-jar-caves.jpg"],
    "bch:qumran-scrolls": ["dead-sea-scrolls-qumran-caves.jpg", "dead-sea-scrolls-qumran-jar-caves.jpg"],
    "era:be-maccabees-herod|Qumran (Dead Sea Scrolls Community)": ["dead-sea-scrolls-qumran-caves.jpg", "dead-sea-scrolls-qumran-jar-caves.jpg"],
    "bsy:herod": ["herod-rebuilding-second-temple.jpg"],
    "bgr:herod-temple": ["herod-rebuilding-second-temple.jpg"],
    "era:be-maccabees-herod|Jerusalem Temple (Rededication & Herod's Expansion)": ["herod-rebuilding-second-temple.jpg"],
    // Migrations
    "bm:ev-2-esdras": ["arsareth-carpathian-valley.jpg"],
    "bm:gw-russia": ["scythian-cimmerian-steppe-riders.jpg", "caucasus-dariel-gorge-migration.jpg"],
    "bm:dan": ["danite-phoenician-mediterranean-ships.jpg"],
    "bm:zebulun": ["danite-phoenician-mediterranean-ships.jpg"],
    "bm:doc-arbroath": ["stone-of-scone-tara-coronation.jpg", "declaration-of-arbroath-1320.jpg"],
    // Life of Jesus
    "bg:tl-bethlehem-birth": ["wise-men-magi-star-bethlehem.jpg", "nativity-bethlehem-shepherds.jpg"],
    "bg:sea-galilee-storm": ["jesus-walking-on-water-galilee.jpg", "jesus-calming-storm-galilee.jpg"],
    "bg:tabgha-5000": ["feeding-five-thousand-galilee.jpg"],
    "bg:transfiguration": ["transfiguration-mount-hermon.jpg"],
    "bg:good-samaritan-road": ["good-samaritan-jericho-road.jpg"],
    "bg:perea-prodigal": ["parable-of-the-lost-sheep-shepherd.jpg", "prodigal-son-father-embrace.jpg"],
    "bg:pw-triumphal-entry": ["triumphal-entry-palm-sunday.jpg"],
    "bg:pw-temple-cleansing": ["jesus-cleansing-temple-court.jpg"],
    "bg:pw-upper-room": ["last-supper-upper-room.jpg"],
    "bg:pw-gethsemane": ["gethsemane-olive-trees.jpg"],
    "bg:pw-golgotha": ["calvary-three-crosses-golgotha.jpg"],
    "bg:pw-resurrection": ["empty-tomb-resurrection-morning.jpg", "doubting-thomas-upper-room.jpg"],
    "bg:pw-ascension": ["ascension-mount-of-olives.jpg"],
    "era:be-jerusalem-3d|Garden of Gethsemane": ["gethsemane-olive-trees.jpg"],
    "era:be-jerusalem-3d|Golgotha (Calvary)": ["calvary-three-crosses-golgotha.jpg"],
    "era:be-jerusalem-3d|Upper Room (Mount Zion)": ["last-supper-upper-room.jpg"],
    "era:be-jerusalem-3d|Mount of Olives": ["ascension-mount-of-olives.jpg"],
    "era:be-miracles-jesus|Sea of Galilee (Calming the Storm & Walking on Water)": ["jesus-walking-on-water-galilee.jpg", "jesus-calming-storm-galilee.jpg"],
    "era:be-miracles-jesus|Bethsaida (Feeding the 5,000 & Healing a Blind Man)": ["feeding-five-thousand-galilee.jpg"],
    "era:be-miracles-jesus|Mount of Transfiguration (Hermon / Tabor)": ["transfiguration-mount-hermon.jpg"],
    // Early church & Revelation
    "era:be-apostles|Jerusalem (Pentecost)": ["day-of-pentecost-upper-room.jpg", "stephen-first-martyr-jerusalem.jpg"],
    "era:be-apostles|Caesarea": ["peter-cornelius-caesarea-maritima.jpg"],
    "era:be-paul|Damascus": ["road-to-damascus-paul.jpg"],
    "era:be-paul|Corinth": ["paul-corinth-tentmaking-agora.jpg"],
    "era:be-paul|Malta": ["paul-shipwreck-malta.jpg"],
    "era:be-paul|Rome": ["paul-rome-house-arrest-letters.jpg"],
    "bgr:rome-house-arrest": ["paul-rome-house-arrest-letters.jpg"],
    "bgr:malta-shipwreck": ["paul-shipwreck-malta.jpg"],
    "era:be-bible-books|Island of Patmos (Book of Revelation)": ["john-writing-revelation-patmos.jpg", "new-jerusalem-revelation-vision.jpg", "john-patmos-revelation.jpg"],
    "brc:patmos": ["john-writing-revelation-patmos.jpg", "new-jerusalem-revelation-vision.jpg", "john-patmos-revelation.jpg"],
    "era:be-churches|Ephesus": ["ephesus-seven-churches-revelation.jpg"],
    "brc:ephesus": ["ephesus-seven-churches-revelation.jpg"],
    "era:be-churches|Smyrna": ["smyrna-polycarp-roman-arena.jpg"],
    "brc:smyrna": ["smyrna-polycarp-roman-arena.jpg"],
    "era:be-churches|Pergamum": ["pergamum-acropolis-altar-hill.jpg"],
    "brc:pergamum": ["pergamum-acropolis-altar-hill.jpg"],
    "era:be-churches|Thyatira": ["thyatira-purple-dye-guild-market.jpg"],
    "brc:thyatira": ["thyatira-purple-dye-guild-market.jpg"],
    "era:be-churches|Sardis": ["sardis-acropolis-temple-artemis.jpg"],
    "brc:sardis": ["sardis-acropolis-temple-artemis.jpg"],
    "era:be-churches|Philadelphia": ["philadelphia-open-door-archway.jpg"],
    "brc:philadelphia": ["philadelphia-open-door-archway.jpg"],
    "era:be-churches|Laodicea": ["laodicea-lukewarm-aqueduct-ruins.jpg"],
    "brc:laodicea": ["laodicea-lukewarm-aqueduct-ruins.jpg"],
    // Church history & law
    "bch:decius-diocletian": ["constantine-milvian-bridge-ad312.jpg"],
    "bch:nicaea-council": ["council-of-nicaea-ad325.jpg"],
    "bch:lyon-waldo": ["waldensians-alpine-valley-preachers.jpg"],
    "bch:mainz-gutenberg": ["gutenberg-bible-printing-press-1455.jpg"],
    "bch:oxford-wycliffe": ["wycliffe-tyndale-bible-translation.jpg"],
    "bch:london-kjv": ["king-james-bible-translators-1611.jpg"],
    "bch:northampton-awakening": ["great-awakening-open-air-preaching.jpg"],
    "bam:whitefield": ["great-awakening-open-air-preaching.jpg"],
    "bla:scotus": ["law-and-legal-theory-ten-commandments.jpg", "us-supreme-court-moses-ten-commandments.jpg"],
    // GS-317: new pictures.
    "bld:bethlehem-anointing": ["samuel-anointing-david-bethlehem.jpg"],
    "bld:ezion-geber-sheba": ["queen-of-sheba-solomon-jerusalem.jpg"],
    "bld:elah-goliath": ["david-and-goliath-elah-valley.jpg"],
    "bld:adullam": ["david-cave-of-adullam-judea.jpg"],
    "bld:solomons-temple": ["solomons-temple-dedication-jerusalem.jpg"],
    "era:be-kings|Valley of Elah": ["david-and-goliath-elah-valley.jpg"],
    "era:be-kings|Cave of Adullam": ["david-cave-of-adullam-judea.jpg"],
    "era:be-battles-philistines|Valley of Elah (David & Goliath)": ["david-and-goliath-elah-valley.jpg"],
    "era:be-prophets|Jordan River (Naaman)": ["naaman-healed-jordan-river.jpg"],
    "bec:artaxerxes": ["daniel-70-weeks-jerusalem-decree.jpg"],
    "bec:jerusalem-fall": ["fall-of-jerusalem-ad70-temple.jpg"],
    "bwp:fall-jerusalem": ["fall-of-jerusalem-ad70-temple.jpg"],
    "bsy:septuagint": ["septuagint-alexandria-library.jpg"],
    "bgr:alexandria-septuagint": ["septuagint-alexandria-library.jpg"],
    "bsy:modiin": ["mattathias-modein-revolt-167bc.jpg"],
    "bgr:modiin-mattathias": ["mattathias-modein-revolt-167bc.jpg"],
    "era:be-maccabees-herod|Modi'in (Maccabean Revolt Begins)": ["mattathias-modein-revolt-167bc.jpg"],
    "era:be-maccabees-herod|Beth-horon (Judas Maccabeus Victory)": ["judas-maccabeus-beth-horon-166bc.jpg"],
    "bec:pasargadae": ["cyrus-decree-return-babylon.jpg"],
    "bcf:mount-ararat": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "era:be-flood-babel|Mountains of Ararat": ["noahs-ark-mount-ararat-rainbow.jpg"],
    "bcf:peleg-babel": ["tower-of-babel-shinar-plain.jpg"],
    "era:be-flood-babel|Plain of Shinar & Tower of Babel": ["tower-of-babel-shinar-plain.jpg"],
    "era:be-patriarchs|Ur of the Chaldeans": ["abraham-leaving-ur-caravan.jpg"],
    "bgc:ur-abraham": ["abraham-leaving-ur-caravan.jpg"],
    "era:be-patriarchs|Dothan": ["joseph-coat-of-many-colors.jpg"],
    "bej:joseph-sold": ["joseph-coat-of-many-colors.jpg"],
    "bjb:restoration": ["job-restored-land-of-uz.jpg"],
    "bjb:uz": ["job-restored-land-of-uz.jpg"],
    "era:cp-exodus-route-traditional-sites|Red Sea Crossing": ["parting-of-the-red-sea-exodus.jpg"],
    "bej:crossing": ["parting-of-the-red-sea-exodus.jpg"],
    "bej:nuweiba": ["parting-of-the-red-sea-exodus.jpg"],
    "bla:sinai": ["ten-commandments-mount-sinai.jpg", "wilderness-tabernacle-camp-sinai.jpg"],
    "era:be-joshua|Jericho": ["walls-of-jericho-joshua-trumpets.jpg"],
    "era:be-tribes|Kedesh (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Shechem (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Hebron (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Bezer (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Ramoth-gilead (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-tribes|Golan (City of Refuge)": ["cities-of-refuge-levitical-gates.jpg"],
    "era:be-judges|Mount Tabor": ["deborah-palm-tree-ephraim.jpg"],
    "bg:tl-egypt-flight": ["wise-men-magi-star-bethlehem.jpg"],
    "bg:tl-nazareth-temple": ["boy-jesus-in-the-temple.jpg"],
    "bg:capernaum-hq": ["jesus-calling-fishermen-galilee.jpg"],
    "bg:cana-wedding": ["wedding-at-cana-water-to-wine.jpg"],
    "era:be-miracles-jesus|Cana of Galilee (Water into Wine & Official's Son)": ["wedding-at-cana-water-to-wine.jpg"],
    "bg:sychar-jacobs-well": ["jesus-woman-at-jacobs-well.jpg"],
    "bg:bethany-lazarus": ["raising-of-lazarus-bethany.jpg"],
    "era:be-miracles-jesus|Bethany (Raising of Lazarus)": ["raising-of-lazarus-bethany.jpg"],
    "era:be-burial-sites|Bethany (Tomb of Lazarus)": ["raising-of-lazarus-bethany.jpg"],
    "bg:pw-emmaus": ["road-to-emmaus-sunset.jpg"],
    "era:be-miracles-jesus|Empty Tomb, Jerusalem (The Resurrection)": ["empty-tomb-resurrection-morning.jpg"],
    "era:be-jerusalem-3d|Temple Mount (Herod's Temple)": ["ancient-jerusalem-second-temple-model.jpg"],
    "bg:cove-sower": ["parable-of-the-sower-galilee.jpg"],
    "era:be-apostles|Gaza Road": ["philip-ethiopian-eunuch-gaza-road.jpg"],
    "era:be-paul|Philippi": ["lydia-by-river-philippi.jpg", "paul-silas-philippi-prison-earthquake.jpg"],
    "era:be-pentecost|Jerusalem (Pentecost gathering)": ["day-of-pentecost-upper-room.jpg"],
    "era:be-paul|Athens": ["paul-preaching-mars-hill-athens.jpg"],
    "era:be-bible-books|Jerusalem (Psalms, Proverbs, Isaiah & James)": ["where-bible-books-were-written-scrolls.jpg"],
    "era:be-bible-books|Rome (Prison Epistles, Mark, Acts & 1\u20132 Peter)": ["where-bible-books-were-written-scrolls.jpg"],
    "brc:megiddo": ["new-jerusalem-revelation-vision.jpg"],
    "bch:iona-lindisfarne": ["iona-abbey-early-celtic-church.jpg"],
    "bch:wittenberg-luther": ["martin-luther-wittenberg-1517.jpg"],
    "bch:plymouth-pilgrims": ["mayflower-compact-plymouth-1620.jpg"],
    "bam:plymouth": ["mayflower-compact-plymouth-1620.jpg"],
    "bla:plymouth": ["mayflower-compact-plymouth-1620.jpg"],
    "bla:declaration": ["liberty-bell-independence-hall-1776.jpg"],
    "bam:philadelphia": ["liberty-bell-independence-hall-1776.jpg"],
    "bam:circuit-riders": ["american-frontier-circuit-rider.jpg"],
    "bla:constitution": ["law-and-legal-theory-ten-commandments.jpg"],
    // GS-323: Biblical Roots of American Liberty & the Constitution.
    "blr:lib-geneva": ["lex-rex-law-is-king-1644.jpg"],
    "blr:lib-edinburgh": ["lex-rex-law-is-king-1644.jpg"],
    "blr:lib-plymouth": ["mayflower-compact-plymouth-1620.jpg"],
    "blr:lib-hartford": ["lex-rex-law-is-king-1644.jpg"],
    "blr:lib-northampton": ["great-awakening-open-air-preaching.jpg"],
    "blr:lib-boston": ["colonial-pastors-preaching-liberty.jpg"],
    "blr:lib-lexington": ["lexington-concord-dawn-1775.jpg"],
    "blr:lib-charlotte": ["colonial-pastors-preaching-liberty.jpg"],
    "blr:lib-declaration": ["liberty-bell-independence-hall-1776.jpg"],
    "blr:lib-constitution": ["constitutional-convention-1787.jpg"],
    "blr:lib-bill-of-rights": ["constitutional-convention-1787.jpg"],
    // GS-324: Crusades & Christian-Islamic Conflicts (AD 636-1683).
    "bch:crus-yarmouk": ["battle-of-tours-ad732.jpg"],
    "bch:crus-jerusalem-umar": ["ancient-jerusalem-second-temple-model.jpg"],
    "bch:crus-constantinople-717": ["fall-of-constantinople-1453.jpg"],
    "bch:crus-tours": ["battle-of-tours-ad732.jpg"],
    "bch:crus-clermont": ["first-crusade-jerusalem-1099.jpg"],
    "bch:crus-antioch": ["first-crusade-jerusalem-1099.jpg"],
    "bch:crus-jerusalem-1099": ["first-crusade-jerusalem-1099.jpg"],
    "bch:crus-hattin": ["hattin-third-crusade-levant.jpg"],
    "bch:crus-acre-arsuf": ["hattin-third-crusade-levant.jpg"],
    "bch:crus-constantinople-1204": ["fall-of-constantinople-1453.jpg"],
    "bch:crus-acre-1291": ["hattin-third-crusade-levant.jpg"],
    "bch:crus-reconquista": ["hattin-third-crusade-levant.jpg"],
    "bch:crus-constantinople-1453": ["fall-of-constantinople-1453.jpg"],
    "bch:crus-vienna-1529": ["battle-of-vienna-1683.jpg"],
    "bch:crus-lepanto": ["battle-of-lepanto-1571.jpg"],
    "bch:crus-vienna-1683": ["battle-of-vienna-1683.jpg"],
    "bm:doc-scone": ["stone-of-scone-tara-coronation.jpg"],
    "era:be-tribes|Judah": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "bm:judah": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "bm:reuben": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "bm:levi": ["twelve-tribes-camp-banners-wilderness.jpg"],
    "era:be-highways-geo|Megiddo (Via Maris Pass)": ["ancient-roman-road-via-maris.jpg"],
    "era:be-highways-geo|Gaza (Via Maris Coastal Road)": ["ancient-roman-road-via-maris.jpg"],
    "era:be-highways-geo|Jordan River": ["jordan-river-sea-of-galilee-waters.jpg"],
    "era:be-highways-geo|Mount Nebo": ["promised-land-covenant-borders-vista.jpg"],
    "era:cp-exodus-route-traditional-sites|Mount Nebo": ["promised-land-covenant-borders-vista.jpg"],
    "bwg:helena": ["women-of-god-faith-history.jpg"],
    "bwg:monica": ["women-of-god-faith-history.jpg"],
    "bwg:clotilde": ["women-of-god-faith-history.jpg"],
    "bwg:hildegard": ["women-of-god-faith-history.jpg"],
    "bwg:elizabeth": ["women-of-god-faith-history.jpg"],
    "bwg:renee": ["women-of-god-faith-history.jpg"],
    "bwg:idelette": ["women-of-god-faith-history.jpg"],
    "bwg:jeanne": ["women-of-god-faith-history.jpg"],
    "bwg:sarah-edwards": ["women-of-god-faith-history.jpg"],
    "bwg:sarah-osborn": ["women-of-god-faith-history.jpg"],
    "bwg:abigail": ["women-of-god-faith-history.jpg"],
    "bwg:gladys": ["women-of-god-faith-history.jpg"],
    "bch:tours-islam": ["battle-of-tours-ad732.jpg"],
    "bch:crusades": ["first-crusade-jerusalem-1099.jpg"],
    "bej:midian-sinai": ["wilderness-tabernacle-camp-sinai.jpg"],
    "era:be-ruth-samuel|Moab": ["ruth-and-naomi-bethlehem-fields.jpg"],
    "era:be-bible-books|Susa (Book of Esther)": ["queen-esther-before-king-susa.jpg"],
    "era:be-bible-books|Philippi / Macedonia (2 Corinthians & 1 Timothy)": ["lydia-by-river-philippi.jpg"],
    // GS-327: Ten Plagues of Egypt (Exodus 7-12) - each pin shows its own painting.
    "bex:plague-01-blood": ["plague-01-nile-blood.jpg"],
    "bex:plague-02-frogs": ["plague-02-frogs-egypt.jpg"],
    "bex:plague-03-gnats": ["plague-03-gnats-dust.jpg"],
    "bex:plague-04-flies": ["plague-04-swarms-flies.jpg"],
    "bex:plague-05-livestock": ["plague-05-livestock-egypt.jpg"],
    "bex:plague-06-boils": ["plague-06-boils-ashes.jpg"],
    "bex:plague-07-hail": ["plague-07-hail-and-fire.jpg"],
    "bex:plague-08-locusts": ["plague-08-locusts-egypt.jpg"],
    "bex:plague-09-darkness": ["plague-09-three-days-darkness.jpg"],
    "bex:plague-10-passover": ["passover-egypt-night.jpg"],
    // GS-328: False Gods & Idols of the Bible.
    "bfg:golden-calf-sinai": ["ten-commandments-mount-sinai.jpg"],
    "bfg:baal-peor": ["balaam-angel-vineyard-path.jpg"],
    "bfg:dagon-ashdod": ["samson-temple-dagon.jpg"],
    "bfg:ashtoreth-sidon": ["empire-tyre-causeway-ruins.jpg"],
    "bfg:chemosh-moab": ["queen-of-sheba-solomon-jerusalem.jpg"],
    "bfg:molech-hinnom": ["josiah-rediscovering-book-of-law.jpg"],
    "bfg:golden-calves-bethel-dan": ["hosea-samaria-northern-kingdom.jpg"],
    "bfg:baal-asherah-carmel": ["elijah-mount-carmel-fire.jpg"],
    "bfg:nisroch-nineveh": ["empire-nineveh-lamassu-sennacherib.jpg"],
    "bfg:bel-nebo-babylon": ["fiery-furnace-babylon.jpg"],
    "bfg:tammuz-queen-heaven": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "bfg:zeus-hermes-lystra": ["paul-corinth-tentmaking-agora.jpg"],
    "bfg:unknown-god-athens": ["paul-preaching-mars-hill-athens.jpg"],
    "bfg:artemis-ephesus": ["ephesus-seven-churches-revelation.jpg"],
  };

  function sceneItem(file) {
    var c = SCENE_CATALOG[file];
    return c ? { src: file, title: c[0], ref: c[1], caption: c[2] } : null;
  }

  function scenesHtml(key) {
    var files = SCENE_KEYS[key];
    if (!files || !files.length) return "";
    var items = files.map(sceneItem).filter(Boolean);
    if (!items.length) return "";
    if (items.length === 1) return picHtml(items[0]);
    return galleryHtml(items);
  }

  // GS-315: pictures were appended at the END of pin popups and Play Timeline readouts,
  // below long text (and below the tall Revelation 12 sky panel), so they sat under the
  // visible fold and nobody saw them. Move each picture block up so it shows right away:
  //  - pin detail popup (#selected-body): right after the pin title line
  //  - Play Timeline readouts / other panels: first thing in the block that holds it.
  function topBlocks(container) {
    var out = [];
    var kids = container.children;
    for (var i = 0; i < kids.length; i += 1) {
      var k = kids[i];
      if (k.classList && (k.classList.contains("bsp-gallery") ||
          (k.classList.contains("bsp-card") && !(k.parentElement && k.parentElement.classList.contains("bsp-gallery-grid"))))) {
        out.push(k);
      }
    }
    return out;
  }

  function placeInSelectedBody(body) {
    var blocks = topBlocks(body);
    if (!blocks.length) return;
    // Title line = everything before the first <br>.
    var anchorNode = null;
    for (var i = 0; i < body.childNodes.length; i += 1) {
      if (body.childNodes[i].nodeName === "BR") { anchorNode = body.childNodes[i]; break; }
    }
    var ref = anchorNode ? anchorNode.nextSibling : body.firstChild;
    blocks.forEach(function (blk) {
      if (blk === ref) { ref = blk.nextSibling; return; }
      // already directly after the title (skipping <br>s)?
      body.insertBefore(blk, ref);
      ref = blk.nextSibling;
    });
  }

  function placeInContainer(container) {
    if (!container || container.nodeType !== 1) return;
    // Unified prophecy popups keep their chapter and view controls first.
    if (container.classList.contains("br5-body") && container.closest(".bru-panel")) {
      var controls = container.querySelector(":scope > .bru-controls");
      if (controls) {
        topBlocks(container).forEach(function (blk) {
          if (container.lastElementChild !== blk) container.appendChild(blk);
        });
        return;
      }
    }
    if (container.id === "selected-body") { placeInSelectedBody(container); return; }
    var blocks = topBlocks(container);
    // Keep the title and historical gallery first on the illustrated prophecy cards.
    var history = null;
    for (var i = 0; i < container.children.length; i += 1) {
      var child = container.children[i];
      if (child.classList.contains("brp-history") || child.classList.contains("fj-history-gallery")) { history = child; break; }
    }
    if (history) {
      var anchor = history;
      blocks.forEach(function (blk) {
        if (anchor.nextElementSibling !== blk) container.insertBefore(blk, anchor.nextElementSibling);
        anchor = blk;
      });
      return;
    }
    if (!blocks.length) return;
    var first = container.firstElementChild;
    blocks.forEach(function (blk) {
      if (blk === first) { first = blk.nextElementSibling; return; }
      container.insertBefore(blk, first);
    });
  }

  function placeAll(scope) {
    var rootEl = scope && scope.querySelectorAll ? scope : document;
    var found = rootEl.querySelectorAll(".bsp-card, .bsp-gallery");
    var parents = [];
    for (var i = 0; i < found.length; i += 1) {
      var el = found[i];
      if (el.closest("#bsp-lightbox")) continue;
      var holder = el.classList.contains("bsp-card") ? (el.closest(".bsp-gallery") || el) : el;
      var par = holder.parentElement;
      if (par && parents.indexOf(par) < 0) parents.push(par);
    }
    if (scope && scope.nodeType === 1 && (scope.classList.contains("bsp-card") || scope.classList.contains("bsp-gallery"))) {
      var h2 = scope.classList.contains("bsp-card") ? (scope.closest(".bsp-gallery") || scope) : scope;
      if (h2.parentElement && parents.indexOf(h2.parentElement) < 0) parents.push(h2.parentElement);
    }
    parents.forEach(placeInContainer);
  }

  var placeQueued = false;
  function queuePlace() {
    if (placeQueued) return;
    placeQueued = true;
    setTimeout(function () { placeQueued = false; injectAll(); try { placeAll(document); } catch (e) { /* never break popups */ } }, 0);
  }

  function startPlacer() {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i += 1) {
        var m = muts[i];
        if (m.target && m.target.closest && m.target.closest(".bsp-card, .bsp-gallery, #bsp-lightbox")) continue;
        if (m.addedNodes && m.addedNodes.length) { queuePlace(); return; }
        if (m.type === "characterData") { queuePlace(); return; }
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    queuePlace();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startPlacer);
  else startPlacer();


  // GS-316: pin popups open scrolled to the very top (title + picture visible).
  //  - #selected-body kept its scroll position from the previous pin, and closing + reopening kept it too.
  //  - moving the picture card up to the top could shift the view down (scroll anchoring).
  // Reset scrollTop to 0 whenever the pin popup opens or shows a different pin, right after a picture
  // card is inserted/moved, and when that picture finishes loading -- but never after the user has
  // scrolled the current pin popup themselves.
  var scrollState = typeof WeakMap === "function" ? new WeakMap() : null;
  var scrollStateFallback = [];
  function stOf(el) {
    if (scrollState) {
      var s = scrollState.get(el);
      if (!s) { s = { sig: null, userScrolled: false, programmatic: false }; scrollState.set(el, s); }
      return s;
    }
    for (var i = 0; i < scrollStateFallback.length; i += 1) if (scrollStateFallback[i].el === el) return scrollStateFallback[i].s;
    var n = { sig: null, userScrolled: false, programmatic: false };
    scrollStateFallback.push({ el: el, s: n });
    return n;
  }
  function pinSignature(body) {
    var t = "";
    for (var i = 0; i < body.childNodes.length && t.length < 160; i += 1) {
      var n = body.childNodes[i];
      if (n.nodeType === 1 && n.classList && (n.classList.contains("bsp-card") || n.classList.contains("bsp-gallery"))) continue;
      t += n.textContent || "";
    }
    return t.slice(0, 160);
  }
  function resetTop(el) {
    if (!el) return;
    var s = stOf(el);
    if (s.userScrolled) return;
    if (el.scrollTop !== 0) {
      s.programmatic = true;
      el.scrollTop = 0;
      setTimeout(function () { s.programmatic = false; }, 0);
    }
  }
  function watchScroll(el) {
    if (!el || el._gs316ScrollWatch) return;
    el._gs316ScrollWatch = true;
    el.addEventListener("scroll", function () {
      var s = stOf(el);
      if (s.programmatic) return;
      if (el.scrollTop > 0) s.userScrolled = true;
    }, { passive: true });
  }
  function syncSelectedScroll(newPin) {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body) return;
    watchScroll(body);
    var s = stOf(body);
    var hidden = card.hidden || getComputedStyle(card).display === "none";
    if (hidden) { s.wasHidden = true; return; }
    var sig = pinSignature(body);
    if (newPin || s.wasHidden || s.sig !== sig) {
      s.userScrolled = false;
      s.sig = sig;
    }
    s.wasHidden = false;
    resetTop(body);
    // layout / picture loading can settle a moment later
    setTimeout(function () { resetTop(body); }, 60);
    setTimeout(function () { resetTop(body); }, 350);
  }
  function resetPictureHolders(scope) {
    var rootEl = scope && scope.querySelectorAll ? scope : document;
    var found = rootEl.querySelectorAll(".bsp-card img, .bsp-gallery img");
    for (var i = 0; i < found.length; i += 1) {
      var img = found[i];
      var holder = img.closest("#selected-body, .btl-body, .bgt-readout");
      if (!holder || img.closest("#bsp-lightbox")) continue;
      watchScroll(holder);
      if (holder.id !== "selected-body") {
        var hs = stOf(holder);
        var hsig = (holder.textContent || "").replace(/\s+/g, " ").slice(0, 200);
        if (hs.sig !== hsig) { hs.sig = hsig; hs.userScrolled = false; }
        resetTop(holder);
      }
      if (!img._gs316LoadHook) {
        img._gs316LoadHook = true;
        (function (h) {
          img.addEventListener("load", function () {
            if (h.id === "selected-body") syncSelectedScroll(false);
            resetTop(h);
          });
        })(holder);
      }
    }
  }
  function startScrollReset() {
    var card = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!card || !body || typeof MutationObserver === "undefined") return;
    watchScroll(body);
    new MutationObserver(function () { syncSelectedScroll(false); resetPictureHolders(document); })
      .observe(card, { attributes: true, attributeFilter: ["hidden", "class"] });
    new MutationObserver(function () { syncSelectedScroll(false); resetPictureHolders(document); })
      .observe(body, { childList: true }); /* signature decides new pin */
    // picture cards moved inside Play Timeline readouts
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i += 1) {
        var t = muts[i].target;
        if (t && t.nodeType === 1 && t.closest && t.closest(".btl-body, .bgt-readout")) { resetPictureHolders(document); return; }
      }
    }).observe(document.body, { childList: true, subtree: true });
    syncSelectedScroll(true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startScrollReset);
  else startScrollReset();


  // GS-316: keep the pin popup beside Play Timeline. popup-resize.js moves a newly opened popup
  // beside another open popup, but the shared pin-card code (fillSelected in cesium.js) clears the
  // card's inline left/top every time the card content changes (e.g. each Play Timeline stop), which
  // dropped the card back onto the right-docked spot on top of Play Timeline. On desktop, whenever
  // the right-docked pin card overlaps another open popup and the user has not dragged or resized it,
  // move it to the free side beside that popup.
  function rectOf(e) { var r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; }
  function overlaps(a, b) {
    var x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    var y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return x > 2 && y > 2;
  }
  function shown(e) {
    if (!e || e.hidden || !e.isConnected) return false;
    var cs = getComputedStyle(e);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    var r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function keepBesidePopups() {
    if (window.innerWidth <= 800) return;
    var card = document.getElementById("selected");
    if (!shown(card)) { if (card) card.classList.remove("gs316-beside"); return; }
    var cl = card.classList;
    if (cl.contains("gsa-dragged") || cl.contains("gsa-popup-sized") || cl.contains("gsa-popup-fs") || cl.contains("gsa-rz-active")) { cl.remove("gs316-beside"); return; }
    for (var i = 0; i < cl.length; i += 1) if (/minimized$/.test(cl[i]) || cl[i] === "is-min") return;
    var others = [];
    var tl = document.getElementById("btl-popup");
    if (shown(tl) && !tl.classList.contains("gsa-popup-fs")) others.push(tl);
    var hosts = document.querySelectorAll(".gsa-rz-host");
    for (var h = 0; h < hosts.length; h += 1) {
      var o = hosts[h];
      if (o === card || o === tl || card.contains(o) || o.contains(card) || others.indexOf(o) >= 0) continue;
      if (o.closest && o.closest("#welcome, .welcome, #bsp-lightbox")) continue;
      if (!shown(o) || o.classList.contains("gsa-popup-fs")) continue;
      var orr = o.getBoundingClientRect();
      if (orr.width >= window.innerWidth - 2 && orr.height >= window.innerHeight - 2) continue;
      others.push(o);
    }
    if (!others.length) { cl.remove("gs316-beside"); return; }
    if (cl.contains("gs316-beside")) return; /* held beside by CSS; inline clears cannot undo it */
    var r = rectOf(card);
    var hit = others.filter(function (o) { return overlaps(r, rectOf(o)); });
    if (!hit.length) return;
    var vw = window.innerWidth, vh = window.innerHeight, gap = 12, m = 4;
    var cands = [];
    hit.forEach(function (o) {
      var q = rectOf(o);
      cands.push({ l: q.left - gap - r.width, t: 68 });
      cands.push({ l: q.right + gap, t: 68 });
    });
    for (var c = 0; c < cands.length; c += 1) {
      var cd = cands[c];
      if (cd.l < m || cd.l + r.width > vw - m) continue;
      var rect = { left: cd.l, top: cd.t, right: cd.l + r.width, bottom: cd.t + r.height };
      if (others.some(function (o) { return overlaps(rect, rectOf(o)); })) continue;
      card.style.setProperty("--gs316-beside-left", Math.round(cd.l) + "px");
      card.classList.add("gs316-beside");
      return;
    }
  }
  var besideQueued = false;
  function queueBeside() {
    if (besideQueued) return;
    besideQueued = true;
    setTimeout(function () { besideQueued = false; try { keepBesidePopups(); } catch (e) { /* never break popups */ } }, 320);
  }
  function startBeside() {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    new MutationObserver(queueBeside).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] });
    window.addEventListener("resize", queueBeside);
    queueBeside();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startBeside);
  else startBeside();

  // GS-317: pictures for layers whose popups and panels do not call the scene lookup
  // (Bible Atlas, Archaeology & Languages, prophecy and study-tool panels, Jesus footsteps,
  // the Play Timeline player, Adam to Jesus lifespans, tribe migration timeline).
  var AUTO_SELECTED = {"Ancient OT/NT & Roman Roads||Via Maris (Way of the Sea)": ["ancient-roman-road-via-maris.jpg"], "The King's Highway & Biblical Mountains / Rivers||Megiddo (Via Maris Pass)": ["ancient-roman-road-via-maris.jpg"], "Biblical Rivers, Seas & Waters||Jordan": ["jordan-river-sea-of-galilee-waters.jpg"], "Biblical Rivers, Seas & Waters||Sea of Galilee": ["jordan-river-sea-of-galilee-waters.jpg"], "Promised Land Covenant Boundaries||*": ["promised-land-covenant-borders-vista.jpg"], "Parables of Jesus||The Sower & the Four Soils": ["parable-of-the-sower-galilee.jpg"], "Parables of Jesus||Wheat and Tares (Weeds)": ["parable-wheat-and-tares.jpg"], "Parables of Jesus||Mustard Seed & Leaven": ["parable-mustard-seed.jpg", "parable-leaven.jpg"], "Parables of Jesus||Hidden Treasure & Pearl of Great Price": ["parable-hidden-treasure.jpg", "parable-pearl-of-great-price.jpg"], "Parables of Jesus||The Dragnet": ["parable-dragnet.jpg"], "Parables of Jesus||Two Debtors": ["parable-two-debtors.jpg"], "Parables of Jesus||The Unforgiving Servant": ["parable-unforgiving-servant.jpg"], "Parables of Jesus||The Good Samaritan": ["good-samaritan-jericho-road.jpg"], "Parables of Jesus||Friend at Midnight": ["parable-friend-at-midnight.jpg"], "Parables of Jesus||The Rich Fool": ["parable-rich-fool.jpg"], "Parables of Jesus||The Barren Fig Tree": ["parable-barren-fig-tree.jpg"], "Parables of Jesus||The Great Banquet": ["parable-great-banquet.jpg"], "Parables of Jesus||Lost Sheep, Lost Coin & Prodigal Son": ["parable-of-the-lost-sheep-shepherd.jpg", "parable-lost-coin.jpg", "prodigal-son-father-embrace.jpg"], "Parables of Jesus||The Shrewd Manager": ["parable-shrewd-manager.jpg"], "Parables of Jesus||Rich Man and Lazarus": ["parable-rich-man-and-lazarus.jpg"], "Parables of Jesus||Persistent Widow & Unjust Judge": ["parable-persistent-widow.jpg"], "Parables of Jesus||Pharisee and Tax Collector": ["parable-pharisee-and-tax-collector.jpg"], "Parables of Jesus||Workers in the Vineyard": ["parable-workers-in-the-vineyard.jpg"], "Parables of Jesus||The Ten Minas": ["parable-ten-minas.jpg"], "Parables of Jesus||Two Sons & Wicked Tenants": ["parable-two-sons.jpg", "parable-wicked-tenants.jpg"], "Parables of Jesus||The Wedding Feast": ["parable-wedding-feast.jpg"], "Parables of Jesus||Ten Virgins & The Talents": ["parable-ten-virgins.jpg", "parable-talents.jpg"], "Parables of Jesus||Sheep and the Goats": ["parable-sheep-and-goats.jpg"], "Biblical Covenants||Noahic Covenant (The Rainbow)": ["covenant-rainbow-altar-stones.jpg"], "Major Prophecies||Daniel: Seventy Weeks (Messiah the Prince)": ["daniel-70-weeks-jerusalem-decree.jpg"], "Visions & Dreams||Daniel's Vision of the Four Beasts & Son of Man": ["four-beasts-daniel-7-vision.jpg"], "Divine Judgments||Fall of Jerusalem to Rome (Prophesied Judgment)": ["fall-of-jerusalem-ad70-temple.jpg"], "Divine Judgments||The Great Flood": ["noahs-ark-mount-ararat-rainbow.jpg"], "Divine Judgments||Confusion of Languages at Babel": ["tower-of-babel-shinar-plain.jpg"], "OT Miracles & Expanded Biblical Battles||Parting of the Red Sea": ["parting-of-the-red-sea-exodus.jpg"], "OT Miracles & Expanded Biblical Battles||Naaman Healed of Leprosy in the Jordan": ["naaman-healed-jordan-river.jpg"], "OT Miracles & Expanded Biblical Battles||Daniel Delivered from the Lions' Den": ["daniel-in-the-lions-den.jpg"], "OT Miracles & Expanded Biblical Battles||Deborah & Barak at Mount Tabor / Kishon": ["deborah-palm-tree-ephraim.jpg"], "Archaeological Discoveries & Inscriptions (30)||Dead Sea Scrolls (Qumran Caves)": ["dead-sea-scrolls-qumran-jar-caves.jpg"], "Bible Manuscript Discoveries||Qumran Great Isaiah Scroll (1QIsa-a)": ["dead-sea-scrolls-qumran-jar-caves.jpg"], "Biblical Languages (Hebrew, Aramaic, Greek)||*": ["biblical-languages-hebrew-greek-scroll.jpg"], "Jesus||East (Journey of the Magi)": ["wise-men-magi-star-bethlehem.jpg"], "Jesus||Cana": ["wedding-at-cana-water-to-wine.jpg"], "Jesus||Sychar": ["jesus-woman-at-jacobs-well.jpg"], "Jesus||Sea of Galilee": ["jesus-calling-fishermen-galilee.jpg", "jesus-walking-on-water-galilee.jpg"], "Jesus||Bethany": ["raising-of-lazarus-bethany.jpg"], "Jesus||Emmaus": ["road-to-emmaus-sunset.jpg"], "Jesus||Nazareth": ["boy-jesus-in-the-temple.jpg"], "Gospel Harmony: 12 Phases of Jesus' Life||Phase 4: Early Judean Ministry & Cana": ["wedding-at-cana-water-to-wine.jpg"], "Gospel Harmony: 12 Phases of Jesus' Life||Phase 9: Later Perean Ministry & Raising Lazarus": ["raising-of-lazarus-bethany.jpg"], "Gospel Harmony: 12 Phases of Jesus' Life||Phase 11: Crucifixion & Resurrection": ["empty-tomb-resurrection-morning.jpg"], "David Fleeing Saul (c. 1020\u20131010 BC)||5. Cave of Adullam": ["david-cave-of-adullam-judea.jpg"], "All Bible Places (1,335 \u00b7 Confidence)||Jericho": ["walls-of-jericho-joshua-trumpets.jpg"], "Where Books of the Bible Were Written||Jerusalem (Psalms, Proverbs, Isaiah & James)": ["where-bible-books-were-written-scrolls.jpg"], "Women of God Who Shaped History (AD 326\u20131940)||*": ["women-of-god-faith-history.jpg"], "Twelve Tribes & Cities of Refuge||*": ["twelve-tribes-camp-banners-wilderness.jpg"]};
  // GS-342: Website View pictures for the same stops.
  Object.assign(AUTO_SELECTED, {
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Pella & the Rise of Alexander the Great": [
      "empire-alexander-the-great-bust.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Battle of Issus & the Siege of Tyre": [
      "empire-battle-of-issus-alexander-mosaic.jpg",
      "empire-tyre-causeway-ruins.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Fourfold Division of Alexander's Empire — the Diadochi": [
      "intertest-battle-of-ipsus.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Ptolemaic vs. Seleucid Wars — King of the South vs. King of the North": [
      "intertest-banias-temple-of-pan.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Antiochus IV Epiphanes & the Desecration of the Temple": [
      "intertest-antiochus-iv.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Rededication of the Temple — Hanukkah": [
      "maccabees-temple-hanukkah.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Hasmonean Independence & Expansion": [
      "intertest-hasmonean-coin.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Qumran & the Dead Sea Scrolls — the Great Isaiah Scroll": [
      "intertest-great-isaiah-scroll.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Pompey Captures Jerusalem & Ends Hasmonean Independence": [
      "intertest-pompey-jerusalem.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Antioch on the Orontes — Seleucid Capital & King of the North": [
      "intertest-antioch-tyche.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Hellenistic Judea under the Ptolemies & Seleucids (332–167 BC)": [
      "intertest-maresha.jpg"
    ],
    "Alexander, Septuagint & Intertestamental Judea (336–63 BC)||Hasmonean kingdom at its height under Alexander Jannaeus (142–63 BC)": [
      "intertest-alexander-jannaeus-coin.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem — Malachi and the Close of the Old Testament Canon": [
      "intertest-malachi.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Shechem / Mount Gerizim — The Samaritan Temple and the Jewish–Samaritan Rift": [
      "intertest-mount-gerizim.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Issus, Tyre, Gaza & Jerusalem — Alexander the Great Conquers the Persian Empire": [
      "empire-tyre-causeway-ruins.jpg",
      "empire-battle-of-issus-alexander-mosaic.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Babylon & Ipsus — Alexander's Empire Divided among Four Generals": [
      "intertest-battle-of-ipsus.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Galilee & the Diaspora — The Rise of the Synagogue and the Scribal Tradition": [
      "intertest-gamla.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Banias (Caesarea Philippi) — Battle of Panium: The Seleucids Take Judea": [
      "intertest-banias-temple-of-pan.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem — Antiochus IV Epiphanes and the Abomination of Desolation": [
      "intertest-antiochus-iv.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem — Rededication of the Temple, the First Hanukkah": [
      "maccabees-temple-hanukkah.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem & Judea — The Hasmonean Kingdom and the Rise of the Pharisees, Sadducees and Essenes": [
      "intertest-hasmonean-coin.jpg",
      "intertest-essene-qumran-quarters.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Jerusalem — Pompey Captures Jerusalem and Rome Enters Judea": [
      "intertest-pompey-jerusalem.jpg"
    ],
    "400 Silent Years / Intertestamental Period (c. 430–5 BC)||Rome & the Mediterranean — The Pax Romana, Roman Roads and the “Fullness of Time”": [
      "empire-augustus-prima-porta-rome.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Ahava Canal": [
      "intertest-euphrates-babylonia.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Ecbatana (Achmetha)": [
      "intertest-ecbatana-gold.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Carchemish (Euphrates Crossing)": [
      "intertest-carchemish-euphrates.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Damascus (Province Beyond the River)": [
      "intertest-damascus.jpg"
    ],
    "Return from Exile (Ezra, Nehemiah & Esther)||Samaria (Opposition to Rebuilding)": [
      "intertest-samaria-ostraca.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||First Return under Zerubbabel & the Foundation of the Second Temple": [
      "intertest-zerubbabel-temple.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Persepolis — Ceremonial Capital of Persia": [
      "empire-persepolis-gate-of-all-nations.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Elephantine Jewish Garrison & Papyri in Egypt": [
      "intertest-elephantine-papyrus.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Persian Royal Road — Susa to Sardis": [
      "intertest-persian-daric.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Battle of Gaugamela & the End of Persian Rule": [
      "intertest-battle-of-gaugamela.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Ecbatana (Achmetha) — Where Cyrus's Decree Was Found": [
      "intertest-ecbatana-gold.jpg"
    ],
    "Persian Empire, Cyrus & Return from Exile (c. 539–330 BC)||Achaemenid Persian Empire (c. 539–330 BC)": [
      "empire-persepolis-gate-of-all-nations.jpg",
      "empire-susa-palace-darius-ruins.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Masada (Herod's Desert Fortress)": [
      "intertest-masada-northern-palace.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Sebaste (Herod's Rebuilt Samaria)": [
      "intertest-sebaste-columns.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Herodium (Herod's Fortress & Tomb)": [
      "intertest-herodium.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Caesarea Maritima (Herod's Harbor City)": [
      "empire-caesarea-maritima-ruins.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Jericho (Herod's Winter Palace)": [
      "intertest-jericho-herodian.jpg"
    ],
    "Maccabees & Israel under Herod the Great||Caesarea Philippi (Tetrarchy of Philip)": [
      "intertest-banias-temple-of-pan.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Macedonian Empire — Alexander's Swift Conquest": [
      "empire-alexander-the-great-bust.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Pella (Macedon — Origin of the He-Goat)": [
      "intertest-pella-lion-hunt.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Gaugamela / Arbela (Decisive Victory)": [
      "intertest-battle-of-gaugamela.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Alexandria (Founded by Alexander)": [
      "intertest-alexandria-pharos.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Babylon (Death of Alexander)": [
      "empire-babylon-ishtar-gate.jpg",
      "intertest-alexander-babylon.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||The 4 Greek Diadochi Kingdoms (4 Heads / 4 Horns)": [
      "intertest-battle-of-ipsus.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Thessalonica (Cassander)": [
      "intertest-cassander-coin.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Pergamum / Thrace (Lysimachus)": [
      "intertest-lysimachus-coin.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Alexandria (Ptolemy — King of the South)": [
      "empire-alexandria-ptolemy-bust-ruins.jpg"
    ],
    "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)||Antioch (Seleucus — King of the North)": [
      "empire-seleucus-i-nicator-bust.jpg",
      "intertest-antioch-tyche.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Achaemenid Persian Empire": [
      "empire-persepolis-gate-of-all-nations.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Macedonian / Greek Empire (Alexander)": [
      "empire-alexander-the-great-bust.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Seleucid Empire (Syria & Mesopotamia)": [
      "empire-seleucus-i-nicator-bust.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Ptolemaic Kingdom (Egypt & Judea)": [
      "empire-alexandria-ptolemy-bust-ruins.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Hasmonean (Maccabean) Kingdom": [
      "intertest-hasmonean-coin.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Kingdom of Herod the Great": [
      "herod-rebuilding-second-temple.jpg"
    ],
    "Territories: Persian, Greek & Hasmonean Lands||Yehud Medinata (Persian Province of Judah)": [
      "intertest-yehud-coins.jpg"
    ],
    "World Kingdoms: 586–5 BC||Adena Culture": [
      "intertest-adena-mound.jpg"
    ],
    "World Kingdoms: 586–5 BC||Ainu": [
      "intertest-ainu-ceremony.jpg"
    ],
    "World Kingdoms: 586–5 BC||Arabs": [
      "intertest-tayma-stele.jpg"
    ],
    "World Kingdoms: 586–5 BC||Arakan": [
      "intertest-arakan-coins.jpg"
    ],
    "World Kingdoms: 586–5 BC||Bactria": [
      "intertest-bactria-ai-khanoum.jpg"
    ],
    "World Kingdoms: 586–5 BC||Blemmyes": [
      "intertest-beja-shield.jpg"
    ],
    "World Kingdoms: 586–5 BC||Bosporan Kingdom": [
      "intertest-bosporan-panticapaeum.jpg"
    ],
    "World Kingdoms: 586–5 BC||Carthaginian Empire": [
      "intertest-carthage-tophet.jpg"
    ],
    "World Kingdoms: 586–5 BC||Celts": [
      "intertest-celtic-gundestrup.jpg"
    ],
    "World Kingdoms: 586–5 BC||Chavin Culture": [
      "intertest-chavin-vessel.jpg"
    ],
    "World Kingdoms: 586–5 BC||Chorrera": [
      "intertest-chorrera-figurine.jpg"
    ],
    "World Kingdoms: 586–5 BC||Curonians": [
      "intertest-curonian-apuole.jpg"
    ],
    "World Kingdoms: 586–5 BC||Dardania": [
      "intertest-dardanian-coin.jpg"
    ],
    "World Kingdoms: 586–5 BC||Glades Culture": [
      "intertest-glades-southern-florida-mask.jpg"
    ],
    "World Kingdoms: 586–5 BC||Guanches": [
      "intertest-guanches.jpg"
    ],
    "World Kingdoms: 586–5 BC||Hadramaut": [
      "intertest-hadramaut-shabwa.jpg"
    ],
    "World Kingdoms: 586–5 BC||Han Dynasty China": [
      "intertest-han-pottery-manor.jpg"
    ],
    "World Kingdoms: 586–5 BC||Iron Age chieftainships": [
      "intertest-adichanallur.jpg"
    ],
    "World Kingdoms: 586–5 BC||Khoisan": [
      "intertest-san-rock-paintings.jpg"
    ],
    "World Kingdoms: 586–5 BC||Kingdom of Gala": [
      "intertest-masinissa.jpg"
    ],
    "World Kingdoms: 586–5 BC||Kingdom of Kush (Meroe)": [
      "intertest-kush-meroe.jpg"
    ],
    "World Kingdoms: 586–5 BC||Kingdom of Syphax": [
      "intertest-syphax.jpg"
    ],
    "World Kingdoms: 586–5 BC||Maan": [
      "intertest-minaean-stele.jpg"
    ],
    "World Kingdoms: 586–5 BC||Macedon & Greece": [
      "intertest-pella-lion-hunt.jpg"
    ],
    "World Kingdoms: 586–5 BC||Malays": [
      "intertest-malay-people.jpg"
    ],
    "World Kingdoms: 586–5 BC||Mauretania": [
      "intertest-mauretania-mausoleum.jpg"
    ],
    "World Kingdoms: 586–5 BC||Mauryan Empire": [
      "intertest-maurya-lion-capital.jpg"
    ],
    "World Kingdoms: 586–5 BC||Maya Civilization": [
      "intertest-maya-el-mirador.jpg"
    ],
    "World Kingdoms: 586–5 BC||Milograd culture": [
      "intertest-milograd-vessel.jpg"
    ],
    "World Kingdoms: 586–5 BC||Min-Yue": [
      "intertest-minyue-palace.jpg"
    ],
    "World Kingdoms: 586–5 BC||Mon-Khmer": [
      "intertest-sa-huynh.jpg"
    ],
    "World Kingdoms: 586–5 BC||Monte Albán": [
      "intertest-monte-alban.jpg"
    ],
    "World Kingdoms: 586–5 BC||Nabataean Kingdom": [
      "intertest-nabataean-petra.jpg"
    ],
    "World Kingdoms: 586–5 BC||Nan-Yue": [
      "intertest-nanyue-jade.jpg"
    ],
    "World Kingdoms: 586–5 BC||Norsemen": [
      "intertest-scandinavian-iron-age.jpg"
    ],
    "World Kingdoms: 586–5 BC||Pampas cultures": [
      "intertest-pampas-querandi.jpg"
    ],
    "World Kingdoms: 586–5 BC||Papuan": [
      "intertest-papuan-kuk.jpg"
    ],
    "World Kingdoms: 586–5 BC||Paracas": [
      "intertest-paracas-textile.jpg"
    ],
    "World Kingdoms: 586–5 BC||Parthian Empire": [
      "intertest-parthian-cataphract.jpg"
    ],
    "World Kingdoms: 586–5 BC||Pergamon": [
      "intertest-pergamon-acropolis.jpg"
    ],
    "World Kingdoms: 586–5 BC||Pomeranian culture": [
      "intertest-pomeranian-face-urn.jpg"
    ],
    "World Kingdoms: 586–5 BC||Ptolemaic Kingdom": [
      "empire-alexandria-ptolemy-bust-ruins.jpg"
    ],
    "World Kingdoms: 586–5 BC||Qataban": [
      "intertest-qataban-inscription.jpg"
    ],
    "World Kingdoms: 586–5 BC||Roman Republic": [
      "intertest-roman-forum.jpg"
    ],
    "World Kingdoms: 586–5 BC||Saami": [
      "intertest-saami-lavvu.jpg"
    ],
    "World Kingdoms: 586–5 BC||Saba": [
      "intertest-saba-inscription.jpg"
    ],
    "World Kingdoms: 586–5 BC||Scythians": [
      "intertest-scythian-pectoral.jpg"
    ],
    "World Kingdoms: 586–5 BC||Seleucid Kingdom": [
      "empire-seleucus-i-nicator-bust.jpg"
    ],
    "World Kingdoms: 586–5 BC||Simhala": [
      "intertest-simhala-anuradhapura.jpg"
    ],
    "World Kingdoms: 586–5 BC||Teotihuacan": [
      "intertest-teotihuacan-moon.jpg"
    ],
    "World Kingdoms: 586–5 BC||Thai": [
      "intertest-tai-dai.jpg"
    ],
    "World Kingdoms: 586–5 BC||Tungus": [
      "intertest-tungus-evenk.jpg"
    ],
    "World Kingdoms: 586–5 BC||Turkic Tribes": [
      "intertest-pazyryk-carpet.jpg"
    ],
    "World Kingdoms: 586–5 BC||Wankarani": [
      "intertest-wankarani-llama.jpg"
    ],
    "World Kingdoms: 586–5 BC||Xiongnu": [
      "intertest-xiongnu-buckle.jpg"
    ],
    "World Kingdoms: 586–5 BC||Yuezhi": [
      "intertest-yuezhi-coin.jpg"
    ],
    "World Kingdoms: 586–5 BC||Zhangzhung Kingdom": [
      "intertest-zhangzhung-kailash.jpg"
    ]
  });
  // GS-343: Life of Jesus pictures for Website View and the Jesus layer on the globe.
  Object.assign(AUTO_SELECTED, {
    "Jesus||Ein Karem (Hill Country of Judea)": ["life-jesus-visitation-mary-elizabeth.jpg"],
    "Jesus||Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "Jesus||Egypt": ["life-jesus-flight-into-egypt.jpg"],
    "Jesus||Jerusalem": ["ancient-jerusalem-second-temple-model.jpg"],
    "Jesus||Jordan River": ["jesus-baptism-jordan.jpg"],
    "Jesus||Bethany Beyond the Jordan": ["life-jesus-john-lamb-of-god.jpg"],
    "Jesus||Judean Desert": ["life-jesus-temptation-in-wilderness.jpg"],
    "Jesus||Capernaum": ["life-jesus-capernaum-synagogue.jpg"],
    "Jesus||Chorazin": ["life-jesus-chorazin.jpg"],
    "Jesus||Bethsaida": ["feeding-five-thousand-galilee.jpg"],
    "Jesus||Gennesaret": ["life-jesus-gennesaret-healing.jpg"],
    "Jesus||Gadarenes (also called Gerasenes or Gergesenes)": ["life-jesus-gadarene-demoniac.jpg"],
    "Jesus||Magadan": ["life-jesus-feeding-four-thousand.jpg"],
    "Jesus||Dalmanutha": ["life-jesus-magdala.jpg"],
    "Jesus||Decapolis": ["life-jesus-decapolis-gerasa.jpg"],
    "Jesus||Region of Tyre and Sidon": ["life-jesus-canaanite-woman.jpg"],
    "Jesus||Caesarea Philippi": ["life-jesus-peters-confession.jpg"],
    "Jesus||Mount Hermon": ["transfiguration-mount-hermon.jpg"],
    "Jesus||Mount Tabor": ["life-jesus-mount-tabor.jpg"],
    "Jesus||Ephraim": ["life-jesus-ephraim-taybeh.jpg"],
    "Jesus||Jericho": ["life-jesus-zacchaeus.jpg"],
    "Jesus||Bethphage": ["triumphal-entry-palm-sunday.jpg"],
    "Jesus||Mount of Olives": ["life-jesus-olivet-discourse.jpg"],
    "Jesus||Temple Mount": ["herod-rebuilding-second-temple.jpg"],
    "Jesus||Pool of Bethesda": ["life-jesus-pool-of-bethesda.jpg"],
    "Jesus||Gethsemane": ["gethsemane-olive-trees.jpg"],
    "Jesus||Gabbatha": ["life-jesus-trial-before-pilate.jpg"],
    "Jesus||Golgotha (Calvary)": ["calvary-three-crosses-golgotha.jpg"],
    "Jesus||Galilee (region)": ["life-jesus-galilee-landscape.jpg"],
    "Jesus||Judea (region)": ["life-jesus-judean-hills.jpg"],
    "Jesus||Perea (region)": ["life-jesus-machaerus.jpg"],
    "Jesus||Samaria (region)": ["intertest-sebaste-columns.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Mount of Beatitudes — Sermon on the Mount & Two Builders": ["sermon-on-the-mount-galilee.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Nain — Raising of the Widow's Only Son": ["life-jesus-raising-son-of-nain.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Kursi / Gadara (Decapolis) — Deliverance of the Demoniac (Legion)": ["life-jesus-gadarene-demoniac.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Pool of Bethesda (Jerusalem) — Healing the 38-Year Paralytic": ["life-jesus-pool-of-bethesda.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Caesarea Philippi — Peter's Confession & Keys of the Kingdom": ["life-jesus-peters-confession.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Pool of Siloam (Jerusalem) — Healing the Man Born Blind": ["life-jesus-healing-man-born-blind.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Jericho — Blind Bartimaeus & Zacchaeus the Tax Collector": ["life-jesus-healing-blind-bartimaeus.jpg", "life-jesus-zacchaeus.jpg"],
    "Miracles & Parables of Jesus (AD 27–31)||Mount of Olives — Ten Virgins, Talents & Sheep and Goats": ["parable-ten-virgins.jpg", "parable-talents.jpg"],
    "Passion Week — Day by Day in Jerusalem (AD 31)||Bethany — Anointing by Mary (6 Days Before Passover)": ["life-jesus-anointing-at-bethany.jpg"],
    "Passion Week — Day by Day in Jerusalem (AD 31)||Temple Courts & Mount of Olives — Authority Debates & Olivet Discourse (Tuesday)": ["life-jesus-tribute-penny.jpg", "life-jesus-olivet-discourse.jpg"],
    "Passion Week — Day by Day in Jerusalem (AD 31)||House of Caiaphas — Sanhedrin Trial & Peter's Denial": ["life-jesus-caiaphas-trial.jpg"],
    "Passion Week — Day by Day in Jerusalem (AD 31)||Antonia Fortress / Herod's Praetorium — Trial Before Pilate & Herod Antipas": ["life-jesus-trial-before-pilate.jpg"],
    "Miracles of Jesus||Capernaum (Paralytic & Centurion's Servant)": ["life-jesus-paralytic-capernaum.jpg", "life-jesus-centurion.jpg"],
    "Miracles of Jesus||Nain (Raising the Widow's Son)": ["life-jesus-raising-son-of-nain.jpg"],
    "Miracles of Jesus||Gadara / Gerasa (Casting Out Legion)": ["life-jesus-gadarene-demoniac.jpg"],
    "Miracles of Jesus||Region of Tyre & Sidon (Canaanite Woman's Daughter)": ["life-jesus-canaanite-woman.jpg"],
    "Miracles of Jesus||Pool of Siloam, Jerusalem (Man Born Blind)": ["life-jesus-healing-man-born-blind.jpg"],
    "Miracles of Jesus||Jericho (Healing Blind Bartimaeus)": ["life-jesus-healing-blind-bartimaeus.jpg"],
    "Ancient Jerusalem 3D City Layout||City of David": ["life-jesus-city-of-david.jpg"],
    "Ancient Jerusalem 3D City Layout||Antonia Fortress": ["antonia-retaining-wall.jpg"],
    "Ancient Jerusalem 3D City Layout||Pool of Siloam": ["life-jesus-pool-of-siloam.jpg"],
    "Ancient Jerusalem 3D City Layout||Pool of Bethesda": ["life-jesus-pool-of-bethesda.jpg"],
    "Ancient Jerusalem 3D City Layout||Kidron Valley": ["life-jesus-kidron-valley.jpg"],
    "Territories: Israel in the Time of Jesus||Roman Province of Judea (Judea, Samaria & Idumea)": ["empire-caesarea-maritima-ruins.jpg"],
    "Territories: Israel in the Time of Jesus||Galilee (Herod Antipas)": ["life-jesus-galilee-landscape.jpg"],
    "Territories: Israel in the Time of Jesus||Perea (Herod Antipas)": ["life-jesus-machaerus.jpg"],
    "Territories: Israel in the Time of Jesus||Iturea, Trachonitis & Gaulanitis (Philip)": ["intertest-gamla.jpg"],
    "Territories: Israel in the Time of Jesus||The Decapolis": ["life-jesus-decapolis-gerasa.jpg"],
    "Territories: Israel in the Time of Jesus||Phoenicia (Tyre & Sidon)": ["empire-tyre-causeway-ruins.jpg"],
    "Territories: Israel in the Time of Jesus||Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 1: Birth in Bethlehem": ["nativity-bethlehem-shepherds.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 2: Flight to Egypt & Childhood in Nazareth": ["life-jesus-flight-into-egypt.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 3: Baptism & Temptation": ["jesus-baptism-jordan.jpg", "life-jesus-temptation-in-wilderness.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 5: Great Galilean Ministry I (Capernaum)": ["life-jesus-capernaum-synagogue.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 6: Great Galilean Ministry II (Parables & 5,000)": ["feeding-five-thousand-galilee.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 7: Northern Retirement (Tyre, Caesarea Philippi & Transfiguration)": ["transfiguration-mount-hermon.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 8: Later Judean Ministry (Feast of Tabernacles)": ["life-jesus-healing-man-born-blind.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 10: Passion Week in Jerusalem": ["triumphal-entry-palm-sunday.jpg"],
    "Gospel Harmony: 12 Phases of Jesus' Life||Phase 12: 40 Days & Ascension (Mount of Olives)": ["ascension-mount-of-olives.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Rome — Julius Caesar, Augustus & the Pax Romana": ["empire-augustus-prima-porta-rome.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Census of Caesar Augustus & Quirinius, Governor of Syria": ["life-jesus-census-of-bethlehem.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Caesarea Maritima — Herod's Harbor & Roman Capital": ["empire-caesarea-maritima-ruins.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Masada — Herod's Desert Fortress": ["intertest-masada-northern-palace.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Herodium — Herod's Palace-Fortress & Tomb": ["intertest-herodium.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Sepphoris & Tiberias — Galilee under Herod Antipas": ["life-jesus-sepphoris.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Machaerus — Imprisonment & Execution of John the Baptist": ["life-jesus-machaerus.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Pontius Pilate Stone at Caesarea": ["life-jesus-pilate-stone.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Caiaphas Family Ossuary in Jerusalem": ["life-jesus-caiaphas-ossuary.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Capernaum — the Roman Centurion & the Synagogue": ["life-jesus-centurion.jpg", "life-jesus-capernaum-synagogue.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Antonia Fortress & the Praetorium in Jerusalem": ["antonia-retaining-wall.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Roman Road Network & Sea Lanes Across the Mediterranean": ["ancient-roman-road-via-maris.jpg"],
    "Herod the Great & Roman Judea (63 BC – AD 33)||Herod the Great's kingdom (37–4 BC), later Roman Judea": ["life-jesus-herod-the-great.jpg"],
    "World Kingdoms: 5 BC – AD 33||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: 5 BC – AD 33||Arakan": ["intertest-arakan-coins.jpg"],
    "World Kingdoms: 5 BC – AD 33||Armenia": ["life-jesus-armenia.jpg"],
    "World Kingdoms: 5 BC – AD 33||Blemmyes": ["intertest-beja-shield.jpg"],
    "World Kingdoms: 5 BC – AD 33||Boihaenum": ["life-jesus-boihaenum.jpg"],
    "World Kingdoms: 5 BC – AD 33||Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "World Kingdoms: 5 BC – AD 33||Copena": ["life-jesus-copena.jpg"],
    "World Kingdoms: 5 BC – AD 33||Couture Complex": ["life-jesus-couture-complex.jpg"],
    "World Kingdoms: 5 BC – AD 33||Curonians": ["intertest-curonian-apuole.jpg"],
    "World Kingdoms: 5 BC – AD 33||Dacia": ["life-jesus-dacia.jpg"],
    "World Kingdoms: 5 BC – AD 33||Dumnonii": ["life-jesus-dumnonii.jpg"],
    "World Kingdoms: 5 BC – AD 33||Fourche Maline Culture": ["life-jesus-fourche-maline.jpg"],
    "World Kingdoms: 5 BC – AD 33||Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "World Kingdoms: 5 BC – AD 33||Goodall Focus": ["life-jesus-goodall-focus.jpg"],
    "World Kingdoms: 5 BC – AD 33||Guanches": ["intertest-guanches.jpg"],
    "World Kingdoms: 5 BC – AD 33||Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "World Kingdoms: 5 BC – AD 33||Hainan": ["life-jesus-hainan.jpg"],
    "World Kingdoms: 5 BC – AD 33||Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "World Kingdoms: 5 BC – AD 33||Himyarite Kingdom": ["life-jesus-himyar.jpg"],
    "World Kingdoms: 5 BC – AD 33||Hopewell Culture": ["life-jesus-hopewell.jpg"],
    "World Kingdoms: 5 BC – AD 33||Indian Kingdoms": ["life-jesus-indian-kingdoms.jpg"],
    "World Kingdoms: 5 BC – AD 33||Judea (Herodian / Roman)": ["ancient-jerusalem-second-temple-model.jpg"],
    "World Kingdoms: 5 BC – AD 33||Kalinga": ["life-jesus-kalinga.jpg"],
    "World Kingdoms: 5 BC – AD 33||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: 5 BC – AD 33||Kingdom of Aksum": ["life-jesus-aksum.jpg"],
    "World Kingdoms: 5 BC – AD 33||Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "World Kingdoms: 5 BC – AD 33||Koguryo": ["life-jesus-koguryo.jpg"],
    "World Kingdoms: 5 BC – AD 33||Laurel complex": ["life-jesus-laurel-complex.jpg"],
    "World Kingdoms: 5 BC – AD 33||Marksville Culture": ["life-jesus-marksville.jpg"],
    "World Kingdoms: 5 BC – AD 33||Mascat": ["life-jesus-mascat.jpg"],
    "World Kingdoms: 5 BC – AD 33||Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "World Kingdoms: 5 BC – AD 33||Mill Creek Culture": ["life-jesus-mill-creek.jpg"],
    "World Kingdoms: 5 BC – AD 33||Miller": ["life-jesus-miller.jpg"],
    "World Kingdoms: 5 BC – AD 33||Milograd culture": ["intertest-milograd-vessel.jpg"],
    "World Kingdoms: 5 BC – AD 33||Moche Civilization": ["life-jesus-moche.jpg"],
    "World Kingdoms: 5 BC – AD 33||Monte Albán": ["intertest-monte-alban.jpg"],
    "World Kingdoms: 5 BC – AD 33||Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "World Kingdoms: 5 BC – AD 33||Nazca Culture": ["life-jesus-nazca.jpg"],
    "World Kingdoms: 5 BC – AD 33||Odrysian Kingdom": ["life-jesus-odrysian.jpg"],
    "World Kingdoms: 5 BC – AD 33||Paleo-Inuit": ["life-jesus-paleo-inuit.jpg"],
    "World Kingdoms: 5 BC – AD 33||Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "World Kingdoms: 5 BC – AD 33||Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "World Kingdoms: 5 BC – AD 33||Point Peninsula": ["life-jesus-point-peninsula.jpg"],
    "World Kingdoms: 5 BC – AD 33||Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "World Kingdoms: 5 BC – AD 33||Porter": ["life-jesus-porter.jpg"],
    "World Kingdoms: 5 BC – AD 33||Roman Empire": ["intertest-roman-forum.jpg"],
    "World Kingdoms: 5 BC – AD 33||Saami": ["intertest-saami-lavvu.jpg"],
    "World Kingdoms: 5 BC – AD 33||Saka Kingdom": ["life-jesus-saka.jpg"],
    "World Kingdoms: 5 BC – AD 33||Satavahana Empire": ["life-jesus-satavahana.jpg"],
    "World Kingdoms: 5 BC – AD 33||Saugeen Complex": ["life-jesus-saugeen.jpg"],
    "World Kingdoms: 5 BC – AD 33||Silla": ["life-jesus-silla.jpg"],
    "World Kingdoms: 5 BC – AD 33||Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "World Kingdoms: 5 BC – AD 33||Suren Kingdom": ["life-jesus-suren.jpg"],
    "World Kingdoms: 5 BC – AD 33||Swift Creek Culture": ["life-jesus-swift-creek.jpg"],
    "World Kingdoms: 5 BC – AD 33||Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "World Kingdoms: 5 BC – AD 33||Xiongnu": ["intertest-xiongnu-buckle.jpg"],
  });
  // GS-344: Early Church & Revelation pictures for Website View and the globe.
  Object.assign(AUTO_SELECTED, {
    "Peter & Early Apostles||Damascus": ["road-to-damascus-paul.jpg"],
    "Peter & Early Apostles||Samaria": ["early-church-philip-samaria.jpg"],
    "Peter & Early Apostles||Azotus (Ashdod)": ["early-church-ashdod.jpg"],
    "Peter & Early Apostles||Lydda": ["early-church-aeneas-lydda.jpg"],
    "Peter & Early Apostles||Joppa": ["early-church-tabitha-joppa.jpg"],
    "Peter & Early Apostles||Antioch (Syria)": ["early-church-antioch-church.jpg"],
    "Paul's Missionary Journeys||Jerusalem": ["stephen-first-martyr-jerusalem.jpg"],
    "Paul's Missionary Journeys||Arabia (Nabataea)": ["intertest-nabataean-petra.jpg"],
    "Paul's Missionary Journeys||Tarsus": ["early-church-tarsus-roman-road.jpg"],
    "Paul's Missionary Journeys||Antioch (Syria)": ["early-church-antioch-church.jpg"],
    "Paul's Missionary Journeys||Seleucia": ["early-church-seleucia-pieria.jpg"],
    "Paul's Missionary Journeys||Salamis (Cyprus)": ["early-church-salamis-cyprus.jpg"],
    "Paul's Missionary Journeys||Paphos (Cyprus)": ["early-church-paphos-elymas.jpg"],
    "Paul's Missionary Journeys||Perga": ["early-church-perga.jpg"],
    "Paul's Missionary Journeys||Pisidian Antioch": ["early-church-pisidian-antioch.jpg"],
    "Paul's Missionary Journeys||Iconium": ["early-church-iconium.jpg"],
    "Paul's Missionary Journeys||Lystra": ["early-church-lystra.jpg"],
    "Paul's Missionary Journeys||Derbe": ["early-church-derbe.jpg"],
    "Paul's Missionary Journeys||Attalia": ["early-church-attalia.jpg"],
    "Paul's Missionary Journeys||Troas": ["early-church-troas.jpg"],
    "Paul's Missionary Journeys||Thessalonica": ["early-church-thessalonica-inscription.jpg"],
    "Paul's Missionary Journeys||Berea": ["early-church-berea.jpg"],
    "Paul's Missionary Journeys||Ephesus": ["early-church-ephesus-paul-preaching.jpg"],
    "Paul's Missionary Journeys||Miletus": ["early-church-miletus.jpg"],
    "Paul's Missionary Journeys||Tyre": ["empire-tyre-causeway-ruins.jpg"],
    "Paul's Missionary Journeys||Caesarea": ["empire-caesarea-maritima-ruins.jpg"],
    "Paul's Missionary Journeys||Sidon": ["early-church-sidon.jpg"],
    "Paul's Missionary Journeys||Myra": ["early-church-myra.jpg"],
    "Paul's Missionary Journeys||Fair Havens (Crete)": ["early-church-fair-havens.jpg"],
    "Paul's Missionary Journeys||Syracuse": ["early-church-syracuse.jpg"],
    "Paul's Missionary Journeys||Puteoli": ["early-church-puteoli.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Parthia": ["intertest-parthian-cataphract.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Media": ["early-church-media.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Elam": ["empire-susa-palace-darius-ruins.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Mesopotamia": ["intertest-euphrates-babylonia.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Judea": ["life-jesus-judean-hills.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Cappadocia": ["early-church-cappadocia.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Pontus": ["early-church-pontus.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Asia": ["early-church-ephesus-paul-preaching.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Phrygia": ["early-church-phrygia.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Pamphylia": ["early-church-pamphylia.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Egypt": ["intertest-alexandria-pharos.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Libya near Cyrene": ["early-church-cyrene.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Rome": ["intertest-roman-forum.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Crete": ["early-church-crete-gortyn.jpg"],
    "Peoples Present at Pentecost (Acts 2)||Arabia": ["intertest-nabataean-petra.jpg"],
    "Where Books of the Bible Were Written||Mount Sinai & Plains of Moab (Pentateuch)": ["ten-commandments-mount-sinai.jpg"],
    "Where Books of the Bible Were Written||Anathoth & Egypt (Jeremiah & Lamentations)": ["jeremiah-weeping-jerusalem-586bc.jpg"],
    "Where Books of the Bible Were Written||Antioch of Syria (Galatians & Gospel of Matthew)": ["early-church-antioch-church.jpg"],
    "Where Books of the Bible Were Written||Corinth (1 & 2 Thessalonians, Romans)": ["early-church-corinth.jpg"],
    "Where Books of the Bible Were Written||Ephesus (1 Corinthians, Gospel & Letters of John)": ["early-church-john-writing.jpg"],
    "Where Books of the Bible Were Written||Caesarea Maritima (Luke's Research)": ["early-church-luke-writing.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Judea": ["ancient-jerusalem-second-temple-model.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Syria": ["intertest-antioch-tyche.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Cilicia (Tarsus)": ["early-church-tarsus-roman-road.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Cyprus": ["early-church-paphos.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Galatia": ["early-church-galatia.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Asia (Seven Churches)": ["early-church-seven-churches.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Macedonia": ["intertest-pella-lion-hunt.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Achaia (Greece)": ["early-church-corinth.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Crete": ["early-church-crete-gortyn.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Italia (Rome)": ["intertest-roman-forum.jpg"],
    "Territories: Roman Provinces in Acts & Revelation||Roman Province of Egypt (Alexandria)": ["intertest-alexandria-pharos.jpg"],
    "World Kingdoms: AD 30 – AD 100||Ainu": ["intertest-ainu-ceremony.jpg"],
    "World Kingdoms: AD 30 – AD 100||Alans": ["early-church-alans.jpg"],
    "World Kingdoms: AD 30 – AD 100||Arakan": ["intertest-arakan-coins.jpg"],
    "World Kingdoms: AD 30 – AD 100||Armenia": ["life-jesus-armenia.jpg"],
    "World Kingdoms: AD 30 – AD 100||Blemmyes": ["intertest-beja-shield.jpg"],
    "World Kingdoms: AD 30 – AD 100||Boihaenum": ["life-jesus-boihaenum.jpg"],
    "World Kingdoms: AD 30 – AD 100||Bosporan Kingdom": ["intertest-bosporan-panticapaeum.jpg"],
    "World Kingdoms: AD 30 – AD 100||Copena": ["life-jesus-copena.jpg"],
    "World Kingdoms: AD 30 – AD 100||Couture Complex": ["life-jesus-couture-complex.jpg"],
    "World Kingdoms: AD 30 – AD 100||Curonians": ["intertest-curonian-apuole.jpg"],
    "World Kingdoms: AD 30 – AD 100||Dacia": ["life-jesus-dacia.jpg"],
    "World Kingdoms: AD 30 – AD 100||Dumnonii": ["life-jesus-dumnonii.jpg"],
    "World Kingdoms: AD 30 – AD 100||Fourche Maline Culture": ["life-jesus-fourche-maline.jpg"],
    "World Kingdoms: AD 30 – AD 100||Gaya": ["early-church-gaya.jpg"],
    "World Kingdoms: AD 30 – AD 100||Glades Culture": ["intertest-glades-southern-florida-mask.jpg"],
    "World Kingdoms: AD 30 – AD 100||Goodall Focus": ["life-jesus-goodall-focus.jpg"],
    "World Kingdoms: AD 30 – AD 100||Guanches": ["intertest-guanches.jpg"],
    "World Kingdoms: AD 30 – AD 100||Hadramaut": ["intertest-hadramaut-shabwa.jpg"],
    "World Kingdoms: AD 30 – AD 100||Hainan": ["life-jesus-hainan.jpg"],
    "World Kingdoms: AD 30 – AD 100||Han Dynasty China": ["intertest-han-pottery-manor.jpg"],
    "World Kingdoms: AD 30 – AD 100||Himyarite Kingdom": ["life-jesus-himyar.jpg"],
    "World Kingdoms: AD 30 – AD 100||Hopewell Culture": ["life-jesus-hopewell.jpg"],
    "World Kingdoms: AD 30 – AD 100||Indian Kingdoms": ["life-jesus-indian-kingdoms.jpg"],
    "World Kingdoms: AD 30 – AD 100||Kalinga": ["life-jesus-kalinga.jpg"],
    "World Kingdoms: AD 30 – AD 100||Khoisan": ["intertest-san-rock-paintings.jpg"],
    "World Kingdoms: AD 30 – AD 100||Kingdom of Aksum": ["life-jesus-aksum.jpg"],
    "World Kingdoms: AD 30 – AD 100||Kingdom of Kush (Meroe)": ["intertest-kush-meroe.jpg"],
    "World Kingdoms: AD 30 – AD 100||Koguryo": ["life-jesus-koguryo.jpg"],
    "World Kingdoms: AD 30 – AD 100||Kushan Empire": ["early-church-kushan.jpg"],
    "World Kingdoms: AD 30 – AD 100||Laurel complex": ["life-jesus-laurel-complex.jpg"],
    "World Kingdoms: AD 30 – AD 100||Marksville Culture": ["life-jesus-marksville.jpg"],
    "World Kingdoms: AD 30 – AD 100||Maya Civilization": ["intertest-maya-el-mirador.jpg"],
    "World Kingdoms: AD 30 – AD 100||Mill Creek Culture": ["life-jesus-mill-creek.jpg"],
    "World Kingdoms: AD 30 – AD 100||Miller": ["life-jesus-miller.jpg"],
    "World Kingdoms: AD 30 – AD 100||Milograd culture": ["intertest-milograd-vessel.jpg"],
    "World Kingdoms: AD 30 – AD 100||Moche Civilization": ["life-jesus-moche.jpg"],
    "World Kingdoms: AD 30 – AD 100||Monte Albán": ["intertest-monte-alban.jpg"],
    "World Kingdoms: AD 30 – AD 100||Nabataean Kingdom": ["intertest-nabataean-petra.jpg"],
    "World Kingdoms: AD 30 – AD 100||Nazca Culture": ["life-jesus-nazca.jpg"],
    "World Kingdoms: AD 30 – AD 100||Paekche": ["early-church-baekje.jpg"],
    "World Kingdoms: AD 30 – AD 100||Paleo-Inuit": ["life-jesus-paleo-inuit.jpg"],
    "World Kingdoms: AD 30 – AD 100||Pampas cultures": ["intertest-pampas-querandi.jpg"],
    "World Kingdoms: AD 30 – AD 100||Parthian Empire": ["intertest-parthian-cataphract.jpg"],
    "World Kingdoms: AD 30 – AD 100||Point Peninsula": ["life-jesus-point-peninsula.jpg"],
    "World Kingdoms: AD 30 – AD 100||Pomeranian culture": ["intertest-pomeranian-face-urn.jpg"],
    "World Kingdoms: AD 30 – AD 100||Porter": ["life-jesus-porter.jpg"],
    "World Kingdoms: AD 30 – AD 100||Roman Empire": ["intertest-roman-forum.jpg"],
    "World Kingdoms: AD 30 – AD 100||Saami": ["intertest-saami-lavvu.jpg"],
    "World Kingdoms: AD 30 – AD 100||Saka Kingdom": ["life-jesus-saka.jpg"],
    "World Kingdoms: AD 30 – AD 100||Satavahana Empire": ["life-jesus-satavahana.jpg"],
    "World Kingdoms: AD 30 – AD 100||Saugeen Complex": ["life-jesus-saugeen.jpg"],
    "World Kingdoms: AD 30 – AD 100||Scythians": ["intertest-scythian-pectoral.jpg"],
    "World Kingdoms: AD 30 – AD 100||Silla": ["life-jesus-silla.jpg"],
    "World Kingdoms: AD 30 – AD 100||Simhala": ["intertest-simhala-anuradhapura.jpg"],
    "World Kingdoms: AD 30 – AD 100||Southern Xiongnu": ["early-church-southern-xiongnu.jpg"],
    "World Kingdoms: AD 30 – AD 100||Suren Kingdom": ["life-jesus-suren.jpg"],
    "World Kingdoms: AD 30 – AD 100||Swift Creek Culture": ["life-jesus-swift-creek.jpg"],
    "World Kingdoms: AD 30 – AD 100||Teotihuacan": ["intertest-teotihuacan-moon.jpg"],
    "World Kingdoms: AD 30 – AD 100||Yayoi": ["early-church-yayoi.jpg"],
    "World Kingdoms: AD 30 – AD 100||Yueban": ["early-church-yueban.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||1. Jerusalem (Pentecost & Early Church)": ["pentecost-upper-room.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||2. Samaria (Confirming Philip's Mission)": ["early-church-philip-samaria.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||3. Lydda (Aeneas Healed)": ["early-church-aeneas-lydda.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||4. Joppa (Tabitha Raised & Sheet Vision)": ["early-church-peter-vision-joppa.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||5. Caesarea Maritima (Cornelius's Household)": ["peter-cornelius-caesarea-maritima.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||6. Jerusalem (Prison Escape & Council)": ["early-church-peter-prison.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||7. Antioch of Syria": ["early-church-antioch-church.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||8. Pontus & Galatia (1 Peter Audience)": ["early-church-pontus.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||9. Bithynia & Asia (1 Peter Audience)": ["early-church-bithynia.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||10. Corinth (Cephas Party Mentioned)": ["early-church-corinth.jpg"],
    "Peter's Ministry Journeys (c. AD 30–64)||11. Rome ('Babylon' — 1 & 2 Peter, Martyrdom)": ["early-church-peter-martyrdom.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Roman Republic to Peak Imperial Rome": ["nebuchadnezzar-statue-dream.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Rome (Capital of the Iron Monarchy)": ["empire-augustus-prima-porta-rome.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Pydna (Rome Defeats Greece)": ["early-church-pydna.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Jerusalem (Under Roman Rule)": ["intertest-pompey-jerusalem.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Constantinople (Eastern Capital)": ["early-church-constantinople.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||10 Kingdoms of Western Rome & 3 Plucked-Up Arian Kingdoms": ["early-church-western-rome-fall.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Ravenna — Heruli Plucked Up (#1)": ["early-church-ravenna.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Carthage — Vandals Plucked Up (#2)": ["early-church-vandals-carthage.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Rome — Ostrogoths Driven Out (#3)": ["early-church-ostrogoths-rome.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Medieval Christendom after the Western Roman Empire": ["early-church-medieval-christendom.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Rome — Medieval Church Center": ["early-church-gregory-rome.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Aachen — Court of Charlemagne": ["early-church-aachen.jpg"],
    "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)||Constantinople — East–West Church Split": ["early-church-hagia-sophia.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio X Fretensis": ["early-church-legio-x-fretensis.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio XII Fulminata": ["early-church-legio-xii-fulminata.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio III Gallica": ["early-church-legio-iii-gallica.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio VI Ferrata": ["early-church-legio-vi-ferrata.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio XV Apollinaris": ["early-church-legio-xv-apollinaris.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio V Macedonica": ["early-church-legio-v-macedonica.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio III Cyrenaica": ["early-church-legio-iii-cyrenaica.jpg"],
    "Roman Legions & Imperial Garrisons (AD 6–70)||Legio XXII Deiotariana": ["early-church-legio-xxii-deiotariana.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Antioch of Syria — First Called “Christians”": ["early-church-antioch-church.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Caligula's Statue Crisis in Judea": ["early-church-caligula.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Claudius Expels the Jews from Rome — Aquila & Priscilla": ["early-church-claudius.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Gallio Inscription at Delphi — Anchoring Paul's Chronology": ["early-church-gallio-delphi.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Erastus Inscription at Corinth": ["early-church-erastus-corinth.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Ephesus — Temple of Artemis & the Silversmith Riot": ["early-church-temple-artemis.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Caesarea — Paul Before Governors Felix, Festus & Agrippa II": ["early-church-paul-agrippa.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Puteoli — Paul Lands in Italy & Meets the Brethren": ["early-church-puteoli.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Great Fire of Rome & Nero's Persecution of Christians": ["early-church-great-fire-rome.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Mamertine Prison & the Martyrdom of Paul and Peter in Rome": ["early-church-mamertine-prison.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Death of Nero & the Year of the Four Emperors": ["early-church-nero-death.jpg"],
    "Rome, Paul & Nero's Persecution (AD 33–68)||Roman Empire around the Mediterranean (AD 33–68)": ["intertest-roman-forum.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Rome — Great Fire, Nero's Persecution & 666/616 Gematria": ["early-church-great-fire-rome.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Jerusalem — Second Temple Standing vs. AD 70 Destruction": ["temple-burning-ad70.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Pella (Decapolis) — Christian Flight Before the Roman Siege": ["cestius-gallus-retreat-pella.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Masada — Final Zealot Holdout & End of the First Jewish War": ["masada-roman-ramp.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Rome (Arch of Titus & Colosseum) — Spoils of Jerusalem & Flavian Triumph": ["early-church-arch-titus.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Ephesus (Temple of the Sebastoi / Domitian) — Flavian Imperial Cult & Late-Date Context": ["early-church-sebastoi-ephesus.jpg"],
    "Revelation & First-Century Context (AD 65–96)||Roman Province of Asia & Seven Churches Mail Circuit (c. AD 65–96)": ["early-church-seven-churches.jpg"],
    "Revelation & First-Century Context (AD 65–96)||First-Century Roman Mediterranean / Imperial Cult Sphere (AD 64–96)": ["early-church-imperial-cult.jpg"],
  });
  var AUTO_PANELS = [["#br5-panel-bp-daniel-70-weeks .br5-body", ["daniel-70-weeks-jerusalem-decree.jpg"]], ["#br5-panel-bp-nebuchadnezzar-kingdoms .br5-body", ["four-beasts-daniel-7-vision.jpg"]], ["#br5-panel-bp-age-babylon-persia .br5-body", ["four-beasts-daniel-7-vision.jpg"]], ["#br5-panel-bp-levitical-cities .br5-body", ["cities-of-refuge-levitical-gates.jpg"]], ["#br3-panel-btl-weights-feasts .btl-body", ["hebrew-feasts-menorah-shofar.jpg", "ancient-biblical-coins-weights-shekel.jpg"]], ["#btl-panel-btl-parallel-timeline .btl-body", ["bible-timeline-eras-panorama.jpg"]], ["#btl-panel-btl-genealogy .btl-body", ["adam-to-jesus-generations-scroll.jpg"]], ["#btl-panel-btl-kings-prophets .btl-body", ["bible-timeline-eras-panorama.jpg"]], ["#btl-popup .btl-body", ["bible-timeline-eras-panorama.jpg"]], ["#bmt-panel .bmt-body", ["twelve-tribes-camp-banners-wilderness.jpg", "scythian-cimmerian-steppe-riders.jpg"]], ["#bcf-longevity-panel", ["adam-to-jesus-generations-scroll.jpg"]], ["#btl-panel-btl-tabernacle-priesthood .btl-body", ["wilderness-tabernacle-camp-sinai.jpg"]], ["#btl-panel-btl-revelation-ot-roots .btl-body", ["john-writing-revelation-patmos.jpg"]]];

  function normText(t) {
    return String(t || "").replace(/\s+/g, " ").trim();
  }

  function autoHtml(files, tag) {
    var items = files.map(sceneItem).filter(Boolean);
    if (!items.length) return "";
    var html = items.length === 1 ? picHtml(items[0]) : galleryHtml(items);
    return html.replace(/^<(figure|div) /, "<$1 data-bsp-auto=\"" + esc(tag) + "\" ");
  }

  function hasSrc(container, file) {
    var imgs = container.querySelectorAll("img.bsp-img");
    for (var i = 0; i < imgs.length; i += 1) {
      var src = imgs[i].getAttribute("src") || "";
      if (src.slice(-(file.length + 1)) === "/" + file || src === file) return true;
    }
    return false;
  }

  function selectedTitle(body) {
    var b = null;
    for (var i = 0; i < body.childNodes.length; i += 1) {
      var n = body.childNodes[i];
      if (n.nodeType === 1 && n.nodeName === "B") { b = n; break; }
      if (n.nodeType === 1 && (n.classList.contains("bsp-card") || n.classList.contains("bsp-gallery"))) continue;
      if (n.nodeType === 3 && !normText(n.nodeValue)) continue;
      break;
    }
    if (!b) return null;
    var name = "";
    var x = b.nextSibling;
    while (x && x.nodeName !== "BR") {
      if (x.nodeType === 3) name += x.nodeValue;
      else if (x.nodeType === 1 && !(x.classList.contains("bsp-card") || x.classList.contains("bsp-gallery"))) name += x.textContent;
      x = x.nextSibling;
    }
    return { layer: normText(b.textContent), name: normText(name) };
  }

  function injectSelected() {
    var body = document.getElementById("selected-body");
    var box = document.getElementById("selected");
    if (!body || !box || box.hidden) return;
    var t = selectedTitle(body);
    if (!t) return;
    var files = AUTO_SELECTED[t.layer + "||" + t.name] || AUTO_SELECTED[t.layer + "||*"];
    if (!files) return;
    var missing = files.filter(function (f) { return !hasSrc(body, f); });
    if (!missing.length) return;
    var tag = t.layer + "||" + t.name;
    if (body.querySelector('[data-bsp-auto="' + tag.replace(/"/g, "") + '"]')) return;
    var holder = document.createElement("div");
    holder.innerHTML = autoHtml(missing, tag);
    var br = null;
    for (var i = 0; i < body.childNodes.length; i += 1) {
      if (body.childNodes[i].nodeName === "BR") { br = body.childNodes[i]; break; }
    }
    var ref = br ? br.nextSibling : body.firstChild;
    while (holder.firstChild) body.insertBefore(holder.firstChild, ref);
  }

  function injectFallTimeline() {
    var title = document.querySelector(".fjt-stage-title");
    var ro = document.getElementById("fjt-readout");
    if (!title || !ro) return;
    var txt = normText(title.textContent);
    if (txt.indexOf("Herod's Temple") !== 0 && txt.indexOf("Temple Burned") < 0) return;
    if (hasSrc(ro, "fall-of-jerusalem-ad70-temple.jpg")) return;
    var holder = document.createElement("div");
    holder.innerHTML = autoHtml(["fall-of-jerusalem-ad70-temple.jpg"], "fj-temple");
    var card = ro.querySelector(".fj-card") || ro;
    card.insertBefore(holder.firstChild, card.firstChild);
  }

  function injectPanels() {
    AUTO_PANELS.forEach(function (pair) {
      var host = document.querySelector(pair[0]);
      if (!host) return;
      var panel = host.closest("[hidden]");
      if (panel) return;
      var missing = pair[1].filter(function (f) { return !hasSrc(host, f); });
      if (!missing.length) return;
      var holder = document.createElement("div");
      holder.innerHTML = autoHtml(missing, pair[0]);
      var ref;
      if (host.id === "bcf-longevity-panel") {
        var tb = host.querySelector(".bcfl-toolbar");
        ref = tb ? tb.nextSibling : host.firstChild;
      } else if (host.closest("#br5-panel-bp-nebuchadnezzar-kingdoms")) {
        // Keep the chapter filters and view switcher at the top.
        ref = null;
      } else {
        ref = host.firstChild;
      }
      var kids = [];
      while (holder.firstChild) kids.push(holder.removeChild(holder.firstChild));
      kids.forEach(function (k) { host.insertBefore(k, ref); });
    });
  }

  function injectAll() {
    try { injectSelected(); } catch (e) { /* never break popups */ }
    try { injectFallTimeline(); } catch (e) { /* never break popups */ }
    try { injectPanels(); } catch (e) { /* never break popups */ }
  }

  // GS-328: read-only catalog for the Bible Image Gallery. Returns fresh frozen copies.
  var GALLERY_FALLBACK_KEYS = {
    "bcf:mount-ararat": ["noahs-ark-ararat.jpg"],
    "bld:solomons-temple": ["solomons-temple-dedication-jerusalem.jpg"],
    "era:be-ruth-samuel|Bethlehem": ["nativity-bethlehem-shepherds.jpg", "wise-men-magi-star-bethlehem.jpg"],
    "era:be-highways-geo|Jordan River": ["jesus-baptism-jordan.jpg"]
  };
  var LEGACY_PICTURE_KEYS = {
  "era:be-flood-babel|Plain of Shinar & Tower of Babel": [
    "babel-tower-scattering.jpg"
  ],
  "era:cp-exodus-route-traditional-sites|Red Sea Crossing": [
    "red-sea-crossing.jpg"
  ],
  "era:cp-exodus-route-traditional-sites|Mount Sinai (Jabal Musa)": [
    "mount-sinai-ten-commandments.jpg"
  ],
  "era:be-joshua|Jericho": [
    "jericho-walls-falling.jpg"
  ],
  "era:be-exile|Babylon": [
    "daniel-lions-den-babylon.jpg"
  ],
  "era:be-apostles|Jerusalem (Pentecost)": [
    "pentecost-upper-room.jpg"
  ],
  "era:be-paul|Athens": [
    "paul-mars-hill-athens.jpg"
  ],
  "bcf:mount-ararat": [
    "noahs-ark-ararat.jpg"
  ],
  "bcf:peleg-babel": [
    "babel-tower-scattering.jpg"
  ]
};
  function getCatalog() {
    return Object.freeze(Object.keys(SCENE_CATALOG).map(function (file) {
      var c = SCENE_CATALOG[file];
      return Object.freeze({ file: file, src: BASE + file, title: c[0], ref: c[1], caption: c[2] });
    }));
  }
  function copyMap(src) {
    var out = {};
    Object.keys(src).forEach(function (k) { out[k] = src[k].slice(); });
    return out;
  }
  Object.defineProperty(root, "BIBLE_PICTURES", {
    value: Object.freeze({
      getCatalog: getCatalog,
      getSceneKeys: function () {
        var out = copyMap(SCENE_KEYS);
        Object.keys(LEGACY_PICTURE_KEYS).forEach(function (k) {
          out[k] = (out[k] || []).concat(LEGACY_PICTURE_KEYS[k]);
        });
        Object.keys(GALLERY_FALLBACK_KEYS).forEach(function (k) {
          out[k] = (out[k] || []).concat(GALLERY_FALLBACK_KEYS[k]);
        });
        return out;
      },
      getAutoSelected: function () { return copyMap(AUTO_SELECTED); }
    }),
    writable: false, configurable: false, enumerable: true
  });

  root.GsaBibleScenePicHtml = picHtml;
  root.GsaBibleScenesHtml = scenesHtml;
  root.GsaBibleSceneGalleryHtml = galleryHtml;
  root.GsaBibleScenePicClose = closeLightbox;
})(typeof window !== "undefined" ? window : this);
