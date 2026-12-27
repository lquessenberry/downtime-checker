Sun Moon and Stars: data files for the SUN MOON AND STARS layer
================================================================

stars.json
  Source: HYG Database v4.1 (Hipparcos, Yale Bright Star, Gliese), Astronomy Nexus,
  https://github.com/astronexus/HYG-Database
  Licence: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0),
  http://creativecommons.org/licenses/by-sa/4.0/
  Changes: kept stars brighter than magnitude 6.0 plus the stars used by the constellation
  lines, dropped the Sun, and repacked the columns (RA/Dec in degrees, J2000) as compact JSON.
  ShareAlike applies to this data file: if you adapt it, share your version under the same licence.

constellations.json
  Source: Western sky culture line data, Stellarium sky cultures
  (https://github.com/Stellarium/stellarium-skycultures, western/index.json).
  Licence: the Western sky culture declares "Text and data: CC BY-SA" in its description.md.
  Changes: kept the constellation code, names and line segments (Hipparcos star numbers);
  dropped the illustration references. No Stellarium artwork or GPL program data is included.
  ShareAlike applies to this data file.

The rest of Global Status is not covered by these licences. These two files only.
