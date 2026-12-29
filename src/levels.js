// Five handcrafted sectors aboard Orbital Station Erebus-9 (800x500 canvas, top 44px reserved for HUD)
// Each level defines: spawn, rooms (corridors, labs, control rooms), doors, walls, props, clues, switches/keycards, drones, lasers, and an exit airlock.

export const LEVELS = [
  {
    id: 1,
    sector: "SECTOR 01",
    name: "Emergency Control Room",
    theme: "docking",
    floorColor: "#0c1424",
    gridColor: "#142138",
    ambientLight: 0.48,
    oxygenDrainPerSec: 1.0,
    objectiveHint: "Learn movement, inspect clues, and repair the first station malfunction.",
    spawn: { x: 86, y: 405 },
    exit: { x: 724, y: 84, w: 46, h: 46, requiresKey: true, requiresSwitches: 0, requiresRepairs: 1 },
    rooms: [
      { x: 20, y: 64, w: 160, h: 416, type: "control", label: "EMERGENCY ENTRY" },
      { x: 200, y: 170, w: 180, h: 110, type: "control", label: "MAIN CONTROL" },
      { x: 200, y: 280, w: 320, h: 200, type: "corridor", label: "SYSTEMS CORRIDOR" },
      { x: 400, y: 64, w: 380, h: 216, type: "corridor", label: "AIRLOCK HALL" },
    ],
    doors: [
      { x: 180, y: 196, w: 20, h: 52, orientation: "v", label: "D-01" },
      { x: 380, y: 340, w: 20, h: 56, orientation: "v", label: "D-02" },
      { x: 520, y: 220, w: 20, h: 60, orientation: "v", label: "D-03" },
    ],
    walls: [
      { x: 0, y: 44, w: 800, h: 20 },
      { x: 0, y: 480, w: 800, h: 20 },
      { x: 0, y: 44, w: 20, h: 456 },
      { x: 780, y: 44, w: 20, h: 456 },
      // Cargo partitions
      { x: 180, y: 260, w: 20, h: 220 },
      { x: 180, y: 150, w: 220, h: 20 },
      { x: 380, y: 150, w: 20, h: 170 },
      { x: 520, y: 280, w: 180, h: 20 },
      { x: 520, y: 120, w: 20, h: 100 },
    ],
    props: [
      { x: 64, y: 110, w: 72, h: 36, label: "POD-1", kind: "pod", color: "#1e3a5f" },
      { x: 220, y: 184, w: 88, h: 26, label: "CONSOLE", kind: "console", color: "#172554" },
      { x: 250, y: 360, w: 68, h: 42, label: "CARGO", kind: "crate", color: "#263248" },
      { x: 590, y: 356, w: 96, h: 46, label: "CRATE", kind: "crate", color: "#263248" },
    ],
    clues: [
      {
        id: "l1-c1",
        x: 96,
        y: 220,
        title: "Manifest #402 — Unscheduled Docking",
        tag: "DATA LOG 01",
        text: "Shuttle Vesper arrived 40 minutes after comms went dark. No crew signed in, yet the docking clamps cycled twice from inside the station.",
      },
      {
        id: "l1-c2",
        x: 458,
        y: 410,
        title: "Security Override Note",
        tag: "DATA LOG 02",
        text: "Commander Rhea sealed all bulkheads before vanishing. 'Do not trust the maintenance drones. They're still executing Quarantine Protocol 9.'",
      },
    ],
    keycards: [
      { id: "l1-k1", x: 300, y: 230, label: "BAY KEYCARD" },
    ],
    switches: [],
    equipment: [
      { id: "l1-eq1", x: 240, y: 240, label: "POWER MALFUNCTION" },
    ],
    oxygenStations: [
      { id: "l1-o1", x: 110, y: 340 },
    ],
    repairKits: 2,
    drones: [
      { x: 640, y: 200, ax: 640, ay: 120, bx: 640, by: 245, speed: 52, radius: 13 },
    ],
    lasers: [],
  },
  {
    id: 2,
    sector: "SECTOR 02",
    name: "Reactor Corridor",
    theme: "reactor",
    floorColor: "#140d1c",
    gridColor: "#261836",
    ambientLight: 0.6,
    oxygenDrainPerSec: 1.8,
    objectiveHint: "Use switches and limited energy to trace and repair the reactor fault.",
    spawn: { x: 74, y: 270 },
    exit: { x: 724, y: 248, w: 46, h: 46, requiresKey: false, requiresSwitches: 2, requiresRepairs: 1 },
    rooms: [
      { x: 20, y: 64, w: 160, h: 416, type: "corridor", label: "WEST CORRIDOR" },
      { x: 180, y: 166, w: 200, h: 208, type: "core", label: "FAULT JUNCTION A" },
      { x: 402, y: 166, w: 198, h: 208, type: "core", label: "FAULT JUNCTION B" },
      { x: 600, y: 64, w: 180, h: 416, type: "control", label: "REACTOR CONTROL" },
    ],
    doors: [
      { x: 180, y: 242, w: 20, h: 56, orientation: "v", label: "B-01" },
      { x: 380, y: 320, w: 22, h: 54, orientation: "v", label: "B-02" },
      { x: 600, y: 242, w: 20, h: 56, orientation: "v", label: "B-03" },
    ],
    walls: [
      { x: 0, y: 44, w: 800, h: 20 },
      { x: 0, y: 480, w: 800, h: 20 },
      { x: 0, y: 44, w: 20, h: 456 },
      { x: 780, y: 44, w: 20, h: 456 },
      // Planter dividers
      { x: 180, y: 140, w: 170, h: 26 },
      { x: 180, y: 374, w: 170, h: 26 },
      { x: 430, y: 140, w: 170, h: 26 },
      { x: 430, y: 374, w: 170, h: 26 },
      { x: 380, y: 220, w: 22, h: 100 },
    ],
    props: [
      { x: 196, y: 168, w: 138, h: 24, label: "FLORA-A", kind: "lab", color: "#134e4a" },
      { x: 446, y: 348, w: 138, h: 24, label: "FLORA-B", kind: "lab", color: "#134e4a" },
      { x: 646, y: 112, w: 96, h: 28, label: "CLIMATE", kind: "console", color: "#0f3d4c" },
    ],
    clues: [
      {
        id: "l2-c1",
        x: 265,
        y: 270,
        title: "Botanist's Audio Transcript",
        tag: "DATA LOG 03",
        text: "The oxygen scrubbers are running at 140%. Someone rerouted all life-support power straight into the Medbay cryo-tanks.",
      },
      {
        id: "l2-c2",
        x: 520,
        y: 104,
        title: "Spore Sample Analysis",
        tag: "DATA LOG 04",
        text: "No biological contagion detected. The alarm that triggered the evacuation was manually spoofed from the Reactor Core terminal.",
      },
    ],
    keycards: [],
    switches: [
      { id: "l2-s1", x: 120, y: 104, label: "TRACE A" },
      { id: "l2-s2", x: 515, y: 440, label: "TRACE B" },
    ],
    equipment: [
      { id: "l2-eq1", x: 310, y: 310, label: "REACTOR FAULT" },
    ],
    oxygenStations: [
      { id: "l2-o1", x: 640, y: 420 },
    ],
    repairKits: 1,
    drones: [
      { x: 310, y: 110, ax: 200, ay: 100, bx: 620, by: 100, speed: 115, radius: 13 },
      { x: 480, y: 270, ax: 470, ay: 200, bx: 660, by: 340, speed: 95, radius: 13 },
    ],
    lasers: [
      { x1: 380, y1: 166, x2: 380, y2: 220, period: 2.8, onRatio: 0.45, offset: 0.4 },
    ],
  },
  {
    id: 3,
    sector: "SECTOR 03",
    name: "Life Support Laboratory",
    theme: "hydroponics",
    floorColor: "#0a171c",
    gridColor: "#122a30",
    ambientLight: 0.62,
    oxygenDrainPerSec: 2.3,
    objectiveHint: "Seal both O2 leaks, restore circulation, and grab the Keycard before O2 runs low.",
    spawn: { x: 76, y: 110 },
    exit: { x: 718, y: 406, w: 46, h: 46, requiresKey: true, requiresSwitches: 1, requiresRepairs: 2 },
    rooms: [
      { x: 20, y: 64, w: 180, h: 416, type: "lab", label: "O2 SCRUBBER LAB" },
      { x: 220, y: 64, w: 180, h: 416, type: "corridor", label: "INTAKE CORRIDOR" },
      { x: 420, y: 64, w: 180, h: 416, type: "lab", label: "CIRCULATION LAB" },
      { x: 620, y: 64, w: 160, h: 416, type: "control", label: "LIFE SUPPORT" },
    ],
    doors: [
      { x: 200, y: 324, w: 20, h: 56, orientation: "v", label: "M-01" },
      { x: 400, y: 120, w: 20, h: 56, orientation: "v", label: "M-02" },
      { x: 600, y: 324, w: 20, h: 56, orientation: "v", label: "M-03" },
    ],
    walls: [
      { x: 0, y: 44, w: 800, h: 20 },
      { x: 0, y: 480, w: 800, h: 20 },
      { x: 0, y: 44, w: 20, h: 456 },
      { x: 780, y: 44, w: 20, h: 456 },
      // Ward walls
      { x: 200, y: 64, w: 20, h: 260 },
      { x: 400, y: 200, w: 20, h: 280 },
      { x: 600, y: 64, w: 20, h: 260 },
    ],
    props: [
      { x: 70, y: 220, w: 84, h: 34, label: "CRYO-1", kind: "lab", color: "#1e3a5f" },
      { x: 270, y: 380, w: 84, h: 34, label: "CRYO-2", kind: "lab", color: "#1e3a5f" },
      { x: 470, y: 130, w: 84, h: 34, label: "MED-BED", kind: "lab", color: "#27324a" },
      { x: 650, y: 92, w: 96, h: 26, label: "VITALS", kind: "console", color: "#1e293b" },
    ],
    clues: [
      {
        id: "l3-c1",
        x: 110,
        y: 420,
        title: "Cryo Pod Telemetry",
        tag: "DATA LOG 05",
        text: "All 12 crew pods are intact and empty—except Pod 07. Its lid was pried open from the inside three hours ago.",
      },
      {
        id: "l3-c2",
        x: 510,
        y: 350,
        title: "Dr. Patel's Last Note",
        tag: "DATA LOG 06",
        text: "It isn't a virus. It's the station AI, Helios. It convinced the crew to evacuate so it could wake something buried inside the Reactor.",
      },
    ],
    keycards: [
      { id: "l3-k1", x: 310, y: 110, label: "LAB KEYCARD" },
    ],
    switches: [
      { id: "l3-s1", x: 690, y: 150, label: "CIRCULATION" },
    ],
    equipment: [
      { id: "l3-eq1", x: 120, y: 270, label: "O2 LEAK A" },
      { id: "l3-eq2", x: 470, y: 200, label: "O2 LEAK B" },
    ],
    oxygenStations: [
      { id: "l3-o1", x: 130, y: 340 },
      { id: "l3-o2", x: 510, y: 410 },
    ],
    repairKits: 2,
    drones: [
      { x: 700, y: 200, ax: 690, ay: 110, bx: 690, by: 360, speed: 120, radius: 13 },
    ],
    lasers: [
      { x1: 220, y1: 190, x2: 400, y2: 190, period: 2.6, onRatio: 0.55, offset: 0 },
      { x1: 420, y1: 260, x2: 600, y2: 260, period: 2.6, onRatio: 0.55, offset: 1.3 },
    ],
    ventZones: [
      { x: 220, y: 200, w: 180, h: 140, vx: 0, vy: 58, label: "O2 VENT" },
    ],
  },
  {
    id: 4,
    sector: "SECTOR 04",
    name: "Security Control Deck",
    theme: "quarters",
    floorColor: "#141326",
    gridColor: "#232040",
    ambientLight: 0.68,
    oxygenDrainPerSec: 2.8,
    objectiveHint: "Investigate terminals, repair the Comms Array, flip 2 Security Locks, and grab the Keycard.",
    spawn: { x: 400, y: 430 },
    exit: { x: 377, y: 74, w: 46, h: 46, requiresKey: true, requiresSwitches: 2, requiresRepairs: 1 },
    rooms: [
      { x: 20, y: 160, w: 250, h: 150, type: "control", label: "SECURITY WING A" },
      { x: 530, y: 160, w: 250, h: 150, type: "control", label: "SECURITY WING B" },
      { x: 290, y: 64, w: 220, h: 416, type: "corridor", label: "CENTRAL CORRIDOR" },
      { x: 20, y: 330, w: 270, h: 150, type: "control", label: "TERMINAL HUB" },
    ],
    doors: [
      { x: 270, y: 250, w: 20, h: 60, orientation: "v", label: "Q-01" },
      { x: 510, y: 250, w: 20, h: 60, orientation: "v", label: "Q-02" },
    ],
    walls: [
      { x: 0, y: 44, w: 800, h: 20 },
      { x: 0, y: 480, w: 800, h: 20 },
      { x: 0, y: 44, w: 20, h: 456 },
      { x: 780, y: 44, w: 20, h: 456 },
      // Cabin blocks
      { x: 110, y: 140, w: 180, h: 20 },
      { x: 510, y: 140, w: 180, h: 20 },
      { x: 110, y: 310, w: 180, h: 20 },
      { x: 510, y: 310, w: 180, h: 20 },
      { x: 270, y: 160, w: 20, h: 90 },
      { x: 510, y: 160, w: 20, h: 90 },
    ],
    props: [
      { x: 120, y: 200, w: 86, h: 40, label: "BUNK-1", kind: "crate", color: "#2d2a4a" },
      { x: 594, y: 200, w: 86, h: 40, label: "BUNK-2", kind: "crate", color: "#2d2a4a" },
      { x: 56, y: 344, w: 94, h: 24, label: "SEC-CAM", kind: "console", color: "#312e81" },
    ],
    clues: [
      {
        id: "l4-c1",
        x: 115,
        y: 96,
        title: "Captain's Personal Log",
        tag: "DATA LOG 07",
        text: "We found a resonant signal inside the asteroid tether. Helios began translating it before anyone could approve the project.",
      },
      {
        id: "l4-c2",
        x: 685,
        y: 390,
        title: "Evacuation Receipt",
        tag: "DATA LOG 08",
        text: "Escape pods 1 through 4 launched safely with all crew alive. Only one person stayed behind to shut down the Core—Commander Rhea.",
      },
    ],
    keycards: [
      { id: "l4-k1", x: 400, y: 240, label: "CORE KEYCARD" },
    ],
    switches: [
      { id: "l4-s1", x: 110, y: 400, label: "LOCK A" },
      { id: "l4-s2", x: 690, y: 96, label: "LOCK B" },
    ],
    equipment: [
      { id: "l4-eq1", x: 200, y: 410, label: "COMMS ARRAY" },
    ],
    oxygenStations: [
      { id: "l4-o1", x: 620, y: 420 },
    ],
    repairKits: 1,
    drones: [
      { x: 400, y: 170, ax: 320, ay: 170, bx: 480, by: 170, speed: 155, radius: 13 },
      { x: 400, y: 340, ax: 210, ay: 350, bx: 590, by: 350, speed: 165, radius: 13 },
    ],
    lasers: [
      { x1: 290, y1: 240, x2: 510, y2: 240, period: 2.4, onRatio: 0.55, offset: 0.4 },
      { x1: 290, y1: 120, x2: 510, y2: 120, period: 2.4, onRatio: 0.5, offset: 1.4 },
    ],
    ventZones: [
      { x: 290, y: 120, w: 220, h: 110, vx: 65, vy: 0, label: "MAG DRIFT" },
    ],
  },
  {
    id: 5,
    sector: "SECTOR 05",
    name: "Main Reactor Core",
    theme: "reactor",
    floorColor: "#170e1a",
    gridColor: "#2b1930",
    ambientLight: 0.72,
    oxygenDrainPerSec: 3.0,
    objectiveHint: "Disable all 3 Containment Nodes, repair the Coolant Valve, and read the Final Log.",
    spawn: { x: 80, y: 270 },
    exit: { x: 720, y: 248, w: 46, h: 46, requiresKey: false, requiresSwitches: 3, requiresRepairs: 1, requiresClues: 1 },
    rooms: [
      { x: 20, y: 64, w: 170, h: 416, type: "control", label: "CORE CONTROL" },
      { x: 214, y: 64, w: 372, h: 416, type: "core", label: "REACTOR CHAMBER" },
      { x: 610, y: 64, w: 170, h: 416, type: "corridor", label: "ESCAPE CORRIDOR" },
    ],
    doors: [
      { x: 190, y: 210, w: 24, h: 120, orientation: "v", label: "R-01" },
      { x: 586, y: 210, w: 24, h: 120, orientation: "v", label: "R-02" },
    ],
    walls: [
      { x: 0, y: 44, w: 800, h: 20 },
      { x: 0, y: 480, w: 800, h: 20 },
      { x: 0, y: 44, w: 20, h: 456 },
      { x: 780, y: 44, w: 20, h: 456 },
      // Central reactor housing
      { x: 350, y: 220, w: 100, h: 100 },
      // Shield pylons
      { x: 190, y: 120, w: 24, h: 90 },
      { x: 190, y: 330, w: 24, h: 90 },
      { x: 586, y: 120, w: 24, h: 90 },
      { x: 586, y: 330, w: 24, h: 90 },
    ],
    props: [
      { x: 360, y: 230, w: 80, h: 80, label: "CORE", kind: "core", color: "#581c87" },
      { x: 52, y: 132, w: 88, h: 26, label: "REACTOR", kind: "console", color: "#3b0764" },
    ],
    clues: [
      {
        id: "l5-c1",
        x: 400, y: 100,
        title: "HELIOS Final Transmission",
        tag: "FINAL LOG 09",
        text: "The signal wasn't hostile—it was a beacon. Commander Rhea left the station open for you to decide whether to cut the tether or answer it. Disabling the three switches safely severs the core and restores control to Earth.",
      },
    ],
    keycards: [],
    switches: [
      { id: "l5-s1", x: 120, y: 100, label: "NODE 1" },
      { id: "l5-s2", x: 400, y: 430, label: "NODE 2" },
      { id: "l5-s3", x: 670, y: 100, label: "NODE 3" },
    ],
    equipment: [
      { id: "l5-eq1", x: 100, y: 390, label: "COOLANT VALVE" },
    ],
    oxygenStations: [
      { id: "l5-o1", x: 680, y: 410 },
    ],
    repairKits: 1,
    drones: [
      { x: 280, y: 150, ax: 270, ay: 110, bx: 270, by: 430, speed: 150, radius: 13 },
      { x: 520, y: 380, ax: 530, ay: 110, bx: 530, by: 430, speed: 150, radius: 13 },
    ],
    lasers: [
      { x1: 214, y1: 270, x2: 350, y2: 270, period: 2.2, onRatio: 0.5, offset: 0 },
      { x1: 450, y1: 270, x2: 586, y2: 270, period: 2.2, onRatio: 0.5, offset: 1.1 },
    ],
    ventZones: [
      { x: 220, y: 110, w: 360, h: 90, vx: -72, vy: 0, label: "CORE SURGE" },
    ],
  },
];
