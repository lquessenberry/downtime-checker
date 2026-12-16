<?php
// Starter discussions for the No Globe message board (board.php seeds these once, tagged STARTER).
// Genuine arguments for and against a flat earth, stated fairly, under made-up names. Not quotes of real people.
// Each: author, title, body, lat, lon, layer (Flat Earth layer key or null), side, comments [author, side, text].
return array(
    array (
      'author' => 'Dana Whitfield',
      'title' => 'Ships vanish hull first over the horizon',
      'body' => 'Watch a ship leave port with good binoculars. The hull goes first, then the deck, and the mast tip last. If the sea were flat, the whole ship would just shrink evenly until it was too small to see.',
      'lat' => 51.12,
      'lon' => 1.32,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Owen Pratt',
          1 => 'flat',
          2 => 'On a calm day a good zoom lens brings a \'vanished\' hull right back. That is perspective and haze, not a curve.',
        ),
        1 => 
        array (
          0 => 'Mei Tanaka',
          1 => 'globe',
          2 => 'Zoom only helps while the ship is still above the geometric horizon. Past that, no lens brings the hull back, and the cutoff grows with distance just as the curve predicts.',
        ),
      ),
    ),
    array (
      'author' => 'Wes Calloway',
      'title' => 'Zoom lenses bring \'sunken\' ships back',
      'body' => 'People say ships drop behind the curve, but you can film a boat that looks half gone and zoom in to see the whole hull again. That points to perspective and the limits of our eyes, not a ball.',
      'lat' => 40.46,
      'lon' => -74,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Alicia Grant',
          1 => 'globe',
          2 => 'That works when the hull is only lost in waves or haze. Measured cases show a part that stays hidden however far you zoom, and that hidden part grows with distance.',
        ),
        1 => 
        array (
          0 => 'Carla Mendes',
          1 => 'flat',
          2 => 'Refraction and waves vary so much day to day that one clip either way does not settle it. We need repeatable tests.',
        ),
      ),
    ),
    array (
      'author' => 'Priya Raman',
      'title' => 'Seasons on the disc: the Sun\'s circle moves',
      'body' => 'On the flat model, the Sun circles closer to the North Pole in June (the Tropic of Cancer) and nearer the rim in December (the Tropic of Capricorn). That changes how long days are and how warm it gets.',
      'lat' => 23.44,
      'lon' => -102,
      'layer' => 'seasons',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Samir Haddad',
          1 => 'globe',
          2 => 'That explains why northern summer is long, but the rim would get a short weak day in December. Southern summers are long and bright, with 24-hour daylight in Antarctica.',
        ),
        1 => 
        array (
          0 => 'Fatima Noor',
          1 => 'flat',
          2 => 'The SEASONS layer lets you see the light ring move with the date, so people can judge for themselves.',
        ),
      ),
    ),
    array (
      'author' => 'Ian Mercer',
      'title' => 'Water always finds its level',
      'body' => 'Still water lies flat. Every lake, canal and pond we can stand next to is level. A spinning ball covered in curved water goes against everything we see water do.',
      'lat' => 46.85,
      'lon' => 17.7,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Rosa Jimenez',
          1 => 'globe',
          2 => '\'Level\' means at right angles to gravity. On a large body of water that surface follows the curve, about 8 inches over the first mile. You can\'t see that by eye at a pond.',
        ),
        1 => 
        array (
          0 => 'Maggie Doyle',
          1 => 'flat',
          2 => 'Surveyors on long canals and railways work as if the ground is flat and their projects work.',
        ),
        2 => 
        array (
          0 => 'Ruth Okafor',
          1 => 'globe',
          2 => 'Over a few miles the curve is tiny, so flat-plane math is close enough. Long bridges and tunnels do correct for it.',
        ),
      ),
    ),
    array (
      'author' => 'Luis Navarro',
      'title' => 'Earth\'s shadow on the Moon is always round',
      'body' => 'In every lunar eclipse the edge of the shadow on the Moon is a curved arc, from any angle and at any time of night. Only a sphere throws a round shadow from every direction. Aristotle used this argument 2,300 years ago.',
      'lat' => 37.98,
      'lon' => 23.73,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Lauren Pike',
          1 => 'flat',
          2 => 'A disc can also cast a round shadow if it faces the light. The trouble is that we\'ve never been shown what is actually casting the shadow.',
        ),
        1 => 
        array (
          0 => 'Rick Alvarado',
          1 => 'globe',
          2 => 'A disc only casts a round shadow face-on. Eclipses happen with the Moon high or low in the sky, so we would see an edge-on ellipse sometimes, and we never do.',
        ),
      ),
    ),
    array (
      'author' => 'Amara Bello',
      'title' => 'Equinox: 12 hours everywhere',
      'body' => 'At the March and September equinoxes, day and night are about 12 hours long everywhere on Earth, north and south. A tilted sphere gives this. On the disc, the southern rim covers a much longer circle than the north does.',
      'lat' => -23.44,
      'lon' => -60,
      'layer' => 'seasons',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Ingrid Olsen',
          1 => 'flat',
          2 => 'The light ring on the disc is drawn so the equinox splits it evenly. You can see it on the SEASONS layer.',
        ),
        1 => 
        array (
          0 => 'Elena Vasquez',
          1 => 'globe',
          2 => 'Turn the clock to the equinox and look at the lit area along the rim compared with the north. The rim is lit for a much shorter part of its circle.',
        ),
      ),
    ),
    array (
      'author' => 'Derek Coyle',
      'title' => 'Selenelion: Sun and Moon both up during an eclipse',
      'body' => 'Sometimes the eclipsed Moon is seen rising while the Sun has not yet set. If Earth\'s shadow is causing it, how can Sun, Earth and Moon be in a straight line when we see both at once?',
      'lat' => 39.74,
      'lon' => -104.99,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Nora Fitzgerald',
          1 => 'globe',
          2 => 'Atmospheric refraction lifts both bodies about half a degree near the horizon, so you can see them both for a few minutes even though they are geometrically below it.',
        ),
        1 => 
        array (
          0 => 'Ben Kowalski',
          1 => 'flat',
          2 => 'That\'s a lot of weight to put on refraction. The same refraction gets brought in to explain the Bedford Level too.',
        ),
      ),
    ),
    array (
      'author' => 'Yuki Sato',
      'title' => 'Time zones: the Sun sets at different times',
      'body' => 'When it is noon in London it is midnight in New Zealand. Phone calls and live broadcasts confirm it every day. A ball lit on one side gives exactly this pattern, day on one half and night on the other.',
      'lat' => 51.48,
      'lon' => 0,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Marcus Ellery',
          1 => 'flat',
          2 => 'On the flat model the Sun is a local spotlight circling above the disc, and that also gives day in one place and night in another.',
        ),
        1 => 
        array (
          0 => 'Grace Lindqvist',
          1 => 'globe',
          2 => 'A spotlight 3,000 miles up would still be visible from the night side, low in the sky. It would not drop below the horizon and set edge first.',
        ),
      ),
    ),
    array (
      'author' => 'Caleb Rhodes',
      'title' => 'Two shadows, a near Sun',
      'body' => 'Eratosthenes assumed a far-off Sun. With a Sun a few thousand miles up, the same two shadow angles at Syene and Alexandria also fit a flat Earth. Two measurements can\'t tell the models apart.',
      'lat' => 24.09,
      'lon' => 32.9,
      'layer' => 'fe-eratosthenes',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Joy Adeyemi',
          1 => 'globe',
          2 => 'True for two cities. The ERATOSTHENES SHADOWS layer lets you add a second city. Pick one far to the south and the near-Sun height comes out different every time.',
        ),
        1 => 
        array (
          0 => 'Neil Patterson',
          1 => 'flat',
          2 => 'That needs careful measurements taken at the same moment. Worth doing as a group test.',
        ),
      ),
    ),
    array (
      'author' => 'Eli Strand',
      'title' => 'Perspective explains sunsets',
      'body' => 'Things look lower as they move away. Streetlights along a long road seem to sink toward the horizon. The Sun moving away from us across the disc should sink the same way and finally vanish into the vanishing point.',
      'lat' => 25.79,
      'lon' => -80.13,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Tom Kessler',
          1 => 'globe',
          2 => 'Streetlights shrink as they sink. The Sun stays the same size all the way down to the horizon, which perspective does not explain.',
        ),
        1 => 
        array (
          0 => 'Becky Turner',
          1 => 'flat',
          2 => 'Atmospheric magnification near the horizon could make up for the shrinking.',
        ),
        2 => 
        array (
          0 => 'Gavin Shaw',
          1 => 'globe',
          2 => 'Filters show the Sun\'s disc at the same angular size at noon and at sunset, about half a degree.',
        ),
      ),
    ),
    array (
      'author' => 'Tessa Moreau',
      'title' => 'The south sky spins around a different pole',
      'body' => 'From Chile, South Africa and Australia, the stars circle a point in the southern sky, the opposite way to the northern stars around Polaris. People on different continents see the same southern stars at the same time.',
      'lat' => -32.38,
      'lon' => 20.81,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Kurt Eckert',
          1 => 'flat',
          2 => 'Stars could be small lights in a dome turning above the disc. That gives one centre of rotation, but how a dome gives two is still being worked out.',
        ),
        1 => 
        array (
          0 => 'Victor Hale',
          1 => 'globe',
          2 => 'One dome turning around one pole can\'t make a second centre that people in Chile and Australia both see due south.',
        ),
      ),
    ),
    array (
      'author' => 'Jake Morrow',
      'title' => 'Three-city shadow test',
      'body' => 'Measure noon shadows on the same day in three cities on roughly the same meridian, for example Oslo, Alexandria and Cape Town. A far Sun and a sphere fit all three. No single near-Sun height does.',
      'lat' => 59.91,
      'lon' => 10.75,
      'layer' => 'fe-eratosthenes',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Hannah Brooks',
          1 => 'flat',
          2 => 'Local noon is hard to time across cities, and errors add up.',
        ),
        1 => 
        array (
          0 => 'Andre Dubois',
          1 => 'globe',
          2 => 'Shadow length barely changes near noon, so a few minutes off doesn\'t matter. Schools all over the world run this project every equinox.',
        ),
      ),
    ),
    array (
      'author' => 'Sophie Hart',
      'title' => 'The horizon always rises to eye level',
      'body' => 'From a mountain or a plane window, the horizon seems to stay level with your eyes. On a ball it should drop away the higher you climb, and people say they never see it do that.',
      'lat' => 36.58,
      'lon' => -118.29,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Phil Donovan',
          1 => 'globe',
          2 => 'It does drop, but only slightly. From 35,000 feet the dip is about 3 degrees. A theodolite or a phone level app measures it easily.',
        ),
        1 => 
        array (
          0 => 'Dana Whitfield',
          1 => 'flat',
          2 => '3 degrees is small enough to come from lens distortion or a tilted window.',
        ),
        2 => 
        array (
          0 => 'Owen Pratt',
          1 => 'globe',
          2 => 'That\'s why surveyors use levelled instruments outdoors and not photos taken through windows.',
        ),
      ),
    ),
    array (
      'author' => 'Mei Tanaka',
      'title' => 'Measured horizon dip from Mauna Kea',
      'body' => 'Astronomers and surveyors use levelled instruments on high peaks to measure how far the horizon sits below true level. From about 13,800 feet it is roughly 2 degrees, close to what a 3,959-mile radius predicts.',
      'lat' => 19.82,
      'lon' => -155.47,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Wes Calloway',
          1 => 'flat',
          2 => 'Haze and refraction could move the horizon you see by that much.',
        ),
        1 => 
        array (
          0 => 'Alicia Grant',
          1 => 'globe',
          2 => 'Refraction changes the dip a little, and the corrections are known. But it is never zero, and it grows with height just as the geometry says.',
        ),
      ),
    ),
    array (
      'author' => 'Carla Mendes',
      'title' => 'Rowbotham\'s Bedford Level, 1838',
      'body' => 'Samuel Rowbotham watched a boat with a flag travel 6 miles down the straight Old Bedford River and reported he could see it the whole way. On a globe, he said, it should have dropped about 24 feet.',
      'lat' => 52.5,
      'lon' => 0.2,
      'layer' => 'fe-bedford',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Priya Raman',
          1 => 'globe',
          2 => 'His eye was about 8 inches above the water, where refraction is strongest and least predictable. Wallace\'s 1870 rerun used high, even sight lines and found the expected bulge.',
        ),
        1 => 
        array (
          0 => 'Samir Haddad',
          1 => 'flat',
          2 => 'Wallace\'s result was disputed at the time, and the bet ended up in court.',
        ),
      ),
    ),
    array (
      'author' => 'Fatima Noor',
      'title' => 'Many Earth photos are composites',
      'body' => 'NASA has said openly that some well-known \'Blue Marble\' images were stitched together from many passes. If we need edited pictures to see the ball, why should we trust them?',
      'lat' => 29.56,
      'lon' => -95.09,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Ian Mercer',
          1 => 'globe',
          2 => 'Composites are made because a low satellite can\'t fit the whole Earth in one frame. Full-disc photos taken from far out, like DSCOVR or the Apollo crews, are single exposures.',
        ),
        1 => 
        array (
          0 => 'Rosa Jimenez',
          1 => 'flat',
          2 => 'Then the best images are the hardest for the public to check for themselves.',
        ),
        2 => 
        array (
          0 => 'Maggie Doyle',
          1 => 'globe',
          2 => 'Amateur weather-satellite receivers can pull down full-disc images from geostationary satellites with a dish and a laptop.',
        ),
      ),
    ),
    array (
      'author' => 'Ruth Okafor',
      'title' => 'Amateur balloons film the curve',
      'body' => 'Hobbyists send weather balloons over 100,000 feet with ordinary cameras. With rectilinear (non-fisheye) lenses the horizon curves when it sits in the centre of the frame, and the sky turns black.',
      'lat' => 35.08,
      'lon' => -106.65,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Luis Navarro',
          1 => 'flat',
          2 => 'Most of that footage uses GoPro-style fisheye lenses, which bend every straight line.',
        ),
        1 => 
        array (
          0 => 'Lauren Pike',
          1 => 'globe',
          2 => 'That\'s true for many clips, so fair tests keep the horizon in the centre of the frame, where fisheye bending is smallest. Some flights carry plain lenses too.',
        ),
      ),
    ),
    array (
      'author' => 'Rick Alvarado',
      'title' => 'Wallace 1870: the middle marker sat higher',
      'body' => 'Alfred Russel Wallace set three markers at the same height over the 6 miles. Through a telescope the middle one sat higher than the two ends, as a curved water surface predicts. The BEDFORD LEVEL layer shows both setups.',
      'lat' => 52.47,
      'lon' => 0.18,
      'layer' => 'fe-bedford',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Amara Bello',
          1 => 'flat',
          2 => 'The dispute went on for years. Hampden would not accept the result.',
        ),
        1 => 
        array (
          0 => 'Ingrid Olsen',
          1 => 'globe',
          2 => 'Repeats in modern times with lasers and high sight lines show the same bulge. The experiment can still be done today.',
        ),
      ),
    ),
    array (
      'author' => 'Elena Vasquez',
      'title' => 'Fisheye lenses fake curvature',
      'body' => 'A wide lens bends straight lines that sit off-centre in the frame. Tilt the camera and the horizon bends one way, then the other. Many \'curvature\' videos are just this effect.',
      'lat' => 40.01,
      'lon' => -105.27,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Derek Coyle',
          1 => 'globe',
          2 => 'That\'s a fair caution. The test is to put the horizon through the centre of the frame, where a fisheye barely bends anything, and see whether a curve is still there.',
        ),
        1 => 
        array (
          0 => 'Nora Fitzgerald',
          1 => 'flat',
          2 => 'Agreed. That\'s the standard we should hold every video to, from either side.',
        ),
      ),
    ),
    array (
      'author' => 'Ben Kowalski',
      'title' => 'We would feel a 1,000 mph spin',
      'body' => 'The equator would be moving about 1,000 mph, the orbit about 67,000 mph. Yet the air is calm and a hot-air balloon can hover. It feels like we are standing still because we are.',
      'lat' => 38.5,
      'lon' => -98,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Yuki Sato',
          1 => 'globe',
          2 => 'You only feel changes in speed, not steady motion. You can pour a drink on a plane at 500 mph. The spin is steady and turns only once a day.',
        ),
        1 => 
        array (
          0 => 'Marcus Ellery',
          1 => 'flat',
          2 => 'A plane cabin is sealed. The open air would have to keep up with the ground at every height.',
        ),
        2 => 
        array (
          0 => 'Grace Lindqvist',
          1 => 'globe',
          2 => 'The atmosphere turns with Earth because friction carried it along long ago. The small differences show up as the Coriolis effect in winds and storms.',
        ),
      ),
    ),
    array (
      'author' => 'Caleb Rhodes',
      'title' => 'Polaris and a nearby North Pole',
      'body' => 'Polaris sits nearly still above the North Pole, and its height in the sky roughly matches your latitude. A star directly over the centre of the disc fits this too.',
      'lat' => 64,
      'lon' => -21.9,
      'layer' => 'fe-polaris',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Joy Adeyemi',
          1 => 'globe',
          2 => 'On a disc you could see Polaris from everywhere, just low near the rim. It actually drops below the horizon just south of the equator.',
        ),
        1 => 
        array (
          0 => 'Neil Patterson',
          1 => 'flat',
          2 => 'Haze near the horizon could hide it from far away.',
        ),
        2 => 
        array (
          0 => 'Eli Strand',
          1 => 'globe',
          2 => 'The POLARIS ALTITUDE layer plots the height for any latitude you tap. On a flat plane it never reaches zero, but sailors lose it at the equator.',
        ),
      ),
    ),
    array (
      'author' => 'Tom Kessler',
      'title' => 'Hurricanes spin opposite ways in each hemisphere',
      'body' => 'Large storms turn counter-clockwise north of the equator and clockwise south of it, and none form right on the equator. That\'s what a rotating sphere predicts through the Coriolis effect.',
      'lat' => 25,
      'lon' => -90,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Becky Turner',
          1 => 'flat',
          2 => 'Weather is very complex. Saying the spin direction comes from Earth rotating assumes the very thing being argued about.',
        ),
        1 => 
        array (
          0 => 'Gavin Shaw',
          1 => 'globe',
          2 => 'It\'s measured, not assumed. Long-range artillery tables and Foucault pendulums show the same latitude-dependent effect.',
        ),
      ),
    ),
    array (
      'author' => 'Tessa Moreau',
      'title' => 'Planes don\'t keep dipping their nose',
      'body' => 'If a plane flew level over a curve, it would fly off into space unless the pilot kept pushing the nose down. Pilots don\'t describe doing that.',
      'lat' => 37.69,
      'lon' => -97.34,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Kurt Eckert',
          1 => 'globe',
          2 => 'At 500 mph a plane needs to pitch down about one-eighth of a degree per minute, spread smoothly. Gravity and the autopilot\'s altitude hold do that without anyone noticing.',
        ),
        1 => 
        array (
          0 => 'Victor Hale',
          1 => 'flat',
          2 => 'So the adjustment is so small nobody can feel it. That makes it hard to test either way.',
        ),
        2 => 
        array (
          0 => 'Jake Morrow',
          1 => 'globe',
          2 => 'Inertial navigation units do measure it. They have to correct for both Earth\'s curve and its rotation, or they drift fast.',
        ),
      ),
    ),
    array (
      'author' => 'Hannah Brooks',
      'title' => 'Polaris altitude equals latitude',
      'body' => 'Navigators found latitude for centuries by measuring Polaris: its height above the horizon equals your latitude, so 0 degrees at the equator and 90 at the pole. That simple rule is what a sphere gives.',
      'lat' => 0.05,
      'lon' => -50,
      'layer' => 'fe-polaris',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Andre Dubois',
          1 => 'flat',
          2 => 'The rule might only be a close fit across the northern range where people use it.',
        ),
        1 => 
        array (
          0 => 'Sophie Hart',
          1 => 'globe',
          2 => 'It\'s exact to within a degree at every latitude ships sailed, and it works with the same math for the southern stars.',
        ),
      ),
    ),
    array (
      'author' => 'Phil Donovan',
      'title' => 'Flights over Antarctica and around it',
      'body' => 'Ships have sailed around Antarctica, and the coastline is about 11,000 miles. On the usual flat map, Antarctica is an ice wall over 60,000 miles long around the edge. Expeditions have crossed it on foot.',
      'lat' => -53.16,
      'lon' => -70.91,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Dana Whitfield',
          1 => 'flat',
          2 => 'Expeditions are controlled by treaty. Ordinary people can\'t just sail along the full \'wall\' and check it.',
        ),
        1 => 
        array (
          0 => 'Owen Pratt',
          1 => 'globe',
          2 => 'Private yachts and tourist ships go to Antarctica every summer, and round-the-world races like the Vendée Globe sail through the Southern Ocean in a few months.',
        ),
      ),
    ),
    array (
      'author' => 'Mei Tanaka',
      'title' => 'Why is Antarctica so restricted?',
      'body' => 'The Antarctic Treaty keeps military activity out and tightly controls who goes there and why. If it\'s just a frozen continent, why do so many nations agree to guard it?',
      'lat' => -77.85,
      'lon' => 166.67,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Wes Calloway',
          1 => 'globe',
          2 => 'The treaty bans mining and weapons so countries don\'t fight over it, and it protects a fragile place. Tourists still go, and many thousands visit every season.',
        ),
        1 => 
        array (
          0 => 'Alicia Grant',
          1 => 'flat',
          2 => 'Tourists only see a small set of landing spots, so that doesn\'t show us the whole thing.',
        ),
      ),
    ),
    array (
      'author' => 'Carla Mendes',
      'title' => 'Southern routes and stopovers',
      'body' => 'Many trips between southern cities go through the north, for example Johannesburg to Sydney via Dubai. People see that as a sign the south is far apart.',
      'lat' => -26.2,
      'lon' => 28.05,
      'layer' => 'fe-south-flights',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Priya Raman',
          1 => 'globe',
          2 => 'Many go via the north for prices and connections, but direct flights like Johannesburg–Perth exist and take about 11 hours, like the globe distance.',
        ),
        1 => 
        array (
          0 => 'Samir Haddad',
          1 => 'flat',
          2 => 'Direct southern flights are few compared with northern ones.',
        ),
        2 => 
        array (
          0 => 'Fatima Noor',
          1 => 'globe',
          2 => 'That fits where people live. Most of the world\'s population is in the north. The SOUTHERN FLIGHT TIMES layer lists the scheduled direct ones.',
        ),
      ),
    ),
    array (
      'author' => 'Ian Mercer',
      'title' => 'Lighthouses seen farther than the curve allows',
      'body' => 'Old pilot guides list lights seen from 30 or 40 miles away. People say the curve should hide them long before that.',
      'lat' => 35.25,
      'lon' => -75.53,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Rosa Jimenez',
          1 => 'globe',
          2 => 'Official ranges add the height of the light and the height of the observer, each with its own horizon distance. A 150-foot light seen from a 60-foot bridge comes to about 25 miles with no trouble.',
        ),
        1 => 
        array (
          0 => 'Maggie Doyle',
          1 => 'flat',
          2 => 'Some old claims are farther than that, even after adding both heights.',
        ),
        2 => 
        array (
          0 => 'Ruth Okafor',
          1 => 'globe',
          2 => 'Those often mean the glow of the beam on cloud or haze, called loom, which can be seen well beyond the light itself.',
        ),
      ),
    ),
    array (
      'author' => 'Luis Navarro',
      'title' => 'Lighthouse range tables follow the curve',
      'body' => 'Admiralty and NOAA tables give a \'geographic range\' for every light from its height and your eye height. Ships have used these numbers for more than a century, and they\'re built on a round Earth.',
      'lat' => 50.51,
      'lon' => -2.46,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Lauren Pike',
          1 => 'flat',
          2 => 'Those tables could just be empirical rules that happen to fit.',
        ),
        1 => 
        array (
          0 => 'Rick Alvarado',
          1 => 'globe',
          2 => 'They come from a formula, distance in nautical miles ≈ 1.17 × √height in feet, which is the horizon distance on a sphere. It works for any height.',
        ),
      ),
    ),
    array (
      'author' => 'Amara Bello',
      'title' => 'Santiago to Sydney nonstop',
      'body' => 'LATAM and Qantas have run Santiago–Sydney/Melbourne nonstop at about 12–14 hours. On a north-centred disc that route would be over 15,000 miles, too far for those aircraft.',
      'lat' => -33.39,
      'lon' => -70.79,
      'layer' => 'fe-south-flights',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Ingrid Olsen',
          1 => 'flat',
          2 => 'The aircraft could be faster than published, or the route curved by winds.',
        ),
        1 => 
        array (
          0 => 'Elena Vasquez',
          1 => 'globe',
          2 => 'The fuel used, the aircraft type and the tracking data are all public. The numbers fit about 7,000 miles.',
        ),
      ),
    ),
    array (
      'author' => 'Derek Coyle',
      'title' => 'The Nile flows north for thousands of miles',
      'body' => 'The Nile drops only a few hundred metres over more than 2,000 miles of its course. Rivers run \'downhill\' to the sea across huge distances, which some say fits a level plane better.',
      'lat' => 15.5,
      'lon' => 32.56,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Nora Fitzgerald',
          1 => 'globe',
          2 => 'On a globe \'downhill\' means closer to the centre. Sea level is curved, so a river can follow a curved surface and still drop steadily toward the sea.',
        ),
        1 => 
        array (
          0 => 'Ben Kowalski',
          1 => 'flat',
          2 => 'It still feels strange that a curve millions of feet across makes no difference to how the river flows.',
        ),
        2 => 
        array (
          0 => 'Yuki Sato',
          1 => 'globe',
          2 => 'It doesn\'t, because the slope that matters is measured against the local level, and the local level curves along with the ground.',
        ),
      ),
    ),
    array (
      'author' => 'Marcus Ellery',
      'title' => 'GPS needs satellites in orbit',
      'body' => 'GPS receivers work out where you are from timing signals sent by satellites. Their clocks even need corrections from relativity. Anyone can log the signals and the satellite positions with cheap hardware.',
      'lat' => 38.8,
      'lon' => -104.53,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Grace Lindqvist',
          1 => 'flat',
          2 => 'Much of what people call GPS on phones actually uses cell towers and Wi-Fi.',
        ),
        1 => 
        array (
          0 => 'Caleb Rhodes',
          1 => 'globe',
          2 => 'Phones use those to speed things up, but a plain GPS receiver works at sea and in the desert far from any tower, and it shows the satellites moving across the sky.',
        ),
      ),
    ),
    array (
      'author' => 'Joy Adeyemi',
      'title' => 'Seeing Chicago from Michigan',
      'body' => 'In 2015 a photographer in Michigan shot Chicago\'s skyline across Lake Michigan, nearly 60 miles away. People ask how the buildings show at all if the curve hides hundreds of feet.',
      'lat' => 41.97,
      'lon' => -86.55,
      'layer' => 'fe-chicago',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Neil Patterson',
          1 => 'globe',
          2 => 'That day it was a superior mirage. A warm layer over cold water bent the light down. Other days the skyline is invisible from the same spot.',
        ),
        1 => 
        array (
          0 => 'Eli Strand',
          1 => 'flat',
          2 => 'A mirage that brings the whole skyline into view is a strong claim.',
        ),
        2 => 
        array (
          0 => 'Tom Kessler',
          1 => 'globe',
          2 => 'Mirages are often upside down or stretched. The CHICAGO SKYLINE FROM MICHIGAN layer has sliders for height and refraction, so you can see which settings fit.',
        ),
      ),
    ),
    array (
      'author' => 'Becky Turner',
      'title' => 'Ground towers instead of satellites?',
      'body' => 'Long-range radio navigation like LORAN worked with ground stations. Some people argue modern positioning could be done the same way, without satellites.',
      'lat' => 32.78,
      'lon' => -96.8,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Gavin Shaw',
          1 => 'globe',
          2 => 'LORAN was real, but it was only accurate to hundreds of metres and only near coasts. GPS gets to a few metres anywhere, including mid-ocean, which ground stations can\'t do.',
        ),
        1 => 
        array (
          0 => 'Tessa Moreau',
          1 => 'flat',
          2 => 'Accuracy says how good the system is, not where it is.',
        ),
        2 => 
        array (
          0 => 'Kurt Eckert',
          1 => 'globe',
          2 => 'You can point a dish at where the satellite should be and hear its signal. When it sets, the signal goes.',
        ),
      ),
    ),
    array (
      'author' => 'Victor Hale',
      'title' => 'Southern and northern skies show different stars',
      'body' => 'Orion is upside down from Australia compared with Canada. Southern observers can\'t see Polaris and northern observers can\'t see the Southern Cross. Two hemispheres looking out in opposite directions explain this.',
      'lat' => -33.45,
      'lon' => -70.67,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Jake Morrow',
          1 => 'flat',
          2 => 'Line of sight and perspective under a dome could hide some stars from some places.',
        ),
        1 => 
        array (
          0 => 'Hannah Brooks',
          1 => 'globe',
          2 => 'Then the same stars would just look smaller or lower. They wouldn\'t flip upside down or circle a second pole.',
        ),
      ),
    ),
    array (
      'author' => 'Andre Dubois',
      'title' => 'The Chicago shot shows the curve',
      'body' => 'Even on that day, the shoreline and lower floors were missing. Only the upper parts of the tall towers showed. Over flat water the lakefront would be visible right down to the water.',
      'lat' => 41.88,
      'lon' => -87.62,
      'layer' => 'fe-chicago',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Sophie Hart',
          1 => 'flat',
          2 => 'Distance and haze could hide the base.',
        ),
        1 => 
        array (
          0 => 'Phil Donovan',
          1 => 'globe',
          2 => 'Haze blurs, but it doesn\'t cut off in a sharp, level line partway up each building.',
        ),
      ),
    ),
    array (
      'author' => 'Dana Whitfield',
      'title' => 'The Sun stays the same size all day',
      'body' => 'Through a solar filter, the Sun is about 0.53 degrees wide at noon and at sunset. A nearby Sun moving away across a flat plane would shrink a lot as it got farther away.',
      'lat' => 32.22,
      'lon' => -110.97,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Owen Pratt',
          1 => 'flat',
          2 => 'Light spreading through the air near the horizon might make it look bigger.',
        ),
        1 => 
        array (
          0 => 'Mei Tanaka',
          1 => 'globe',
          2 => 'Then the edge of the Sun would blur and the sunspots would look bigger too. Photos show sharp edges and sunspots the same size.',
        ),
      ),
    ),
    array (
      'author' => 'Wes Calloway',
      'title' => 'Crepuscular rays point to a close Sun',
      'body' => 'Sunbeams through clouds often fan out like a spotlight, as if the Sun were just above the clouds. With a Sun 93 million miles away, people expect the rays to come down parallel.',
      'lat' => 57,
      'lon' => -4.5,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Alicia Grant',
          1 => 'globe',
          2 => 'The rays are parallel. They fan out because of perspective, the way railway tracks seem to meet. Anti-crepuscular rays come together again on the opposite horizon.',
        ),
        1 => 
        array (
          0 => 'Carla Mendes',
          1 => 'flat',
          2 => 'Seeing them come together on the other side is rare. Most people never see it.',
        ),
      ),
    ),
    array (
      'author' => 'Priya Raman',
      'title' => '24-hour sun in Antarctica?',
      'body' => 'Researchers report midnight sun in Antarctica in December. On the flat disc, the outer rim is the farthest point from a Sun circling near the Tropic of Capricorn, so many find the claim hard to accept.',
      'lat' => -77.85,
      'lon' => 166.67,
      'layer' => 'fe-antarctic',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Samir Haddad',
          1 => 'globe',
          2 => 'Time-lapse videos from many stations show the Sun circling the sky without setting, low in the south at midnight.',
        ),
        1 => 
        array (
          0 => 'Fatima Noor',
          1 => 'flat',
          2 => 'Most of that footage comes from government-funded stations.',
        ),
        2 => 
        array (
          0 => 'Ian Mercer',
          1 => 'globe',
          2 => 'Tourist ships and private expeditions film it too. The 24-HOUR ANTARCTIC SUN layer shows where the flat model would have to put the Sun.',
        ),
      ),
    ),
    array (
      'author' => 'Rosa Jimenez',
      'title' => 'Clouds lit from below at sunset',
      'body' => 'At sunset, high clouds are lit on their undersides while the ground is already dark. The Sun must be below the observer\'s horizon, shining up, which a Sun circling above a plane can\'t do.',
      'lat' => -33.86,
      'lon' => 151.21,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Maggie Doyle',
          1 => 'flat',
          2 => 'Light bouncing off the ground or the sea could light clouds from below.',
        ),
        1 => 
        array (
          0 => 'Ruth Okafor',
          1 => 'globe',
          2 => 'Reflected light would be faint and spread out. Sunset clouds show sharp, bright, coloured light lining up with the Sun\'s direction.',
        ),
      ),
    ),
    array (
      'author' => 'Luis Navarro',
      'title' => 'Southern flights are too short for the flat map',
      'body' => 'Santiago to Sydney, Johannesburg to Perth: nonstop flights take about the time the globe predicts. On a north-centred flat map these routes would be two to three times longer.',
      'lat' => -36.85,
      'lon' => 174.76,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Lauren Pike',
          1 => 'flat',
          2 => 'Jet streams and routes we\'re not told about could make up some of the difference.',
        ),
        1 => 
        array (
          0 => 'Rick Alvarado',
          1 => 'globe',
          2 => 'The flights run both ways, and jet streams would only help one way. Anyone can track them live and add up the miles.',
        ),
      ),
    ),
    array (
      'author' => 'Amara Bello',
      'title' => 'Midnight sun at both poles',
      'body' => 'In June the Arctic has 24-hour daylight and in December the Antarctic does. A tilted globe explains both. On a disc, the Sun would need to light the whole rim, 60,000 miles around, at once.',
      'lat' => -90,
      'lon' => 0,
      'layer' => 'fe-antarctic',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Ingrid Olsen',
          1 => 'flat',
          2 => 'Some flat models use a dome lens or light bending to spread the light.',
        ),
        1 => 
        array (
          0 => 'Elena Vasquez',
          1 => 'globe',
          2 => 'Then the Sun would look stretched or doubled from Antarctica. Video shows a normal round Sun circling the sky.',
        ),
      ),
    ),
    array (
      'author' => 'Derek Coyle',
      'title' => 'No flat map keeps southern distances right',
      'body' => 'Every flat map stretches something. The azimuthal map on the flat-earth disc keeps distances from the North Pole correct, but stretches the southern continents sideways, a lot near the rim.',
      'lat' => -33.92,
      'lon' => 18.42,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Nora Fitzgerald',
          1 => 'flat',
          2 => 'A different flat map might fit better. The azimuthal one is just the most common.',
        ),
        1 => 
        array (
          0 => 'Ben Kowalski',
          1 => 'globe',
          2 => 'No single flat map can keep all distances right. That\'s a mathematical result about curved surfaces, Gauss\'s Theorema Egregium.',
        ),
      ),
    ),
    array (
      'author' => 'Yuki Sato',
      'title' => 'The UN logo shows a flat earth map',
      'body' => 'The United Nations emblem shows the world as a north-centred azimuthal disc surrounded by olive branches. Some see it as a hint of the real shape.',
      'lat' => 40.75,
      'lon' => -73.97,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Marcus Ellery',
          1 => 'globe',
          2 => 'It\'s a common projection chosen so no country sits at the centre except the pole. The same projection is on airline and radio maps.',
        ),
        1 => 
        array (
          0 => 'Grace Lindqvist',
          1 => 'flat',
          2 => 'Chosen or not, it\'s the map many people see as the most honest picture.',
        ),
      ),
    ),
    array (
      'author' => 'Caleb Rhodes',
      'title' => 'The pendulum could drift for other reasons',
      'body' => 'Foucault pendulums turn slowly over hours. People say a hanging weight could drift because of how it was started, air currents, or the building.',
      'lat' => 48.846,
      'lon' => 2.346,
      'layer' => 'fe-foucault',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Joy Adeyemi',
          1 => 'globe',
          2 => 'Badly built ones do drift. But well-built ones match the expected rate: 360 degrees × sine of the latitude per day. Fast at the poles, zero at the equator.',
        ),
        1 => 
        array (
          0 => 'Neil Patterson',
          1 => 'flat',
          2 => 'Most museum pendulums have a motor to keep them swinging, which adds its own effects.',
        ),
      ),
    ),
    array (
      'author' => 'Eli Strand',
      'title' => 'Gyroscopes don\'t follow the curve',
      'body' => 'A spinning gyroscope holds its direction in space. On a long flight people say it should drift as the plane follows the curve, and some claim it doesn\'t.',
      'lat' => 43.6,
      'lon' => 1.44,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Tom Kessler',
          1 => 'globe',
          2 => 'It does drift, so aircraft gyros include a correction for Earth\'s rotation and for the aircraft moving over the curve. Ring-laser gyros measure the 15-degrees-per-hour Earth rate directly.',
        ),
        1 => 
        array (
          0 => 'Becky Turner',
          1 => 'flat',
          2 => 'Most people can\'t check what the correction code does.',
        ),
        2 => 
        array (
          0 => 'Gavin Shaw',
          1 => 'globe',
          2 => 'Fibre-optic gyro kits for hobbyists measure the Earth rate on a lab bench. They pick up 15 degrees an hour times the sine of your latitude.',
        ),
      ),
    ),
    array (
      'author' => 'Tessa Moreau',
      'title' => 'Long bridges are built with the curve in mind',
      'body' => 'On the Verrazzano-Narrows Bridge the tower tops are about 1.6 inches farther apart than the bases, because each tower points straight down toward Earth\'s centre.',
      'lat' => 40.61,
      'lon' => -74.05,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Kurt Eckert',
          1 => 'flat',
          2 => 'Engineers add margins for heat and wind. An inch or two could be that.',
        ),
        1 => 
        array (
          0 => 'Victor Hale',
          1 => 'globe',
          2 => 'Heat changes the deck length, not the angle between the towers. The difference is in the design itself because the towers are 693 feet tall and 4,260 feet apart.',
        ),
      ),
    ),
    array (
      'author' => 'Jake Morrow',
      'title' => 'The rate depends on latitude',
      'body' => 'A Foucault pendulum turns once a day at the poles, about 11.3 degrees an hour in Paris, and not at all at the equator. The FOUCAULT PENDULUM layer shows the rate for any latitude. A non-rotating flat Earth predicts no turning at all.',
      'lat' => -90,
      'lon' => 0,
      'layer' => 'fe-foucault',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Hannah Brooks',
          1 => 'flat',
          2 => 'Is there a reliable result from the South Pole?',
        ),
        1 => 
        array (
          0 => 'Andre Dubois',
          1 => 'globe',
          2 => 'Yes. In 2001 a team ran one at Amundsen–Scott station and measured about 24 hours for one turn, clockwise, as predicted.',
        ),
      ),
    ),
    array (
      'author' => 'Sophie Hart',
      'title' => 'Long canals and railways are surveyed flat',
      'body' => 'Some of the longest canals and railway lines were laid out with level surveys and no curve correction. If the curve mattered, they should not work.',
      'lat' => 30.6,
      'lon' => 32.3,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Phil Donovan',
          1 => 'globe',
          2 => 'Surveyors level step by step, each sight a few hundred feet, so every step follows the local level, which already follows the curve.',
        ),
        1 => 
        array (
          0 => 'Dana Whitfield',
          1 => 'flat',
          2 => 'So the curve is invisible in practice. Then why rely on it at all?',
        ),
        2 => 
        array (
          0 => 'Owen Pratt',
          1 => 'globe',
          2 => 'For short sights it makes no difference. Over long sight lines, geodetic surveys correct for it every time.',
        ),
      ),
    ),
    array (
      'author' => 'Mei Tanaka',
      'title' => 'Ships use the curve to navigate',
      'body' => 'Celestial navigation uses the height of a star above the horizon to find latitude and longitude. The math only works on a sphere, and sailors crossed oceans with it for centuries.',
      'lat' => -8,
      'lon' => -30,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Wes Calloway',
          1 => 'flat',
          2 => 'Star heights changing as you travel north or south could also happen under a nearby dome.',
        ),
        1 => 
        array (
          0 => 'Alicia Grant',
          1 => 'globe',
          2 => 'A nearby dome would change star heights unevenly, and the same tables could not work in both hemispheres. They do.',
        ),
      ),
    ),
    array (
      'author' => 'Carla Mendes',
      'title' => 'Star trails under a dome',
      'body' => 'Star trails in the north circle Polaris. A turning dome above the disc gives that same pattern of circles for northern observers.',
      'lat' => 44,
      'lon' => -110,
      'layer' => 'fe-stars',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Priya Raman',
          1 => 'globe',
          2 => 'Point a camera south from Australia and the trails circle a different point, the opposite way. A single dome turning over a disc can\'t give that.',
        ),
        1 => 
        array (
          0 => 'Samir Haddad',
          1 => 'flat',
          2 => 'Some flat models put a second rotation centre in the south. That part is still being worked out.',
        ),
      ),
    ),
    array (
      'author' => 'Fatima Noor',
      'title' => 'Why don\'t oceans fly off a spinning ball?',
      'body' => 'A wet ball spun fast throws off its water. Earth is said to spin and orbit at huge speeds, yet the oceans stay put.',
      'lat' => -0.5,
      'lon' => -160,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Ian Mercer',
          1 => 'globe',
          2 => 'A tennis ball spins many times per second. Earth spins once a day. At the equator, the outward push from the spin is about 0.3 percent of gravity.',
        ),
        1 => 
        array (
          0 => 'Rosa Jimenez',
          1 => 'flat',
          2 => 'Gravity has to do a lot of work in the globe model.',
        ),
        2 => 
        array (
          0 => 'Maggie Doyle',
          1 => 'globe',
          2 => 'It does, and you can measure it: gravity is about 0.5 percent weaker at the equator than at the poles, which fits the spin and the equatorial bulge.',
        ),
      ),
    ),
    array (
      'author' => 'Ruth Okafor',
      'title' => 'Gravity is a little weaker at the equator',
      'body' => 'Gravity meters show a 1 kg mass weighs about 0.5 percent less at the equator than at the poles. A spinning, slightly flattened sphere predicts this.',
      'lat' => 0,
      'lon' => -78.5,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Luis Navarro',
          1 => 'flat',
          2 => 'Density differences in the ground could cause small changes in weight.',
        ),
        1 => 
        array (
          0 => 'Lauren Pike',
          1 => 'globe',
          2 => 'Local density makes small bumps, but the steady change with latitude is the same on every continent.',
        ),
      ),
    ),
    array (
      'author' => 'Rick Alvarado',
      'title' => 'Looking east at the equator',
      'body' => 'From the equator, star trails facing east are straight lines rising up. Facing north they curve one way, and facing south they curve the other. The STAR TRAILS layer shows both. A sphere turning on an axis gives this.',
      'lat' => 0,
      'lon' => 37.9,
      'layer' => 'fe-stars',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Amara Bello',
          1 => 'flat',
          2 => 'Wide-angle lenses can bend the trails.',
        ),
        1 => 
        array (
          0 => 'Ingrid Olsen',
          1 => 'globe',
          2 => 'Trail photos with ordinary lenses show the same thing, and stargazers see it by eye over a night.',
        ),
      ),
    ),
    array (
      'author' => 'Elena Vasquez',
      'title' => 'Gravity has never been fully explained',
      'body' => 'Physicists still argue about what gravity is. Some flat earthers prefer density and buoyancy: heavy things sink and light things rise.',
      'lat' => 51.75,
      'lon' => -1.26,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Derek Coyle',
          1 => 'globe',
          2 => 'Buoyancy needs a downward force to work. Without gravity, nothing pushes the heavy fluid down to lift the light one.',
        ),
        1 => 
        array (
          0 => 'Nora Fitzgerald',
          1 => 'flat',
          2 => 'Then \'down\' is just a direction everyone agrees on.',
        ),
        2 => 
        array (
          0 => 'Ben Kowalski',
          1 => 'globe',
          2 => 'The Cavendish experiment measures two lead balls pulling on each other in a lab, sideways, with no \'down\' involved.',
        ),
      ),
    ),
    array (
      'author' => 'Yuki Sato',
      'title' => 'The Cavendish experiment',
      'body' => 'In 1798 Henry Cavendish measured the tiny pull between lead spheres on a torsion balance. Students repeat it today. Masses pull on each other, which is what holds a round Earth together.',
      'lat' => 52.2,
      'lon' => 0.12,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Marcus Ellery',
          1 => 'flat',
          2 => 'The force is so tiny that drafts, static or heat could cause it.',
        ),
        1 => 
        array (
          0 => 'Grace Lindqvist',
          1 => 'globe',
          2 => 'Careful setups use vacuum chambers and shielding. Results agree to a fraction of a percent across many labs.',
        ),
      ),
    ),
    array (
      'author' => 'Caleb Rhodes',
      'title' => 'Sun and Moon as local spotlights',
      'body' => 'On the flat model, the Sun and Moon are smaller lights about 3,000 miles up, each lighting a circle on the disc. That\'s why it\'s day in some places and night in others.',
      'lat' => 10,
      'lon' => 0,
      'layer' => 'fe-spotlights',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Joy Adeyemi',
          1 => 'globe',
          2 => 'A light 3,000 miles up would never set. You\'d still see it, low but above the horizon, from anywhere on the disc.',
        ),
        1 => 
        array (
          0 => 'Neil Patterson',
          1 => 'flat',
          2 => 'Perspective and haze could make it \'set\' as it moves away.',
        ),
        2 => 
        array (
          0 => 'Eli Strand',
          1 => 'globe',
          2 => 'The SUN AND MOON SPOTLIGHTS layer shows where each would be overhead. Compare how far off the line of sight would be at sunset.',
        ),
      ),
    ),
    array (
      'author' => 'Tom Kessler',
      'title' => 'The Moon looks lit from the wrong side',
      'body' => 'Sometimes the Moon\'s lit side seems to point above the setting Sun. People call this the Moon tilt illusion and say the light doesn\'t line up.',
      'lat' => 44.98,
      'lon' => -93.27,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Becky Turner',
          1 => 'globe',
          2 => 'It\'s an effect of looking at a great circle across the curved sky. Stretch a string from the Moon to the Sun and it lines up.',
        ),
        1 => 
        array (
          0 => 'Gavin Shaw',
          1 => 'flat',
          2 => 'A trick of the eye can work both ways.',
        ),
        2 => 
        array (
          0 => 'Tessa Moreau',
          1 => 'globe',
          2 => 'That\'s why the string test is useful: it checks the line, not our sense of direction.',
        ),
      ),
    ),
    array (
      'author' => 'Kurt Eckert',
      'title' => 'Ships see the coast top down',
      'body' => 'As a ship comes in, lookouts see mountain peaks first, then hills, then the beach. Coming home on a flat sea, the whole coast would just slowly get bigger.',
      'lat' => 36.14,
      'lon' => -5.35,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Victor Hale',
          1 => 'flat',
          2 => 'Mist low on the water could hide the beach longer than the peaks.',
        ),
        1 => 
        array (
          0 => 'Jake Morrow',
          1 => 'globe',
          2 => 'It happens on perfectly clear days too, and the order always goes from the top down.',
        ),
      ),
    ),
    array (
      'author' => 'Hannah Brooks',
      'title' => 'Spotlight sunsets don\'t happen',
      'body' => 'When the Sun sets it sinks below the horizon edge first, stays the same size, and the sky goes dark from the east. A spotlight moving away across a plane would shrink and fade.',
      'lat' => -15,
      'lon' => -47.9,
      'layer' => 'fe-spotlights',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Andre Dubois',
          1 => 'flat',
          2 => 'Haze builds up near the horizon, which could hide the bottom of the Sun first.',
        ),
        1 => 
        array (
          0 => 'Sophie Hart',
          1 => 'globe',
          2 => 'Then the Sun would dim evenly. Instead it\'s cut off by a sharp line, and a filter shows the rest of the disc at full brightness.',
        ),
      ),
    ),
    array (
      'author' => 'Phil Donovan',
      'title' => 'Distant city skylines seen across lakes',
      'body' => 'Photographers have shot city skylines across lakes from distances where the bottom part should be hidden. Some say more is visible than the globe allows.',
      'lat' => 41.88,
      'lon' => -87.62,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Dana Whitfield',
          1 => 'globe',
          2 => 'Often the bottom part is hidden, just less than a simple \'no refraction\' calculation says. Standard refraction bends light about one-seventh of the way around the curve.',
        ),
        1 => 
        array (
          0 => 'Owen Pratt',
          1 => 'flat',
          2 => 'Refraction changes from day to day, so it can explain almost anything.',
        ),
        2 => 
        array (
          0 => 'Mei Tanaka',
          1 => 'globe',
          2 => 'It changes within a measured range. Some days show more of the skyline, some show less, but never the shoreline from 50 miles.',
        ),
      ),
    ),
    array (
      'author' => 'Wes Calloway',
      'title' => 'Why the horizon is a sharp line',
      'body' => 'At sea the horizon is a clean, sharp edge. Perspective on a flat plane would fade into haze with no hard line. A curve gives a real edge where the surface drops out of view.',
      'lat' => -20,
      'lon' => 57.5,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Alicia Grant',
          1 => 'flat',
          2 => 'The haze line looks sharp because distant water is so small.',
        ),
        1 => 
        array (
          0 => 'Carla Mendes',
          1 => 'globe',
          2 => 'Telescopes don\'t make it blurrier. They show it hard, and with distant ships cut off behind it.',
        ),
      ),
    ),
    array (
      'author' => 'Priya Raman',
      'title' => 'Gleason\'s map works for navigation',
      'body' => 'Alexander Gleason\'s 1892 map puts the North Pole at the centre with Antarctica around the edge. He said distances and directions from the pole are true and claimed it works for sailors.',
      'lat' => 42.89,
      'lon' => -78.88,
      'layer' => 'fe-gleason',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Samir Haddad',
          1 => 'globe',
          2 => 'Distances from the North Pole are true. Distances between two southern places are not. The GLEASON\'S 1892 MAP layer lines up on the disc so you can check.',
        ),
        1 => 
        array (
          0 => 'Fatima Noor',
          1 => 'flat',
          2 => 'Gleason did offer it as a practical sailing map and some found it useful.',
        ),
      ),
    ),
    array (
      'author' => 'Ian Mercer',
      'title' => 'Rocket launches seem to arc and fall',
      'body' => 'Rockets climb and then tip over. Some people suggest they never reach space and just come down in the ocean.',
      'lat' => 28.57,
      'lon' => -80.65,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Rosa Jimenez',
          1 => 'globe',
          2 => 'Rockets tip over on purpose to pick up sideways speed. Orbit is falling around the Earth fast enough to keep missing it. Boosters landing back on pads and ships show the trajectories.',
        ),
        1 => 
        array (
          0 => 'Maggie Doyle',
          1 => 'flat',
          2 => 'Boosters coming back down only shows they come back down.',
        ),
        2 => 
        array (
          0 => 'Ruth Okafor',
          1 => 'globe',
          2 => 'Amateurs track satellites and the ISS on predicted passes every night. You can see the ISS with your own eyes at the time the app says.',
        ),
      ),
    ),
    array (
      'author' => 'Luis Navarro',
      'title' => 'You can see the ISS yourself',
      'body' => 'The ISS crosses the sky in about 5 minutes, at the time and on the path the tracking sites predict days ahead. Through a small telescope you can make out the solar panels.',
      'lat' => 29.76,
      'lon' => -95.37,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Lauren Pike',
          1 => 'flat',
          2 => 'A bright light crossing the sky could be an aircraft or a high-altitude craft.',
        ),
        1 => 
        array (
          0 => 'Rick Alvarado',
          1 => 'globe',
          2 => 'It makes no sound, has no blinking navigation lights, and fades out as it passes into Earth\'s shadow, right on schedule.',
        ),
      ),
    ),
    array (
      'author' => 'Amara Bello',
      'title' => 'Gleason\'s map stretches Australia',
      'body' => 'On Gleason\'s map, Australia and South America are stretched far east to west. Measure a flight within Australia on the map and you get a distance much longer than the real flight time allows.',
      'lat' => -25.27,
      'lon' => 133.77,
      'layer' => 'fe-gleason',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Ingrid Olsen',
          1 => 'flat',
          2 => 'The map\'s printed scale might not fit the far south.',
        ),
        1 => 
        array (
          0 => 'Elena Vasquez',
          1 => 'globe',
          2 => 'Exactly. No single scale works across the map. That\'s why no flat map keeps southern distances right.',
        ),
      ),
    ),
    array (
      'author' => 'Derek Coyle',
      'title' => 'Personal observation over authority',
      'body' => 'Many flat earthers say they started by questioning textbooks and doing their own tests. Everyone should check what they\'re told.',
      'lat' => 34,
      'lon' => -81,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Nora Fitzgerald',
          1 => 'globe',
          2 => 'Agreed. That\'s why the Bedford Level and the Chicago skyline, both on this map, are good to repeat. They\'re simple tests anyone can do.',
        ),
        1 => 
        array (
          0 => 'Ben Kowalski',
          1 => 'flat',
          2 => 'As long as people accept the result even when it goes against their side.',
        ),
      ),
    ),
    array (
      'author' => 'Yuki Sato',
      'title' => 'Eratosthenes measured the size of the Earth',
      'body' => 'Around 240 BC, Eratosthenes compared noon shadows in Syene and Alexandria and worked out Earth\'s circumference to within about 10 percent, using only sticks and distances.',
      'lat' => 31.2,
      'lon' => 29.92,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Marcus Ellery',
          1 => 'flat',
          2 => 'A nearby Sun over a flat plane also gives different shadow angles.',
        ),
        1 => 
        array (
          0 => 'Grace Lindqvist',
          1 => 'globe',
          2 => 'With two cities it does. Add a third, as the ERATOSTHENES SHADOWS layer shows, and a single nearby Sun can\'t match all three.',
        ),
      ),
    ),
    array (
      'author' => 'Caleb Rhodes',
      'title' => 'The 1943 Air Map of the World',
      'body' => 'This WWII-era polar azimuthal map shows airline routes and printed distances on a disc. People point to it as an old official flat map.',
      'lat' => 42.89,
      'lon' => -78.88,
      'layer' => 'fe-airmap',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Joy Adeyemi',
          1 => 'globe',
          2 => 'Its title calls it a projection. The red lines show distances that match great-circle distances on a globe, as the tap card on the 1943 AIR MAP OF THE WORLD layer shows.',
        ),
        1 => 
        array (
          0 => 'Neil Patterson',
          1 => 'flat',
          2 => 'Interesting that the printed miles are said to match.',
        ),
      ),
    ),
    array (
      'author' => 'Eli Strand',
      'title' => 'Distant mountains seen past the predicted curve',
      'body' => 'Photos taken from very far away, like the Pyrenees from the Alps, show peaks that some claim should be hidden by the curve.',
      'lat' => 42.63,
      'lon' => 0.66,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Tom Kessler',
          1 => 'globe',
          2 => 'Many of those record shots exist, and they match the globe with normal refraction. The bases are hidden and only the tops show.',
        ),
        1 => 
        array (
          0 => 'Becky Turner',
          1 => 'flat',
          2 => 'Still, the record holders are worth looking at closely.',
        ),
      ),
    ),
    array (
      'author' => 'Gavin Shaw',
      'title' => 'Aircraft weather radar, ships and horizon',
      'body' => 'Coastal and ship radars lose low targets beyond the \'radar horizon\', which follows a 4/3 Earth-radius rule. Air traffic and ship radars are designed around it.',
      'lat' => 53.55,
      'lon' => 9.99,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Tessa Moreau',
          1 => 'flat',
          2 => 'Radar range limits could also come from power loss over distance.',
        ),
        1 => 
        array (
          0 => 'Kurt Eckert',
          1 => 'globe',
          2 => 'Power loss would hit high and low targets the same. Radar loses low targets first while it still sees aircraft at the same distance.',
        ),
      ),
    ),
    array (
      'author' => 'Victor Hale',
      'title' => 'The Air Map\'s printed miles fit the globe',
      'body' => 'Tap any red route on the 1943 Air Map layer: the printed 1943 miles sit very close to today\'s great-circle distance. Measure the same route across the flat disc and the southern ones come out far too long.',
      'lat' => -17.53,
      'lon' => -149.57,
      'layer' => 'fe-airmap',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Jake Morrow',
          1 => 'flat',
          2 => 'Mapmakers could just have printed the globe numbers on a flat map.',
        ),
        1 => 
        array (
          0 => 'Hannah Brooks',
          1 => 'globe',
          2 => 'Yes, they took them from the globe, because those were the distances pilots actually flew.',
        ),
      ),
    ),
    array (
      'author' => 'Andre Dubois',
      'title' => 'Water in a glass is always flat',
      'body' => 'Fill a glass, a pool or a bathtub, and the surface is flat. People say they have never seen water curve.',
      'lat' => 33.45,
      'lon' => -112.07,
      'layer' => NULL,
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Sophie Hart',
          1 => 'globe',
          2 => 'On those small scales the curve is far less than the thickness of a hair. The physics is the same, the size is just too small to see.',
        ),
        1 => 
        array (
          0 => 'Phil Donovan',
          1 => 'flat',
          2 => 'Then we should only trust what we can see on a big scale.',
        ),
        2 => 
        array (
          0 => 'Dana Whitfield',
          1 => 'globe',
          2 => 'Fair. The Bedford Level and Chicago tests are good for that.',
        ),
      ),
    ),
    array (
      'author' => 'Owen Pratt',
      'title' => 'Lunar phases match a far Sun',
      'body' => 'The Moon\'s phases, its far side never facing us, and the shape of its terminator all fit a Moon lit by a far-off Sun on the other side of it.',
      'lat' => -23.6,
      'lon' => -46.63,
      'layer' => NULL,
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Mei Tanaka',
          1 => 'flat',
          2 => 'A self-lit or partly self-lit Moon is sometimes suggested.',
        ),
        1 => 
        array (
          0 => 'Wes Calloway',
          1 => 'globe',
          2 => 'Then the dark part would glow during a new Moon. Instead we see faint earthshine, which brightens when the Earth seen from the Moon is \'full\'.',
        ),
      ),
    ),
    array (
      'author' => 'Alicia Grant',
      'title' => 'Antarctica as the outer ring',
      'body' => 'On the disc, Antarctica becomes a wall of ice around the edge. Some say that explains why no one can \'go around\' it the way people think.',
      'lat' => -70,
      'lon' => 0,
      'layer' => 'fe-rim',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Carla Mendes',
          1 => 'globe',
          2 => 'The disc rim would be about 60,000 miles long. Ships sail around Antarctica in a few weeks, about 11,000 miles. The ANTARCTIC RIM layer shows both outlines.',
        ),
        1 => 
        array (
          0 => 'Priya Raman',
          1 => 'flat',
          2 => 'Those voyages are rare and hard to check independently.',
        ),
      ),
    ),
    array (
      'author' => 'Samir Haddad',
      'title' => 'Crossing Antarctica on foot',
      'body' => 'People have crossed Antarctica from coast to coast, through the South Pole, on skis. On the disc model that trip would be a walk along the rim, not across it.',
      'lat' => -82,
      'lon' => 10,
      'layer' => 'fe-rim',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Fatima Noor',
          1 => 'flat',
          2 => 'Some expeditions could be crossing a peninsula rather than the whole continent.',
        ),
        1 => 
        array (
          0 => 'Ian Mercer',
          1 => 'globe',
          2 => 'The routes are mapped with GPS and visit the Pole station, which researchers live at all year.',
        ),
      ),
    ),
    array (
      'author' => 'Rosa Jimenez',
      'title' => 'Measuring on the disc',
      'body' => 'The DISTANCE RULER lets you tap two cities and compare the globe and flat-disc distances. Northern routes come out close on both. Flat supporters say that shows the disc works for most travel.',
      'lat' => 52.37,
      'lon' => 4.9,
      'layer' => 'fe-ruler',
      'side' => 'flat',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Maggie Doyle',
          1 => 'globe',
          2 => 'Close in the north, yes. Try Sydney to Santiago or Cape Town to Perth: the disc gives two to three times the distance people actually fly.',
        ),
        1 => 
        array (
          0 => 'Ruth Okafor',
          1 => 'flat',
          2 => 'Most travel happens in the north, so the disc gets most trips about right.',
        ),
      ),
    ),
    array (
      'author' => 'Luis Navarro',
      'title' => 'Ruler test: Johannesburg to Perth',
      'body' => 'Johannesburg to Perth is about 5,200 miles on the globe and about 11 hours direct. Tap them with the DISTANCE RULER: the flat disc gives about 11,400 miles, more than twice as far, which is too far for that flight.',
      'lat' => -31.95,
      'lon' => 115.86,
      'layer' => 'fe-ruler',
      'side' => 'globe',
      'comments' => 
      array (
        0 => 
        array (
          0 => 'Lauren Pike',
          1 => 'flat',
          2 => 'Wind and route choice could make some difference.',
        ),
        1 => 
        array (
          0 => 'Rick Alvarado',
          1 => 'globe',
          2 => 'Not a factor of two. And the return flight takes about the same time.',
        ),
      ),
    ),
);
