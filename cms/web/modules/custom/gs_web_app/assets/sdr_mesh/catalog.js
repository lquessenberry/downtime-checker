/* Shared catalog for the sdr-mesh.app Website View and 3D globe. */
(function(root){
"use strict";
const groups=[
 ["public","Broadcasting, scanners and global networks"],
 ["sdr","Local SDR and amateur radio"],
 ["community","Community shared receivers"],
 ["research","RF research and communications sites"],
 ["space","Radio telescopes and space tracking"],
 ["tools","SDR, HackRF and mesh tools"]
];
const layers=[];
function add(type,key,group,title,img,desc,color,tool){
 const prefix={sdr:"sdr",cf:"cf",core:"core",xl:"x",mqtt:"mqtt"}[type];
 layers.push({id:type==="mqtt"?"mqtt":prefix+"-"+key,type,key,group,title,img,desc,color:color||"#38bdf8",tool:tool||""});
}
add("core","amfm","public","Global AM and FM Broadcast Towers","broadcast","AM and FM radio stations around the world, grouped by city. Select a location to see its stations.","#fbbf24","tuner");
add("core","stream","public","Live Scanner Feeds","scanner","Public radio scanner systems. Select a system to listen inside the site.","#fb7185","trunked");
add("core","mesh","public","Global Mesh Nodes","mesh","Public Meshtastic and LoRa mesh nodes mapped around the world.","#c4b5fd","mesh");
add("mqtt","mqtt","public","Public MQTT Mesh Feed","mqtt-broker","Recently heard public Meshtastic nodes reported through the internet MQTT feed.","#a78bfa","mesh");
add("core","celltowers","public","USA Cell Towers","cell","Registered antenna structures and cellular license sites across the United States. Zoom in for every tower in view.","#f97316");
add("core","jamming","public","Reported GPS Interference","gps","Read-only reports of areas where GPS reception is degraded or disrupted.","#f87171");
add("xl","faa-navaids","public","US Flight Navigation Aids","vor","VOR, NDB and DME radio navigation aids used by aircraft in the United States and its territories.","#9cc0e6");

const local=[
["sat","Amateur Satellites and Doppler","satellite","Amateur radio satellites overhead with Doppler-corrected downlink frequencies. Works without a radio.","#93c5fd","tvsats"],
["adsb","Local ADS-B Aircraft","adsb-receiver","1090 MHz Mode-S and ADS-B signals from aircraft your antenna hears.","#38bdf8","devices"],
["uat","Local UAT Aircraft","uat-fisb","978 MHz UAT aircraft, FIS-B ground towers and airport weather.","#7dd3fc","devices"],
["acars","Local ACARS and VDL2","acars-cockpit","Aircraft ACARS on 131.550 MHz and VDL2 on 136.975 MHz: positions, ground stations and messages.","#fda4af","devices"],
["ais","Local AIS Vessels","ais-receiver","Marine vessel positions and information on 161.975 and 162.025 MHz.","#a5b4fc","devices"],
["aprs","Local APRS Stations","aprs-tracker","Amateur packet positions on 144.390 MHz, or 144.800 MHz in Europe, plus FT8 and JS8 grid spots.","#fbbf24","voice"],
["hd","Local HD Radio Towers","hd-radio","FM stations carrying HD Radio digital sidebands, with tower locations when transmitted.","#f9a8d4","tuner"],
["mesh","Local Mesh Nodes","mesh-handheld","Meshtastic, MeshCore and LoRa nodes your antenna hears on 868, 906.875 and 915 MHz.","#c4b5fd","mesh"],
["sitemesh","Site Mesh Radios","mesh-site","Live mesh radios connected on this site and the over-the-air nodes they hear.","#12b76a","mesh"],
["dispatch","Local Radio GPS Units","handheld","Location reports from P25, DMR, NXDN and TETRA radios.","#fb923c","trunked"],
["meter","Local Utility Meters","meter","Utility meter transmissions around 910–920 MHz, shown approximately near your receiver.","#fcd34d","devices"],
["sonde","Local Weather Balloons","balloon","Radiosondes on 400–406 MHz with temperature, humidity and predicted landing position.","#f0abfc","devices"],
["lte","LTE Alert Areas","lte-alert","Wireless Emergency Alert and ETWS areas, plus LTE cells your antenna hears.","#f87171","trains"],
["range","Receiver Range and Live Signal","receiver","Range rings around your receiver and the farthest signal decoded.","#7dd3fc","devices"],
["hfspots","HF Digital Spots","hf","Live global HF propagation arcs and spots for FT8, WSPR and CW.","#34d399","voice"],
["repeaters","Ham Radio Repeaters","repeater","Local and regional VHF and UHF amateur repeaters using FM, DMR, D-Star and Fusion, with tuning and Scan Bank controls.","#4ade80","voice"],
["rfcov","RF Coverage and Line of Sight","terrain","Terrain-aware radio line of sight and Fresnel coverage calculated from elevation data.","#22c55e","mesh"]
];
for(const [k,t,i,d,c,tool] of local)add("sdr",k,"sdr",t,i,d,c,tool);
const comm=[
["adsb","Community ADS-B Aircraft","adsb-community","Aircraft positions on 1090 MHz shared by other receivers.","#38bdf8"],
["uat","Community UAT Aircraft","helicopter","978 MHz aircraft and weather information shared by other receivers.","#7dd3fc"],
["acars","Community ACARS and VDL2","acars-airport-vhf","Aircraft data-link positions and messages shared by other receivers.","#fda4af"],
["ais","Community AIS Vessels","ship","Marine vessel positions shared by other receivers.","#a5b4fc"],
["aprs","Community APRS Stations","ham","Amateur radio packet stations shared by other receivers.","#fbbf24"],
["hd","Community HD Radio Towers","hd-studio","Digital FM radio tower locations shared by other receivers.","#f9a8d4"],
["mesh","Community Mesh Nodes","mesh-gateway","Mesh network nodes shared by other receivers.","#c4b5fd"],
["sonde","Community Weather Balloons","radiosonde","Weather balloon positions and readings shared by other receivers.","#f0abfc"]
];
for(const [k,t,i,d,c] of comm)add("cf",k,"community",t,i,d,c,"share");
const research=[
["cp-global-elf-vlf-transmitters","Global ELF, VLF and ULF Transmitters","vlf","Very low frequency transmission sites around the world."],
["cp-global-haarp-ionospheric-heaters","Global Ionospheric Research Transmitters","haarp","High-power transmitters used to study and modify the ionosphere."],
["cp-global-ionosonde-network","Global Ionosonde Network","ionosonde","Ionosonde stations that measure the height and density of ionospheric layers."],
["cp-global-middle-atmosphere-radars","Middle Atmosphere and Meteor Radars","radar","MST, MF and meteor radars that observe the atmosphere."],
["cp-global-submarine-cable-landings","Submarine Telecommunication Cable Landings","cable","Coastal landing points where undersea communication cables connect to land networks."],
["cp-superdarn-radars","Super Dual Auroral Radar Network","superdarn","High-frequency SuperDARN radars that observe the upper atmosphere and ionosphere."],
["cp-haarp-gakona","HAARP Research Facilities at Gakona","ionosphere-array","Facilities of the High-Frequency Active Auroral Research Program in Alaska."]
];
for(const [k,t,i,d] of research)add("xl",k,"research",t,i,d,"#a9c4d6");
const space=[
["cp-global-radio-telescopes","Global Radio Telescopes","telescope","Radio telescopes and deep-space communication stations around the world."],
["cp-doris-system","DORIS Orbit Determination System","doris","Ground beacons used to determine satellite orbits and measure positions on Earth."],
["cp-giant-metrewave-radio-telescope","Giant Metrewave Radio Telescope","gmrt","The Giant Metrewave Radio Telescope array and its associated sites in India."],
["cp-expanded-very-large-array","Expanded Very Large Array","vla","The Very Large Array radio observatory and related sites in New Mexico."],
["cp-low-frequency-array-lofar","Low-Frequency Array (LOFAR)","lofar","Low-frequency radio astronomy stations across Europe."],
["cp-very-long-baseline-array","Very Long Baseline Array","vlba","Widely separated radio antennas that work together as one interferometer."]
];
for(const [k,t,i,d] of space)add("xl",k,"space",t,i,d,"#c3b2f0");

const tools=[
["tuner","Tuner and Waterfall","spectrum","Tune frequencies, choose demodulation modes and watch the live spectrum and waterfall."],
["freqs","Frequency Search","freq-search","Look up local frequencies by ZIP code and add them to your scanner."],
["devices","Connect SDR and Mesh Devices","sdr","Connect a HackRF, PortaPack, RTL-SDR or a remote SDR, and set your receiver location."],
["scanbank","Scan Bank","scanbank","Save channels, scan analog and trunked frequencies, and import or export channel lists.","tuner"],
["trunked","Trunked Radio Decoder","trunked-radio","Follow and decode P25, DMR, NXDN, TETRA and other trunked radio systems."],
["tvsats","Digital TV and Satellites","tv","Scan digital television channels, aim a TV antenna and receive satellite signals."],
["mesh","Meshtastic and MeshCore Radio","mesh-radio-kit","Connect a LoRa mesh radio, send messages and view node battery and signal history."],
["gchat","Global Mesh Chat","chat","Chat with other visitors and bridge messages to your connected mesh radio."],
["spectrum","Spectrum Search and Wideband Sweep","wideband-sweep","Sweep across a wide range of frequencies to find active signals."],
["voice","Voice, Amateur Radio and Weather","weather","Listen to voice and amateur radio, scan NOAA weather channels and decode emergency alerts."],
["pagers","Pager Decoder","pager","Decode pager transmissions received by your radio."],
["ble","Bluetooth Devices","bluetooth","Explore Bluetooth devices available to your browser."],
["trains","Trains and Cellular Signals","train","Monitor railway radio signals and nearby cellular transmissions."],
["fpv","Analog Video and FPV Viewer","fpv","View analog video from your own FPV equipment on 1.2, 2.4 and 5.8 GHz.","tvsats"],
["tx","Legal HackRF Transmit","cw-key","Transmit CW and Morse, test tones, SSTV test cards and bench signals on frequencies you are authorized to use."],
["share","Share Live Receiver Feed","server","Share what your receiver hears with the community map."],
["capture","Capture and Call Recorder","recorder","Record received audio and save signal captures."],
["log","Receiver Activity Log","log","Review decoded signals and receiver events."]
].map(([id,title,img,desc,tab])=>({id,title,img,desc,tab:tab||id}));
const byId=new Map(layers.map(l=>[l.id,l]));
function resolve(token){
 if(!token)return null;
 if(byId.has(token))return byId.get(token);
 if(token.startsWith("x:"))return byId.get("x-"+token.slice(2))||null;
 if(token.startsWith("f:"))return byId.get("cf-"+token.slice(2))||null;
 return layers.find(l=>l.type==="core"&&l.key===token)||layers.find(l=>l.type==="sdr"&&l.key===token)||layers.find(l=>l.type==="xl"&&l.key===token)||null;
}
root.SdrCatalog={groups,layers,tools,byId,resolve};
})(window);
