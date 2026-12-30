/* Signal History & How It Works dataset for all 63 sdr-mesh.app items (45 layers + 18 tools). */
(function (root) {
  "use strict";
  root.SdrSignalHistoryData = {
  "core-amfm": {
    "subtitle": "Analog Medium-Wave AM & VHF FM Commercial Broadcasting",
    "eraSpan": "1906 – Present",
    "diagram": "am-fm-modulation.svg",
    "diagramCaption": "AM envelope variation vs. FM instantaneous frequency deviation and stereo multiplex baseband",
    "photo": "broadcast.webp",
    "photoCaption": "High-power broadcast transmission tower radiating AM and FM coverage",
    "earlyOrigins": "Voice broadcasting grew out of spark-gap wireless telegraphy after Reginald Fessenden's December 1906 audio transmission and Lee de Forest's Audion vacuum tube. Commercial AM stations launched in 1920, while Edwin Armstrong demonstrated Wideband FM in 1933 to eliminate static and thunderstorm noise.",
    "timeline": [
      [
        "1906",
        "First AM voice test",
        "Continuous-wave alternator carries speech and violin audio over the air."
      ],
      [
        "1920",
        "Commercial AM radio begins",
        "Licensed medium-wave broadcast stations begin daily public schedules."
      ],
      [
        "1933",
        "Wideband FM patented",
        "Frequency modulation delivers static-resistant high-fidelity VHF audio."
      ],
      [
        "1961",
        "FM stereo multiplex standardized",
        "19 kHz pilot tone and 38 kHz L-R subcarrier enable backward-compatible stereo."
      ],
      [
        "1984",
        "RDS / RBDS data subcarriers",
        "57 kHz digital subcarrier adds station callsigns, song titles, and traffic flags."
      ]
    ],
    "howItWorks": {
      "band": "AM: 530–1700 kHz (MW) · FM: 87.5–108 MHz (VHF Band II)",
      "modulation": "AM (Double-Sideband Full Carrier) · Wideband FM (±75 kHz deviation)",
      "bandwidth": "AM: 10 kHz (Americas) / 9 kHz (ITU-1) · FM: 200 kHz channel spacing",
      "range": "AM: 50–150 km groundwave (1,000+ km night skywave) · FM: 40–100 km line of sight",
      "encoding": "Analog envelope or frequency deviation; FM adds 19 kHz stereo pilot + 57 kHz RDS",
      "waterfall": "AM shows a razor-sharp central carrier with mirrored audio sidebands; FM shows a wide undulating ribbon that widens with loudness.",
      "summary": "AM varies carrier strength in step with sound pressure, making receivers simple but vulnerable to electrical noise. FM holds amplitude constant and shifts carrier frequency with audio, allowing limiter circuits to strip amplitude noise before demodulation."
    }
  },
  "core-stream": {
    "subtitle": "Public Safety, Aviation & Land-Mobile Scanner Monitoring",
    "eraSpan": "1928 – Present",
    "diagram": "trunked-scanner.svg",
    "diagramCaption": "Evolution from single-channel VHF dispatch to control-channel trunked talkgroups",
    "photo": "scanner.webp",
    "photoCaption": "Multi-band scanning receiver monitoring public land-mobile channels",
    "earlyOrigins": "Police radio began in 1928 with one-way AM broadcasts to Detroit patrol cars, followed by two-way VHF FM mobile sets in the 1940s. Crystal-controlled home scanners arrived in 1968, and synthesized trunk-tracking scanners emerged in the 1990s as cities shared pooled radio channels.",
    "timeline": [
      [
        "1928",
        "First police radio dispatch",
        "One-way medium-wave AM broadcasts reach mobile receivers in patrol vehicles."
      ],
      [
        "1940",
        "Two-way VHF FM mobile radio",
        "Statewide low-noise FM dispatch replaces noisy medium-wave systems."
      ],
      [
        "1968",
        "Crystal-controlled scanners",
        "Home receivers automatically step through 4–8 quartz-crystal public channels."
      ],
      [
        "1980s",
        "Analog trunked radio systems",
        "Shared channel pools assign talkgroups dynamically via a dedicated control channel."
      ],
      [
        "1995–Present",
        "P25 & digital simulcast",
        "APCO Project 25 digital voice and networked internet audio feeds modernize dispatch."
      ]
    ],
    "howItWorks": {
      "band": "VHF Low (30–50 MHz), VHF High (136–174 MHz), UHF (450–512 MHz), 700/800 MHz",
      "modulation": "Narrowband FM (NFM), C4FM / CQPSK (P25 Phase I), H-DQPSK TDMA (P25 Phase II)",
      "bandwidth": "12.5 kHz narrowband channels (6.25 kHz equivalent in TDMA)",
      "range": "15–60 km from municipal repeater towers; global via public audio streams",
      "encoding": "CTCSS/DCS analog squelch tones or IMBE/AMBE+2 digital vocoders with talkgroup IDs",
      "waterfall": "Intermittent narrow vertical bursts for analog voice, or a continuous flat-topped control channel flanked by brief digital traffic bursts.",
      "summary": "Conventional scanners sweep memorized frequencies and pause whenever carrier squelch opens. Trunked systems broadcast a continuous control channel that tells radios which voice channel carries each agency talkgroup."
    }
  },
  "core-mesh": {
    "subtitle": "Decentralized LoRa Off-Grid Mesh Networking",
    "eraSpan": "1971 – Present",
    "diagram": "lora-css-mesh.svg",
    "diagramCaption": "LoRa chirp spread spectrum sweeps and multi-hop managed flooding across mesh nodes",
    "photo": "mesh.webp",
    "photoCaption": "Solar-powered LoRa mesh relay node mounted for wide area coverage",
    "earlyOrigins": "Multi-hop packet radio began with the 1971 ALOHAnet and amateur AX.25 digipeaters in the 1980s. In 2009–2012, chirp spread spectrum (CSS) modulation was adapted into LoRa for low-power long-range sensors, paving the way for Meshtastic (2020) and MeshCore off-grid text networks.",
    "timeline": [
      [
        "1971",
        "ALOHAnet packet radio",
        "First shared-channel wireless packet network links Hawaiian islands."
      ],
      [
        "2009",
        "LoRa CSS modulation developed",
        "Chirp spread spectrum achieves reliable decoding 20 dB below the noise floor."
      ],
      [
        "2015",
        "LoRaWAN specification published",
        "Star-of-stars unlicensed ISM telemetry spreads worldwide."
      ],
      [
        "2020",
        "Meshtastic open-source launch",
        "Affordable ESP32/nRF52 LoRa boards create phone-paired peer-to-peer mesh chat."
      ],
      [
        "2024–Present",
        "Solar repeaters & MeshCore",
        "High-elevation solar routers bridge regional meshes across hundreds of kilometers."
      ]
    ],
    "howItWorks": {
      "band": "Unlicensed ISM: 902–928 MHz (US, 906.875 MHz LongFast), 868 MHz (EU), 433 MHz",
      "modulation": "LoRa Chirp Spread Spectrum (CSS) with configurable Spreading Factor (SF7–SF12)",
      "bandwidth": "125 kHz or 250 kHz standard LoRa channels",
      "range": "2–15 km urban/suburban; 50–250+ km unobstructed mountain-to-mountain line of sight",
      "encoding": "Forward error correction (4/5–4/8), AES-256 channel encryption, Protobuf payloads",
      "waterfall": "Distinctive diagonal swept chirp blocks lasting 0.2–2 seconds that stand out cleanly as crisp rectangular flashes.",
      "summary": "LoRa encodes bits as frequency-swept chirps whose start frequency carries data. Receivers correlate incoming chirps against a reference ramp, pulling weak signals out of noise while nearby nodes rebroadcast packets up to a hop limit."
    }
  },
  "mqtt": {
    "subtitle": "Internet-Bridged Telemetry & Mesh Gateway Feed",
    "eraSpan": "1999 – Present",
    "diagram": "mqtt-mesh-bridge.svg",
    "diagramCaption": "Over-the-air LoRa RF packets bridged through Wi-Fi/Ethernet gateways to an MQTT broker",
    "photo": "mesh.webp",
    "photoCaption": "Networked mesh gateway linking local LoRa radio traffic with remote subscribers",
    "earlyOrigins": "MQTT (Message Queuing Telemetry Transport) was created in 1999 to monitor remote oil pipelines over low-bandwidth satellite links. Lightweight publish/subscribe brokers later became the backbone of IoT and community Meshtastic internet bridges.",
    "timeline": [
      [
        "1999",
        "MQTT protocol invented",
        "Ultra-lightweight pub/sub telemetry designed for flaky satellite links."
      ],
      [
        "2013",
        "OASIS standardization begins",
        "MQTT 3.1.1 becomes the universal open IoT messaging standard."
      ],
      [
        "2019",
        "MQTT 5.0 released",
        "Adds message expiry, topic aliases, and richer flow control."
      ],
      [
        "2021",
        "Meshtastic MQTT uplinks",
        "Mesh nodes gain optional Wi-Fi/Ethernet bridging to regional MQTT topics."
      ],
      [
        "2024–Present",
        "Zero-hop & map reporting",
        "Rate-limited regional brokers share node positions without flooding RF airwaves."
      ]
    ],
    "howItWorks": {
      "band": "RF leg: 906.875 / 868 MHz LoRa · Internet leg: TCP/TLS 1883/8883 or WebSocket",
      "modulation": "LoRa CSS on air; TCP/IP framed binary packets over internet backhaul",
      "bandwidth": "Tiny 50–250 byte Protobuf frames (<1 kbps average per gateway)",
      "range": "Local RF footprint bridged worldwide in sub-second latency",
      "encoding": "Hierarchical MQTT topics carrying Protobuf ServiceEnvelopes with SNR/RSSI metadata",
      "waterfall": "Only the local RF LoRa chirps appear on an SDR waterfall; gateway traffic travels silently over IP.",
      "summary": "An internet-connected mesh node receives over-the-air LoRa packets, wraps them with receiver SNR/RSSI metadata, and publishes them to an MQTT broker so remote maps and dashboards can observe live regional mesh activity."
    }
  },
  "core-celltowers": {
    "subtitle": "Cellular Base Stations & Registered Antenna Structures",
    "eraSpan": "1947 – Present",
    "diagram": "cellular-lte-evolution.svg",
    "diagramCaption": "Cellular hexagonal frequency reuse from 1G analog AMPS to 4G LTE OFDMA and 5G NR",
    "photo": "cell.webp",
    "photoCaption": "Multi-sector cellular antenna tower serving surrounding mobile handsets",
    "earlyOrigins": "Bell Labs proposed the hexagonal cellular frequency-reuse concept in 1947 so limited radio spectrum could serve millions of cars. First-generation analog AMPS launched commercially in 1983, followed by digital 2G GSM/CDMA, 3G mobile data, 4G LTE OFDMA, and 5G NR.",
    "timeline": [
      [
        "1947",
        "Cellular concept proposed",
        "Hexagonal cell grid enables frequency reuse across neighboring cities."
      ],
      [
        "1983",
        "1G AMPS commercial launch",
        "First US analog FM cellular network opens in Chicago on 800 MHz."
      ],
      [
        "1991",
        "2G GSM digital cellular",
        "TDMA digital voice and SMS text messaging replace analog channels."
      ],
      [
        "2009",
        "4G LTE OFDMA rollout",
        "All-IP broadband packet architecture scales to 5–20 MHz carriers."
      ],
      [
        "2019–Present",
        "5G NR mid-band & C-band",
        "Massive MIMO and beam-steered sub-6 GHz / mmWave antennas expand capacity."
      ]
    ],
    "howItWorks": {
      "band": "600 MHz, 700 MHz, 850 MHz, 1900 MHz PCS, 1700/2100 AWS, 2.5 GHz, 3.5–3.9 GHz C-band",
      "modulation": "OFDMA downlink (QPSK, 16/64/256-QAM) · SC-FDMA / DFT-s-OFDM uplink",
      "bandwidth": "5, 10, 15, or 20 MHz (LTE); up to 100 MHz (5G NR mid-band)",
      "range": "0.5–3 km dense urban; 10–35 km rural low-band towers",
      "encoding": "Synchronization signals (PSS/SSS), Master/System Information Blocks (MIB/SIB) broadcast unencrypted for cell discovery",
      "waterfall": "Broad, flat-topped rectangular mesa spanning 5–20 MHz with faint periodic vertical synchronization lines down the center.",
      "summary": "Cellular towers divide coverage into 120-degree sectors and transmit continuous reference and broadcast blocks so phones can measure signal quality, identify the carrier, and hand off seamlessly while moving."
    }
  },
  "core-jamming": {
    "subtitle": "GNSS Satellite Navigation Signals & Interference Monitoring",
    "eraSpan": "1960 – Present",
    "diagram": "gps-gnss-interference.svg",
    "diagramCaption": "Weak spread-spectrum GNSS signals below thermal noise vs. elevated interference floor",
    "photo": "gps.webp",
    "photoCaption": "Multi-constellation GNSS timing and navigation antenna installation",
    "earlyOrigins": "Satellite navigation began with the US Navy Transit Doppler system in 1960. The Navstar GPS constellation launched its first satellite in 1978, reached full operational capability in 1995, and opened full civilian accuracy when Selective Availability was turned off in May 2000.",
    "timeline": [
      [
        "1960",
        "Transit 1B launched",
        "First operational satellite navigation system uses VHF/UHF Doppler shifts."
      ],
      [
        "1978",
        "First Navstar GPS satellite",
        "Block I orbital test validates atomic-clock trilateration on L-band."
      ],
      [
        "1995",
        "GPS full operational status",
        "24 satellites provide continuous 3D worldwide positioning and timing."
      ],
      [
        "2000",
        "Civilian accuracy unlocked",
        "Selective Availability disabled, improving civilian fixes from 100 m to ~5 m."
      ],
      [
        "2010s–Present",
        "Multi-GNSS & integrity alerts",
        "Galileo, GLONASS, BeiDou, and ADS-B NIC monitoring map RF interference zones."
      ]
    ],
    "howItWorks": {
      "band": "L1: 1575.42 MHz · L2: 1227.60 MHz · L5: 1176.45 MHz (plus GLONASS/Galileo bands)",
      "modulation": "Direct-Sequence Spread Spectrum (DSSS) BPSK / BOC with Gold PRN codes",
      "bandwidth": "2.046 MHz main lobe (GPS L1 C/A); 20.46 MHz (L5)",
      "range": "20,200 km orbital slant range; received power around -130 dBm (below thermal noise)",
      "encoding": "1.023 Mcps PRN spreading code modulated with 50 bps navigation ephemeris & almanac",
      "waterfall": "Normally invisible beneath the noise floor on an unamplified SDR; interference appears as raised wideband noise humps or swept carriers across 1575 MHz.",
      "summary": "Because GPS satellites orbit 20,200 km away and transmit only ~50 W, signals arrive below thermal noise and rely on correlation gain. Even modest nearby in-band RF noise raises the noise floor and degrades aircraft or maritime navigation integrity."
    }
  },
  "x-faa-navaids": {
    "subtitle": "VOR, NDB & DME Ground-Based Aviation Radio Navigation",
    "eraSpan": "1928 – Present",
    "diagram": "vor-dme-ndb.svg",
    "diagramCaption": "VOR 30 Hz reference vs. variable phase radial measurement alongside DME slant-range pulses",
    "photo": "vor.webp",
    "photoCaption": "Ground-based VOR/TACAN navigation beacon facility on an airway",
    "earlyOrigins": "Early airmail pilots followed lighted beacons until low-frequency four-course radio ranges and Non-Directional Beacons (NDB) arrived in the late 1920s. VHF Omnidirectional Range (VOR) standardized worldwide in 1949, paired with Distance Measuring Equipment (DME) for bearing-and-distance airways.",
    "timeline": [
      [
        "1928",
        "Low-frequency radio ranges",
        "Four-course A/N Morse beams guide pilots through clouds along airways."
      ],
      [
        "1930s",
        "NDB & ADF compasses",
        "Medium-wave beacons let cockpit loop antennas point directly to stations."
      ],
      [
        "1949",
        "ICAO standardizes VOR",
        "VHF phase-comparison beacons eliminate LF thunderstorm static."
      ],
      [
        "1950s",
        "DME & VORTAC deployed",
        "UHF pulse transponders add slant-range distance in nautical miles."
      ],
      [
        "2016–Present",
        "Minimum Operational Network",
        "Core VOR/DME network retained as resilient backup to satellite RNAV."
      ]
    ],
    "howItWorks": {
      "band": "NDB: 190–535 kHz · VOR: 108.0–117.95 MHz · DME: 962–1213 MHz",
      "modulation": "NDB: AM + 400/1020 Hz Morse ID · VOR: AM (30 Hz) + 9960 Hz FM subcarrier · DME: Gaussian pulse pairs",
      "bandwidth": "NDB: 3 kHz · VOR: 25 kHz · DME: 1 MHz channels",
      "range": "40–130+ nautical miles depending on aircraft altitude and station service volume",
      "encoding": "3-letter Morse station ID every ~10 seconds; VOR phase angle equals magnetic radial (0°–359°)",
      "waterfall": "VOR displays a strong central carrier with symmetrical ±9.96 kHz FM sidebands and crisp Morse ID bursts; NDB shows a narrow carrier with twin tone sidebands.",
      "summary": "A VOR radiates an omnidirectional 30 Hz reference signal and a rotating 30 Hz directional pattern. The phase difference measured by an aircraft receiver directly indicates which magnetic radial from the station the aircraft is on."
    }
  },
  "sdr-sat": {
    "subtitle": "Amateur Radio Satellites & Orbital Doppler Tracking",
    "eraSpan": "1961 – Present",
    "diagram": "sat-doppler-pass.svg",
    "diagramCaption": "S-curve Doppler frequency shift as a low-Earth-orbit satellite approaches, peaks, and recedes",
    "photo": "satellite.webp",
    "photoCaption": "Orbital amateur radio satellite relaying VHF/UHF telemetry and voice passes",
    "earlyOrigins": "Just four years after Sputnik, volunteer hams built OSCAR-1 in 1961, broadcasting 'HI' in Morse code on 144.983 MHz. Subsequent OSCAR, AO-7, ISS repeaters, and CubeSat constellations brought linear SSB transponders, FM voice repeaters, and digital packet telemetry to backyard antennas.",
    "timeline": [
      [
        "1961",
        "OSCAR-1 launched",
        "World's first nongovernmental satellite transmits 2-meter Morse telemetry."
      ],
      [
        "1974",
        "AMSAT-OSCAR 7 (AO-7)",
        "Solar-powered linear transponder still operates decades after launch."
      ],
      [
        "1983",
        "First amateur radio on shuttle",
        "Space-to-Earth ham voice contacts begin with STS-9."
      ],
      [
        "2000",
        "ARISS aboard the ISS",
        "Permanent VHF/UHF voice repeater and APRS digipeater orbit Earth."
      ],
      [
        "2013–Present",
        "CubeSat & SDR era",
        "Dozens of FM, SSB, BPSK, and LoRa amateur CubeSats orbit in LEO."
      ]
    ],
    "howItWorks": {
      "band": "VHF 144–146 MHz (2 m) · UHF 435–438 MHz (70 cm) · S-band 2.4 GHz",
      "modulation": "Narrowband FM, SSB/CW linear transponders, AFSK/GMSK/BPSK telemetry",
      "bandwidth": "3 kHz (SSB/CW) to 15 kHz (FM voice / 9600 bps FSK)",
      "range": "500–2,500 km horizon-to-horizon pass footprint lasting 8–15 minutes",
      "encoding": "Two-Line Element (TLE) SGP4 orbit prediction + real-time Doppler tuning correction",
      "waterfall": "Signals trace a graceful diagonal S-curve drifting downward in frequency (up to ±10 kHz at 435 MHz) from acquisition to loss of signal.",
      "summary": "Because LEO satellites travel around 7.5 km/s, relative velocity compresses the radio wave during approach and stretches it while receding. Tracking software predicts the orbit and continuously retunes the SDR to keep the signal centered."
    }
  },
  "sdr-adsb": {
    "subtitle": "1090 MHz Mode-S & ADS-B Aircraft Transponders",
    "eraSpan": "1940s – Present",
    "diagram": "adsb-1090es-frame.svg",
    "diagramCaption": "1090 MHz Extended Squitter 112-bit PPM frame structure with 8-microsecond preamble",
    "photo": "aircraft.webp",
    "photoCaption": "Commercial aircraft broadcasting 1090 MHz ADS-B position and telemetry squitters",
    "earlyOrigins": "Aircraft transponders evolved from World War II IFF radar identifiers into civil Mode A/C altitude replies and 1980s Mode-S selective interrogation. In the 2000s, Extended Squitter (1090ES) added unprompted GNSS position broadcasts, becoming mandatory in controlled US and European airspace by 2020.",
    "timeline": [
      [
        "1940s",
        "WWII IFF transponders",
        "Airborne radar responders distinguish friendly aircraft on scope."
      ],
      [
        "1950s",
        "Civil Mode A/C SSR",
        "1030 MHz ground interrogations elicit 4-digit squawk and pressure altitude."
      ],
      [
        "1980s",
        "Mode-S 24-bit ICAO address",
        "Each airframe receives a unique hex identifier and CRC-protected frames."
      ],
      [
        "2003",
        "1090ES ADS-B standardized",
        "Aircraft spontaneously broadcast GPS lat/lon, velocity, and callsign twice per second."
      ],
      [
        "2020",
        "Global airspace mandates",
        "ADS-B Out required across major US/EU airspace; RTL-SDR feeds map skies worldwide."
      ]
    ],
    "howItWorks": {
      "band": "1090.0 MHz (L-band Secondary Surveillance Radar reply frequency)",
      "modulation": "Pulse Position Modulation (PPM) at 1 Mbps (1 microsecond per bit)",
      "bandwidth": "~2 MHz occupied bandwidth (2.0–2.4 MSPS SDR sample rate)",
      "range": "100–400 km line of sight to high-altitude airliners at FL350+",
      "encoding": "8 µs 4-pulse preamble + 56-bit or 112-bit Downlink Format (DF17) frame with 24-bit CRC",
      "waterfall": "Dense blizzard of ultra-short 120-microsecond horizontal ticks clustered around 1090.0 MHz.",
      "summary": "Every aircraft transponder transmits unencrypted 112-bit bursts containing its 24-bit ICAO hex code, Compact Position Reporting (CPR) coordinates, barometric altitude, and groundspeed—allowing a modest SDR dongle to plot traffic in real time."
    }
  },
  "sdr-uat": {
    "subtitle": "978 MHz Universal Access Transceiver & FIS-B Weather",
    "eraSpan": "1996 – Present",
    "diagram": "uat-978-fisb.svg",
    "diagramCaption": "978 MHz 1-second frame split between ground FIS-B weather uplinks and aircraft ADS-B slots",
    "photo": "helicopter.webp",
    "photoCaption": "General aviation rotorcraft operating below 18,000 ft on 978 MHz UAT",
    "earlyOrigins": "To prevent congestion on 1090 MHz from general aviation aircraft flying below 18,000 feet, the FAA developed the Universal Access Transceiver (UAT) on 978 MHz in the late 1990s. UAT pairs aircraft ADS-B Out with free subscription-free FIS-B NEXRAD radar, METARs, and TFRs from ground towers.",
    "timeline": [
      [
        "1996",
        "UAT concept & Capstone trials",
        "Alaska Capstone project tests 978 MHz data links for terrain and weather safety."
      ],
      [
        "2002",
        "FAA selects dual-link ADS-B",
        "1090ES for high-altitude/international jets; 978 MHz UAT for US GA below FL180."
      ],
      [
        "2009",
        "RTCA DO-282B standard",
        "Finalizes UAT frame timing, Reed-Solomon FEC, and FIS-B weather product formats."
      ],
      [
        "2014",
        "Nationwide Ground Based Transceivers",
        "Over 600 US ground stations broadcast free FIS-B radar and TIS-B traffic."
      ],
      [
        "2020–Present",
        "Dual-band SDR reception",
        "978 MHz SDR decoders give pilots and enthusiasts live radar and GA traffic."
      ]
    ],
    "howItWorks": {
      "band": "978.0 MHz (US airspace below 18,000 ft MSL)",
      "modulation": "Binary Continuous-Phase FSK (CPFSK) at 1.041667 Mbps (±312.5 kHz shift)",
      "bandwidth": "~1.3 MHz occupied bandwidth (2.083334 MSPS ideal SDR sample rate)",
      "range": "50–180 km air-to-ground; ground tower FIS-B depends on line of sight to nearest GBT",
      "encoding": "1-second GPS-synchronized frame: 176 ms Ground Segment (FIS-B) + 800 ms ADS-B Segment with Reed-Solomon FEC",
      "waterfall": "Rhythmic 1-second cadence of chunky ground uplink blocks followed by scattered short aircraft pulses centered on 978 MHz.",
      "summary": "UAT divides each GPS-aligned second into a ground broadcast window (carrying NEXRAD weather mosaics, METARs, TAFs, and NOTAMs) and an aircraft window where general aviation planes transmit position bursts."
    }
  },
  "sdr-acars": {
    "subtitle": "Aircraft Communications Addressing & Reporting System / VDL2",
    "eraSpan": "1978 – Present",
    "diagram": "acars-vdl2-datalink.svg",
    "diagramCaption": "Legacy 2.4 kbps AM-MSK ACARS bursts vs. 31.5 kbps D8PSK VDL Mode 2 air-ground frames",
    "photo": "aircraft.webp",
    "photoCaption": "Airliner exchanging flight-plan, weather, and maintenance text over VHF data links",
    "earlyOrigins": "Before 1978, pilots read out departure, off-ground, on-ground, and in-gate times over congested VHF voice channels. ARINC launched ACARS in July 1978 to automate telex-style text messages over VHF AM, and in the 2000s aviation added VDL Mode 2 for 13x faster digital CPDLC air-traffic messaging.",
    "timeline": [
      [
        "1978",
        "ACARS enters airline service",
        "Automated 2400 bps VHF telex replaces routine voice position calls."
      ],
      [
        "1980s",
        "Global VHF & satellite expansion",
        "ARINC and SITA build worldwide ground receiver networks plus Satcom/HFDL links."
      ],
      [
        "1990s",
        "FANS-1/A oceanic datalink",
        "Flight management computers exchange clearances and weather via ACARS."
      ],
      [
        "2001",
        "VDL Mode 2 standardized",
        "31.5 kbps D8PSK modulation on 136.975 MHz carries CPDLC and higher-volume ACARS."
      ],
      [
        "2015–Present",
        "Multi-channel SDR decoding",
        "One wideband RTL-SDR monitors all VHF ACARS and VDL2 frequencies simultaneously."
      ]
    ],
    "howItWorks": {
      "band": "ACARS: 129.125–131.550 MHz (US/Global) · VDL2: 136.650–136.975 MHz (VHF Airband)",
      "modulation": "ACARS: AM with 2400 bps MSK audio tones (1200/2400 Hz) · VDL2: 31.5 kbps D8PSK",
      "bandwidth": "25 kHz VHF airband channels",
      "range": "150–350 km air-to-ground line of sight; 30–80 km from ground stations",
      "encoding": "ASCII text blocks with aircraft registration, flight number, label code, and CRC checksum",
      "waterfall": "Brief 0.2–0.8 second sharp rectangular bursts popping up on fixed 25 kHz airband channels; VDL2 bursts look wider and denser.",
      "summary": "ACARS acts like SMS for airliners, sending short text messages for gate assignments, weather reports, and automatic position pings. VDL2 uses phase-shift keying to carry much faster air-traffic clearances and aircraft telemetry."
    }
  },
  "sdr-ais": {
    "subtitle": "Maritime Automatic Identification System (VHF Ship Transponders)",
    "eraSpan": "1990s – Present",
    "diagram": "ais-sotdma-maritime.svg",
    "diagramCaption": "Dual-channel 161.975 / 162.025 MHz Self-Organized TDMA 2,250-slot-per-minute timing grid",
    "photo": "ship.webp",
    "photoCaption": "Ocean-going vessel broadcasting VHF AIS identity, course, and speed packets",
    "earlyOrigins": "Following maritime collision investigations in the 1980s–90s, the IMO and ITU developed AIS so vessels could automatically see each other's name, MMSI, heading, and rate of turn around blind river bends and fog. Mandatory Class A carriage began in 2002–2004, followed by Class B for pleasure craft.",
    "timeline": [
      [
        "1990s",
        "SOTDMA protocol invented",
        "Self-organizing time-slot sharing avoids ship-to-ship packet collisions without a central tower."
      ],
      [
        "1998",
        "ITU-R M.1371 standard",
        "Allocates marine VHF channels 87B (161.975 MHz) and 88B (162.025 MHz)."
      ],
      [
        "2002–2004",
        "SOLAS Class A mandate",
        "All passenger ships and cargo vessels ≥300 GT must broadcast AIS continuously."
      ],
      [
        "2006",
        "Class B & Aids to Navigation",
        "Lower-power transponders expand AIS to fishing boats, yachts, and buoys."
      ],
      [
        "2008–Present",
        "Satellite AIS (S-AIS)",
        "LEO constellations receive ship VHF bursts over open oceans far from shore."
      ]
    ],
    "howItWorks": {
      "band": "AIS-1: 161.975 MHz (Ch 87B) · AIS-2: 162.025 MHz (Ch 88B)",
      "modulation": "9600 bps Gaussian Minimum Shift Keying (GMSK) over FM",
      "bandwidth": "25 kHz per channel (50 kHz separation lets one SDR capture both)",
      "range": "20–60 km ship-to-shore over water; 100+ km during marine tropospheric ducting",
      "encoding": "HDLC framed 256-bit bursts in 26.67 ms SOTDMA slots (2,250 slots/min) carrying MMSI, lat/lon, SOG, COG",
      "waterfall": "Crisp twin columns of ultra-brief 26 ms digital 'chirp' ticks alternating across 161.975 and 162.025 MHz.",
      "summary": "Every ship listens for one minute to map occupied time slots, then reserves empty 26.67 ms slots to transmit its GPS position, speed, destination, and MMSI every 2 to 180 seconds depending on speed."
    }
  },
  "sdr-aprs": {
    "subtitle": "Automatic Packet Reporting System & Amateur Digital Beacons",
    "eraSpan": "1982 – Present",
    "diagram": "aprs-ax25-packet.svg",
    "diagramCaption": "AX.25 Bell 202 1200-baud AFSK packet path from mobile radio through digipeater and iGate",
    "photo": "ham.webp",
    "photoCaption": "Amateur radio VHF packet station relaying GPS position and weather telemetry",
    "earlyOrigins": "Amateur packet radio grew from Tucson Amateur Packet Radio (TAPR) TNCs in 1982 using the AX.25 protocol. In 1992, Bob Bruninga (WB4APR) created APRS for real-time tactical mapping of mobile hams, weather stations, balloons, and emergency messaging on a single shared VHF frequency.",
    "timeline": [
      [
        "1982",
        "AX.25 amateur packet radio",
        "Terminal Node Controllers bring error-checked digital frames to 2-meter FM."
      ],
      [
        "1992",
        "APRS introduced",
        "Unconnected UI frames broadcast real-time GPS positions, weather, and tactical bulletins."
      ],
      [
        "1997",
        "APRS-IS internet backbone",
        "iGates bridge local RF digipeaters into a unified global real-time map."
      ],
      [
        "2000",
        "ISS APRS digipeater",
        "Space station relays 145.825 MHz packet beacons across continents."
      ],
      [
        "2017–Present",
        "LoRa APRS & FT8/JS8 hybrids",
        "Low-power LoRa trackers and HF weak-signal grids complement classic 1200-baud AFSK."
      ]
    ],
    "howItWorks": {
      "band": "144.390 MHz (North America) · 144.800 MHz (Europe) · 145.825 MHz (ISS)",
      "modulation": "1200 bps Bell 202 AFSK (1200 Hz / 2200 Hz tones) over Narrowband FM",
      "bandwidth": "12.5–15 kHz VHF FM channel",
      "range": "15–80 km direct; 150–400 km via WIDE1-1,WIDE2-1 mountain digipeaters",
      "encoding": "AX.25 Unnumbered Information (UI) frames with callsign, SSID, path, coordinates, and telemetry",
      "waterfall": "Distinctive 0.3–1.0 second 'braaap' burst with twin FM audio sidebands on 144.390 MHz.",
      "summary": "APRS stations transmit short, unacknowledged AX.25 packets containing GPS coordinates, weather readings, or short messages. Mountain-top digipeaters hear and repeat packets while internet iGates log them to global maps."
    }
  },
  "sdr-hd": {
    "subtitle": "HD Radio — In-Band On-Channel (IBOC) Hybrid Digital FM",
    "eraSpan": "1991 – Present",
    "diagram": "hd-radio-iboc.svg",
    "diagramCaption": "Analog FM center spectrum flanked symmetrically by digital OFDM HD Radio sidebands",
    "photo": "broadcast.webp",
    "photoCaption": "Hybrid analog/digital FM broadcast transmitter radiating IBOC sidebands",
    "earlyOrigins": "While Europe built separate Band III DAB multiplexes, US broadcasters wanted digital audio without losing their existing FM dial positions. In-Band On-Channel (IBOC) development began in 1991, won FCC approval in 2002, and launched commercially as HD Radio with multi-program subchannels (HD1–HD4).",
    "timeline": [
      [
        "1991",
        "IBOC concept proposed",
        "Engineers design digital sidebands tucked beside existing analog FM carriers."
      ],
      [
        "2002",
        "FCC authorizes IBOC",
        "Hybrid digital broadcasting approved for US AM and FM stations."
      ],
      [
        "2005",
        "HD2/HD3 multicasting begins",
        "Statistical multiplexing allows up to four distinct audio streams per FM station."
      ],
      [
        "2010",
        "Digital power boost approved",
        "FCC allows -14 to -10 dBc sideband power to improve indoor and mobile reception."
      ],
      [
        "2017–Present",
        "Open-source SDR decoding",
        "Software decoders like nrsc5 let RTL-SDR users receive HD audio, album art, and traffic."
      ]
    ],
    "howItWorks": {
      "band": "88.1–107.9 MHz FM broadcast band (North America & Mexico)",
      "modulation": "OFDM digital sidebands (QPSK) positioned ±129 to ±198 kHz around the analog FM carrier",
      "bandwidth": "~400 kHz total hybrid footprint (analog center + upper & lower digital blocks)",
      "range": "35–80 km line of sight (slightly tighter than analog fringe due to digital cliff)",
      "encoding": "NRSC-5 standard, HDC audio codec, PAD metadata, album cover art, and tower coordinates",
      "waterfall": "Unmistakable 'goalpost' silhouette: a wavy analog FM center flanked by two crisp, flat-topped vertical digital pillars on each side.",
      "summary": "HD Radio places hundreds of narrow OFDM subcarriers just outside the analog FM signal so legacy radios ignore them while digital receivers decode CD-like audio, extra subchannels, and live artist/weather graphics."
    }
  },
  "sdr-mesh": {
    "subtitle": "Local Over-the-Air LoRa Mesh Nodes (868 / 906.875 / 915 MHz)",
    "eraSpan": "2009 – Present",
    "diagram": "lora-css-mesh.svg",
    "diagramCaption": "Direct RF LoRa chirp reception, SNR/RSSI measurement, and hop-count routing",
    "photo": "mesh.webp",
    "photoCaption": "Handheld and rooftop LoRa transceivers forming a local off-grid mesh",
    "earlyOrigins": "Local unlicensed ISM packet radio evolved from 1990s FSK telemetry modules into Semtech's SX127x (2013) and SX126x (2018) LoRa transceivers. Paired with low-power microcontrollers, community builders created local off-grid messaging meshes that work even when cell towers and power grids fail.",
    "timeline": [
      [
        "2013",
        "SX1276 LoRa chip released",
        "Sub-GHz chirp transceiver brings -148 dBm sensitivity to hobbyist boards."
      ],
      [
        "2018",
        "SX1262 low-power generation",
        "Half the receive current makes solar-powered hilltop nodes practical year-round."
      ],
      [
        "2020",
        "Meshtastic firmware launch",
        "Zero-config LongFast preset on 906.875 MHz unites local nodes automatically."
      ],
      [
        "2023",
        "Node telemetry & traceroute",
        "Battery, environment sensors, and hop-by-hop RF path diagnostics added."
      ],
      [
        "2024–Present",
        "MeshCore & SDR sniffing",
        "Alternative routing firmwares and SDR LoRa demodulators expand local monitoring."
      ]
    ],
    "howItWorks": {
      "band": "US/AU: 902–928 MHz (slot 20 = 906.875 MHz) · EU: 869.525 MHz · 433 MHz",
      "modulation": "LoRa CSS (LongFast = SF11, BW 250 kHz, CR 4/5)",
      "bandwidth": "250 kHz (LongFast) or 125 kHz (LongSlow / MediumFast)",
      "range": "2–15 km ground level; 40–150+ km from elevated rooftops or ridges",
      "encoding": "Preamble chirps + sync word + header + AES-encrypted Protobuf payload + CRC",
      "waterfall": "Bright, crisp 250 kHz-wide rectangular flashes lasting ~0.3–1.2 seconds with subtle diagonal chirp texture.",
      "summary": "When your local SDR or paired LoRa radio listens on the regional preset frequency, it measures exact SNR and RSSI of every directly heard node and plots neighboring hops without relying on the internet."
    }
  },
  "sdr-sitemesh": {
    "subtitle": "Browser-Connected USB / Bluetooth Mesh Radios",
    "eraSpan": "2020 – Present",
    "diagram": "mqtt-mesh-bridge.svg",
    "diagramCaption": "Direct Web Serial / Web Bluetooth radio link feeding live over-the-air node packets",
    "photo": "mesh.webp",
    "photoCaption": "Connected LoRa mesh radio streaming live node positions and RF metrics",
    "earlyOrigins": "Early packet radios required RS-232 serial cables and command-line terminal programs. Modern Web Serial and Web Bluetooth APIs allow browsers to talk directly to USB-C or BLE LoRa nodes, turning any laptop or tablet into a live mesh station.",
    "timeline": [
      [
        "1980s",
        "RS-232 TNC terminals",
        "Packet radios tethered to desktop PCs over 9600-baud serial ports."
      ],
      [
        "2015",
        "Web Bluetooth specification",
        "Browsers gain secure user-approved access to nearby BLE peripherals."
      ],
      [
        "2020",
        "Web Serial API arrives",
        "Direct USB-C serial connections eliminate native driver installs."
      ],
      [
        "2021",
        "Meshtastic Protobuf client API",
        "Structured binary framing exposes nodes, messages, and channel config to web apps."
      ],
      [
        "2024–Present",
        "Live browser mesh maps",
        "Connected radios plot real-time RF neighbors, hop counts, and battery telemetry."
      ]
    ],
    "howItWorks": {
      "band": "Over-the-air ISM LoRa (906.875 / 868 MHz) + USB Serial or 2.4 GHz BLE host link",
      "modulation": "LoRa CSS on air; 115200 bps framed serial or BLE GATT characteristics to browser",
      "bandwidth": "250 kHz RF channel; sub-10 kbps control stream to host",
      "range": "Local RF coverage of the connected radio's antenna",
      "encoding": "0x94 0xC3 framed Protobuf FromRadio / ToRadio packets",
      "waterfall": "Matches local LoRa CSS bursts on the configured region frequency.",
      "summary": "Plugging a Meshtastic or MeshCore device into USB or pairing over Bluetooth streams every heard over-the-air packet directly into the map, distinguishing direct 0-hop RF neighbors from multi-hop relays."
    }
  },
  "sdr-dispatch": {
    "subtitle": "Digital Land Mobile Radio GPS (P25, DMR, NXDN & TETRA)",
    "eraSpan": "1995 – Present",
    "diagram": "trunked-scanner.svg",
    "diagramCaption": "Digital LMR TDMA/FDMA voice and embedded GPS location data bursts",
    "photo": "handheld.webp",
    "photoCaption": "Digital land-mobile handheld transceiver with integrated GPS location reporting",
    "earlyOrigins": "In the 1990s, public safety and commercial fleets migrated from analog FM to narrowband digital standards—APCO P25 in North America, TETRA in Europe, and DMR/NXDN for business and amateur use. Built-in GPS chips allowed radios to report unit locations on the same narrow channels.",
    "timeline": [
      [
        "1995",
        "APCO P25 Phase I & TETRA",
        "First digital public-safety LMR standards introduce vocoders and data packets."
      ],
      [
        "2005",
        "ETSI DMR & NXDN ratified",
        "2-slot TDMA (DMR) and 6.25 kHz FDMA (NXDN) double spectrum efficiency."
      ],
      [
        "2008",
        "LRRP / LIP GPS telemetry",
        "Radios embed periodic GPS coordinates into idle timeslots or call headers."
      ],
      [
        "2012",
        "P25 Phase II TDMA",
        "Two-slot 12.5 kHz channels double capacity for large metro systems."
      ],
      [
        "2018–Present",
        "SDR digital voice decoders",
        "Open-source SDR software decodes unencrypted LMR voice and GPS telemetry."
      ]
    ],
    "howItWorks": {
      "band": "VHF (136–174 MHz), UHF (400–512 MHz), 700/800/900 MHz LMR allocations",
      "modulation": "4-level FSK (C4FM / DMR / NXDN) or π/4-DQPSK (TETRA / P25 Phase II)",
      "bandwidth": "6.25 kHz (NXDN), 12.5 kHz (P25/DMR), 25 kHz (TETRA 4-slot)",
      "range": "10–50 km through regional repeater infrastructure",
      "encoding": "LRRP, LIP, or Tier-II/III data headers carrying unit ID, talkgroup, and lat/lon",
      "waterfall": "Crisp, narrow 12.5 kHz rectangular digital columns with uniform spectral energy—no analog voice ripples.",
      "summary": "Digital land-mobile radios digitize speech into low-bitrate frames and interleave short GPS location packets (LRRP/LIP) so dispatch centers can track vehicles and personnel on the same narrowband channel."
    }
  },
  "sdr-meter": {
    "subtitle": "Utility Automatic Meter Reading (AMR / ERT) Telemetry",
    "eraSpan": "1986 – Present",
    "diagram": "utility-amr-ert.svg",
    "diagramCaption": "Frequency-hopping 910–920 MHz ERT OOK/Manchester short telemetry bursts",
    "photo": "meter.webp",
    "photoCaption": "Residential utility meter equipped with unlicensed ISM telemetry transmitter",
    "earlyOrigins": "To replace manual door-to-door meter walks, Itron introduced the Encoder Receiver Transmitter (ERT) in 1986. Utility vans drove through neighborhoods collecting low-power 900 MHz consumption broadcasts; modern AMI networks added fixed collector poles and mesh relays.",
    "timeline": [
      [
        "1986",
        "First ERT radio meters",
        "Battery-powered 900 MHz transmitters broadcast consumption to drive-by vans."
      ],
      [
        "1990s",
        "SCM & IDM protocols spread",
        "Standard Consumption Messages roll out across electric, gas, and water utilities."
      ],
      [
        "2000s",
        "Fixed-network AMI collectors",
        "Pole-mounted gateways collect hourly readings without drive-by trucks."
      ],
      [
        "2013",
        "rtlamr open-source decoder",
        "Homeowners use RTL-SDR dongles to monitor their own utility usage locally."
      ],
      [
        "2020–Present",
        "Smart-grid 900 MHz mesh",
        "Bi-directional RF mesh meters coexist alongside millions of legacy SCM beacons."
      ]
    ],
    "howItWorks": {
      "band": "902–928 MHz unlicensed US ISM band (mostly 910–920 MHz)",
      "modulation": "On-Off Keying (OOK) or 2-FSK with Manchester bit encoding",
      "bandwidth": "~100–300 kHz per hop across pseudo-random ISM frequencies",
      "range": "50–500 meters (low-power battery-saving bursts, 10+ year cell life)",
      "encoding": "SCM, SCM+, IDM, or R900 frames containing meter ID, commodity type, and cumulative reading",
      "waterfall": "Scattered, ultra-short dots hopping unpredictably across 910–920 MHz every 30–60 seconds.",
      "summary": "To conserve battery for over a decade, AMR meters wake briefly every half-minute, transmit a millisecond-long consumption packet on a random 900 MHz ISM frequency, and immediately return to deep sleep."
    }
  },
  "sdr-sonde": {
    "subtitle": "400–406 MHz Meteorological Weather Balloon Radiosondes",
    "eraSpan": "1929 – Present",
    "diagram": "radiosonde-403mhz.svg",
    "diagramCaption": "Balloon ascent to ~30 km stratosphere transmitting 403 MHz GPS, temp, and pressure frames",
    "photo": "balloon.webp",
    "photoCaption": "Upper-air weather balloon carrying a compact 403 MHz telemetry radiosonde",
    "earlyOrigins": "Before radio telemetry, meteorologists had to retrieve falling kites or balloons to read inked barographs. In January 1929, Robert Bureau and Pavel Molchanov pioneered the first radio-equipped weather balloons, and today ~800 stations worldwide launch sondes twice daily at 00:00 and 12:00 UTC.",
    "timeline": [
      [
        "1929",
        "First radiosonde flights",
        "Balloon-borne shortwave transmitters relay upper-air temperature live."
      ],
      [
        "1940s",
        "Global synoptic launch network",
        "Coordinated twice-daily 00Z/12Z soundings feed numerical weather forecasts."
      ],
      [
        "1970s",
        "403 MHz & 1680 MHz solid-state",
        "Transistorized sondes track wind via Omega/LORAN navigation signals."
      ],
      [
        "2000s",
        "GPS digital sondes (RS92/RS41)",
        "Onboard GNSS receivers measure 3D wind profiles with centimeter precision."
      ],
      [
        "2018–Present",
        "SDR sonde tracking networks",
        "Hobbyists decode RS41, DFM, and LMS6 balloons up to 300 km away."
      ]
    ],
    "howItWorks": {
      "band": "400.05–406.0 MHz Meteorological Aids (MetAids) band",
      "modulation": "4800 bps GFSK (Vaisala RS41) or 2500 bps FSK (DFM / LMS6)",
      "bandwidth": "6–12 kHz narrowband digital telemetry",
      "range": "150–400 km line of sight once the balloon climbs above 15–30 km altitude",
      "encoding": "1-second Reed-Solomon error-corrected frames with GPS lat/lon/alt, temperature, humidity, and pressure",
      "waterfall": "Clean, steady narrow vertical carrier stripe (often with gentle 1 Hz modulation pulses) drifting very slowly as temperature changes.",
      "summary": "Carried to 30+ km by a latex hydrogen or helium balloon, a lightweight 50 mW radiosonde transmits 1-second digital telemetry frames. Because it sits so high above the horizon, a simple VHF/UHF SDR antenna hears it hundreds of kilometers away."
    }
  },
  "sdr-lte": {
    "subtitle": "LTE Broadcast Cells & Wireless Emergency Alerts (WEA / ETWS)",
    "eraSpan": "2006 – Present",
    "diagram": "cellular-lte-evolution.svg",
    "diagramCaption": "LTE OFDMA downlink grid with System Information Blocks (SIB10/11/12) for cell-wide alerts",
    "photo": "cell.webp",
    "photoCaption": "LTE base station broadcasting cell synchronization and emergency alert blocks",
    "earlyOrigins": "Following major disasters where congested voice networks delayed warnings, the 2006 WARN Act mandated cell-broadcast emergency alerts. Standardized inside 3GPP LTE as ETWS (earthquake/tsunami) and CMAS/WEA (SIB10–SIB12), alerts reach every phone in a cell simultaneously without needing a voice or data session.",
    "timeline": [
      [
        "2006",
        "WARN Act passed in US",
        "Mandates geographically targeted broadcast emergency alerts to mobile phones."
      ],
      [
        "2008",
        "3GPP Release 8 LTE frozen",
        "Defines OFDMA physical layer and broadcast System Information Blocks."
      ],
      [
        "2012",
        "WEA 1.0 nationwide launch",
        "90-character amber, severe weather, and presidential cell broadcasts go live."
      ],
      [
        "2019",
        "WEA 2.0 geotargeting",
        "360-character bilingual alerts with polygon precision down to 0.1 miles."
      ],
      [
        "2023–Present",
        "5G NR & SDR cell scanning",
        "Receive-only SDR tools inspect unencrypted PSS/SSS/MIB/SIB broadcast headers."
      ]
    ],
    "howItWorks": {
      "band": "700 MHz (Bands 12/13/14/17), 850 MHz (B5), 1900 MHz (B2), 2100 MHz (B4/66)",
      "modulation": "OFDMA downlink with 15 kHz subcarrier spacing; QPSK on broadcast channels",
      "bandwidth": "1.4, 3, 5, 10, 15, or 20 MHz channel widths",
      "range": "2–25 km per macro cell tower depending on band and terrain",
      "encoding": "Unencrypted PSS/SSS synchronization, MIB, and SIB1–SIB12 broadcast control messages",
      "waterfall": "Sharp-edged wide rectangular plateau with a distinct bright 1.08 MHz core strip carrying synchronization and broadcast channels.",
      "summary": "Even without a SIM card or decryption, LTE towers continuously broadcast unencrypted cell identity and emergency alert blocks (SIB10–12) so every handset in range wakes up immediately during severe weather or public-safety emergencies."
    }
  },
  "sdr-range": {
    "subtitle": "Receiver Coverage Rings & Farthest Decoded Signal Diagnostics",
    "eraSpan": "1901 – Present",
    "diagram": "receiver-range-share.svg",
    "diagramCaption": "Radio horizon geometry, antenna gain vs. coax loss, and azimuth reception footprint",
    "photo": "receiver.webp",
    "photoCaption": "Elevated SDR antenna installation measuring maximum line-of-sight reception range",
    "earlyOrigins": "Since Marconi's first coastal stations, operators have plotted range rings and reception logs to test antenna height, feedline loss, and terrain shadows. Modern SDRs automate this by computing great-circle distance and azimuth to every decoded aircraft, ship, balloon, or mesh node.",
    "timeline": [
      [
        "1901",
        "First field-strength logs",
        "Early wireless operators chart maximum reception miles over land vs. sea."
      ],
      [
        "1930s",
        "Radio horizon formula (4/3 Earth)",
        "Atmospheric refraction extends VHF/UHF line of sight ~15% past optical horizon."
      ],
      [
        "1970s",
        "Automated VHF propagation beacons",
        "Fixed reference transmitters reveal tropospheric ducting openings."
      ],
      [
        "2013",
        "ADS-B polar range plots",
        "Real-time aircraft plots expose exact local terrain obstructions around an antenna."
      ],
      [
        "2020–Present",
        "Multi-mode SDR range diagnostics",
        "Live range rings compare local performance across 1090, 978, 403, 162, and 906 MHz."
      ]
    ],
    "howItWorks": {
      "band": "All monitored bands (HF through 2.4+ GHz)",
      "modulation": "Receiver-agnostic metric derived from decoded position packets",
      "bandwidth": "Depends on active decoder (12.5 kHz to 2.4 MHz)",
      "range": "d(km) ≈ 4.12 × (√h_rx + √h_tx) for standard VHF/UHF atmospheric refraction",
      "encoding": "Haversine great-circle distance and bearing from configured receiver coordinates",
      "waterfall": "Higher signal-to-noise ratio (SNR) on distant contacts confirms low coax loss, clean filtering, and clear horizon.",
      "summary": "Placing your receiver location draws concentric distance rings and tracks the farthest decoded contact in every direction, instantly revealing whether a hill, building, or noisy power supply is limiting reception."
    }
  },
  "sdr-hfspots": {
    "subtitle": "HF Ionospheric Skywave Propagation & Weak-Signal Modes (FT8 / WSPR / CW)",
    "eraSpan": "1921 – Present",
    "diagram": "hf-skywave-ft8.svg",
    "diagramCaption": "Multi-hop F2-layer ionospheric refraction carrying milliwatt WSPR and FT8 signals worldwide",
    "photo": "hf.webp",
    "photoCaption": "Shortwave HF antenna array bouncing signals off the ionosphere across oceans",
    "earlyOrigins": "Regulators originally banished amateurs to 'useless' wavelengths below 200 meters (above 1.5 MHz), until the 1921–1923 Transatlantic Tests proved shortwaves bounce off the ionosphere around the globe. A century later, Joe Taylor's WSJT suite (WSPR 2008, FT8 2017) unlocked global contacts at signals far below human hearing.",
    "timeline": [
      [
        "1921–1923",
        "Transatlantic shortwave breakthrough",
        "Amateurs span the Atlantic on HF, launching global shortwave communications."
      ],
      [
        "1925",
        "Ionosphere layers measured",
        "Vertical pulse sounding confirms E and F reflecting layers 100–400 km up."
      ],
      [
        "1950s",
        "SSB & RTTY modernize HF",
        "Single Sideband triples talk power over AM; teleprinters automate text."
      ],
      [
        "2008",
        "WSPR propagation network",
        "2-minute milliwatt beacons map real-time global HF openings down to -28 dB SNR."
      ],
      [
        "2017–Present",
        "FT8 revolutionizes weak-signal HF",
        "15-second 8-FSK synchronized bursts enable reliable worldwide QSOs on modest wires."
      ]
    ],
    "howItWorks": {
      "band": "HF Amateur Bands: 1.8, 3.5, 7, 10, 14, 18, 21, 24, 28 MHz (160 m – 10 m)",
      "modulation": "FT8: 8-GFSK (50 Hz wide) · WSPR: 4-FSK (6 Hz wide) · CW: On-Off Keyed Morse",
      "bandwidth": "6 Hz (WSPR), 50 Hz (FT8), 100–500 Hz (CW) inside a 3 kHz USB passband",
      "range": "500 to 20,000 km via single- and multi-hop E/F-layer ionospheric skywave",
      "encoding": "LDPC forward error correction (FT8/WSPR) with UTC-locked 15 s or 120 s intervals & Maidenhead grid squares",
      "waterfall": "Neat 3 kHz band packed with dozens of razor-thin vertical ribbons that start and stop in lockstep every 15 seconds (FT8).",
      "summary": "Solar ultraviolet radiation ionizes the upper atmosphere, bending HF radio waves back to Earth thousands of kilometers away. Weak-signal digital modes pack callsigns and grid squares into ultra-narrow synchronized tones that decode even when completely inaudible."
    }
  },
  "sdr-repeaters": {
    "subtitle": "VHF & UHF Amateur Radio Repeaters (FM, DMR, D-STAR & Fusion)",
    "eraSpan": "1958 – Present",
    "diagram": "repeater-duplex-ctcss.svg",
    "diagramCaption": "Full-duplex cavity filter split separating input receive frequency from high-power output",
    "photo": "repeater.webp",
    "photoCaption": "Hilltop amateur radio repeater tower extending handheld coverage across counties",
    "earlyOrigins": "Handheld VHF radios struggle past a few kilometers in hilly terrain. In the late 1950s, amateur clubs mounted surplus commercial base stations on mountaintops to receive on one frequency and simultaneously rebroadcast on another—growing into nationwide linked FM and digital voice networks.",
    "timeline": [
      [
        "1958",
        "First amateur VHF repeaters",
        "Hilltop vacuum-tube stations extend mobile 2-meter FM across entire valleys."
      ],
      [
        "1970s",
        "Standard offsets & CTCSS tones",
        "±600 kHz (2 m) and ±5 MHz (70 cm) splits plus PL tones prevent false keying."
      ],
      [
        "1990s",
        "IRLP & EchoLink VoIP linking",
        "Internet bridges connect local analog repeaters to stations worldwide."
      ],
      [
        "2001",
        "D-STAR digital voice",
        "First purpose-built amateur digital voice & callsign-routing repeater standard."
      ],
      [
        "2013–Present",
        "DMR & Yaesu System Fusion",
        "Two-slot TDMA DMR talkgroups and C4FM Fusion link thousands of regional sites."
      ]
    ],
    "howItWorks": {
      "band": "52 MHz (6 m), 144–148 MHz (2 m), 222 MHz (1.25 m), 420–450 MHz (70 cm)",
      "modulation": "Analog NFM (±5 kHz), DMR 2-slot TDMA, D-STAR GMSK, System Fusion C4FM",
      "bandwidth": "12.5–25 kHz channels with standard duplex TX/RX frequency offsets",
      "range": "30–120 km radius depending on tower elevation and surrounding terrain",
      "encoding": "Sub-audible CTCSS (67–254 Hz) / DCS access tones, or digital Color Code / Talkgroup / Callsign headers",
      "waterfall": "Steady narrow carrier while active, ending with a brief squelch tail and periodic Morse ID tone.",
      "summary": "A repeater uses tuned copper cavity duplexers so its receiver can hear a weak 5-watt handheld on the input frequency while simultaneously blasting a 50-watt clean signal from a mountaintop on the output frequency."
    }
  },
  "sdr-rfcov": {
    "subtitle": "Terrain-Aware RF Line of Sight & Fresnel Zone Modeling",
    "eraSpan": "1818 – Present",
    "diagram": "fresnel-rf-coverage.svg",
    "diagramCaption": "Ellipsoidal first Fresnel zone clearance over terrain elevation profile and Earth curvature",
    "photo": "terrain.webp",
    "photoCaption": "Mountain ridge terrain shaping VHF/UHF radio line-of-sight coverage shadows",
    "earlyOrigins": "Physicist Augustin-Jean Fresnel described wave diffraction zones in 1818 for optics; radio engineers applied his ellipsoid math to microwave links in the 1930s and developed the Longley-Rice Irregular Terrain Model in 1968. Digital elevation models now let anyone predict VHF/UHF shadows before climbing a tower.",
    "timeline": [
      [
        "1818",
        "Fresnel diffraction theory",
        "Mathematically defines constructive and destructive ellipsoidal wave zones."
      ],
      [
        "1930s",
        "VHF/microwave path engineering",
        "Engineers apply 4/3 Earth-radius refraction and 60% Fresnel clearance rules."
      ],
      [
        "1968",
        "Longley-Rice ITM model",
        "Statistical terrain-diffraction model predicts broadcast and mobile coverage."
      ],
      [
        "2000",
        "SRTM global elevation dataset",
        "Space Shuttle radar maps 30-meter terrain elevation across most of Earth."
      ],
      [
        "2020–Present",
        "Browser RF coverage heatmaps",
        "Real-time elevation profiles optimize LoRa mesh nodes, TV antennas, and repeaters."
      ]
    ],
    "howItWorks": {
      "band": "VHF (30–300 MHz), UHF (300–3000 MHz), and Microwave links",
      "modulation": "Frequency-dependent path loss & diffraction (applies to any modulation)",
      "bandwidth": "Link-budget calculation independent of channel width",
      "range": "Requires ≥60% clearance of the 1st Fresnel zone (radius r ≈ 17.3 × √(d / (4·f_GHz)))",
      "encoding": "Free-space path loss + knife-edge diffraction + Earth bulge over DEM elevation samples",
      "waterfall": "Signals crossing obstructed Fresnel zones show deep fading and lower SNR compared to clear ridge-to-ridge paths.",
      "summary": "Radio waves don't travel as a razor-thin laser beam—they fill a football-shaped Fresnel zone between antennas. Even if you can visually see a distant hilltop, trees or ridges intruding into that zone scatter and weaken the signal."
    }
  },
  "cf-adsb": {
    "subtitle": "Community-Shared 1090 MHz ADS-B Feeder Network",
    "eraSpan": "2009 – Present",
    "diagram": "adsb-1090es-frame.svg",
    "diagramCaption": "Multi-receiver 1090ES aggregation and multilateration across community ground stations",
    "photo": "aircraft.webp",
    "photoCaption": "Wide-area aircraft tracks stitched from volunteer 1090 MHz SDR receivers",
    "earlyOrigins": "Before 2009, live aircraft radar maps were closed to the public. Cheap DVB-T RTL-SDR USB sticks and the 2012 dump1090 decoder sparked a worldwide grassroots movement of volunteers sharing 1090 MHz Mode-S packets to stitch together unfiltered sky coverage.",
    "timeline": [
      [
        "2009",
        "First hobbyist ADS-B networks",
        "Dedicated 1090 MHz hardware receivers begin pooling flights online."
      ],
      [
        "2012",
        "RTL-SDR & dump1090",
        "$25 USB TV tuners turn Raspberry Pis into capable 1090 MHz feeders."
      ],
      [
        "2015",
        "Community Multilateration (MLAT)",
        "Time-difference-of-arrival across 4+ receivers locates non-ADS-B Mode-S aircraft."
      ],
      [
        "2020",
        "ADS-B Out mandates mature",
        "Nearly all commercial and many GA flights broadcast precise GNSS positions."
      ],
      [
        "2024–Present",
        "Open community feeds",
        "Decentralized receiver sharing merges local range with regional skies."
      ]
    ],
    "howItWorks": {
      "band": "1090.0 MHz received by distributed ground stations, aggregated over IP",
      "modulation": "1 Mbps PPM Mode-S Extended Squitter",
      "bandwidth": "2 MHz RF capture at each feeder node",
      "range": "Combined footprint of participating community receivers",
      "encoding": "Deduplicated ICAO 24-bit hex tracks with altitude, squawk, heading, and vertical rate",
      "waterfall": "Each contributing feeder sees crisp 120 µs 1090 MHz bursts from aircraft in its own horizon.",
      "summary": "Community feeders run local 1090 MHz decoders and stream deduplicated aircraft state vectors to a shared feed, filling terrain blind spots so you can follow flights well beyond a single antenna's horizon."
    }
  },
  "cf-uat": {
    "subtitle": "Community-Shared 978 MHz UAT General Aviation Feed",
    "eraSpan": "2014 – Present",
    "diagram": "uat-978-fisb.svg",
    "diagramCaption": "Shared 978 MHz UAT receiver network capturing low-altitude general aviation traffic",
    "photo": "helicopter.webp",
    "photoCaption": "Low-altitude general aviation flights shared by regional 978 MHz feeders",
    "earlyOrigins": "Because 978 MHz UAT aircraft typically cruise below 10,000 feet, any single home antenna only sees traffic within 30–80 km. Community 978 MHz feeders running dump978 alongside 1090 MHz decoders combine their horizons to track low-altitude GA flights across entire states.",
    "timeline": [
      [
        "2014",
        "FAA UAT ground network completed",
        "978 MHz becomes popular among US light aircraft owners."
      ],
      [
        "2015",
        "dump978 open-source decoder",
        "Standard RTL-SDR dongles decode 978 MHz CPFSK bursts and FIS-B text."
      ],
      [
        "2018",
        "Dual-dongle feeder stations",
        "Enthusiasts pair 1090 MHz and 978 MHz receivers on one single-board computer."
      ],
      [
        "2020",
        "US ADS-B mandate boost",
        "Thousands of newly equipped GA planes appear on 978 MHz."
      ],
      [
        "2024–Present",
        "Regional UAT sharing",
        "Pooled community 978 MHz feeds visualize low-level VFR traffic."
      ]
    ],
    "howItWorks": {
      "band": "978.0 MHz (US general aviation below FL180)",
      "modulation": "1.041667 Mbps CPFSK",
      "bandwidth": "1.3 MHz RF channel at each contributing receiver",
      "range": "Combined low-altitude horizons of volunteer 978 MHz stations",
      "encoding": "Decoded UAT state vectors (callsign, ICAO hex, lat/lon, geometric/baro altitude)",
      "waterfall": "1-second rhythmic ground/air bursts on 978.0 MHz at each local feeder.",
      "summary": "Low-flying single-engine planes and helicopters quickly drop below a single receiver's horizon. Community 978 MHz stations pool their decoded UAT frames so low-altitude traffic remains visible across neighboring valleys."
    }
  },
  "cf-acars": {
    "subtitle": "Community-Shared ACARS & VDL2 Aviation Data-Link Feed",
    "eraSpan": "2010s – Present",
    "diagram": "acars-vdl2-datalink.svg",
    "diagramCaption": "Distributed VHF airband stations pooling ACARS and VDL2 text messages",
    "photo": "aircraft.webp",
    "photoCaption": "Air-ground operational messages collected by community VHF data-link receivers",
    "earlyOrigins": "Individual ACARS listeners only catch messages while an airliner crosses their VHF horizon. With multi-channel SDR decoders (acarsdec, dumpvdl2), volunteer stations began pooling decoded ACARS and VDL2 frames to follow weather observations, flight plans, and oceanic position reports seamlessly.",
    "timeline": [
      [
        "2000s",
        "Single-channel audio-card decoders",
        "Scanners piped into PC sound cards decoded one ACARS frequency at a time."
      ],
      [
        "2014",
        "acarsdec wideband SDR decoding",
        "One RTL-SDR monitors up to 8 VHF ACARS channels simultaneously."
      ],
      [
        "2016",
        "dumpvdl2 launches",
        "Open-source SDR decoding brings 31.5 kbps VDL Mode 2 frames to home receivers."
      ],
      [
        "2021",
        "Community ACARS aggregators",
        "Volunteer feeders share structured JSON air-ground messages worldwide."
      ],
      [
        "2024–Present",
        "Unified aviation telemetry",
        "Combined ACARS, VDL2, and ADS-B views give full context on airliner flights."
      ]
    ],
    "howItWorks": {
      "band": "129–137 MHz VHF airband (131.550 MHz ACARS · 136.975 MHz VDL2)",
      "modulation": "AM-MSK (2400 bps) & D8PSK (31.5 kbps)",
      "bandwidth": "25 kHz per channel across 2 MHz SDR capture window",
      "range": "Regional to continental via volunteer VHF stations",
      "encoding": "Structured JSON frames with flight ID, registration, label, coordinates, and message text",
      "waterfall": "Short, crisp 25 kHz digital bursts scattered across the top of the VHF airband.",
      "summary": "Volunteer VHF receivers decode unencrypted ACARS and VDL2 packets across multiple frequencies at once and forward them to a shared community feed for real-time aviation situational awareness."
    }
  },
  "cf-ais": {
    "subtitle": "Community-Shared Maritime AIS Vessel Feed",
    "eraSpan": "2007 – Present",
    "diagram": "ais-sotdma-maritime.svg",
    "diagramCaption": "Coastal volunteer VHF receivers stitching together port and shipping-lane AIS traffic",
    "photo": "ship.webp",
    "photoCaption": "Shipping lane vessels mapped via shared coastal VHF AIS stations",
    "earlyOrigins": "Because VHF marine signals curve only slightly beyond the sea horizon (~30–50 km), monitoring whole coastlines requires dozens of receivers. Starting in 2007, coastal volunteers began feeding NMEA AIS sentences from VHF radios and SDRs into shared maritime maps.",
    "timeline": [
      [
        "2004",
        "SOLAS AIS rollout complete",
        "Global commercial fleet begins continuous VHF position broadcasts."
      ],
      [
        "2007",
        "First coastal community AIS networks",
        "Harbor volunteers share NMEA !AIVDM streams online."
      ],
      [
        "2013",
        "RTL-SDR dual-channel AIS decoders",
        "Inexpensive SDRs simultaneously decode both 161.975 and 162.025 MHz."
      ],
      [
        "2021",
        "AIS-catcher high-sensitivity DSP",
        "Modern software demodulators pull weak fringe vessels out of noise."
      ],
      [
        "2024–Present",
        "Real-time shared coastal tracking",
        "Community receivers map tugs, ferries, tankers, and buoys continuously."
      ]
    ],
    "howItWorks": {
      "band": "161.975 MHz & 162.025 MHz Marine VHF",
      "modulation": "9600 bps GMSK",
      "bandwidth": "Two 25 kHz channels separated by 50 kHz",
      "range": "30–60 km per coastal receiver; full waterways when pooled",
      "encoding": "NMEA 0183 !AIVDM sentences parsed into MMSI, vessel name, type, speed, and heading",
      "waterfall": "Twin columns of 26 ms GMSK packet ticks on 161.975 and 162.025 MHz.",
      "summary": "Coastal community receivers capture both marine AIS channels simultaneously, decode MMSI vessel reports, and merge them into a continuous waterway map beyond any single harbor's line of sight."
    }
  },
  "cf-aprs": {
    "subtitle": "Community-Shared Amateur APRS Packet Network",
    "eraSpan": "1997 – Present",
    "diagram": "aprs-ax25-packet.svg",
    "diagramCaption": "Local RF APRS digipeaters bridged by community iGates into a shared regional map",
    "photo": "ham.webp",
    "photoCaption": "Community amateur radio gateways sharing VHF packet and weather stations",
    "earlyOrigins": "In 1997, amateur operators linked local VHF packet TNCs through internet gateways (iGates) to form APRS-IS. Today thousands of volunteer SDR and radio iGates relay mobile hikers, storm spotters, weather stations, and high-altitude balloons into shared maps.",
    "timeline": [
      [
        "1992",
        "APRS RF protocol born",
        "Local 144.390 MHz packet mapping launches in amateur radio."
      ],
      [
        "1997",
        "APRS-IS global iGate network",
        "Volunteer stations bridge RF packets across the internet."
      ],
      [
        "2004",
        "New-N paradigm (WIDE1-1,WIDE2-1)",
        "Standardized hop paths cut RF congestion and improve reliability."
      ],
      [
        "2013",
        "Dire Wolf software TNC",
        "Soundcard and SDR software decodes weak APRS packets better than legacy hardware."
      ],
      [
        "2024–Present",
        "Hybrid VHF + LoRa community feeds",
        "Shared receivers display VHF AFSK and 433/915 MHz LoRa APRS together."
      ]
    ],
    "howItWorks": {
      "band": "144.390 MHz (NA) · 144.800 MHz (EU) · 433.775 MHz (EU LoRa APRS)",
      "modulation": "1200 bps Bell 202 AFSK over FM (or LoRa CSS on UHF)",
      "bandwidth": "12.5–15 kHz VHF FM",
      "range": "Regional to worldwide through volunteer iGate aggregation",
      "encoding": "AX.25 UI packets parsed for callsign, symbol icon, coordinates, weather, and status comment",
      "waterfall": "Crisp half-second FM packet bursts on the regional APRS channel.",
      "summary": "Community iGates listen continuously on the regional APRS frequency, demodulate AX.25 packets from mobile stations and weather sensors, and forward them to shared maps."
    }
  },
  "cf-hd": {
    "subtitle": "Community-Shared HD Radio Tower & IBOC Observations",
    "eraSpan": "2002 – Present",
    "diagram": "hd-radio-iboc.svg",
    "diagramCaption": "Shared FM IBOC sideband observations logging HD subchannels and transmitter coordinates",
    "photo": "broadcast.webp",
    "photoCaption": "Regional FM broadcast towers verified by community HD Radio receivers",
    "earlyOrigins": "Many FM stations transmit their exact transmitter coordinates, station slogan, and HD2/HD3 multicast program lineup inside NRSC-5 Station Information Service (SIS) packets. Community SDR listeners using nrsc5 share verified live IBOC receptions across metropolitan areas.",
    "timeline": [
      [
        "2002",
        "IBOC hybrid FM approved",
        "Digital OFDM sidebands debut on US commercial FM stations."
      ],
      [
        "2005",
        "Station Information Service (SIS)",
        "Towers begin broadcasting callsigns, slogans, and exact lat/lon inside digital headers."
      ],
      [
        "2017",
        "nrsc5 open-source SDR decoder",
        "Enthusiasts decode HD1–HD4 audio and SIS tower metadata on standard RTL-SDRs."
      ],
      [
        "2022",
        "Expanded HD multicast directories",
        "Community scans map active digital sidebands and subchannel formats."
      ],
      [
        "2024–Present",
        "Live shared IBOC map layer",
        "Receivers report verified HD Radio towers and signal coverage."
      ]
    ],
    "howItWorks": {
      "band": "88.1–107.9 MHz FM broadcast band",
      "modulation": "Hybrid analog FM + dual digital OFDM sidebands",
      "bandwidth": "~400 kHz total occupied channel",
      "range": "Metro-area coverage pooled across community receivers",
      "encoding": "NRSC-5 SIS metadata packets carrying callsign, lat/lon, altitude, and program count",
      "waterfall": "Twin flat digital pillars flanking each analog FM station on an SDR display.",
      "summary": "Community SDR receivers lock onto local FM stations' digital sidebands, extract the embedded Station Information Service metadata, and share verified HD Radio tower locations and subchannel counts."
    }
  },
  "cf-mesh": {
    "subtitle": "Community-Shared LoRa Mesh Observations",
    "eraSpan": "2020 – Present",
    "diagram": "lora-css-mesh.svg",
    "diagramCaption": "Multiple community mesh receivers pooling regional node telemetry and link quality",
    "photo": "mesh.webp",
    "photoCaption": "Regional off-grid mesh topology built from shared volunteer node reports",
    "earlyOrigins": "As local Meshtastic and MeshCore groups grew across cities and mountain valleys, operators began pooling node sightings from multiple rooftop receivers so newcomers could see whether a hilltop router was within range before buying hardware.",
    "timeline": [
      [
        "2020",
        "First regional Meshtastic groups",
        "Hobbyists test mountain-to-valley LoRa links on 906.875 MHz."
      ],
      [
        "2022",
        "Community mesh maps emerge",
        "Shared node lists reveal real-world coverage across metro areas."
      ],
      [
        "2023",
        "Neighbor-info & SNR logging",
        "Nodes report which peers they hear directly and at what signal margin."
      ],
      [
        "2024",
        "Solar backbone buildouts",
        "Volunteer clubs deploy high-elevation solar relays across ridges."
      ],
      [
        "2025–Present",
        "Unified community mesh feeds",
        "Live shared observations map active nodes alongside local RF reception."
      ]
    ],
    "howItWorks": {
      "band": "906.875 MHz (US) · 869.525 MHz (EU) · 433 MHz ISM",
      "modulation": "LoRa Chirp Spread Spectrum (CSS)",
      "bandwidth": "125–250 kHz",
      "range": "Regional coverage combined across volunteer receiver locations",
      "encoding": "NodeInfo, Position, and DeviceMetrics telemetry shared by participating stations",
      "waterfall": "Periodic 250 kHz LoRa chirp flashes on the regional preset frequency.",
      "summary": "Community mesh receivers share heard node beacons, positions, and link margins so users can inspect regional coverage, locate hilltop relays, and plan line-of-sight hops."
    }
  },
  "cf-sonde": {
    "subtitle": "Community-Shared Weather Balloon Radiosonde Network",
    "eraSpan": "2018 – Present",
    "diagram": "radiosonde-403mhz.svg",
    "diagramCaption": "Volunteer 403 MHz ground stations handing off a rising and descending weather balloon",
    "photo": "balloon.webp",
    "photoCaption": "Stratospheric radiosonde tracked from launch to touchdown by community SDRs",
    "earlyOrigins": "A single weather balloon can drift 150–300 km downwind before bursting at 30 km altitude and parachuting to Earth. Starting around 2018, amateur SDR operators linked Raspberry Pi receivers running radiosonde_auto_rx so neighboring stations hand off tracking all the way to landing.",
    "timeline": [
      [
        "1929",
        "First radiosonde flights",
        "Meteorological telemetry begins from free-flying balloons."
      ],
      [
        "2013",
        "Vaisala RS41 introduced",
        "Modern GPS 403 MHz sonde becomes the dominant global upper-air instrument."
      ],
      [
        "2018",
        "radiosonde_auto_rx released",
        "Automated RTL-SDR scanners detect and decode 400–406 MHz balloons hands-free."
      ],
      [
        "2021",
        "SondeHub community network",
        "Hundreds of volunteer receivers track thousands of daily launches worldwide."
      ],
      [
        "2024–Present",
        "Live burst & landing prediction",
        "Shared telemetry predicts parachute descent paths using real-time wind profiles."
      ]
    ],
    "howItWorks": {
      "band": "400.05–406.0 MHz MetAids band",
      "modulation": "GFSK / FSK (2400–4800 bps)",
      "bandwidth": "6–12 kHz narrowband telemetry",
      "range": "200–400 km at burst altitude; seamless handoff down to ground via nearby receivers",
      "encoding": "Decoded sonde serial ID, GPS 3D position, ascent/descent rate, temperature, and humidity",
      "waterfall": "Clean narrow vertical carrier stripe slowly shifting as the balloon rides the jet stream.",
      "summary": "Volunteer 403 MHz SDR stations automatically scan for twice-daily synoptic launches, decode live GPS and atmospheric readings, and hand off tracking across hundreds of kilometers until touchdown."
    }
  },
  "x-cp-global-elf-vlf-transmitters": {
    "subtitle": "Earth–Ionosphere Waveguide ELF, ULF & VLF Transmitters",
    "eraSpan": "1918 – Present",
    "diagram": "vlf-ionosphere-waveguide.svg",
    "diagramCaption": "Kilometer-long VLF waves guided around Earth between the ocean surface and D-region ionosphere",
    "photo": "vlf.webp",
    "photoCaption": "Massive multi-tower valley-span VLF antenna array",
    "earlyOrigins": "Long-wave Alexanderson alternators (like Grimeton SAQ in 1924) provided the first reliable intercontinental radio links. Because VLF waves penetrate 10–30 meters of seawater and remain stable through solar storms, nations built megawatt-class VLF/ELF stations for submarine communications and atomic time broadcasts (WWVB, DCF77).",
    "timeline": [
      [
        "1918",
        "First transoceanic VLF stations",
        "High-power rotary alternators transmit Morse across the Atlantic on 15–25 kHz."
      ],
      [
        "1924",
        "Grimeton SAQ (17.2 kHz)",
        "Last surviving Alexanderson mechanical alternator still airs historic Morse tests."
      ],
      [
        "1953",
        "Jim Creek & Cutler megawatt VLF",
        "Valley-span and top-hat umbrella arrays radiate 1–2 MW for fleet communications."
      ],
      [
        "1963",
        "WWVB (60 kHz) & DCF77 (77.5 kHz)",
        "Precision LF time-code transmitters synchronize atomic wall clocks across continents."
      ],
      [
        "1990s–Present",
        "SID solar-flare monitoring",
        "Sudden Ionospheric Disturbances monitored via VLF phase/amplitude shifts on soundcard SDRs."
      ]
    ],
    "howItWorks": {
      "band": "ELF (3–30 Hz), ULF (300 Hz–3 kHz), VLF (3–30 kHz), LF time signals (40–77.5 kHz)",
      "modulation": "Minimum Shift Keying (MSK, 200 bps) for naval VLF; BPSK / pulse-width AM for time signals",
      "bandwidth": "100–400 Hz ultra-narrow channels",
      "range": "5,000–20,000 km global propagation inside the Earth–ionosphere waveguide",
      "encoding": "Encrypted MSK submarine broadcasts; unencrypted BCD/BPSK UTC time codes on 60 / 77.5 kHz",
      "waterfall": "Rock-steady, razor-sharp bright vertical needles at 19.8, 24.0, 24.8, and 60.0 kHz amid crackling lightning 'sferic' static lines.",
      "summary": "At 24 kHz, a single radio wavelength is 12.5 kilometers long. Waves bounce cleanly between conductive oceans and the lower ionosphere with very little loss, allowing worldwide reception and even shallow seawater penetration."
    }
  },
  "x-cp-global-haarp-ionospheric-heaters": {
    "subtitle": "High-Power HF Ionospheric Research Transmitters",
    "eraSpan": "1970 – Present",
    "diagram": "vlf-ionosphere-waveguide.svg",
    "diagramCaption": "Phased HF dipole array focusing upward into the F-region ionosphere for plasma physics research",
    "photo": "haarp.webp",
    "photoCaption": "Grid of crossed HF dipole antennas used for upper-atmosphere ionospheric research",
    "earlyOrigins": "Radio scientists discovered in 1933 (the Luxembourg Effect) that a strong broadcast wave can heat electrons in the ionosphere and cross-modulate another signal passing through the same region. Purpose-built HF ionospheric research facilities—Platteville (1970), Arecibo, Tromsø EISCAT, Sura, and HAARP—were built to study auroral plasma and artificial VLF generation.",
    "timeline": [
      [
        "1933",
        "Luxembourg Effect discovered",
        "Cross-modulation proves high-power radio waves measurably warm ionospheric electrons."
      ],
      [
        "1970",
        "Platteville & Arecibo heaters",
        "First dedicated HF facilities create controlled ionospheric plasma experiments."
      ],
      [
        "1980",
        "EISCAT Tromsø & Sura",
        "European and Russian high-latitude heaters investigate auroral electrojets."
      ],
      [
        "1993–2007",
        "HAARP Gakona built",
        "180 crossed-dipole phased array reaches 3.6 MW ERP across 2.8–10 MHz."
      ],
      [
        "2015–Present",
        "University open research campaigns",
        "Scheduled public HF experiments invite amateur SDR operators to log receptions."
      ]
    ],
    "howItWorks": {
      "band": "HF 2.7–10.0 MHz (typically near local ionospheric critical frequency f0F2)",
      "modulation": "CW, AM-modulated ELF/VLF beat tones, stepped frequency sweeps, and pulsed O/X-mode circular polarization",
      "bandwidth": "1–50 kHz depending on experiment waveform",
      "range": "Focused straight up into 100–300 km ionosphere; oblique skywave often heard 1,000–4,000 km away",
      "encoding": "Scientific test waveforms (sweeps, pulses, and occasional amateur SSTV/CW outreach transmissions)",
      "waterfall": "Distinctive stepped staircases, rhythmic pulse trains, or clean high-power carriers during announced research campaigns.",
      "summary": "By phasing dozens of HF dipole antennas together, ionospheric heaters temporarily excite a localized patch of electrons 200 km up, letting physicists measure how plasma waves, auroral currents, and artificial airglow behave."
    }
  },
  "x-cp-global-ionosonde-network": {
    "subtitle": "Global Ionosonde Vertical-Incidence HF Sounding Network",
    "eraSpan": "1925 – Present",
    "diagram": "vlf-ionosphere-waveguide.svg",
    "diagramCaption": "Swept HF radar pulses bouncing off E and F ionospheric layers to generate real-time ionograms",
    "photo": "ionosonde.webp",
    "photoCaption": "Vertical-incidence ionosonde antenna measuring real-time ionospheric layer heights",
    "earlyOrigins": "In 1925, Gregory Breit and Merle Tuve bounced pulsed radio waves straight up off the upper atmosphere to measure the height of the ionosphere. By the 1957 International Geophysical Year, a worldwide chain of automated ionosondes was plotting daily ionograms to forecast HF shortwave communication bands.",
    "timeline": [
      [
        "1925",
        "First pulsed ionospheric echoes",
        "Breit and Tuve measure virtual reflection height using short radio pulses."
      ],
      [
        "1933",
        "Automated swept-frequency ionosonde",
        "Continuous 1–20 MHz sweeps trace full E and F layer curves on film."
      ],
      [
        "1957",
        "International Geophysical Year",
        "Over 150 stations establish the first coordinated global ionosonde grid."
      ],
      [
        "1980s",
        "Digital Digisonde (DPS) era",
        "Phase-coherent digital sounders measure plasma drift velocity and polarization."
      ],
      [
        "2010–Present",
        "GIRO real-time network",
        "Live global ionograms update Maximum Usable Frequency (MUF) every 5–15 minutes."
      ]
    ],
    "howItWorks": {
      "band": "HF 0.5–30.0 MHz continuous upward sweep (typically 1–16 MHz)",
      "modulation": "Linear FMCW chirp or coded short RF pulses (Barker / complementary codes)",
      "bandwidth": "30–100 kHz instantaneous sweep slice",
      "range": "Vertical 80–500 km altitude sounding; oblique chirps audible 500–3,000 km away",
      "encoding": "Echo round-trip time yields virtual height; highest reflected frequency yields critical frequency (f0F2)",
      "waterfall": "Classic diagonal 'zipper' or 'whistler' slash racing smoothly across the entire HF waterfall from low to high frequency.",
      "summary": "An ionosonde sweeps upward across the HF band like a vertical radar. As frequency rises, waves penetrate higher until they pass straight into space—telling operators the exact Maximum Usable Frequency (MUF) for long-distance HF radio."
    }
  },
  "x-cp-global-middle-atmosphere-radars": {
    "subtitle": "MST, MF & Meteor Radars Probing the Upper Atmosphere",
    "eraSpan": "1946 – Present",
    "diagram": "vlf-ionosphere-waveguide.svg",
    "diagramCaption": "VHF/MF radar reflections off ionized meteor trails and turbulent mesospheric wind layers",
    "photo": "radar.webp",
    "photoCaption": "Phased VHF atmospheric radar dipole field observing mesosphere and meteor winds",
    "earlyOrigins": "In the late 1940s, researchers discovered that tiny sand-grain meteors burning up at 80–110 km leave brief ionized plasma trails that reflect VHF radio waves. In the 1970s, high-power Mesosphere-Stratosphere-Troposphere (MST) radars extended this to map wind turbulence from 2 km to 100 km altitude.",
    "timeline": [
      [
        "1946",
        "VHF meteor-trail echoes",
        "Post-war radars measure upper-atmosphere winds from drifting ionized meteor trails."
      ],
      [
        "1961",
        "Jicamarca 50 MHz array",
        "Massive equatorial incoherent-scatter radar probes troposphere to outer ionosphere."
      ],
      [
        "1974",
        "MST radar technique",
        "Clear-air Bragg scattering maps continuous 3D winds in stratosphere and mesosphere."
      ],
      [
        "1990s",
        "All-sky SKiYMET meteor radars",
        "Compact 30–55 MHz interferometers track thousands of meteor echoes per day."
      ],
      [
        "2010s–Present",
        "Global gravity-wave monitoring",
        "Networks track planetary atmospheric tides, polar mesospheric clouds, and wind shear."
      ]
    ],
    "howItWorks": {
      "band": "MF (1.9–3 MHz) & Lower VHF (30–55 MHz, often near 46.5 or 50–53 MHz)",
      "modulation": "Coherent pulsed radar with Barker or complementary phase coding",
      "bandwidth": "50–500 kHz pulse bandwidth",
      "range": "Vertical/oblique atmospheric sampling from 2 km to 110 km altitude",
      "encoding": "Doppler shift of returned echoes directly measures wind speed along each beam direction",
      "waterfall": "Rhythmic, sharp wideband pulse combs on low VHF or brief bright meteor 'ping' reflections.",
      "summary": "Atmospheric and meteor radars send timed VHF pulses skyward and measure tiny Doppler shifts in echoes bouncing off air-density ripples and ionized meteor trails—mapping high-altitude winds where weather balloons cannot reach."
    }
  },
  "x-cp-global-submarine-cable-landings": {
    "subtitle": "Subsea Fiber-Optic Telecommunication Cable Landings",
    "eraSpan": "1858 – Present",
    "diagram": "submarine-cable-optics.svg",
    "diagramCaption": "Undersea optical DWDM fiber repeaters linking coastal landing stations across ocean basins",
    "photo": "cable.webp",
    "photoCaption": "Coastal landing infrastructure connecting transoceanic submarine cables to terrestrial networks",
    "earlyOrigins": "Long before satellites or radio, the 1858 and 1866 transatlantic copper telegraph cables linked Europe and North America. Coaxial voice cables (TAT-1, 1956) followed, and the 1988 TAT-8 fiber-optic cable launched the modern subsea backbone that now carries over 98% of global internet and intercontinental SDR/mesh backhaul traffic.",
    "timeline": [
      [
        "1858–1866",
        "Transatlantic telegraph cables",
        "Gutta-percha insulated copper carries Morse code beneath the Atlantic."
      ],
      [
        "1956",
        "TAT-1 coaxial telephone cable",
        "Submerged vacuum-tube repeaters carry 36 simultaneous voice circuits."
      ],
      [
        "1988",
        "TAT-8 first fiber-optic cable",
        "Laser pulses in glass fibers leapfrog satellite latency and bandwidth."
      ],
      [
        "1996",
        "Erbium-Doped Fiber Amplifiers",
        "All-optical repeaters powered by 10 kV DC copper sheaths boost multi-terabit wavelengths."
      ],
      [
        "2020s–Present",
        "Spatial-division 250–500 Tbps cables",
        "24-fiber-pair systems carry nearly all global cloud, financial, and communications traffic."
      ]
    ],
    "howItWorks": {
      "band": "Optical C-band (1530–1565 nm, ~191–196 THz) & L-band infrared lasers",
      "modulation": "Coherent Dual-Polarization QAM (DP-16QAM / DP-64QAM) with DWDM",
      "bandwidth": "100+ optical wavelengths per fiber pair, 20–30 Tbps per pair",
      "range": "6,000–20,000+ km with optical amplifiers spaced every 60–90 km",
      "encoding": "Soft-decision FEC optical transport frames (OTN) carrying Ethernet/IP backbone traffic",
      "waterfall": "Purely confined optical light inside armored glass fibers—zero RF leakage—complementing wireless HF/satellite links.",
      "summary": "Submarine cables are garden-hose-sized bundles of hair-thin glass fibers wrapped in steel armor and a high-voltage copper conductor that powers undersea laser amplifiers every ~75 km along the abyssal ocean floor."
    }
  },
  "x-cp-superdarn-radars": {
    "subtitle": "Super Dual Auroral Radar Network (Over-the-Horizon HF Plasma Radars)",
    "eraSpan": "1983 – Present",
    "diagram": "vlf-ionosphere-waveguide.svg",
    "diagramCaption": "Paired HF phased-array beams intersecting over polar regions to map ionospheric plasma drift",
    "photo": "superdarn.webp",
    "photoCaption": "Row of log-periodic HF antennas forming a SuperDARN auroral radar site",
    "earlyOrigins": "In 1983, Johns Hopkins APL built the Goose Bay HF radar in Labrador to track high-latitude ionospheric irregularities. By 1995, international partners linked paired radars across the Arctic and Antarctic into SuperDARN—now over 35 radars continuously mapping space-weather plasma convection.",
    "timeline": [
      [
        "1983",
        "Goose Bay prototype radar",
        "First coherent HF phased-array radar tracks polar F-region plasma drift."
      ],
      [
        "1993–1995",
        "SuperDARN international network",
        "Paired overlapping radar fields reconstruct 2D vector ionospheric wind maps."
      ],
      [
        "2005",
        "Mid-latitude expansion",
        "New radars in Virginia, Kansas, Oregon, and Hokkaido track geomagnetic storms."
      ],
      [
        "2010s",
        "Borealis digital SDR upgrade",
        "Software-defined multi-frequency transceivers replace legacy analog beamformers."
      ],
      [
        "2020–Present",
        "35+ Arctic & Antarctic sites",
        "Real-time polar convection maps forecast aurora and HF blackout risk."
      ]
    ],
    "howItWorks": {
      "band": "HF 8.0–20.0 MHz (16-element phased log-periodic antenna arrays)",
      "modulation": "Multi-pulse coherent HF radar sequences (300 µs pulses in staggered lag patterns)",
      "bandwidth": "~10–15 kHz per radar beam",
      "range": "3,000–3,500 km over-the-horizon slant range via ionospheric refraction",
      "encoding": "Autocorrelation of pulse-pair echoes yields Doppler velocity and spectral width of plasma irregularities",
      "waterfall": "Distinctive rapid 'buzzsaw' or 'ticking' 10 kHz-wide bursts stepping across 10–15 MHz every few seconds as beams steer.",
      "summary": "SuperDARN radars steer narrow HF beams horizontally into the upper atmosphere, where decameter-scale plasma ripples reflect echoes back. Comparing Doppler shifts from two overlapping radars reveals real-time geomagnetic storm circulation."
    }
  },
  "x-cp-haarp-gakona": {
    "subtitle": "High-Frequency Active Auroral Research Program (Gakona, Alaska)",
    "eraSpan": "1993 – Present",
    "diagram": "vlf-ionosphere-waveguide.svg",
    "diagramCaption": "180-element crossed-dipole IRI phased array in Gakona transmitting upward into sub-auroral plasma",
    "photo": "haarp.webp",
    "photoCaption": "HAARP Ionospheric Research Instrument antenna field in Gakona, Alaska",
    "earlyOrigins": "Constructed in Gakona, Alaska starting in 1993 as a joint US Air Force, Navy, and University of Alaska Fairbanks research facility, HAARP's Ionospheric Research Instrument (IRI) was completed in 2007 and transferred to UAF in 2015 for open academic plasma physics, lunar-bounce, and space-weather research.",
    "timeline": [
      [
        "1993",
        "Gakona site construction begins",
        "Sub-auroral latitude chosen to study natural auroral electrojet currents."
      ],
      [
        "1999",
        "48-element developmental array",
        "Initial 960 kW HF phased array conducts early ELF/VLF generation tests."
      ],
      [
        "2007",
        "Full 180-antenna IRI completed",
        "360 transmitters (3.6 MW total) achieve steerable gigawatt-class ERP."
      ],
      [
        "2015",
        "Transfer to University of Alaska",
        "Facility transitions to university-operated open scientific research."
      ],
      [
        "2022–Present",
        "Asteroid & Moon HF radar bounce",
        "HAARP bounces 9.6 MHz waves off the Moon and near-Earth asteroids for global SDR reception."
      ]
    ],
    "howItWorks": {
      "band": "HF 2.7–10.0 MHz (12 × 15 grid of 180 crossed-dipole antennas on 33 acres)",
      "modulation": "CW, AM-modulated ELF/VLF, LFM chirps, circular O/X polarization, and occasional SSTV outreach",
      "bandwidth": "1–50 kHz configurable per research experiment",
      "range": "Beamed vertically (±30° cone) into 70–350 km ionosphere; skywave heard across North America",
      "encoding": "Announced experimental waveforms; diagnostic riometers, magnetometers, and ionosondes log results on site",
      "waterfall": "Sharp high-power HF carrier or stepped/chirped test pattern appearing on scheduled campaign frequencies (e.g. 2.8–9.6 MHz).",
      "summary": "HAARP acts like a giant steerable HF flashlight aimed straight up at Alaska's auroral ionosphere. By modulating the electrojet current overhead, scientists turn the sky itself into a temporary VLF antenna and probe space-weather physics."
    }
  },
  "x-cp-global-radio-telescopes": {
    "subtitle": "Radio Astronomy Observatories & Deep Space Communication Dishes",
    "eraSpan": "1931 – Present",
    "diagram": "radio-interferometry.svg",
    "diagramCaption": "Parabolic dish feedhorn focusing cosmic micro-jansky waves and multi-dish interferometry",
    "photo": "telescope.webp",
    "photoCaption": "Steerable parabolic radio telescope dish listening to faint cosmic emissions",
    "earlyOrigins": "In 1931, Bell Labs engineer Karl Jansky traced persistent 20.5 MHz hiss to the center of the Milky Way, founding radio astronomy. Grote Reber built the first backyard parabolic dish in 1937, leading to giant dishes like Jodrell Bank, Green Bank, Effelsberg, FAST, and NASA's Deep Space Network.",
    "timeline": [
      [
        "1931",
        "Karl Jansky detects Milky Way",
        "20.5 MHz directional array discovers the first extraterrestrial radio waves."
      ],
      [
        "1937",
        "First parabolic radio telescope",
        "Grote Reber builds a 9-meter backyard dish in Illinois and maps the radio sky."
      ],
      [
        "1951",
        "21 cm hydrogen line detected",
        "1420.405 MHz neutral hydrogen emission reveals spiral arms of our galaxy."
      ],
      [
        "1963–1967",
        "Quasars, CMB & pulsars discovered",
        "Radio dishes uncover the cosmic microwave background and spinning neutron stars."
      ],
      [
        "2016–Present",
        "500 m FAST & SKA era",
        "Ultra-sensitive dishes and global arrays probe fast radio bursts and distant spacecraft."
      ]
    ],
    "howItWorks": {
      "band": "Protected radio astronomy bands from 13 MHz to 300+ GHz (notably 1420.4 MHz HI line, X/Ka-band DSN)",
      "modulation": "Broadband thermal/synchrotron noise, narrow spectral emission lines, pulsed neutron-star ticks, or BPSK/PCM spacecraft telemetry",
      "bandwidth": "Tens of kHz (spectral lines) to several GHz (continuum receivers)",
      "range": "Interplanetary spacecraft (billions of km) to distant galaxies (billions of light-years)",
      "encoding": "Cryogenically cooled LNAs + FFT spectrometers integrating faint noise for minutes to hours",
      "waterfall": "Most cosmic sources appear as subtle broadband rises or a tiny gentle hump at 1420.405 MHz after long integration; spacecraft show razor-thin Doppler-drifting carriers.",
      "summary": "Radio telescopes use giant metal reflectors to gather fantastically weak radio waves—millions of times fainter than a cell phone—and cool their amplifiers near absolute zero so cosmic signals rise above receiver thermal noise."
    }
  },
  "x-cp-doris-system": {
    "subtitle": "DORIS Precision Satellite Orbit Determination Beacons",
    "eraSpan": "1990 – Present",
    "diagram": "doris-orbit-beacon.svg",
    "diagramCaption": "Global network of ~60 ground beacons uplinking dual-frequency S-band and VHF Doppler signals",
    "photo": "doris.webp",
    "photoCaption": "Ground-based DORIS dual-frequency geodetic beacon antenna",
    "earlyOrigins": "Developed by France's CNES, IGN, and GRGS to measure global sea-level rise from radar altimetry satellites, DORIS (Doppler Orbitography and Radiopositioning Integrated by Satellite) first flew aboard SPOT-2 in 1990. Unlike GPS, DORIS puts the transmitters on the ground and the receiver on the satellite.",
    "timeline": [
      [
        "1986",
        "DORIS network initiated",
        "CNES designs an inverted dual-frequency Doppler tracking system for altimetry."
      ],
      [
        "1990",
        "SPOT-2 first flight",
        "Proves centimeter-level radial orbit determination from 30+ global ground beacons."
      ],
      [
        "1992",
        "TOPEX/Poseidon sea-level mission",
        "DORIS helps track global ocean topography to within 2–3 centimeters."
      ],
      [
        "2001–2020",
        "Jason-1/2/3 & Sentinel-3/6",
        "Next-generation multi-channel receivers track up to 7 beacons simultaneously."
      ],
      [
        "2020s–Present",
        "60-station global geodetic frame",
        "Continuously measures tectonic plate drift and Earth's reference frame (ITRF)."
      ]
    ],
    "howItWorks": {
      "band": "Dual uplink: 2036.25 MHz (S-band) & 401.25 MHz (UHF) for ionospheric delay cancellation",
      "modulation": "Ultra-stable oscillator continuous carrier with low-rate phase-modulated station ID & weather telemetry",
      "bandwidth": "Ultra-narrow phase-locked carrier (~10–20 kHz modulated envelope)",
      "range": "500–1,400 km slant range to passing LEO altimetry satellites",
      "encoding": "10-second transmission cycles carrying beacon ID, local barometric pressure, temperature, and humidity",
      "waterfall": "Clean, rock-steady 401.25 MHz (and 2036.25 MHz) narrow carrier bursting cleanly on a 10-second cycle near a ground station.",
      "summary": "Around 60 ultra-stable ground beacons transmit on 401.25 MHz and 2036.25 MHz simultaneously. Passing satellites measure the exact Doppler shift on both frequencies to cancel ionospheric bending and pin down their orbit within 1 centimeter."
    }
  },
  "x-cp-giant-metrewave-radio-telescope": {
    "subtitle": "Giant Metrewave Radio Telescope (GMRT, Pune, India)",
    "eraSpan": "1995 – Present",
    "diagram": "radio-interferometry.svg",
    "diagramCaption": "30 parabolic mesh dishes arranged in a Y-array synthesizing a 25 km meter-wavelength aperture",
    "photo": "gmrt.webp",
    "photoCaption": "45-meter lightweight wire-mesh parabolic dish of the GMRT array",
    "earlyOrigins": "Conceived by Govind Swarup and built by India's NCRA near Pune in the 1990s, GMRT pioneered the SMART (Stretched Mesh Attached to Rope Trusses) dish design—achieving thirty massive 45-meter reflectors at a fraction of solid-steel cost for low-frequency meter-wave astronomy.",
    "timeline": [
      [
        "1984",
        "GMRT proposed",
        "Designed to probe neutral hydrogen in the early universe and millisecond pulsars."
      ],
      [
        "1995",
        "First dishes achieve first light",
        "Lightweight wire-mesh 45 m reflectors prove high efficiency below 1.5 GHz."
      ],
      [
        "2001",
        "Full 30-dish array operational",
        "14 central compact dishes + 16 Y-arm dishes span a 25 km baseline."
      ],
      [
        "2019",
        "uGMRT wideband upgrade",
        "Seamless 120–1450 MHz digital receivers triple sensitivity."
      ],
      [
        "2020s–Present",
        "Pulsar timing & exoplanet bursts",
        "Key partner in global pulsar timing arrays detecting gravitational waves."
      ]
    ],
    "howItWorks": {
      "band": "120 MHz – 1450 MHz (Band 2: 120–250, Band 3: 250–500, Band 4: 550–850, Band 5: 1000–1450 MHz)",
      "modulation": "Receive-only broadband cosmic continuum, pulsar pulses, and redshifted HI spectral lines",
      "bandwidth": "Up to 400 MHz instantaneous correlator bandwidth",
      "range": "Galactic pulsars to early-universe radio galaxies billions of light-years away",
      "encoding": "Fiber-optic RF-over-fiber links feed a real-time GPU/FPGA FX correlator across all 435 dish pairs",
      "waterfall": "Quiet radio-protected bands where local terrestrial RFI must be excised to reveal faint cosmic spectral lines.",
      "summary": "Because meter-wavelength radio waves don't notice small gaps in wire mesh, GMRT built thirty huge 45-meter dishes that act together as a 25-kilometer virtual telescope for studying pulsars and ancient hydrogen clouds."
    }
  },
  "x-cp-expanded-very-large-array": {
    "subtitle": "Karl G. Jansky Very Large Array (VLA, Socorro, New Mexico)",
    "eraSpan": "1975 – Present",
    "diagram": "radio-interferometry.svg",
    "diagramCaption": "27 rail-mounted 25-meter dishes reconfigured along Y-shaped tracks for zoomable resolution",
    "photo": "vla.webp",
    "photoCaption": "25-meter parabolic dishes of the Very Large Array across the Plains of San Agustin",
    "earlyOrigins": "Approved in 1972 and dedicated in 1980 on New Mexico's high, dry Plains of San Agustin, the VLA became the world's most iconic aperture-synthesis interferometer. Its 2012 Expanded VLA (EVLA) upgrade replaced legacy waveguides with fiber optics and wideband receivers spanning 1 to 50 GHz.",
    "timeline": [
      [
        "1975",
        "First VLA dish erected",
        "25-meter reflectors begin assembly along three 21 km Y-shaped railway arms."
      ],
      [
        "1980",
        "VLA officially dedicated",
        "27 active dishes (plus 1 spare) deliver arcsecond radio imaging."
      ],
      [
        "1989",
        "Voyager 2 Neptune reception",
        "VLA arrays with Goldstone DSN to capture Neptune flyby photos."
      ],
      [
        "2012",
        "Expanded VLA (EVLA) completed",
        "WIDAR supercomputer correlator and wideband feeds boost sensitivity 10x."
      ],
      [
        "2020s–Present",
        "VLASS all-sky radio survey",
        "Maps ~10 million cosmic radio sources across the northern sky."
      ]
    ],
    "howItWorks": {
      "band": "74 MHz (4-band) and continuous 1.0 – 50.0 GHz (L, S, C, X, Ku, K, Ka, Q bands)",
      "modulation": "Receive-only aperture synthesis interferometry (and occasional spacecraft downlink arraying)",
      "bandwidth": "Up to 8 GHz simultaneous instantaneous bandwidth per polarization",
      "range": "Solar system planets to active galactic nuclei at cosmological distances",
      "encoding": "WIDAR correlator multiplies 351 antenna baselines to reconstruct Fourier visibility images (CLEAN)",
      "waterfall": "Broadband celestial continuum + sharp molecular/atomic lines (e.g. 1.42 GHz HI, 22 GHz H2O masers).",
      "summary": "Custom rail transporters slide the VLA's 27 dishes into four configurations—from a tight 1 km cluster for faint diffuse clouds out to a 36 km spread that zooms in like a telephoto lens on black-hole jets."
    }
  },
  "x-cp-low-frequency-array-lofar": {
    "subtitle": "LOFAR — All-Digital Phased-Array Radio Telescope Across Europe",
    "eraSpan": "2010 – Present",
    "diagram": "radio-interferometry.svg",
    "diagramCaption": "Thousands of stationary wire dipoles steered purely by software time-delay beamforming",
    "photo": "lofar.webp",
    "photoCaption": "Field of stationary LOFAR low-band dipoles and high-band tile antennas",
    "earlyOrigins": "Instead of building expensive moving steel dishes, Dutch astronomers (ASTRON) pioneered an 'all-software' radio telescope—LOFAR—inaugurated in 2010. Tens of thousands of simple fixed dipole antennas across the Netherlands and Europe are combined digitally over fiber to point anywhere in the sky instantaneously.",
    "timeline": [
      [
        "2003",
        "LOFAR software-telescope design",
        "Replaces moving dishes with stationary dipoles and supercomputer beamforming."
      ],
      [
        "2010",
        "LOFAR inaugurated",
        "Core stations in Exloo link with remote stations across the Netherlands."
      ],
      [
        "2012–2019",
        "Pan-European expansion",
        "International stations in Germany, UK, France, Sweden, Poland, Ireland, and Italy join."
      ],
      [
        "2019",
        "LoTSS deep sky survey",
        "Publishes ultra-sharp 144 MHz maps uncovering hundreds of thousands of new galaxies."
      ],
      [
        "2024–Present",
        "LOFAR 2.0 upgrade",
        "Upgraded clocks and digital station electronics double low-band observing power."
      ]
    ],
    "howItWorks": {
      "band": "Low-Band Antennas (LBA): 10–90 MHz · High-Band Antennas (HBA): 110–250 MHz",
      "modulation": "Direct-sampled digital SDR beamforming (200 MHz ADCs at every station)",
      "bandwidth": "Up to 96 MHz simultaneous multi-beam digital slices",
      "range": "Solar radio bursts, Jupiter decametric storms, and Epoch of Reionization galaxies",
      "encoding": "Station FPGAs apply nanosecond phase delays and stream gigabits/sec to a central GPU correlator",
      "waterfall": "Sits right alongside FM broadcast (88–108 MHz) and shortwave bands—demanding high dynamic range to reject local transmitters.",
      "summary": "LOFAR has zero moving parts. It is effectively a continent-sized Software-Defined Radio: computers add tiny time delays to signals from thousands of wire dipoles so the array can look in multiple directions at once."
    }
  },
  "x-cp-very-long-baseline-array": {
    "subtitle": "Very Long Baseline Array (VLBA) — Continental Interferometer",
    "eraSpan": "1993 – Present",
    "diagram": "radio-interferometry.svg",
    "diagramCaption": "Ten 25-meter dishes spanning 8,611 km synchronized by hydrogen maser atomic clocks",
    "photo": "vlba.webp",
    "photoCaption": "25-meter VLBA radio antenna linked across continents by atomic timing",
    "earlyOrigins": "In 1967, radio astronomers proved they could link telescopes thousands of kilometers apart without cables by recording signals alongside atomic clocks on magnetic tape (VLBI). Dedicated in 1993, the VLBA became the first full-time continental interferometer, stretching from Hawaii to the US Virgin Islands.",
    "timeline": [
      [
        "1967",
        "First VLBI fringes detected",
        "Atomic clocks synchronize independent telescopes across thousands of km."
      ],
      [
        "1986–1993",
        "VLBA 10-dish array built",
        "Identical 25 m dishes span 8,611 km from Mauna Kea to St. Croix."
      ],
      [
        "2000s",
        "Optical disk packs & e-VLBI",
        "Multi-gigabit recordings replace magnetic tapes and enable real-time fiber transfer."
      ],
      [
        "2019",
        "Event Horizon Telescope era",
        "VLBI technique scales to Earth-sized baselines at 230 GHz to image black holes."
      ],
      [
        "2020s–Present",
        "Micro-arcsecond astrometry",
        "Measures Milky Way spiral structure and continental plate motion to millimeters."
      ]
    ],
    "howItWorks": {
      "band": "312 MHz – 96 GHz across 10 cryogenic receiver bands (most active 1.4 – 43 GHz)",
      "modulation": "Receive-only VLBI baseband recording with hydrogen-maser 10^-15 frequency stability",
      "bandwidth": "Up to 4 Gbps recording per station (512 MHz–1 GHz total bandwidth)",
      "range": "Resolves features finer than 0.001 arcseconds—like reading a newspaper from 1,000 km away",
      "encoding": "Time-stamped VDIF baseband streams correlated centrally in Socorro, New Mexico",
      "waterfall": "Recorded raw I/Q noise streams look flat until cross-correlated across atomic-clock-aligned stations to reveal sharp interference fringes.",
      "summary": "Each of the VLBA's ten dishes stamps incoming cosmic radio waves with an atomic hydrogen maser clock. When the recordings are combined in New Mexico, the ten dishes act like pieces of one 8,600-kilometer-wide telescope."
    }
  },
  "tool-tuner": {
    "subtitle": "Software-Defined Radio I/Q Demodulator & Live FFT Waterfall",
    "eraSpan": "1970s – Present",
    "diagram": "sdr-iq-waterfall.svg",
    "diagramCaption": "RF front-end → Quadrature I/Q ADC → Fast Fourier Transform (FFT) spectrum & waterfall",
    "photo": "spectrum.webp",
    "photoCaption": "Live RF spectrum analyzer and scrolling color-mapped waterfall display",
    "earlyOrigins": "Traditional superheterodyne radios used fixed analog crystal filters and dedicated detector circuits for each mode. Beginning with military SpeakEasy prototypes in the 1990s and amateur FlexRadio/RTL-SDR breakthroughs in the 2000s–2012, digitizing raw In-phase (I) and Quadrature (Q) samples moved demodulation into software.",
    "timeline": [
      [
        "1918",
        "Superheterodyne receiver",
        "Edwin Armstrong's mixer + intermediate-frequency architecture dominates for a century."
      ],
      [
        "1965",
        "Cooley-Tukey FFT algorithm",
        "Makes real-time digital spectrum analysis computationally practical."
      ],
      [
        "1991",
        "Term 'Software Radio' coined",
        "Joseph Mitola outlines programmable wideband digital transceivers."
      ],
      [
        "2012",
        "RTL-SDR discovery",
        "Linux driver hackers unlock raw 2.4 MSPS I/Q streaming from $20 DVB-T TV sticks."
      ],
      [
        "2020–Present",
        "WebUSB & browser DSP",
        "WebAssembly and WebAudio let browsers demodulate FM, AM, SSB, and CW live."
      ]
    ],
    "howItWorks": {
      "band": "Hardware dependent: 24 MHz–1.7 GHz (RTL-SDR) · 1 MHz–6 GHz (HackRF)",
      "modulation": "Software demodulation of WFM, NFM, AM, USB, LSB, CW, and raw baseband I/Q",
      "bandwidth": "Instantaneous 2–20 MHz waterfall view; selectable 500 Hz to 200 kHz audio filter",
      "range": "Receive-only workbench tuned to any active local or HF skywave signal",
      "encoding": "Complex I(t) + j·Q(t) samples windowed and transformed via FFT into dBFS power bins",
      "waterfall": "Horizontal axis = frequency, vertical scrolling axis = time, color brightness = signal strength in dB.",
      "summary": "An SDR mixes a slice of radio spectrum down to baseband and samples it as paired I and Q numbers (preserving phase and distinguishing positive vs. negative frequency offsets). Software runs an FFT to draw the waterfall while filtering and demodulating your chosen station."
    }
  },
  "tool-freqs": {
    "subtitle": "Local Frequency Directory & Spectrum Allocation Lookup",
    "eraSpan": "1912 – Present",
    "diagram": "freq-directory-zip.svg",
    "diagramCaption": "ITU/FCC band plan hierarchy from VLF through microwave mapped by local service and ZIP code",
    "photo": "scanner.webp",
    "photoCaption": "Organized local frequency directory for public-safety, aviation, marine, and ham bands",
    "earlyOrigins": "After chaotic spark-gap interference during the 1912 Titanic disaster, the Radio Act of 1912 and the 1927/1934 US Communications Act created structured frequency allocations. Scanner enthusiasts traded printed 'Police Call' books for decades before searchable FCC ULS and county ZIP databases moved online.",
    "timeline": [
      [
        "1912",
        "Radio Act of 1912",
        "First US licensing and wavelength separation between maritime, military, and amateurs."
      ],
      [
        "1934",
        "FCC established",
        "Creates unified US civilian spectrum allocation table and station callsign registry."
      ],
      [
        "1970s",
        "Printed scanner directories",
        "Annual 'Police Call' and regional frequency guides help hobbyists program crystals."
      ],
      [
        "1999",
        "FCC Universal Licensing System",
        "Public electronic database indexes every licensed US repeater, tower, and business channel."
      ],
      [
        "2020–Present",
        "ZIP-to-SDR instant tuning",
        "Location-aware directories load local repeaters, airports, rail, and weather channels in one click."
      ]
    ],
    "howItWorks": {
      "band": "30 MHz – 1.3 GHz civilian allocations (Public Safety, Airband, Marine, Rail, Weather, Amateur, FRS/GMRS)",
      "modulation": "Lists expected mode (AM for airband, NFM for land mobile/marine/weather, P25/DMR for digital)",
      "bandwidth": "Standard channel step sizes: 5, 6.25, 12.5, and 25 kHz",
      "range": "Queries licensed transmitters and service allocations within your local ZIP radius",
      "encoding": "Structured frequency, mode, CTCSS/NAC tone, service category, and callsign metadata",
      "waterfall": "Knowing the band plan immediately explains what each spike on your waterfall belongs to.",
      "summary": "Every radio service lives in assigned slices of spectrum—AM voice in 118–137 MHz aviation, NFM in 156–162 MHz marine and 162.4–162.55 MHz NOAA weather. ZIP lookup matches your area's licensed stations straight to your scanner."
    }
  },
  "tool-devices": {
    "subtitle": "SDR, HackRF, PortaPack & LoRa Hardware Ecosystem",
    "eraSpan": "2010 – Present",
    "diagram": "sdr-hardware-connect.svg",
    "diagramCaption": "USB / WebUSB / Web Serial / Web Bluetooth connection paths from antenna to browser DSP",
    "photo": "sdr.webp",
    "photoCaption": "Software-defined radio and mesh transceivers connected to a workstation",
    "earlyOrigins": "Early PC SDRs like the 2002 SoftRock used fixed crystal oscillators and sound cards. The 2012 RTL-SDR (RTL2832U + R820T) democratized receive-only SDR, Michael Ossmann's 2014 HackRF One opened 1 MHz–6 GHz wideband experimentation (paired with the handheld PortaPack), and WebUSB brought plug-and-play control into modern browsers.",
    "timeline": [
      [
        "2002",
        "SoftRock soundcard SDR",
        "Low-cost kit introduces thousands of hams to quadrature I/Q reception."
      ],
      [
        "2012",
        "RTL-SDR RTL2832U",
        "24 MHz–1.7 GHz receive-only USB dongle becomes the universal entry SDR."
      ],
      [
        "2014",
        "HackRF One launched",
        "Open-source 1 MHz–6 GHz half-duplex 20 MSPS SDR unlocks wideband RF exploration."
      ],
      [
        "2015–2020",
        "PortaPack & Mayhem firmware",
        "Battery-powered touchscreen add-on turns HackRF into a portable RF analyzer."
      ],
      [
        "2020–Present",
        "WebUSB / Web Serial browser control",
        "Direct browser access connects RTL-SDR, HackRF, and LoRa mesh radios without heavy drivers."
      ]
    ],
    "howItWorks": {
      "band": "RTL-SDR: 24–1766 MHz (8-bit, 2.4 MSPS) · HackRF: 1–6000 MHz (8-bit, 20 MSPS) · LoRa: 433/868/915 MHz",
      "modulation": "Hardware streams raw digital I/Q samples (SDR) or framed Protobuf packets (LoRa mesh)",
      "bandwidth": "Up to 2.4 MHz (RTL-SDR) or 20 MHz (HackRF) real-time capture",
      "range": "Determined by antenna tuning, LNA gain, coax loss, and local noise floor",
      "encoding": "USB bulk I/Q endpoints (WebUSB), serial framing (Web Serial), or remote WebSocket IQ streams",
      "waterfall": "Proper RF gain staging keeps the noise floor low without causing strong local FM/cell stations to overload the ADC.",
      "summary": "The device panel pairs your browser directly with an RTL-SDR, HackRF, PortaPack, remote SDR server, or USB/BLE LoRa mesh radio, and sets your receiver coordinates for accurate range rings and Doppler math."
    }
  },
  "tool-scanbank": {
    "subtitle": "Multi-Channel Memory Scan Bank & Channel List Management",
    "eraSpan": "1968 – Present",
    "diagram": "wideband-sweep-scan.svg",
    "diagramCaption": "Automated squelch-gated channel stepping across saved analog and digital memory banks",
    "photo": "scanner.webp",
    "photoCaption": "Organized memory scan banks monitoring local repeaters, airband, and weather",
    "earlyOrigins": "The first 1968 Regency Monitoradio scanner stepped across 8 plug-in quartz crystals using discrete transistors. Microprocessor scanners of the 1980s introduced numbered memory banks and lockout keys; modern SDR scan banks hop across dozens of saved frequencies in milliseconds and import/export CSV lists.",
    "timeline": [
      [
        "1968",
        "First crystal-controlled scanner",
        "Automatic sequential channel stepping replaces manual dial tuning."
      ],
      [
        "1975",
        "Programmable keypad scanners",
        "PLL frequency synthesizers eliminate buying individual quartz crystals."
      ],
      [
        "1990s",
        "1,000-channel bank scanners",
        "Dynamic memory banks group police, fire, aviation, marine, and rail channels."
      ],
      [
        "2010s",
        "CHIRP & CSV channel sharing",
        "Open standardized CSV lists let operators back up and share local frequency banks."
      ],
      [
        "2020–Present",
        "SDR instant scan banks",
        "Fast FFT power detection skips dead frequencies in milliseconds without waiting for audio squelch."
      ]
    ],
    "howItWorks": {
      "band": "Any frequency supported by the connected SDR (HF, VHF, UHF, 700/800/900 MHz)",
      "modulation": "Per-channel mode memory (NFM, AM, WFM, USB/LSB, or trunked control)",
      "bandwidth": "Channel-specific filter width and squelch threshold in dBFS",
      "range": "Monitors all saved local channels within the connected antenna's reception footprint",
      "encoding": "Portable JSON/CSV channel tables with frequency, label, mode, squelch, and lockout flags",
      "waterfall": "Jumping across channels snaps the waterfall to each active transmission whenever signal power exceeds the squelch bar.",
      "summary": "Instead of tuning one station at a time, a Scan Bank cycles rapidly through your saved frequencies, pauses automatically when someone transmits above the squelch threshold, and resumes once the channel goes quiet."
    }
  },
  "tool-trunked": {
    "subtitle": "Trunked Radio Systems & Digital Voice Decoders (P25, DMR, NXDN, TETRA)",
    "eraSpan": "1980s – Present",
    "diagram": "trunked-scanner.svg",
    "diagramCaption": "Continuous control channel granting dynamic talkgroup voice slots across pooled RF channels",
    "photo": "repeater.webp",
    "photoCaption": "Multi-channel trunked repeater site coordinating municipal and fleet talkgroups",
    "earlyOrigins": "When cities ran out of VHF/UHF channels in the 1970s, Motorola and GE borrowed telephone-exchange trunking: instead of giving every department its own mostly-idle frequency, all agencies share a pool of 5–20 frequencies directed by one continuous digital control channel.",
    "timeline": [
      [
        "1980s",
        "SmartNet & EDACS analog trunking",
        "3600/9600 bps control channels assign analog FM voice frequencies on the fly."
      ],
      [
        "1995",
        "APCO P25 Phase I & TETRA",
        "Open digital trunking standards introduce interoperable vocoders and unit IDs."
      ],
      [
        "2005",
        "DMR Tier III & NXDN trunking",
        "Cost-effective digital trunked systems spread across utilities, transit, and venues."
      ],
      [
        "2012",
        "P25 Phase II TDMA simulcast",
        "Two voice paths per 12.5 kHz channel; LSM simulcast challenges legacy scanners."
      ],
      [
        "2015–Present",
        "SDRTrunk & OP25 wideband SDR",
        "A single 2.4 MHz SDR tracks the control channel and multiple voice calls simultaneously."
      ]
    ],
    "howItWorks": {
      "band": "VHF (150–174 MHz), UHF (450–470 MHz), 764–776 MHz, 851–861 MHz",
      "modulation": "C4FM / CQPSK LSM (P25), 4-FSK (DMR/NXDN), π/4-DQPSK (TETRA)",
      "bandwidth": "12.5 kHz channels (often clustered inside a 1–3 MHz site band)",
      "range": "15–50 km per trunked site or simulcast cell",
      "encoding": "Control-channel TSBK/OSW grant messages map Talkgroup IDs to active voice frequencies; IMBE/AMBE vocoders carry unencrypted speech",
      "waterfall": "One relentless, continuous 12.5 kHz control-channel stripe flanked by crisp rectangular voice bursts hopping across neighboring channels.",
      "summary": "The decoder locks onto the site's continuous control channel, reads channel-grant packets that announce which Talkgroup ID is speaking on which frequency, and automatically follows the conversation across the channel pool."
    }
  },
  "tool-tvsats": {
    "subtitle": "Over-the-Air Digital Television (ATSC 1.0 / 3.0) & Satellite Signals",
    "eraSpan": "1941 – Present",
    "diagram": "digital-tv-atsc.svg",
    "diagramCaption": "6 MHz ATSC 8-VSB pilot-tone spectrum vs. ATSC 3.0 OFDM and satellite dish aiming geometry",
    "photo": "tv.webp",
    "photoCaption": "Directional UHF/VHF Yagi television antenna aimed at regional broadcast towers",
    "earlyOrigins": "Commercial NTSC analog TV began in 1941 on 6 MHz VHF/UHF channels. In 1996, the US adopted ATSC 1.0 (8-VSB digital HDTV), completing the full-power analog shutoff in June 2009. ATSC 3.0 ('NextGen TV', 2017) modernizes OTA TV with OFDM for 4K HDR and rugged multipath reception.",
    "timeline": [
      [
        "1941",
        "NTSC analog television",
        "6 MHz channels pair vestigial-sideband AM video with FM audio."
      ],
      [
        "1953",
        "Compatible NTSC color",
        "3.579545 MHz chroma subcarrier adds color without breaking black-and-white sets."
      ],
      [
        "1996",
        "ATSC 1.0 8-VSB adopted",
        "Delivers 19.39 Mbps MPEG-2 HD and multi-subchannel broadcasting inside 6 MHz."
      ],
      [
        "2009",
        "US analog TV shutoff",
        "Full-power stations transition to digital RF channels 2–36 (54–608 MHz)."
      ],
      [
        "2017–Present",
        "ATSC 3.0 NextGen TV",
        "OFDM + IP transport improves indoor/mobile reception and emergency alerts."
      ]
    ],
    "howItWorks": {
      "band": "VHF-Lo (Ch 2–6: 54–88 MHz), VHF-Hi (Ch 7–13: 174–216 MHz), UHF (Ch 14–36: 470–608 MHz)",
      "modulation": "ATSC 1.0: 8-VSB with pilot tone 309 kHz above lower edge · ATSC 3.0: COFDM",
      "bandwidth": "6.0 MHz fixed television channel width (8 MHz in European DVB-T2)",
      "range": "40–110 km depending on tower height, terrain, and directional Yagi antenna gain",
      "encoding": "MPEG-2 TS (ATSC 1.0) or IP/HEVC (ATSC 3.0); PSIP maps physical RF channels to familiar virtual numbers",
      "waterfall": "Wide, flat 6 MHz rectangular wall with a razor-sharp pilot needle standing right near the lower edge (ATSC 1.0).",
      "summary": "Digital TV packs multiple HD/SD channels into a single 6 MHz slice. Because physical RF channel numbers often differ from virtual TV numbers, aiming a directional antenna at the exact tower bearing and checking the 8-VSB pilot strength makes fringe reception dramatically easier."
    }
  },
  "tool-mesh": {
    "subtitle": "Meshtastic & MeshCore LoRa Radio Workbench",
    "eraSpan": "2020 – Present",
    "diagram": "lora-css-mesh.svg",
    "diagramCaption": "Connected LoRa transceiver channel config, multi-hop text messaging, and battery/SNR history",
    "photo": "mesh.webp",
    "photoCaption": "Handheld LoRa mesh communicator paired for off-grid text and telemetry",
    "earlyOrigins": "Created in 2020 for backcountry skiers, hikers, and emergency preparedness groups, Meshtastic turned $25 LoRa development boards into encrypted off-grid text radios. MeshCore later emerged as a companion firmware focused on deterministic routed repeaters and ultra-lean battery life.",
    "timeline": [
      [
        "2013",
        "Sub-GHz LoRa silicon arrives",
        "Long-range chirp transceivers become accessible to makers."
      ],
      [
        "2020",
        "Meshtastic 1.0 released",
        "Open-source firmware adds AES-256 group channels and GPS sharing."
      ],
      [
        "2022",
        "Meshtastic 2.0 & nRF52 boards",
        "Ultra-low-power RAK4631 nodes run for weeks on a single Li-ion cell or small solar panel."
      ],
      [
        "2024",
        "MeshCore & managed flooding",
        "Improved hop-limit discipline and companion routing reduce regional channel congestion."
      ],
      [
        "2025–Present",
        "Browser-native mesh workbenches",
        "Web Serial / Web Bluetooth dashboards manage channels, telemetry, and live messaging."
      ]
    ],
    "howItWorks": {
      "band": "902–928 MHz (US ISM, 906.875 MHz default) · 868 MHz (EU) · 433 MHz",
      "modulation": "LoRa CSS (configurable presets: LongFast, MediumFast, ShortFast, LongModerate)",
      "bandwidth": "125 kHz, 250 kHz, or 500 kHz",
      "range": "2–15 km typical ground-to-ground; 50–200+ km ridge-to-ridge",
      "encoding": "AES-128/256 PSK channel encryption + Protobuf text, position, and telemetry frames",
      "waterfall": "Brief, clean rectangular LoRa chirp blocks each time a message, ACK, or node beacon transmits.",
      "summary": "Connecting your own LoRa radio lets you send and receive encrypted off-grid messages, monitor solar battery voltage and air-utilization percentage, and inspect SNR history for every neighbor your antenna hears."
    }
  },
  "tool-gchat": {
    "subtitle": "Global Mesh Chat & Local RF Radio Bridge",
    "eraSpan": "1988 – Present",
    "diagram": "mqtt-mesh-bridge.svg",
    "diagramCaption": "Real-time web chat room bridged cleanly to an operator's connected local LoRa mesh radio",
    "photo": "chat.webp",
    "photoCaption": "Live text messaging interface bridging web visitors with local off-grid mesh radios",
    "earlyOrigins": "Real-time text chat began with 1988 Internet Relay Chat (IRC) and amateur packet keyboard-to-keyboard QSOs. Modern mesh bridges combine familiar web chat rooms with local USB/Bluetooth LoRa radios so online operators and off-grid field nodes can exchange messages seamlessly.",
    "timeline": [
      [
        "1988",
        "Internet Relay Chat (IRC)",
        "Real-time multi-user text channels pioneer live online group messaging."
      ],
      [
        "1990s",
        "Amateur packet BBS & APRS messaging",
        "RF text bulletins and short callsign messages spread over VHF."
      ],
      [
        "2011",
        "WebSockets standardized",
        "Low-latency bidirectional browser messaging replaces polling."
      ],
      [
        "2021",
        "LoRa-to-web gateways",
        "Community bridges link local 915 MHz mesh channels with remote dashboards."
      ],
      [
        "2025–Present",
        "Opt-in RF bridge chat",
        "Operators choose when to relay web chat directly to their connected LoRa radio."
      ]
    ],
    "howItWorks": {
      "band": "WebSocket over HTTPS/TLS + optional local 906.875 / 868 MHz LoRa RF bridge",
      "modulation": "TCP/IP JSON frames on the web; LoRa CSS when bridged to a connected radio",
      "bandwidth": "Sub-1 kbps lightweight text messages (<=200 bytes for LoRa MTU compatibility)",
      "range": "Global over internet; local RF footprint when bridged through your own node",
      "encoding": "UTF-8 short text packets trimmed to fit LoRa maximum payload limits",
      "waterfall": "Each bridged outbound message triggers a single brief LoRa chirp burst from your local radio.",
      "summary": "Global Mesh Chat gives visitors an instant shared room to coordinate reception reports, antenna tests, and propagation checks—with an optional bridge that forwards messages to your connected local mesh radio."
    }
  },
  "tool-spectrum": {
    "subtitle": "Wideband Spectrum Search & Panoramic Frequency Sweep",
    "eraSpan": "1938 – Present",
    "diagram": "wideband-sweep-scan.svg",
    "diagramCaption": "Stepped local-oscillator retuning stitching dozens of FFT slices into one panoramic spectrum",
    "photo": "spectrum.webp",
    "photoCaption": "Panoramic wideband RF spectrum sweep revealing active transmitters across hundreds of MHz",
    "earlyOrigins": "In 1938, Marcel Wallace patented the 'panoramic adapter' so radio operators could watch an entire band on a cathode-ray tube instead of hunting blindly with a knob. Swept-tuned lab spectrum analyzers followed in the 1960s, and HackRF's `hackrf_sweep` (2016) brought 8 GHz/second panoramic sweeps to pocket-sized SDRs.",
    "timeline": [
      [
        "1938",
        "First panoramic radio adapter",
        "CRT screen visualizes neighboring signals around the tuned frequency."
      ],
      [
        "1964",
        "HP 851A swept spectrum analyzer",
        "Calibrated lab instrument measures signal power across microwave bands."
      ],
      [
        "2000s",
        "Real-time FFT analyzers",
        "Digital signal processing captures transient bursts missed by slow sweeps."
      ],
      [
        "2016",
        "HackRF 8 GHz/s wideband sweep",
        "Firmware-accelerated 20 MHz stepping scans 1 MHz–6 GHz in under a second."
      ],
      [
        "2020–Present",
        "Browser panoramic signal hunting",
        "Peak-hold envelopes expose intermittent pagers, ISM bursts, and unknown carriers."
      ]
    ],
    "howItWorks": {
      "band": "User-defined start/stop span across hardware limits (24–1766 MHz RTL-SDR; 1–6000 MHz HackRF)",
      "modulation": "Mode-agnostic RF power measurement (dBFS per FFT frequency bin)",
      "bandwidth": "Stitches 2 MHz (RTL-SDR) or 20 MHz (HackRF) hops into a continuous panoramic graph",
      "range": "Detects any active local transmitter above the receiver noise floor",
      "encoding": "Per-bin instantaneous, average, and peak-hold power arrays",
      "waterfall": "Reveals entire band landscapes at a glance—FM broadcast forest, cellular mesas, ISM dots, and quiet white-space gaps.",
      "summary": "Because a single SDR snapshot only sees 2–20 MHz at once, Spectrum Search rapidly steps the tuner across hundreds of megahertz and stitches the FFT slices together so you can spot active frequencies and click straight into them."
    }
  },
  "tool-voice": {
    "subtitle": "Amateur Voice, Shortwave & NOAA Weather Radio / SAME Alerts",
    "eraSpan": "1950s – Present",
    "diagram": "am-fm-modulation.svg",
    "diagramCaption": "Narrowband FM voice + 162.400–162.550 MHz NOAA Weather Radio and 1050 Hz / SAME alert tones",
    "photo": "weather.webp",
    "photoCaption": "All-hazards weather and amateur voice reception during severe storms",
    "earlyOrigins": "NOAA Weather Radio began in the 1950s as marine VHF forecasts and expanded into a 1,000+ transmitter US All-Hazards network on seven 162 MHz channels. In 1985, Specific Area Message Encoding (SAME) added AFSK digital headers so receivers wake up only for tornadoes or emergencies in your exact county.",
    "timeline": [
      [
        "1950s",
        "First marine VHF weather broadcasts",
        "Continuous recorded forecasts launch in New York and Chicago on 162.550 MHz."
      ],
      [
        "1975",
        "NOAA Weather Radio nationwide",
        "Designated the sole official US federal voice warning system for all hazards."
      ],
      [
        "1985",
        "SAME county-level digital alerts",
        "520.83 bps AFSK headers encode event type, county FIPS code, and expiration."
      ],
      [
        "1997",
        "Emergency Alert System (EAS)",
        "Broadcast TV/radio and NOAA SAME adopt a shared digital alert protocol."
      ],
      [
        "2020–Present",
        "SDR voice & SAME decoding",
        "Software demodulates ham FM/SSB voice, airband AM, and county SAME warnings."
      ]
    ],
    "howItWorks": {
      "band": "NOAA Weather: 162.400, 162.425, 162.450, 162.475, 162.500, 162.525, 162.550 MHz · Ham: 144–148 / 420–450 MHz",
      "modulation": "Narrowband FM (±5 kHz) · SAME alerts use 520.83 bps AFSK (1562.5 / 2083.3 Hz) + 1050 Hz attention tone",
      "bandwidth": "12.5–25 kHz VHF FM channels (2.7 kHz for HF SSB voice)",
      "range": "40–90 km from elevated NOAA and amateur repeater towers",
      "encoding": "SAME ASCII header (ZCZC-ORG-EEE-PSSCCC+TTTT-JJJHHMM-LLLLLLLL-) transmitted three times for error voting",
      "waterfall": "Steady continuous NFM voice ribbon on active NOAA channels; SAME alerts appear as three crisp 'duck-quack' digital bursts before the 1050 Hz tone.",
      "summary": "NOAA Weather Radio broadcasts continuous local forecasts 24/7 on seven VHF channels. Before severe warnings, it transmits three identical SAME digital bursts containing county FIPS codes so receivers alert only the affected area."
    }
  },
  "tool-pagers": {
    "subtitle": "POCSAG & FLEX Wide-Area Pager Radio Protocols",
    "eraSpan": "1949 – Present",
    "diagram": "pocsag-flex-pager.svg",
    "diagramCaption": "POCSAG 512/1200/2400 bps 2-FSK frames and FLEX 4-level FSK high-speed paging batches",
    "photo": "pager.webp",
    "photoCaption": "VHF/UHF paging receiver used by hospitals, volunteer fire departments, and infrastructure alerts",
    "earlyOrigins": "Al Gross patented the first wireless pager in 1949 for New York physicians. Tone-only pagers dominated the 1960s–70s until the British Post Office standardized POCSAG in 1978–1981 for numeric and alphanumeric text, followed by Motorola's higher-speed FLEX protocol in 1993. Hospitals and rural fire departments still rely on pagers because high-power VHF simulcast penetrates concrete basements where cell signals die.",
    "timeline": [
      [
        "1949",
        "First hospital radio pager",
        "One-way VHF pocket receiver alerts doctors inside New York hospitals."
      ],
      [
        "1978–1981",
        "POCSAG standardized",
        "Post Office Code Standardisation Advisory Group defines 512/1200/2400 bps 2-FSK paging."
      ],
      [
        "1993",
        "Motorola FLEX protocol",
        "4-level FSK up to 6400 bps increases capacity and triples pager battery life."
      ],
      [
        "1995",
        "Peak global pager era",
        "Over 60 million pagers operate worldwide before SMS cell phones surge."
      ],
      [
        "2000s–Present",
        "Mission-critical resilience",
        "Hospitals, volunteer fire/EMS, and industrial telemetry keep VHF/900 MHz paging alive."
      ]
    ],
    "howItWorks": {
      "band": "VHF (152–158 MHz), UHF (454–465 MHz), and 929–932 MHz paging bands",
      "modulation": "POCSAG: 2-FSK (±4.5 kHz shift, 512/1200/2400 bps) · FLEX: 2-FSK / 4-FSK (1600–6400 bps)",
      "bandwidth": "12.5–25 kHz VHF/UHF channels",
      "range": "30–100 km from high-power (100–500 W) simulcast mountain/rooftop transmitters",
      "encoding": "BCH(31,21) error-corrected 32-bit codewords with 21-bit RIC (capcode) address + 7-bit ASCII or BCD digits",
      "waterfall": "Very strong, clean twin-rail FSK bursts lasting 1–10 seconds with a characteristic alternating preamble trill.",
      "summary": "High-power paging transmitters blast simulcast FSK bursts across entire regions. Each pocket pager wakes only for its scheduled frame slot, checks for its unique capcode address, and decodes the error-corrected text message."
    }
  },
  "tool-ble": {
    "subtitle": "Bluetooth Low Energy (BLE) 2.4 GHz Advertising & GATT Discovery",
    "eraSpan": "1994 – Present",
    "diagram": "analog-fpv-ble-rail.svg",
    "diagramCaption": "2.4 GHz ISM 40-channel BLE layout with 3 dedicated advertising channels (37, 38, 39)",
    "photo": "bluetooth.webp",
    "photoCaption": "Short-range 2.4 GHz Bluetooth Low Energy sensors and radio peripherals",
    "earlyOrigins": "Ericsson began developing Bluetooth in 1994 as a short-range wireless replacement for RS-232 cables, launching Bluetooth 1.0 in 1999. In 2010, Bluetooth 4.0 introduced Bluetooth Low Energy (BLE)—radically cutting power so coin-cell beacons, fitness sensors, and LoRa mesh radios could pair with phones and browsers for months.",
    "timeline": [
      [
        "1994",
        "Bluetooth project started",
        "Frequency-hopping 2.4 GHz short-range radio designed to replace serial cables."
      ],
      [
        "1999",
        "Bluetooth 1.0 released",
        "79-channel 1 MHz GFSK hopping avoids Wi-Fi interference."
      ],
      [
        "2010",
        "Bluetooth 4.0 Low Energy (BLE)",
        "40-channel 2 MHz architecture with ultra-short advertising packets debuts."
      ],
      [
        "2016",
        "Bluetooth 5.0 Long Range",
        "Coded PHY (125/500 kbps) and 2 Mbps PHY quadruple range and double speed."
      ],
      [
        "2018–Present",
        "Web Bluetooth & mesh pairing",
        "Browsers pair directly with BLE environmental sensors and LoRa mesh nodes."
      ]
    ],
    "howItWorks": {
      "band": "2402–2480 MHz unlicensed 2.4 GHz ISM band (40 channels, 2 MHz spacing)",
      "modulation": "Gaussian Frequency Shift Keying (GFSK) at 1 Mbps, 2 Mbps, or Coded PHY",
      "bandwidth": "2 MHz per BLE channel; advertising on Ch 37 (2402), Ch 38 (2426), Ch 39 (2480 MHz) between Wi-Fi channels",
      "range": "10–50 meters typical indoors; 100–300+ meters outdoors with Coded PHY",
      "encoding": "Generic Access Profile (GAP) advertising beacons + GATT services/characteristics",
      "waterfall": "Rapid, tiny 2 MHz-wide dots hopping across 2.4 GHz, with steady rhythmic blips on 2402, 2426, and 2480 MHz.",
      "summary": "BLE peripherals sleep most of the time and wake briefly to broadcast short advertising packets on three frequencies tucked between Wi-Fi channels, letting nearby phones and browsers discover and connect with minimal battery drain."
    }
  },
  "tool-trains": {
    "subtitle": "Railway VHF Communications, EOT Telemetry & Nearby Cellular Monitoring",
    "eraSpan": "1945 – Present",
    "diagram": "analog-fpv-ble-rail.svg",
    "diagramCaption": "160–161 MHz AAR rail voice/defect detectors, 457.9375 MHz EOT telemetry, and LTE downlink cells",
    "photo": "train.webp",
    "photoCaption": "Freight locomotive using VHF railway dispatch, wayside defect detectors, and UHF EOT telemetry",
    "earlyOrigins": "Railroads adopted VHF voice radio after WWII to replace hand lanterns and trackside phone booths. In the 1980s, End-of-Train (EOT/FRED) UHF telemetry replaced the caboose by beaming brake-pipe pressure from the rear car to the locomotive, while wayside 'hotbox' detectors began speaking automated bearing-temperature reports on VHF.",
    "timeline": [
      [
        "1945",
        "First FCC railroad VHF channels",
        "97 AAR channels in 160.215–161.565 MHz connect dispatchers and crews."
      ],
      [
        "1970s",
        "Automated wayside defect detectors",
        "Trackside infrared sensors announce axle count and hot bearings over VHF voice."
      ],
      [
        "1984",
        "End-of-Train (EOT) UHF telemetry",
        "457.9375 MHz FSK data packets replace the caboose with live rear brake pressure."
      ],
      [
        "2013",
        "Narrowbanding & NXDN digital rail",
        "AAR shifts from 15 kHz to 7.5/12.5 kHz channels and adds 6.25 kHz NXDN voice."
      ],
      [
        "2020–Present",
        "Positive Train Control (PTC)",
        "220 MHz digital data links enforce speed limits and signal compliance automatically."
      ]
    ],
    "howItWorks": {
      "band": "AAR Rail Voice: 160.215–161.565 MHz · EOT/HOT: 452.9375 / 457.9375 MHz · Cellular: 600–2100 MHz",
      "modulation": "Rail: NFM voice, 1200 bps FFSK (EOT), NXDN 4-FSK · Cellular: LTE OFDMA broadcast blocks",
      "bandwidth": "12.5 kHz (rail voice/EOT) · 5–20 MHz (nearby cellular towers)",
      "range": "Rail voice: 10–40 km · EOT telemetry: 3–10 km · Cellular: 2–25 km",
      "encoding": "EOT transmits 74-bit BCH-protected frames with unit ID, brake pressure (psi), motion, and battery status",
      "waterfall": "Brief NFM speech bursts and automated defect-detector announcements on 160–161 MHz; rhythmic quarter-second EOT telemetry pips on 457.9375 MHz.",
      "summary": "Monitoring railway bands lets you hear live dispatcher clearances, automated wayside hotbox axle counts, and rear-car EOT brake telemetry—paired alongside passive identification of nearby cellular broadcast cells."
    }
  },
  "tool-fpv": {
    "subtitle": "Analog Composite Video & FPV Receiver (1.2, 2.4 & 5.8 GHz)",
    "eraSpan": "1941 – Present",
    "diagram": "analog-fpv-ble-rail.svg",
    "diagramCaption": "Wideband FM analog NTSC/PAL composite video line-sync waveform on 1.2 / 2.4 / 5.8 GHz",
    "photo": "fpv.webp",
    "photoCaption": "Analog FPV video receiver displaying zero-latency NTSC/PAL camera feed",
    "earlyOrigins": "Analog First-Person View (FPV) video borrows the exact 1941 NTSC / 1967 PAL composite scanline format invented for broadcast TV, modulated onto wideband microwave FM carriers on unlicensed 5.8 GHz or amateur 1.2/2.4 GHz bands. Pilots still prize analog FPV for sub-millisecond latency and graceful snow fade instead of frozen digital blocks.",
    "timeline": [
      [
        "1941–1967",
        "NTSC & PAL composite standards",
        "Interlaced 525/625-line analog video with horizontal and vertical sync pulses."
      ],
      [
        "1990s",
        "2.4 GHz wireless CCTV links",
        "Compact wideband FM analog video transmitters enter consumer electronics."
      ],
      [
        "2006–2012",
        "5.8 GHz FPV drone boom",
        "40-channel Raceband (5658–5917 MHz) lets multiple pilots fly together."
      ],
      [
        "2015",
        "Circularly polarized antennas",
        "Cloverleaf and pagoda antennas reject multipath ghosting indoors and near trees."
      ],
      [
        "2020–Present",
        "Analog + digital HD coexistence",
        "Zero-latency analog FPV remains a staple for micro drones, racing, and bench testing."
      ]
    ],
    "howItWorks": {
      "band": "1.2–1.3 GHz (amateur license required), 2.4 GHz ISM, and 5.65–5.95 GHz (5.8 GHz FPV bands A/B/E/F/R)",
      "modulation": "Wideband Frequency Modulation (FM) of baseband NTSC/PAL composite video",
      "bandwidth": "~16–20 MHz occupied RF bandwidth per analog video channel",
      "range": "300 m–5 km on 5.8 GHz with 25–200 mW; farther with high-gain patch/helical antennas",
      "encoding": "Uncompressed horizontal sync pulses (15.734 kHz NTSC / 15.625 kHz PAL), luminance voltage, and chroma burst",
      "waterfall": "Wide 16 MHz undulating FM 'mountain range' with prominent spikes spaced at the 15.7 kHz line-sync rate.",
      "summary": "Analog FPV continuously maps camera brightness directly to microwave frequency deviation—no packet buffering or compression—so receivers lock onto the horizontal sync pulses and paint every scanline with virtually zero delay."
    }
  },
  "tool-tx": {
    "subtitle": "Authorized Amateur / Bench Transmit (CW Morse, Test Tones & SSTV)",
    "eraSpan": "1844 – Present",
    "diagram": "cw-morse-sstv-tx.svg",
    "diagramCaption": "On-off keyed Morse code timing, calibrated bench tones, and line-by-line SSTV color encoding",
    "photo": "sdr.webp",
    "photoCaption": "HackRF bench transmitter connected through coax attenuation for authorized testing",
    "earlyOrigins": "Samuel Morse's 1844 telegraph code became radio's first universal language in the 1890s (Continuous Wave, CW). In 1958, Copthorne Macdonald invented Slow-Scan Television (SSTV) so amateurs could send still photos over a narrow 3 kHz voice channel—later used on Apollo moon missions and from the International Space Station.",
    "timeline": [
      [
        "1844",
        "Morse telegraph code",
        "Dot-and-dash variable-length encoding pioneers efficient text transmission."
      ],
      [
        "1913",
        "Vacuum-tube CW radio",
        "Pure narrowband Continuous Wave replaces wideband spark-gap transmitters."
      ],
      [
        "1958",
        "Slow-Scan TV (SSTV) invented",
        "Audio tones paint still images line by line inside a 3 kHz amateur SSB channel."
      ],
      [
        "1990s",
        "Martin & Scottie color SSTV",
        "RGB audio-frequency subcarriers send crisp color postcards in 36–114 seconds."
      ],
      [
        "2014–Present",
        "SDR bench & licensed ham TX",
        "HackRF generates clean CW, two-tone, and SSTV test signals on authorized bands or dummy loads."
      ]
    ],
    "howItWorks": {
      "band": "Authorized amateur radio allocations or shielded 50-ohm dummy load / bench coax only",
      "modulation": "CW (On-Off Keyed carrier), Single/Two-Tone audio test, FM/SSB SSTV (1500–2300 Hz audio tones)",
      "bandwidth": "150 Hz (CW) · 3 kHz (SSB SSTV) · 12.5 kHz (FM SSTV)",
      "range": "Bench/coax testing or local VHF/HF amateur range strictly within license privileges",
      "encoding": "International Morse timing (1:3 dot/dash) · VIS header + 1200 Hz sync + 1500–2300 Hz luminance/RGB (Martin M1/Scottie S1)",
      "waterfall": "CW looks like crisp vertical dashes; SSTV paints a unmistakable striped musical ribbon of 1200 Hz sync and 1500–2300 Hz image tones.",
      "summary": "Designed strictly for licensed amateur bands and shielded bench testing: generate clean Morse ID beacons, calibrated receiver-alignment tones, or SSTV test cards while observing band plans, low-pass filtering, and legal power/frequency limits."
    }
  },
  "tool-share": {
    "subtitle": "Community Live Receiver Feed Sharing",
    "eraSpan": "2007 – Present",
    "diagram": "receiver-range-share.svg",
    "diagramCaption": "Local SDR decoders anonymizing and streaming decoded position frames to community layers",
    "photo": "server.webp",
    "photoCaption": "Networked receiver station sharing decoded aviation, marine, and mesh packets",
    "earlyOrigins": "Single-antenna reception is always limited by Earth curvature and local hills. Starting with coastal AIS and ADS-B networks in 2007–2012, volunteers began pooling decoded public telemetry frames from home SDRs to build open, resilient community situational maps.",
    "timeline": [
      [
        "2007",
        "Coastal AIS volunteer feeds",
        "First grassroots marine VHF sharing networks launch."
      ],
      [
        "2012",
        "Raspberry Pi + RTL-SDR feeders",
        "Low-power $50 stations run 24/7 in attics and rooftops worldwide."
      ],
      [
        "2015",
        "Multi-protocol feeder boxes",
        "Single stations share 1090 MHz ADS-B, 978 MHz UAT, AIS, and APRS together."
      ],
      [
        "2018",
        "Automated radiosonde sharing",
        "SondeHub and auto_rx crowdsource weather balloon tracking globally."
      ],
      [
        "2024–Present",
        "Browser-native opt-in sharing",
        "Operators toggle which decoded layers they want to share with the community map."
      ]
    ],
    "howItWorks": {
      "band": "Shares decoded metadata from local RF receivers (1090, 978, 403, 162, 144, 131, 906 MHz)",
      "modulation": "Decoded JSON/WebSocket telemetry (raw audio/I/Q stays local on your machine)",
      "bandwidth": "Tiny 1–10 kbps outbound JSON packet stream",
      "range": "Extends your local horizon into the shared community layer footprint",
      "encoding": "Structured state vectors with receiver region, signal SNR, and timestamp",
      "waterfall": "Purely network-level sharing of packets your local SDR already decoded from the air.",
      "summary": "Sharing your live receiver feed contributes your antenna's unique local horizon to the community layers—sending only lightweight decoded packet summaries while keeping raw RF audio and I/Q private on your own computer."
    }
  },
  "tool-capture": {
    "subtitle": "Audio Call Recorder & Raw I/Q Baseband Signal Capture",
    "eraSpan": "1940s – Present",
    "diagram": "sdr-iq-waterfall.svg",
    "diagramCaption": "Tap points for demodulated WAV audio recording vs. lossless raw I/Q baseband capture",
    "photo": "ham.webp",
    "photoCaption": "Recorded radio audio clips and wideband I/Q captures for offline replay and analysis",
    "earlyOrigins": "Radio monitors once recorded rare shortwave catches on reel-to-reel and cassette tape—losing everything outside the single tuned channel. Software-Defined Radio introduced raw I/Q baseband recording, freezing an entire 2–20 MHz slice of spectrum to disk so you can re-tune and demodulate any station inside it years later.",
    "timeline": [
      [
        "1940s–1970s",
        "Magnetic tape audio logging",
        "Reel-to-reel and cassette recorders preserve voice QSOs and airband calls."
      ],
      [
        "1990s",
        "PC soundcard WAV recording",
        "VOX squelch-triggered software logs scanner traffic automatically."
      ],
      [
        "2008",
        "Wideband I/Q baseband files",
        "Perseus and Winrad popularize recording entire HF bands for offline DXing."
      ],
      [
        "2017",
        "SigMF metadata standard",
        "Signal Metadata Format pairs raw I/Q files with JSON frequency, sample rate, and antenna notes."
      ],
      [
        "2020–Present",
        "Browser WAV & I/Q capture",
        "One-click recording saves clean demodulated audio or raw signal snapshots straight to disk."
      ]
    ],
    "howItWorks": {
      "band": "Captures any active frequency tuned on the SDR workbench",
      "modulation": "Demodulated PCM audio (WAV/WebM) or raw complex 8-bit/16-bit I/Q samples",
      "bandwidth": "Audio: 8–48 kHz mono/stereo · Raw I/Q: full 2–20 MHz SDR passband",
      "range": "Offline archival and playback of any signal your receiver hears",
      "encoding": "Standard RIFF WAV audio or interleaved I/Q binary with center-frequency metadata",
      "waterfall": "Replaying a saved I/Q capture recreates the exact live waterfall so you can test different filters and decoders offline.",
      "summary": "Audio capture records clean, squelch-gated voice calls in small files, while raw I/Q capture preserves the entire untouched RF passband so you can zoom in, change demodulation modes, and decode mystery bursts offline."
    }
  },
  "tool-log": {
    "subtitle": "Receiver Activity Log & Decoded Signal Audit Trail",
    "eraSpan": "1901 – Present",
    "diagram": "receiver-range-share.svg",
    "diagramCaption": "Chronological UTC event log correlating frequency, mode, callsign/ID, SNR, and coordinates",
    "photo": "log.webp",
    "photoCaption": "Structured receiver activity log recording decoded signals and station events",
    "earlyOrigins": "Since the earliest shipboard Marconi rooms, radio operators kept paper station logbooks recording UTC time, frequency, callsign, and signal report (RST). Modern SDR activity logs automate every entry—timestamping decoded aircraft, ships, mesh nodes, pagers, and frequency hits into searchable records.",
    "timeline": [
      [
        "1901",
        "Paper maritime radio logs",
        "Operators hand-write UTC timestamps, frequencies, and Morse distress traffic."
      ],
      [
        "1934",
        "RST signal reporting system",
        "Readability-Strength-Tone (599) standardizes amateur reception reports."
      ],
      [
        "1980s",
        "Computerized ham logbooks",
        "DOS/PC databases replace paper logs and track DXCC countries and grids."
      ],
      [
        "1996",
        "ADIF interchange format",
        "Amateur Data Interchange Format standardizes portable radio log exports."
      ],
      [
        "2020–Present",
        "Unified multi-mode SDR logs",
        "Real-time event feeds correlate ADS-B, AIS, APRS, LoRa, and scanner activity with SNR."
      ]
    ],
    "howItWorks": {
      "band": "Logs events across every active SDR decoder, scanner channel, and mesh radio",
      "modulation": "Records mode, frequency, signal strength (dBFS/SNR), and decoded payload summary",
      "bandwidth": "Lightweight text/JSON event stream stored locally in your session",
      "range": "Tracks every local and shared signal event from start of session",
      "encoding": "UTC-timestamped structured records filterable by source, callsign, ICAO/MMSI, or frequency",
      "waterfall": "Clicking a logged event lets you correlate brief waterfall blips with exact decoded timestamps and station IDs.",
      "summary": "The Receiver Activity Log acts as an automated digital logbook—recording every decoded aircraft, vessel, weather balloon, mesh packet, and scanner hit with UTC timestamps and signal quality so nothing scrolls away unnoticed."
    }
  }
};
})(window);
