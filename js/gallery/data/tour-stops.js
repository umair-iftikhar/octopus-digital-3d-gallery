/**
 * TOUR_STOPS: the stops of the tours. Every stop has a recording with the same name in assets/voice-gallery.js.
 *
 *   room, standAt [x, z], lookAt [x, y, z], title, text, textUrdu (the caption in Roman Urdu),
 *   onStart, onEnd (something happens in the factory), seconds (how long to stay without voice)
 */
window.TOUR_STOPS = (() => {
  const setLine = (isRunning) => () => {
    if (PLANT.running !== isRunning) {
      PLANT.toggleLine();
    }
  };

  const stops = {
    octopus: {
      room: "hall",
      standAt: [0, 8.6],
      lookAt: [0, 4, 0],
      title: "The data octopus",
      text: "Eight arms, eight products. The lights are data travelling from each product to one core.",
      textUrdu: "Aath arms, aath products. Roshniyan woh data hain jo har product se ek core tak ja raha hai.",
    },
    stands: {
      room: "hall",
      standAt: [-5.4, 6.2],
      lookAt: [-9.8, 2.9, 6.2],
      title: "Product stands",
      text: "Every stand has a demo you can use, and a button for the live app.",
      textUrdu: "Har stand par chalne wala demo hai aur live app ka button bhi.",
    },
    h1: {
      room: "history",
      standAt: [-17, -3.8],
      lookAt: [-18, 2.3, -8.8],
      title: "1984 to 2014: the Avanceon years",
      text: "An automation business founded by Bakhtiar Hameed Wain grows from Pakistan to the Gulf and the United States, then lists on the stock exchange.",
      textUrdu:
        "Bakhtiar Hameed Wain ki company Pakistan se Gulf aur America tak phaili, phir stock exchange par list hui.",
    },
    h2: {
      room: "history",
      standAt: [-33, -2.8],
      lookAt: [-37.8, 2.3, 0.3],
      title: "2017 to 2021: how Octopus was born",
      text: "Avanceon sets up a digital company, renames it Octopus Digital in 2019, moves its support business into it, and lists it in 2021.",
      textUrdu: "Avanceon ne digital company banai, 2019 mein naam Octopus Digital hua, aur 2021 mein yeh list hui.",
    },
    h3: {
      room: "history",
      standAt: [-31.5, 3.4],
      lookAt: [-31.6, 2.3, 8.8],
      title: "The Octopus years",
      text: "Empiric AI, a company in Dubai, then OmniChat, OmniDocs and digital twins.",
      textUrdu: "Empiric AI, Dubai, phir OmniChat, OmniDocs aur digital twins.",
    },
    leaders: {
      room: "leaders",
      standAt: [0, -19],
      lookAt: [0, 2.3, -27.8],
      title: "Leadership and vision",
      text: "The Chairman and the CEO, with the vision, the mission and the board around the room.",
      textUrdu: "Chairman aur CEO, saath mein vision, mission aur board.",
    },
    library: {
      room: "library",
      standAt: [-16.6, -18.4],
      lookAt: [-18, 1.7, -21],
      title: "The document library",
      text: "OmniDocs reads the shelves and shows the one section that answers the question.",
      textUrdu: "OmniDocs saari documents parh kar wahi section dikhata hai jis mein jawab hai.",
    },
    office: {
      room: "office",
      standAt: [14.2, -18.9],
      lookAt: [17, 1.75, -25.5],
      title: "The manager's office",
      text: "He asks OmniChat why production was lost. The answer comes from the factory next door.",
      textUrdu:
        "Manager OmniChat se poochta hai production kyun kam hui. Jawab saath wali factory ke data se aata hai.",
    },
    line: {
      room: "factory",
      standAt: [21.5, 0],
      lookAt: [21.8, 1.8, 6],
      title: "The digital factory",
      text: "The line is being stopped now. Watch the alarm lamps turn red.",
      textUrdu: "Line ab roki ja rahi hai. Alarm lamps red hote dekhein.",
      onStart: setLine(false),
    },
    cloud: {
      room: "factory",
      standAt: [29.5, -1],
      lookAt: [34, 2.6, -6.4],
      title: "OmniConnect in the middle",
      text: "The PLC reports the stop, the gateway sends it, and OmniConnect turns it into KPIs.",
      textUrdu: "PLC stop batata hai, gateway bhejta hai, OmniConnect us se KPIs banata hai.",
    },
    wall: {
      room: "factory",
      standAt: [33.2, 1],
      lookAt: [43.8, 3.7, -2.6],
      title: "Everyone sees the same truth",
      text: "OEE falls and the energy load drops. The line starts again when you move on.",
      textUrdu: "OEE gira, energy load kam hua. Aage barhte hi line dobara chalegi.",
      seconds: 10,
      onEnd: setLine(true),
    },
    util: {
      room: "factory",
      standAt: [34, 3.2],
      lookAt: [33, 1.8, 11],
      title: "Utilities",
      text: "Chiller, compressor and boiler on the same system. The boiler is amber because it makes less steam than normal.",
      textUrdu: "Chiller, compressor aur boiler bhi isi system par. Boiler amber hai kyunki steam normal se kam hai.",
    },
    twin: {
      room: "twin",
      standAt: [33.1, -15.9],
      lookAt: [34.6, 1.4, -20.4],
      title: "Twin lab",
      text: "A real pump on the left. On the right its digital twin, which knows what the pump should deliver.",
      textUrdu: "Bayen asli pump, dayen us ka digital twin jo janta hai pump ko kitna dena chahiye.",
    },
    stories: {
      room: "stories",
      standAt: [0, 17.2],
      lookAt: [0, 2.4, 27.8],
      title: "Customer stories",
      text: "Ten published results, from tea to textiles to gas networks.",
      textUrdu: "Das published results: chai, textile, gas network aur mazeed.",
    },
    round: {
      room: "diglog",
      standAt: [-20.4, 22.6],
      lookAt: [-22.5, 1.5, 28.6],
      title: "The Digital Log area",
      text: "Operators walk their rounds with tablets. They scan a code, log the reading and move on.",
      textUrdu: "Operators tablet le kar round kar rahe hain: code scan, reading log, aage.",
    },
    sup: {
      room: "diglog",
      standAt: [-22, 20.4],
      lookAt: [-22, 3.1, 14.2],
      title: "The supervisor's wall",
      text: "Who logged what, what is out of range and what is overdue.",
      textUrdu: "Kis ne kya log kiya, kya range se bahar hai aur kya late hai.",
    },
    fuel: {
      room: "fuel",
      standAt: [16, 22.8],
      lookAt: [22, -1.2, 20.4],
      title: "The fuel station",
      text: "You are standing on the tanks. Every car that fills up lowers a level.",
      textUrdu: "Aap tanks ke upar kharay hain. Har gari ke saath level kam hota hai.",
    },
    fuel2: {
      room: "fuel",
      standAt: [22, 20.4],
      lookAt: [22, 3.4, 14.2],
      title: "Stock against the books",
      text: "Days of cover and the daily count on one screen.",
      textUrdu: "Kitne din ka stock hai aur rozana ka hisab ek hi screen par.",
    },
    sites: {
      room: "sites",
      standAt: [0, 31.6],
      lookAt: [0, 1.9, 39.8],
      title: "Choose a site",
      text: "These doors lead to a gas field, a bottling plant and fuel stations. The gas field has its own tours.",
      textUrdu: "Yahan se gas field, bottling plant aur fuel stations par ja sakte hain. Gas field ke apne tours hain.",
    },
    desk: {
      room: "stories",
      standAt: [0, 19.4],
      lookAt: [0, 2.4, 27.8],
      title: "Your next step",
      text: "Choose what you like and send it. That is all.",
      textUrdu: "Jo pasand aaye chunein aur hamein bhej dein. Bas.",
      seconds: 9,
    },
  };
  for (const [name, stop] of Object.entries(stops)) {
    stop.voiceKey = name;
  }
  return stops;
})();

/** Tours by what the visitor does. The last one shows everything. */
window.GALLERY_TOURS = [
  {
    id: "plant",
    name: "Plant or production manager",
    icon: "omnioee",
    stops: ["octopus", "line", "cloud", "wall", "round", "sup", "office", "desk"],
  },
  {
    id: "maint",
    name: "Maintenance and reliability",
    icon: "apx",
    stops: ["octopus", "util", "twin", "round", "library", "desk"],
  },
  { id: "cfo", name: "Finance", icon: "roi", stops: ["octopus", "wall", "twin", "fuel", "fuel2", "stories", "desk"] },
  {
    id: "it",
    name: "IT and digital",
    icon: "omniconnect",
    stops: ["octopus", "cloud", "wall", "office", "library", "stories", "desk"],
  },
  { id: "omc", name: "Fuel retail", icon: "fintechfuel", stops: ["octopus", "fuel", "fuel2", "stories", "desk"] },
  {
    id: "ceo",
    name: "CEO or board",
    icon: "leaders",
    stops: ["octopus", "h2", "leaders", "office", "wall", "stories", "desk"],
  },
  {
    id: "all",
    name: "Show me everything",
    icon: "rooms",
    stops: [
      ...["octopus", "stands", "h1", "h2", "h3", "leaders", "library", "office", "line", "cloud", "wall"],
      ...["twin", "stories", "round", "sup", "fuel", "fuel2", "sites", "desk"],
    ],
  },
].map((tour) => ({ ...tour, stops: tour.stops.map((name) => TOUR_STOPS[name]) }));
