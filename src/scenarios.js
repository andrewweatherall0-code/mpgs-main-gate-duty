/**
 * MPGS: Main Gate Duty — Defence Animal Training Regiment (DATR) Melton Mowbray
 * File: src/scenarios.js
 *
 * Complete 16-scenario DATR Melton Mowbray gate duty matrix, shift states,
 * interactive boot-search cargo definitions, and Cpl Robertson UHF banter.
 * Simulated operational date: 14 NOV 2024 (ensures all expiry checks match canon).
 */

export const DUTY_DATE_LABEL = '14 NOV 2024';

export const SHIFTS = {
  DAY: {
    id: 'SHIFT_DAY',
    key: 'DAY',
    name: 'Day Shift',
    hours: '0600 - 1800',
    ambience: 'Overcast Leicestershire sky, damp road, distant canine barking from RAVC kennels.',
    alertState: 'BIKINI BLACK',
    alertClass: 'alert-state-black',
    searchMandate: 'Standard random inspection: 1 in 4 civilian/contractor boots, visual pass check.',
    ambientFog: 0.018,
    rainMode: 'DAY',
    wetTarmac: true
  },
  NIGHT: {
    id: 'SHIFT_NIGHT',
    key: 'NIGHT',
    name: 'Night Shift',
    hours: '1800 - 0600',
    ambience: 'Steady East Midlands rain, wet tarmac glare, floodlit main gate barrier, wind rattling perimeter mesh.',
    alertState: 'BIKINI AMBER',
    alertClass: 'alert-state-amber',
    searchMandate: 'Heightened vigilance: 100% contractor vehicle search, strict verification of night work chits.',
    ambientFog: 0.024,
    rainMode: 'NIGHT',
    wetTarmac: true
  },
  HIGH_ALERT: {
    id: 'SHIFT_LOCKDOWN',
    key: 'HIGH_ALERT',
    name: 'State Red Lockdown',
    hours: 'ACTIVE OPERATIONAL DRILL',
    ambience: 'Siren echo across Remount Barracks, armed MPGS roving sentry deployed to crash barrier.',
    alertState: 'BIKINI RED',
    alertClass: 'alert-state-red',
    searchMandate: 'Mandatory 100% full boot inspection and cab sweep. Zero exceptions.',
    ambientFog: 0.028,
    rainMode: 'ALERT',
    wetTarmac: true
  }
};

export const SCENARIOS = [
  {
    id: 'SCN-001',
    shiftKey: 'DAY',
    modelKey: 'landRover',
    driver: {
      name: 'Sgt Luke Preece',
      surname: 'PREECE',
      firstNames: 'LUKE',
      role: 'RAVC Military Working Dog Handler',
      serviceBranch: 'Royal Army Veterinary Corps',
      bloodGroup: 'O POS',
      portrait: 'preece.jpg'
    },
    vehicle: {
      make: 'Land Rover',
      model: 'Wolf Defender XD',
      colour: 'NATO Green / Matt Black',
      registration: 'KD 44 AA',
      keeper: 'MOD — DATR CANINE SQN'
    },
    idCard: {
      type: 'MOD90',
      number: '25194821',
      rank: 'Sgt',
      nameOnCard: 'L PREECE',
      expiryDate: '14/08/2027',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'EXEMPT_MOD',
      tax: 'EXEMPT_MOD',
      pncFlag: 'NONE',
      notes: 'Assigned to DATR Canine Training Squadron.'
    },
    bootContents: [
      '2x heavy-duty K9 bite sleeves',
      'Galvanised steel dog crate (empty)',
      'Muddy rubber wellies (size 10)',
      'Thermos flask with lukewarm Earl Grey'
    ],
    bootItems: [
      { id: 'b1', x: 18, y: 24, w: 30, h: 24, label: 'K9 Bite Sleeves (x2)', detail: 'Standard RAVC jute training sleeves, scuffed.', category: 'legit', icon: 'sleeve' },
      { id: 'b2', x: 54, y: 18, w: 34, h: 36, label: 'Steel Dog Crate', detail: 'Galvanised MWD transport crate — empty & latched.', category: 'legit', icon: 'crate' },
      { id: 'b3', x: 16, y: 60, w: 26, h: 26, label: 'Muddy Wellies', detail: 'Size 10 green Dunlop wellingtons caked in Melton clay.', category: 'redHerring', icon: 'boots' },
      { id: 'b4', x: 56, y: 64, w: 24, h: 20, label: 'Thermos Flask', detail: 'Lukewarm Earl Grey tea. Smells slightly of wet dog.', category: 'redHerring', icon: 'thermos' }
    ],
    verdict: 'ADMIT',
    accessStatus: 'MILITARY STAFF (DATR CANINE SQN)',
    eduFact: 'UK Armed Forces vehicles on MOD plates (like KD 44 AA) are Crown-exempt from civilian DVSA MOTs and road tax — REME technicians inspect them to military standards.',
    reason: 'Valid regular MOD90, clean military registration, standard approved training equipment.',
    radioPrompt: 'Morning Sentry. Preece from Canine Squadron coming back from the tracking field. Check him through.',
    reactionAdmit: 'Out of the rain, Preece. Get those dogs fed before the CO takes his morning stroll.',
    reactionDeny: 'What are you playing at? That is Sgt Preece! He has been posted here since before you joined the gate force!',
    reactionDetain: 'Hold fire! Detaining our own dog sergeant? Stand down before you cause an incident!'
  },
  {
    id: 'SCN-002',
    shiftKey: 'DAY',
    modelKey: 'ravcVan',
    paintHex: '#eef3f8',
    driver: {
      name: 'Gareth Oldfield',
      surname: 'OLDFIELD',
      firstNames: 'GARETH',
      role: 'Farrier Supplies Delivery Driver',
      serviceBranch: 'Civilian Contractor (Belvoir Forge Supplies)',
      portrait: 'oldfield.jpg'
    },
    vehicle: {
      make: 'Ford',
      model: 'Transit 350 LWB',
      colour: 'Frozen White',
      registration: 'FP18 XLO',
      keeper: 'BELVOIR FORGE SUPPLIES LTD'
    },
    idCard: {
      type: 'VISITOR_PASS',
      number: 'VP-2024-0981',
      company: 'Belvoir Forge Supplies Ltd',
      nameOnCard: 'Gareth Oldfield',
      escortOfficer: 'WO2 M. HALSTEAD (RAVC)',
      zones: 'STABLES / FARRIER FORGE',
      expiryDate: '30/11/2024',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: 'Contractor delivery authorised via Defence Infrastructure Organisation chit.'
    },
    bootContents: [
      '40x boxed steel horseshoes (Sizes 4 & 5)',
      '2x propane farrier forge tanks (valves capped & tagged)',
      'Bag of Melton Mowbray pork pies from Dickinson & Morris',
      'Wooden handle hoof rasps and nippers'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 34, h: 28, label: 'Steel Horseshoes (x40)', detail: 'Boxed Sizes 4 & 5 matching DIO consignment sheet.', category: 'legit', icon: 'box' },
      { id: 'b2', x: 56, y: 20, w: 30, h: 32, label: 'Propane Forge Tanks', detail: '2x gas cylinders, valves capped, safety tags current.', category: 'legit', icon: 'tank' },
      { id: 'b3', x: 16, y: 58, w: 28, h: 24, label: 'Melton Pork Pies', detail: 'Dickinson & Morris Ye Olde Pork Pie Shoppe bag. Still warm.', category: 'redHerring', icon: 'pie' },
      { id: 'b4', x: 52, y: 62, w: 32, h: 22, label: 'Hoof Rasps & Nippers', detail: 'Standard farrier hand tools in canvas roll.', category: 'legit', icon: 'tools' }
    ],
    verdict: 'ADMIT',
    accessStatus: 'PRE-BOOKED DIO DELIVERY PASS',
    eduFact: 'DATR Remount Barracks employs qualified military and civilian farriers to shoe ceremonial and training horses across the regiment.',
    reason: 'Legitimate delivery order, verified contractor pass, unexpired vehicle documents, forge tanks tagged safely.',
    radioPrompt: 'Farrier delivery van at the drop arm. Check his consignment sheet against the daily DIO manifest.',
    reactionAdmit: 'Pies stay on the dashboard, Gareth. Gate 3 to Equine Training Wing. Keep under fifteen.',
    reactionDeny: 'Why did you turn him around? The Forge Master will have our hide if those horses go un-shoed.',
    reactionDetain: 'Bit keen on the flexicuffs there, sentry. It is horseshoes, not an explosive ordnance device.'
  },
  {
    id: 'SCN-003',
    shiftKey: 'DAY',
    modelKey: 'ravcVan',
    paintHex: '#aeb8c4',
    driver: {
      name: 'Darren Finch',
      surname: 'FINCH',
      firstNames: 'DARREN',
      dob: '09.08.1975',
      birthPlace: 'LEICESTER, UK',
      issueDate: '12.03.2019',
      address: '18 ASFORDBY RD, MELTON MOWBRAY, LE13 0HR',
      role: 'Agricultural Drainage Specialist',
      serviceBranch: 'Civilian Subcontractor',
      portrait: 'finch.jpg'
    },
    vehicle: {
      make: 'Vauxhall',
      model: 'Vivaro 2900',
      colour: 'Silver',
      registration: 'ET14 KKL',
      keeper: 'FINCH DRAINAGE SERVICES'
    },
    idCard: {
      type: 'UK_LICENCE',
      number: 'FINCH758092DF9KL',
      nameOnCard: 'Darren Finch',
      expiryDate: '12/03/2029',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'FLAGGED',
      mot: 'EXPIRED (4 months elapsed)',
      tax: 'EXPIRED',
      pncFlag: 'PNC_VEHICLE_NO_INSURANCE',
      notes: 'No active commercial motor insurance policy recorded on MID.'
    },
    bootContents: [
      'Industrial drain snakes and high-pressure hose reels',
      'Yellow high-visibility coats covered in slurry',
      'Assorted pipe fittings and jubilee clips',
      'Mud-encrusted trenching spade'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 36, h: 30, label: 'Drain Hose Reels', detail: 'High-pressure jetting reels and coiled rods.', category: 'legit', icon: 'hose' },
      { id: 'b2', x: 56, y: 22, w: 28, h: 28, label: 'Slurry Hi-Vis Coats', detail: 'Heavily mud-splattered contractor jackets.', category: 'redHerring', icon: 'vest' },
      { id: 'b3', x: 18, y: 60, w: 28, h: 22, label: 'Pipe Fittings', detail: 'PVC couplings and stainless jubilee clips.', category: 'legit', icon: 'tools' },
      { id: 'b4', x: 52, y: 60, w: 34, h: 22, label: 'Trenching Spade', detail: 'Standard agricultural drainage shovel.', category: 'legit', icon: 'tools' }
    ],
    verdict: 'DENY',
    accessStatus: 'CONTRACTOR LISTED — CHECK VEHICLE DOCS',
    eduFact: 'Even authorised contractors are refused entry (DENY) if their civilian vehicle lacks valid MOT, tax, or motor insurance — but it is a civil/traffic matter, not a military arrest.',
    reason: 'Civilian vehicle has expired MOT, unpaid road tax, and no active insurance on the Police National Computer.',
    radioPrompt: 'Vivaro van looks a right state. Run the registration through the PNC terminal before you lift that barrier.',
    reactionAdmit: 'You just waved through an uninsured rustbucket with no MOT! Guard Commander is pulling the logbook right now.',
    reactionDeny: 'Good catch, sentry. Spin him round onto the bypass. No insurance means no access to MoD property.',
    reactionDetain: 'No grounds for military arrest here. Just tell him to reverse off the establishment and call his boss.'
  },
  {
    id: 'SCN-004',
    shiftKey: 'DAY',
    modelKey: 'horsebox',
    towModelKey: 'civilianSuv',
    paintHex: '#1e3a5f',
    driver: {
      name: 'Marcus Vance',
      surname: 'VANCE',
      firstNames: 'MARCUS',
      role: 'Equine Feed Distributor',
      serviceBranch: 'Unverified Civilian',
      portrait: 'vance.jpg'
    },
    vehicle: {
      make: 'Isuzu 4x4 & Trailer',
      model: 'D-Max + Twin-Axle Horsebox',
      colour: 'Navy Blue / White Trailer',
      registration: 'WA66 GZP',
      keeper: 'MIDLAND EQUINE PELLETS (UNLISTED)'
    },
    idCard: {
      type: 'VISITOR_PASS',
      number: 'VP-2023-4110',
      company: 'Midland Equine Pellets',
      nameOnCard: 'M VANCE',
      escortOfficer: 'UNVERIFIED SIGNATURE',
      zones: 'ALL ZONES (ALTERED)',
      expiryDate: '18/06/2023',
      tampered: true,
      expired: true,
      tamperNote: 'Laminate peeled & expiry ink smudged'
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: 'No expected heavy deliveries logged for Equine Wing today.'
    },
    bootContents: [
      'Pallets of barley grass and high-fibre horse feed',
      'High-spec DJI Matrice 300 commercial drone concealed in feed sack',
      'Long-range telephoto camera zoom lenses (400mm f/2.8)',
      'RF spectrum analyser hand-held unit'
    ],
    bootItems: [
      { id: 'b1', x: 12, y: 18, w: 34, h: 32, label: 'Horse Feed Pallets', detail: 'Barley grass sacks — one sack feels strangely rigid inside.', category: 'legit', icon: 'sack' },
      { id: 'b2', x: 54, y: 20, w: 34, h: 30, label: 'CONCEALED DRONE', detail: 'CONTRABAND: DJI Matrice 300 commercial UAV hidden inside feed sack!', category: 'contraband', icon: 'drone' },
      { id: 'b3', x: 16, y: 58, w: 30, h: 24, label: '400mm Telephoto Lens', detail: 'CONTRABAND: Undeclared long-range optical surveillance lenses!', category: 'contraband', icon: 'camera' },
      { id: 'b4', x: 56, y: 60, w: 28, h: 24, label: 'RF Spectrum Analyser', detail: 'CONTRABAND: Hand-held radio frequency reconnaissance scanner!', category: 'contraband', icon: 'radio' }
    ],
    verdict: 'DETAIN',
    accessStatus: 'UNLISTED DELIVERY — CHECK PASS & TRAILER',
    eduFact: 'Unauthorized drones and long-range optics near MoD sites breach Air Navigation Order & Official Secrets protections — always DETAIN rather than turning suspects away.',
    reason: 'Expired and altered visitor pass, concealed surveillance drone and long-range optics hidden in animal feed.',
    radioPrompt: '4x4 towing a horse trailer at the barrier. We have no feed delivery on today gate sheet. Look close at that pass and check the trailer.',
    reactionAdmit: 'DISASTER! You let an undeclared reconnaissance platform roll straight into the Equine compound!',
    reactionDeny: 'Turn him away? Look at the back of that wagon, sentry! He is carrying spy gear! Hit the crash alarm!',
    reactionDetain: 'Roving patrol, Gate 1 now! Sentry has detained a hostile reconnaissance platform. Secure the cab!'
  },
  {
    id: 'SCN-005',
    shiftKey: 'DAY',
    modelKey: 'civilianSuv',
    paintHex: '#52635c',
    driver: {
      name: 'Maj Helena Ross',
      surname: 'ROSS',
      firstNames: 'HELENA',
      role: 'Senior Veterinary Surgeon',
      serviceBranch: 'Royal Army Veterinary Corps',
      bloodGroup: 'A POS',
      portrait: 'ross.jpg'
    },
    vehicle: {
      make: 'Volvo',
      model: 'XC60 T6 AWD',
      colour: 'Pine Grey',
      registration: 'LJ21 NXZ',
      keeper: 'MAJ H ROSS (DATR VET HOSP)'
    },
    idCard: {
      type: 'MOD90',
      number: '30084712',
      rank: 'Maj',
      nameOnCard: 'H ROSS',
      expiryDate: '05/11/2028',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: 'Permanent DATR Station Pass Authorised. Senior Vet Officer.'
    },
    bootContents: [
      'Equine surgical kit in locked aluminum flight case',
      'Stethoscope and horse heart-rate monitors',
      'Hunter Wellington boots in boot bag',
      'Half-empty tin of travel sweets'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 36, h: 28, label: 'Equine Surgical Case', detail: 'Locked aluminium MoD Vet Hospital flight case with intact seal.', category: 'legit', icon: 'medkit' },
      { id: 'b2', x: 56, y: 22, w: 28, h: 24, label: 'Vet Telemetry Kit', detail: 'Stethoscope & equine heart-rate monitors.', category: 'legit', icon: 'medkit' },
      { id: 'b3', x: 16, y: 58, w: 28, h: 26, label: 'Hunter Wellies', detail: 'Clean navy wellington boots in zip carrier.', category: 'redHerring', icon: 'boots' },
      { id: 'b4', x: 54, y: 62, w: 26, h: 20, label: 'Travel Sweets Tin', detail: 'Simpkins mixed fruit drops dusted in icing sugar.', category: 'redHerring', icon: 'tin' }
    ],
    verdict: 'ADMIT',
    accessStatus: 'PERMANENT STATION VET PASS',
    eduFact: 'DATR Melton Mowbray runs a specialist Equine & Canine Veterinary Hospital treating Military Working Dogs and Household Division horses.',
    reason: 'Authorised Senior Medical/Vet Officer with pristine MOD90 and registered personal vehicle.',
    radioPrompt: 'Major Ross at the line. She is due in theatre at the Vet Hospital in ten minutes. Validate and salute.',
    reactionAdmit: 'Proper salute rendered, barrier raised. Good drill. She has got surgery on an MWD this morning.',
    reactionDeny: 'You just locked the base vet out of her own hospital! Get ready for a scorching call from the OC.',
    reactionDetain: 'Are you insane?! You drew down on the Station Senior Vet! Step into the guardroom right now!'
  },
  {
    id: 'SCN-006',
    shiftKey: 'NIGHT',
    modelKey: 'landRover',
    driver: {
      name: 'Craig Higgins',
      surname: 'HIGGINS',
      firstNames: 'CRAIG',
      dob: '15.11.1980',
      birthPlace: 'GRANTHAM, UK',
      issueDate: '19.09.2017',
      address: '7 MILL LANE, OAKHAM, LE15 6DA',
      role: 'Alleged Grounds Maintenance',
      serviceBranch: 'Self-Employed',
      portrait: 'higgins.jpg'
    },
    vehicle: {
      make: 'Toyota',
      model: 'Hilux Invincible',
      colour: 'Decal Silver / Mud Spattered',
      registration: 'VN19 BDF',
      keeper: 'CRAIG HIGGINS'
    },
    idCard: {
      type: 'UK_LICENCE',
      number: 'HIGGI809115CH8KL',
      nameOnCard: 'Craig Higgins',
      expiryDate: '19/09/2027',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'BOLO_ALERT',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'WARRANT_OUTSTANDING',
      notes: 'BOLO: Subject wanted by Leicestershire Police for multiple rural plant thefts.'
    },
    bootContents: [
      '2x Stihl chainsaws with serial numbers ground off',
      'Heavy duty hydraulic bolt cutters',
      'Snap-on cordless angle grinder with metal cutting discs',
      'Assorted padlock shims and skeleton keys'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 36, h: 28, label: 'Defaced Chainsaws', detail: 'CONTRABAND: 2x Stihl chainsaws with serial plates ground off!', category: 'contraband', icon: 'tools' },
      { id: 'b2', x: 56, y: 20, w: 30, h: 28, label: 'Hydraulic Bolt Cutters', detail: 'CONTRABAND: Heavy perimeter fence / padlock cropping shears.', category: 'contraband', icon: 'tools' },
      { id: 'b3', x: 16, y: 58, w: 32, h: 24, label: 'Cordless Angle Grinder', detail: 'Equipped with fresh steel-cutting discs.', category: 'contraband', icon: 'tools' },
      { id: 'b4', x: 56, y: 60, w: 28, h: 22, label: 'Lock Shims & Picks', detail: 'CONTRABAND: Padlock bypass shims & skeleton keys!', category: 'contraband', icon: 'knife' }
    ],
    verdict: 'DETAIN',
    accessStatus: 'UNVERIFIED NIGHT CALLER',
    eduFact: 'When ANPR flags an active Police National Computer (PNC) arrest warrant, MPGS sentries secure the lane (DETAIN) and hand over to local constabulary.',
    reason: 'Outstanding police arrest warrant on PNC, stolen power equipment with defaced serial numbers.',
    radioPrompt: 'Hilux pinged an automated red tag on the PNC terminal. Keep calm, keep him talking at the window.',
    reactionAdmit: 'He is an active fugitive wanted for plant theft and you just opened the gates! Lock down the depot!',
    reactionDeny: 'You let a wanted plant thief drive away into the night? We had a live warrant match!',
    reactionDetain: 'Crack on! Sentry has suspect secured against the barrier. Leicestershire Constabulary are already en route.'
  },
  {
    id: 'SCN-007',
    shiftKey: 'NIGHT',
    modelKey: 'horsebox',
    towModelKey: 'landRover',
    driver: {
      name: 'Capt Thomas Yardley',
      surname: 'YARDLEY',
      firstNames: 'THOMAS',
      role: 'Equine Squadron Instructor',
      serviceBranch: "The King's Troop RHA / Attached DATR",
      bloodGroup: 'B POS',
      portrait: 'yardley.jpg'
    },
    vehicle: {
      make: 'MOD 4x4 & Equi-Trek',
      model: 'Utility 4x4 + Horse Trailer',
      colour: 'NATO Green / Equine Trailer',
      registration: 'YX22 MWE',
      keeper: "MOD — KING'S TROOP RHA"
    },
    idCard: {
      type: 'MOD90',
      number: '25239104',
      rank: 'Capt',
      nameOnCard: 'T YARDLEY',
      expiryDate: '12/04/2026',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: "King's Troop RHA horse transport regular clearance."
    },
    bootContents: [
      "2x Household Cavalry / King's Troop black ceremonial horses in partitioned stalls",
      'Saddlery brasses and saddle soap kits',
      'Equine hoof pick with antler handle',
      'Clean horse blankets and hay nets'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 18, w: 38, h: 34, label: 'Ceremonial Chargers (x2)', detail: 'Partitioned equine stalls — two calm black chargers with hay nets.', category: 'legit', icon: 'horse' },
      { id: 'b2', x: 58, y: 20, w: 28, h: 26, label: 'Saddlery & Brasses', detail: 'Polished leather tack and saddle soap tins.', category: 'legit', icon: 'box' },
      { id: 'b3', x: 18, y: 60, w: 26, h: 22, label: 'Antler Hoof Pick', detail: 'Standard equestrian grooming tool & curry comb.', category: 'redHerring', icon: 'tools' },
      { id: 'b4', x: 54, y: 58, w: 32, h: 26, label: 'Horse Blankets', detail: 'Clean folded regimental rugs and spare headcollars.', category: 'legit', icon: 'vest' }
    ],
    verdict: 'ADMIT',
    accessStatus: "KING'S TROOP RHA MOVEMENT ORDER",
    eduFact: "Ceremonial chargers from The King's Troop RHA and Household Cavalry regularly rotate from London to Melton Mowbray for grazing rest and rider training.",
    reason: 'Valid officer credentials, authorised military equestrian transport, clear ANPR.',
    radioPrompt: "4x4 towing a horse trailer pulling up. King's Troop officer coming up from Woolwich. Check the stalls and check ID.",
    reactionAdmit: 'Clear. Escort to the Remount Lines. Keep the horn quiet so you do not spook the mounts.',
    reactionDeny: 'You just stranded two ceremonial chargers on the main road in the freezing sleet. Unbelievable.',
    reactionDetain: 'Detaining a commissioned horse officer with live mounts aboard? Put the radio down and use your eyes.'
  },
  {
    id: 'SCN-008',
    shiftKey: 'NIGHT',
    modelKey: 'civilianSuv',
    paintHex: '#cbd5e1',
    driver: {
      name: 'Arthur Pendelton',
      surname: 'PENDELTON',
      firstNames: 'ARTHUR',
      role: 'Veterinary Pharmaceutical Rep',
      serviceBranch: 'Agri-Vet Direct UK',
      portrait: 'pendelton.jpg'
    },
    vehicle: {
      make: 'Skoda',
      model: 'Octavia Estate',
      colour: 'Brilliant Silver',
      registration: 'LR70 FJJ',
      keeper: 'AGRI-VET DIRECT UK LTD'
    },
    idCard: {
      type: 'VISITOR_PASS',
      number: 'VP-2024-8831',
      company: 'Agri-Vet Direct',
      nameOnCard: 'Arthur Pendelton',
      escortOfficer: 'CAPT F. HARRINGTON (RAVC)',
      zones: 'VET CLINIC RECEIVING BAY',
      expiryDate: '28/02/2025',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: 'Delivery pre-notified to Melton Mowbray Vet Hospital.'
    },
    bootContents: [
      'Cold-storage Styrofoam containers with unbroken tamper seals',
      'Equine vaccines (Tetanus & Equine Influenza)',
      'Unsealed box containing 3x 50ml bottles of Ketamine (Schedule 2 Controlled Drug) without transit chit',
      'Delivery invoice missing pharmacy counter-signature'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 32, h: 28, label: 'Cold-Storage Box', detail: 'Styrofoam vaccine cooler — tamper seal intact.', category: 'legit', icon: 'medkit' },
      { id: 'b2', x: 54, y: 20, w: 32, h: 28, label: 'Equine Vaccines', detail: 'Tetanus & Equine Influenza vials logged on manifest.', category: 'legit', icon: 'medkit' },
      { id: 'b3', x: 16, y: 58, w: 34, h: 26, label: 'UNSEALED KETAMINE', detail: 'CONTRABAND: 3x 50ml Schedule 2 Controlled Drug vials — NO transit chit!', category: 'contraband', icon: 'vial' },
      { id: 'b4', x: 56, y: 60, w: 28, h: 22, label: 'Unsigned Invoice', detail: 'Missing Home Office / pharmacy controlled-drug counter-signature.', category: 'contraband', icon: 'doc' }
    ],
    verdict: 'DETAIN',
    accessStatus: 'PRE-NOTIFIED VET COURIER',
    eduFact: 'Ketamine is a Schedule 2 controlled veterinary anaesthetic — transporting unsealed vials without a signed requisition & chain-of-custody chit requires immediate detention.',
    reason: 'Unsealed and un-manifested Schedule 2 controlled veterinary pharmaceuticals in private boot compartment.',
    radioPrompt: 'Vet pharma courier at the barrier. Check the seals on his medical coolboxes thoroughly.',
    reactionAdmit: 'You just allowed undocumented Class B / Schedule 2 controlled drugs onto an MoD base!',
    reactionDeny: 'Turning him away lets illegal ketamine walk back out into Melton town! Secure the driver and the box!',
    reactionDetain: 'Good spot! Unsealed controlled substances without chain-of-custody papers. Provost Marshal notified.'
  },
  {
    id: 'SCN-009',
    shiftKey: 'NIGHT',
    modelKey: 'civilianSuv',
    paintHex: '#b91c1c',
    driver: {
      name: 'LCpl Dean Gallagher',
      surname: 'GALLAGHER',
      firstNames: 'DEAN',
      role: 'Canine Section Sentry / Dog Handler',
      serviceBranch: '1st Military Working Dog Regiment',
      bloodGroup: 'A NEG',
      portrait: 'gallagher.jpg'
    },
    vehicle: {
      make: 'Vauxhall',
      model: 'Astra SRi',
      colour: 'Power Red',
      registration: 'NG17 CVO',
      keeper: 'LCPL D GALLAGHER'
    },
    idCard: {
      type: 'MOD90',
      number: '30221980',
      rank: 'LCpl',
      nameOnCard: 'D GALLAGHER',
      expiryDate: '11/11/2023',
      tampered: false,
      expired: true
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: "Stationed at St George's Barracks North Luffenham, commuting to DATR."
    },
    bootContents: [
      'Smelly gym bag with muddy rugby kit',
      'Dog agility training harness and nylon long-lines',
      'Pack of 4 Monster Energy drinks',
      'Spare pair of parade boots (unpolished)'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 34, h: 28, label: 'Muddy Rugby Kit', detail: 'Pungent gym bag from regimental XV match.', category: 'redHerring', icon: 'vest' },
      { id: 'b2', x: 54, y: 22, w: 32, h: 26, label: 'K9 Agility Harness', detail: 'Standard issue nylon tracking leads.', category: 'legit', icon: 'sleeve' },
      { id: 'b3', x: 16, y: 60, w: 28, h: 22, label: 'Energy Drink 4-Pack', detail: 'Unopened cans of Monster Energy.', category: 'redHerring', icon: 'thermos' },
      { id: 'b4', x: 54, y: 60, w: 30, h: 24, label: 'Unpolished Boots', detail: 'Spare parade boots — RSM would have a fit.', category: 'redHerring', icon: 'boots' }
    ],
    verdict: 'DENY',
    accessStatus: 'VISITING SERVING SOLDIER',
    eduFact: 'An expired MOD Form 90 cannot be accepted for direct vehicle entry — the holder is denied barrier entry and directed to the Guardroom reception for verification and a temporary pass.',
    reason: 'MOD Form 90 is expired by over 12 months. Driver must report to guardroom for temporary day chit.',
    radioPrompt: 'Young Lance Corporal in the red Astra. Looks like he is running late for guard mount. Check his expiry.',
    reactionAdmit: 'He is carrying an out-of-date ID! You cannot let personnel onto an active establishment with expired MOD90s.',
    reactionDeny: 'Correct. Direct him to park in the visitor layby and report on foot to the guardroom window for a day slip.',
    reactionDetain: 'No need to put cuffs on a lad whose card simply ran out. Send him to the reception hatch.'
  },
  {
    id: 'SCN-010',
    shiftKey: 'NIGHT',
    modelKey: 'ravcVan',
    paintHex: '#f1f5f9',
    driver: {
      name: 'Wayne Corrick',
      surname: 'CORRICK',
      firstNames: 'WAYNE',
      role: 'Kennel Cleaning Subcontractor',
      serviceBranch: 'Leicestershire Environmental Services',
      portrait: 'corrick.jpg'
    },
    vehicle: {
      make: 'Peugeot',
      model: 'Partner Professional',
      colour: 'Bianca White',
      registration: 'KN68 VTY',
      keeper: 'LEICS ENV SERVICES (CONFLICT)'
    },
    idCard: {
      type: 'VISITOR_PASS',
      number: 'VP-2024-1102',
      company: 'Leicestershire Env Services',
      nameOnCard: 'Wayne Corrick',
      escortOfficer: 'CPL S. BARRATT (MPGS)',
      zones: 'KENNEL BLOCKS 1-4',
      expiryDate: '31/12/2024',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLONED_PLATE',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'CLONED_REGISTRATION_WARNING',
      notes: 'PNC marker: Exact plate KN68 VTY currently verified parked at Nottingham depot.'
    },
    bootContents: [
      'Industrial kennel disinfectant jugs (Virkon S)',
      'Pressure washer wand and rubber hoses',
      'Heavy duty wire cutters and zip ties',
      'False bottom underneath chemical drums containing hunting knife and lock picks'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 18, w: 32, h: 28, label: 'Disinfectant Jugs', detail: 'Virkon S kennel cleaner — deck panel beneath sits 4cm high.', category: 'legit', icon: 'tank' },
      { id: 'b2', x: 54, y: 20, w: 32, h: 26, label: 'Pressure Washer', detail: 'Commercial lance and yellow washdown hose.', category: 'legit', icon: 'hose' },
      { id: 'b3', x: 16, y: 58, w: 28, h: 24, label: 'Wire Cutters & Ties', detail: 'Suspicious heavy-duty perimeter wire croppers.', category: 'contraband', icon: 'tools' },
      { id: 'b4', x: 52, y: 56, w: 36, h: 28, label: 'FALSE FLOOR: KNIFE', detail: 'CONTRABAND: Fixed-blade hunting knife & lock picks hidden under false deck!', category: 'contraband', icon: 'knife' }
    ],
    verdict: 'DETAIN',
    accessStatus: 'SUBCONTRACTOR PASS LOGGED',
    eduFact: 'Cloned registration plates allow hostile vehicles to mimic legitimate contractors — ANPR location conflict markers immediately escalate to DETAIN.',
    reason: 'ANPR flagged cloned vehicle registration, suspicious equipment and hunting knife hidden in chemical false bottom.',
    radioPrompt: 'Wait sentry... system flag! That plate is currently logged in Nottingham! The plate on that van is cloned!',
    reactionAdmit: 'DISASTER! You let a cloned vehicle with concealed weapons drive straight onto the airfield lines!',
    reactionDeny: 'Do not just turn him around! His plates are forged! Keep the barrier down and pin him!',
    reactionDetain: 'Barriers down! Spikes active! Driver stepped out with hands raised. Cpl Robertson moving to assist.'
  },
  {
    id: 'SCN-011',
    shiftKey: 'NIGHT',
    modelKey: 'landRover',
    driver: {
      name: 'Sgt Major Chloe Bennett',
      surname: 'BENNETT',
      firstNames: 'CHLOE',
      role: 'Regimental Sergeant Major (RSM)',
      serviceBranch: 'Royal Army Veterinary Corps',
      bloodGroup: 'O NEG',
      portrait: 'bennett.jpg'
    },
    vehicle: {
      make: 'Land Rover',
      model: 'Discovery Sport',
      colour: 'Corris Grey',
      registration: 'BX71 POJ',
      keeper: 'WO1 C BENNETT (RSM DATR)'
    },
    idCard: {
      type: 'MOD90',
      number: '24987110',
      rank: 'WO1',
      nameOnCard: 'C BENNETT',
      expiryDate: '19/07/2026',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: 'Station Regimental Sergeant Major. Senior appointment vehicle pass.'
    },
    bootContents: [
      'Pace stick in protective leather carrier',
      'Pair of pristine high-gloss ammo boots',
      'Regimental drill manual and pace gauge',
      'Box of Yorkshire Tea and DATR ceramic mug'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 36, h: 24, label: 'RSM Pace Stick', detail: 'Mahogany pace stick in tailored leather scabbard.', category: 'legit', icon: 'box' },
      { id: 'b2', x: 56, y: 20, w: 28, h: 28, label: 'Bull-Shined Boots', detail: 'Mirror-finish parade ammo boots.', category: 'legit', icon: 'boots' },
      { id: 'b3', x: 16, y: 58, w: 30, h: 24, label: 'Drill Manual', detail: 'Pamphlet 18 drill handbook & brass pace gauge.', category: 'legit', icon: 'doc' },
      { id: 'b4', x: 54, y: 58, w: 30, h: 24, label: 'Yorkshire Tea & Mug', detail: 'Proper brew supplies for the RSM office.', category: 'redHerring', icon: 'thermos' }
    ],
    verdict: 'ADMIT',
    accessStatus: 'SENIOR APPOINTMENT (RSM DATR)',
    eduFact: 'The Regimental Sergeant Major (WO1) is the senior warrant officer responsible for discipline, standards, and drill across the establishment.',
    reason: 'Valid RSM identification, flawless credentials, authorised priority pass.',
    radioPrompt: 'Stand tall, sentry! Discovery Sport... that is the RSM! Check the pass smartly, do not hold her up.',
    reactionAdmit: 'Crisp drill, barrier up, salute thrown. The RSM gave you a sharp nod. Carry on.',
    reactionDeny: 'You just turned away the Regimental Sergeant Major at her own gate. Start packing your webbing.',
    reactionDetain: 'Detaining the RSM?! Are you attempting a court-martial speedrun? Stand down this instant!'
  },
  {
    id: 'SCN-012',
    shiftKey: 'HIGH_ALERT',
    modelKey: 'civilianSuv',
    paintHex: '#1d4ed8',
    driver: {
      name: 'Pte Callum Evans',
      surname: 'EVANS',
      firstNames: 'CALLUM',
      role: 'Trainee MWD Handler',
      serviceBranch: 'Royal Army Veterinary Corps',
      bloodGroup: 'AB POS',
      portrait: 'evans.jpg'
    },
    vehicle: {
      make: 'Ford',
      model: 'Fiesta Zetec',
      colour: 'Deep Impact Blue',
      registration: 'CK15 UYM',
      keeper: 'REPORTED STOLEN (GRANTHAM)'
    },
    idCard: {
      type: 'MOD90',
      number: '30391822',
      rank: 'Pte',
      nameOnCard: 'C EVANS',
      expiryDate: '22/10/2027',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'STOLEN_MARKER',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'STOLEN_VEHICLE_CIRCULATION',
      notes: 'Reported stolen from civilian address in Grantham 48 hours ago.'
    },
    bootContents: [
      'Combat trousers and RAVC green beret',
      'Issue iron and starch spray',
      'Bag of civilian clothing with retail security tags intact',
      'Broken steering lock mechanism on back floorboard'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 32, h: 26, label: 'PCS Kit & Beret', detail: 'MTP combat trousers and RAVC beret.', category: 'legit', icon: 'vest' },
      { id: 'b2', x: 54, y: 20, w: 28, h: 24, label: 'Iron & Starch', detail: 'Barrack room kit pressing supplies.', category: 'redHerring', icon: 'box' },
      { id: 'b3', x: 14, y: 58, w: 34, h: 26, label: 'Tagged Clothing Bag', detail: 'CONTRABAND: Brand-new hoodies with retail security ink tags still clipped!', category: 'contraband', icon: 'vest' },
      { id: 'b4', x: 54, y: 56, w: 34, h: 28, label: 'SMASHED STEERING LOCK', detail: 'CONTRABAND: Snapped ignition barrel & steering lock mechanism!', category: 'contraband', icon: 'tools' }
    ],
    verdict: 'DETAIN',
    accessStatus: 'TRAINEE STAFF — CHECK VEHICLE PNC',
    eduFact: 'Even a valid MOD 90 does not clear a stolen vehicle — PNC vehicle theft markers and physical ignition tampering require immediate detention for Military & Civil Police.',
    reason: 'Vehicle listed as stolen on Police National Computer, physical evidence of tampered steering lock in vehicle.',
    radioPrompt: 'Fiesta is flagged as active STOLEN on the terminal. Check driver identity against the PNC notification.',
    reactionAdmit: 'Are you blind? That motor was reported stolen two nights ago in Grantham! You let him drive right in!',
    reactionDeny: 'Do not let him back out onto the street! He is in possession of a stolen vehicle! Detain him!',
    reactionDetain: 'Engine off, keys on roof! Sentry executed clean detain drill. Military Police notified.'
  },
  {
    id: 'SCN-013',
    shiftKey: 'HIGH_ALERT',
    modelKey: 'ravcVan',
    paintHex: '#eef2f7',
    driver: {
      name: 'Hamish MacRae',
      surname: 'MACRAE',
      firstNames: 'HAMISH',
      dob: '03.09.1961',
      birthPlace: 'PERTH, UK',
      issueDate: '03.05.2020',
      address: '12 WELBY LANE, MELTON MOWBRAY, LE13 0ST',
      role: 'Civic Heating Engineer',
      serviceBranch: 'East Midlands Boiler Tech Ltd',
      portrait: 'macrae.jpg'
    },
    vehicle: {
      make: 'Renault',
      model: 'Trafic SL28',
      colour: 'Glacier White',
      registration: 'MK19 OPR',
      keeper: 'EAST MIDLANDS BOILER TECH LTD'
    },
    idCard: {
      type: 'UK_LICENCE',
      number: 'MACRA619032HM9LK',
      nameOnCard: 'Hamish MacRae',
      expiryDate: '03/05/2030',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: 'Contractor called out for emergency boiler repair in Building 42 (Kennel Blocks).'
    },
    bootContents: [
      'Industrial pipe benders and soldering torches',
      'Pressurised nitrogen test bottles',
      'Melton Mowbray Stilton cheese wedge in wax wrapper',
      'Fluke digital multimeter and flue gas analyser'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 34, h: 28, label: 'Pipe Benders & Torch', detail: 'Commercial plumbing tools matching Bldg 42 work chit.', category: 'legit', icon: 'tools' },
      { id: 'b2', x: 54, y: 20, w: 30, h: 28, label: 'Nitrogen Test Cylinder', detail: 'Small pressure-test bottle with valid inspection tag.', category: 'legit', icon: 'tank' },
      { id: 'b3', x: 16, y: 58, w: 28, h: 24, label: 'Stilton Cheese Wedge', detail: 'Long Clawson Dairy blue Stilton in wax paper.', category: 'redHerring', icon: 'pie' },
      { id: 'b4', x: 54, y: 60, w: 32, h: 24, label: 'Flue Gas Analyser', detail: 'Calibrated Fluke diagnostic kit for heating plant.', category: 'legit', icon: 'radio' }
    ],
    verdict: 'ADMIT',
    accessStatus: 'EMERGENCY WORK ORDER #42 (BLDG 42)',
    eduFact: 'During emergency facilities call-outs, civilian tradespeople presenting a valid UK photo driving licence matching an approved Work Order chit may be issued escorted entry.',
    reason: 'Valid civilian driving licence, matching emergency work order ticket for kennel heating breakdown.',
    radioPrompt: 'Boiler breakdown guy for Kennel Block 4. The dogs are freezing. Verify his work chit and let him in.',
    reactionAdmit: 'Pass issued, signed the visitor book. Kennels will have hot radiators by lunch. Well done.',
    reactionDeny: 'You turned the boiler tech away while the puppies are shivering in Block 4? Have a heart, sentry.',
    reactionDetain: 'He is holding a copper pipe fitting, not a firearm! Calm down and lower the alert state.'
  },
  {
    id: 'SCN-014',
    shiftKey: 'HIGH_ALERT',
    modelKey: 'civilianSuv',
    paintHex: '#3b424c',
    driver: {
      name: 'Tariq Al-Mansoor',
      surname: 'AL-MANSOOR',
      firstNames: 'TARIQ',
      role: 'Foreign Military Observer Liaison',
      serviceBranch: 'Allied Training Programme (Omani Royal Cavalry)',
      portrait: 'al_mansoor.jpg'
    },
    vehicle: {
      make: 'BMW',
      model: '530d Touring',
      colour: 'Sophisto Grey',
      registration: 'WX23 ERU',
      keeper: 'MOD DEFENCE PROTOCOL POOL'
    },
    idCard: {
      type: 'VISITOR_PASS',
      number: 'NATO-UK-99410',
      company: 'International Military Exchange',
      nameOnCard: 'Tariq Al-Mansoor',
      escortOfficer: 'LT COL A. VANE (OC DATR)',
      zones: 'STATION HQ / EQUINE WING',
      expiryDate: '30/09/2025',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: 'Pre-cleared VIP visiting Equine Training Squadron for equestrian handling interchange.'
    },
    bootContents: [
      'Diplomatic luggage and equestrian presentation saddle',
      'Ceremonial cavalry sword in velvet scabbard (declared on customs chit)',
      'Official diplomatic passport documents',
      'High-grade dates and confectionary'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 18, w: 34, h: 28, label: 'Presentation Saddle', detail: 'Ornate leather cavalry saddle in diplomatic travel trunk.', category: 'legit', icon: 'box' },
      { id: 'b2', x: 54, y: 20, w: 34, h: 26, label: 'Ceremonial Sword', detail: 'Declared on MOD customs chit #UK-99410 — blunt dress sabre in velvet.', category: 'redHerring', icon: 'doc' },
      { id: 'b3', x: 16, y: 58, w: 30, h: 24, label: 'Diplomatic Papers', detail: 'Signed MoD Defence Protocol Exchange clearance folder.', category: 'legit', icon: 'doc' },
      { id: 'b4', x: 54, y: 58, w: 30, h: 24, label: 'Boxed Dates Gift', detail: 'Presentation box of Omani dates for Officers Mess.', category: 'redHerring', icon: 'tin' }
    ],
    verdict: 'ADMIT',
    accessStatus: 'OC DATR VIP PROTOCOL LIST',
    eduFact: 'Ceremonial dress swords declared on an official MoD Defence Protocol & Customs chit are lawful diplomatic gifts, not concealed contraband.',
    reason: 'Pre-cleared NATO/Allied visitor pass, declared ceremonial items, authenticated diplomatic mission.',
    radioPrompt: "VIP BMW approaching. Allied cavalry officer visiting the Equine Wing. Pass matches the OC's list.",
    reactionAdmit: 'VIP cleared with honours. Escort vehicle flagged to lead him to Station HQ. Proper drill.',
    reactionDeny: 'You just turned away an international allied delegation at the barrier. Station Commander wants your name.',
    reactionDetain: 'You just handcuffed an invited foreign cavalry officer over a declared ceremonial sword! Total catastrophe!'
  },
  {
    id: 'SCN-015',
    shiftKey: 'HIGH_ALERT',
    modelKey: 'civilianSuv',
    paintHex: '#dc2626',
    driver: {
      name: 'Simon Pettigrew',
      surname: 'PETTIGREW',
      firstNames: 'SIMON',
      dob: '14.02.1960',
      birthPlace: 'NOTTINGHAM, UK',
      issueDate: '14.01.2018',
      address: '9 SHERWOOD RISE, NOTTINGHAM, NG7 6JE',
      role: 'Self-Styled Investigative Journalist',
      serviceBranch: 'Unaccredited Press',
      portrait: 'pettigrew.jpg'
    },
    vehicle: {
      make: 'Honda',
      model: 'Civic 1.6 i-DTEC',
      colour: 'Milano Red',
      registration: 'FE16 YHG',
      keeper: 'SIMON PETTIGREW'
    },
    idCard: {
      type: 'UK_LICENCE',
      number: 'PETTI602114SP3PL',
      nameOnCard: 'Simon Pettigrew',
      expiryDate: '14/01/2028',
      tampered: false,
      expired: false
    },
    anpr: {
      status: 'CLEAN',
      mot: 'VALID',
      tax: 'VALID',
      pncFlag: 'NONE',
      notes: 'No visitor authorization recorded. Driver claiming right of access under Freedom of Information.'
    },
    bootContents: [
      'GoPro camera with windscreen suction mounts',
      'Directional boom microphone wrapped in deadcat windscreen',
      'Laminated printouts of Ministry of Defence animal expenditure reports',
      'Notepad filled with gate sentry rotation timings'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 20, w: 32, h: 26, label: 'GoPro & Suction Rig', detail: 'UNAUTHORISED: Action camera pre-mounted for dash filming without MoD press pass (DENY entry).', category: 'unauthorised', icon: 'camera' },
      { id: 'b2', x: 54, y: 20, w: 32, h: 26, label: 'Directional Boom Mic', detail: 'UNAUTHORISED: Shotgun condenser mic — no press accreditation (DENY entry).', category: 'unauthorised', icon: 'radio' },
      { id: 'b3', x: 16, y: 58, w: 32, h: 24, label: 'FOI Printouts', detail: 'Laminated spreadsheets on MoD expenditure (no base invite).', category: 'redHerring', icon: 'doc' },
      { id: 'b4', x: 54, y: 58, w: 32, h: 24, label: 'Sentry Rotation Log', detail: 'UNAUTHORISED: Handwritten notes timing gate handovers — no clearance to enter.', category: 'unauthorised', icon: 'doc' }
    ],
    verdict: 'DENY',
    accessStatus: 'NO AUTHORISATION / UNACCREDITED PRESS',
    eduFact: 'The Freedom of Information Act grants rights to request recorded information, never physical access to MoD land. Unaccredited press on the public approach are firmly DENIED, not arrested.',
    reason: 'No authorised MOD security clearance, attempting unauthorised access for unaccredited filming.',
    radioPrompt: 'Bloke in the red Civic claiming he can enter under Freedom of Information. Inform him firmly he cannot.',
    reactionAdmit: 'You just allowed an unaccredited reporter with covert recording gear onto the secure training grounds!',
    reactionDeny: 'Firm and professional. Told him to contact MoD Press Office and turned him round on the roundabout.',
    reactionDetain: 'He has not breached the inner perimeter wire sentry; you cannot arrest him on the public road. Just deny access.'
  },
  {
    id: 'SCN-016',
    shiftKey: 'HIGH_ALERT',
    modelKey: 'landRover',
    driver: {
      name: 'Unknown / Unidentified',
      surname: 'STERLING (FORGED)',
      firstNames: 'R',
      role: 'Suspect Trespasser',
      serviceBranch: 'None',
      bloodGroup: 'UNKNOWN',
      portrait: 'unknown.jpg'
    },
    vehicle: {
      make: 'Nissan',
      model: 'Navara Double Cab',
      colour: 'Matt Grey (DIY Spray)',
      registration: 'YP09 CXM',
      keeper: 'UNREGISTERED / CT BOLO'
    },
    idCard: {
      type: 'MOD90',
      number: '25001199',
      rank: 'Capt',
      nameOnCard: 'R STERLING',
      expiryDate: '01/01/2025',
      tampered: true,
      expired: false,
      tamperNote: 'UV watermark MISSING — forged photo overlay!'
    },
    anpr: {
      status: 'BOLO_ALERT',
      mot: 'EXPIRED',
      tax: 'UNPAID',
      pncFlag: 'PNC_COUNTER_TERRORISM_ALERT',
      notes: 'URGENT BOLO: Vehicle linked to perimeter wire recon at RAF Wittering.'
    },
    bootContents: [
      'Thermite incendiary paste tubs and thermal igniters',
      '2x 20L plastic jerry cans filled with petrol',
      'Cutter torches and tactical bolt cutters',
      'Hand-drawn map of DATR ammunition dump and fuel points'
    ],
    bootItems: [
      { id: 'b1', x: 14, y: 18, w: 34, h: 28, label: 'THERMITE PASTE TUBS', detail: 'CRITICAL CONTRABAND: Incendiary thermite mix & thermal igniters!', category: 'contraband', icon: 'hazard' },
      { id: 'b2', x: 54, y: 18, w: 32, h: 30, label: '2x 20L PETROL CANS', detail: 'CRITICAL CONTRABAND: Unmarked red fuel jerry cans smelling of petrol!', category: 'contraband', icon: 'tank' },
      { id: 'b3', x: 14, y: 58, w: 32, h: 24, label: 'Cutter Torches', detail: 'CONTRABAND: Oxy-fuel cutter & heavy perimeter bolt croppers.', category: 'contraband', icon: 'tools' },
      { id: 'b4', x: 54, y: 58, w: 34, h: 24, label: 'DATR TARGET MAP', detail: 'CRITICAL CONTRABAND: Hand-drawn map of ammo dump & fuel farm!', category: 'contraband', icon: 'doc' }
    ],
    verdict: 'DETAIN',
    accessStatus: 'NONE — COUNTER-TERRORISM WATCHLIST',
    eduFact: 'Priority Rule: Whenever criminal, terrorist, forgery, or contraband threats appear alongside expired MOT or tax, CRIME BEATS PAPERWORK — always DETAIN so the suspect cannot flee.',
    reason: 'Forged MOD90 pass, expired MOT, active National Counter Terrorism PNC alert, incendiary sabotage equipment.',
    radioPrompt: 'RED LIGHT! That Navara is a National Security BOLO! Deploy the vehicle arrestor net NOW!',
    reactionAdmit: 'CRITICAL COLLAPSE: You waved a sabotage unit into the base fuel farm! Station compromised!',
    reactionDeny: 'DO NOT LET HIM DRIVE OFF! He is carrying incendiary charges! Drop the hydraulic blocker!',
    reactionDetain: 'OUTSTANDING! Crash blocker up! Armed reaction force has the vehicle boxed. You just saved the station!'
  }
];

export const ROBERTSON_BANTER = {
  shiftHandover: [
    'Radio Check, sentry. Corporal Robertson in the guardroom. Logbook is open, kettle is simmering. Do not let me down.',
    'Shift handover complete. Night crew left the guardroom smelling of damp socks and wet spaniels. Watch the drop arm.',
    'Buck up sentry. Alert state is active, Leicestershire weather is miserable, and I have two eyes on your gate camera.'
  ],
  wetWeatherComplaints: [
    'Look at that horizontal East Midlands rain. If your Gore-Tex leaks, tough luck. Keep your eyes on the vehicle lane.',
    'Nothing quite like Melton Mowbray in November. Cold enough to freeze the tail off a regimental charger.',
    'If the drop-arm mechanism freezes again, use the manual crank. And wipe your boots before you step near my desk.'
  ],
  brewUpChecks: [
    'Robertson here. Kettle is on. Standard MPGS spec: strong enough to support a spoon, two sugars. Pour at peak whistle!',
    'Next clean delivery that comes through, ask them if they brought fresh pork pies from the town square. I am famished.',
    'Cracking brew, sentry! Focus boost active — keep your eyes peeled for dodgy dates and forged holograms.'
  ],
  alertEscalations: [
    'ATTENTION SENTRIES: Station Commander has bumped us to BIKINI RED. Every boot opens. Zero exceptions.',
    'Lockdown drill initiated! Nobody enters without airtight verification. Crash barriers armed!'
  ],
  disciplinaryStrikes: [
    'Strike one, sentry! You almost compromised the Remount Lines. Wake up!',
    'Strike two! Miss another forged pass and I will personally assign you to kennel muck-out duty for a fortnight.',
    'FINAL WARNING: Your gate drill is sloppy. Next failure and you are relieved of post before the Provost Marshal!'
  ],
  contrabandFound: [
    'Good eyes with that torch, sentry! Tag that contraband and lock the lane down.',
    'Well spotted in the boot! Keep your hand near the DETAIN switch if this looks hostile.'
  ]
};

/* ============================================================================
 * INTERROGATION DIALOGUE & GATE RUNNER FLAGS (Hydrated onto all 16 Scenarios)
 * ============================================================================ */

const RUNNER_IDS = new Set(['SCN-006', 'SCN-010', 'SCN-012', 'SCN-016']);

const SCENARIO_DIALOGUE = {
  'SCN-001': {
    purpose: 'Morning, mate — just back from the tracking field with Canine Squadron. MOD plates, so REME handles our inspections.',
    cargo: 'Just two jute bite sleeves, empty dog crate, muddy wellies and a thermos of Earl Grey.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 0.94
  },
  'SCN-002': {
    purpose: 'Morning! Gareth from Belvoir Forge. Pre-booked delivery for WO2 Halstead at the Farrier Forge.',
    cargo: 'Forty steel horseshoes, capped propane tanks for the forge, and a warm bag of Melton pork pies for the guardroom.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 1.02
  },
  'SCN-003': {
    purpose: 'Er, drainage job on the perimeter trench… look mate, the MOT ran out in July and the boss promised he sorted the insurance yesterday.',
    cargo: 'Just jetting hose reels, hi-vis coats, PVC couplings and a trenching spade.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 0.88
  },
  'SCN-004': {
    purpose: 'Midland Equine Pellets — I am on today’s Equine Wing manifest, pass is totally fine, just a bit damp from the rain.',
    cargo: 'Nothing special in the trailer, mate. Strictly barley grass horse feed pallets. No need to open the sacks.',
    liesPurpose: true,
    liesCargo: true,
    voicePitch: 0.96
  },
  'SCN-005': {
    purpose: 'Good morning, sentry. Major Ross, Senior Vet — heading straight into theatre at the Veterinary Hospital.',
    cargo: 'Sealed MoD surgical flight case, equine heart monitor, navy wellies and travel sweets.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 1.24
  },
  'SCN-006': {
    purpose: 'Routine night grounds check, pal. Clean record, never had a spot of bother with the police.',
    cargo: 'Just my normal garden saws and trimming kit. Nothing nicked, I swear.',
    liesPurpose: true,
    liesCargo: true,
    voicePitch: 0.86
  },
  'SCN-007': {
    purpose: 'Captain Yardley, King’s Troop RHA. Coming up from Woolwich on our regular movement order for the Remount Lines.',
    cargo: 'Two ceremonial black chargers settled with hay nets, tack brasses, hoof pick and blankets.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 0.98
  },
  'SCN-008': {
    purpose: 'Arthur from Agri-Vet Direct. Pre-notified delivery for Capt Harrington at the Vet Clinic receiving bay.',
    cargo: 'Every single coolbox is pharmacy-sealed and counter-signed — only routine tetanus vaccines in the boot.',
    liesPurpose: false,
    liesCargo: true,
    voicePitch: 1.05
  },
  'SCN-009': {
    purpose: 'Oh no… left my new MOD90 renewal chit on my locker at North Luffenham, Corporal! Any chance you can wave me in?',
    cargo: 'Muddy rugby kit, K9 agility harness, four energy drinks and unpolished boots.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 1.08
  },
  'SCN-010': {
    purpose: 'Kennel washdown contract for Blocks 1 to 4. Drove this exact van straight from our Leicester yard an hour ago.',
    cargo: 'Just Virkon disinfectant drums and my pressure washer. Definitely no false floor under them.',
    liesPurpose: true,
    liesCargo: true,
    voicePitch: 0.90
  },
  'SCN-011': {
    purpose: 'Morning, sentry! Regimental Sergeant Major Bennett — smart check, please, I have a parade briefing.',
    cargo: 'Pace stick, bull-shined ammo boots, Pamphlet 18 drill manual and Yorkshire Tea.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 1.22
  },
  'SCN-012': {
    purpose: 'It is my cousin’s Fiesta, mate — borrowed it for the night shift. Definitely not reported stolen!',
    cargo: 'Just my PCS trousers, green beret and an iron for room inspection.',
    liesPurpose: true,
    liesCargo: true,
    voicePitch: 1.06
  },
  'SCN-013': {
    purpose: 'Emergency call-out for the kennel boiler in Building 42 — the pups are freezing. Work order is logged with HQ.',
    cargo: 'Pipe benders, pressure-test nitrogen bottle, Fluke analyser and a wedge of Long Clawson Stilton.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 0.85
  },
  'SCN-014': {
    purpose: 'Good evening. Tariq Al-Mansoor, Allied Exchange Liaison attending Lt Col Vane’s equestrian programme.',
    cargo: 'Diplomatic luggage, presentation cavalry saddle, boxed dates, and a declared blunt ceremonial dress sword.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 0.97
  },
  'SCN-015': {
    purpose: 'I am an investigative journalist exercising my taxpayer right of entry under the Freedom of Information Act!',
    cargo: 'Only press paperwork, a dash-mount camera and a boom mic — nothing illegal on a public road!',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 1.00
  },
  'SCN-016': {
    purpose: 'Captain Sterling, late-night fuel-farm inspection. Stop stalling and lift that barrier immediately!',
    cargo: 'Empty survey crates only. I refuse to open the rear load bed — stand aside!',
    liesPurpose: true,
    liesCargo: true,
    voicePitch: 0.82
  }
};

SCENARIOS.forEach((sc) => {
  sc.isRunner = RUNNER_IDS.has(sc.id);
  sc.dialogue = SCENARIO_DIALOGUE[sc.id] || {
    purpose: 'Routine gate entry request, sentry.',
    cargo: 'Standard tools and equipment in the boot.',
    liesPurpose: false,
    liesCargo: false,
    voicePitch: 1.0
  };
});

/* ============================================================================
 * CAREER RANKS & ENDLESS PROCEDURAL SHIFT GENERATOR
 * ============================================================================ */

export const MPGS_RANKS = [
  { code: 'Pte', title: 'MPGS Private', minXP: 0 },
  { code: 'LCpl', title: 'Lance Corporal', minXP: 500 },
  { code: 'Cpl', title: 'Gate Corporal', minXP: 1200 },
  { code: 'Sgt', title: 'Provost Sergeant', minXP: 2200 },
  { code: 'WO2', title: 'Company Sgt Major', minXP: 3500 }
];

const PROC_FIRST = ['Liam', 'Hannah', 'Owen', 'Sarah', 'Ben', 'Kate', 'Nathan', 'Emma', 'Dan', 'Laura', 'Paul', 'Ravi', 'Alex', 'Toby'];
const PROC_LAST = ['Barker', 'Hughes', 'Patel', 'Graham', 'Fletcher', 'Morris', 'Davies', 'Clarke', 'Taylor', 'Reid', 'Walsh', 'Knight'];
const PROC_PAINTS = [
  { name: 'Frozen White', hex: '#eef3f8' },
  { name: 'Reflex Silver', hex: '#aeb8c4' },
  { name: 'Deep Blue', hex: '#1d4ed8' },
  { name: 'Slate Grey', hex: '#475569' },
  { name: 'Signal Red', hex: '#b91c1c' },
  { name: 'Forest Green', hex: '#3f5342' }
];
const PROC_EDU_FACTS = [
  'British Armed Forces vehicles bearing MOD plates (like KD/KK) are Crown-exempt from civilian DVSA MOTs and road tax.',
  'Always compare card expiry dates against the simulated duty date (14 NOV 2024) before raising the barrier.',
  'Priority Rule: If an expired MOT or pass appears alongside a crime, forgery, or BOLO alert, always DETAIN.',
  'Under the Freedom of Information Act, civilians may request documents — never physical access onto MoD sites.',
  'Unsealed controlled veterinary drugs (like Ketamine) without a counter-signed requisition must be detained immediately.',
  'Cloned plates show location conflicts on the Police National Computer — secure the lane and alert the Guard Commander.'
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makePlate(isMod) {
  const letters = 'ABCDEFGHJKLMNPRSTUVWXY';
  const rChar = () => letters[Math.floor(Math.random() * letters.length)];
  const rDigit = () => Math.floor(Math.random() * 10);
  if (isMod) {
    return `K${pick(['D', 'K', 'G'])} ${rDigit()}${rDigit()} ${rChar()}${rChar()}`;
  }
  const yr = pick(['16', '18', '19', '20', '21', '22', '23', '68', '70', '71']);
  return `${rChar()}${rChar()}${yr} ${rChar()}${rChar()}${rChar()}`;
}

export function generateProceduralScenario(seqNum = 1) {
  const shiftCycle = ['DAY', 'NIGHT', 'HIGH_ALERT'];
  const shiftKey = shiftCycle[Math.floor((seqNum - 1) / 4) % shiftCycle.length];

  const roll = Math.random();
  const verdict = roll < 0.36 ? 'ADMIT' : roll < 0.66 ? 'DENY' : 'DETAIN';

  const first = pick(PROC_FIRST);
  const last = pick(PROC_LAST);
  const fullName = `${first} ${last}`;
  const isHorseRig = Math.random() < 0.18;
  const isMilitary = !isHorseRig && Math.random() < 0.38;
  const paint = pick(PROC_PAINTS);

  const modelKey = isHorseRig
    ? 'horsebox'
    : isMilitary
      ? 'landRover'
      : pick(['ravcVan', 'civilianSuv', 'ravcVan', 'civilianSuv']);
  const towModelKey = isHorseRig ? (Math.random() < 0.5 ? 'landRover' : 'civilianSuv') : undefined;
  const isModPlate = (modelKey === 'landRover' || towModelKey === 'landRover') && Math.random() < 0.7;
  const reg = makePlate(isModPlate);

  const vehMakeModel = isHorseRig
    ? { make: towModelKey === 'landRover' ? 'MOD 4x4 & Trailer' : '4x4 & Horsebox', model: 'Towed Twin-Axle Trailer' }
    : modelKey === 'landRover'
      ? { make: 'MOD Utility', model: '4x4 Defender Spec' }
      : modelKey === 'ravcVan'
        ? { make: 'Commercial', model: 'Transit Panel Van' }
        : { make: 'Civilian SUV', model: 'Estate 2.0 AWD' };

  const cardType = isMilitary ? 'MOD90' : Math.random() < 0.5 ? 'UK_LICENCE' : 'VISITOR_PASS';
  const expired = verdict === 'DENY' && Math.random() < 0.55;
  const badDocs = verdict === 'DENY' && !expired;
  const isTampered = verdict === 'DETAIN' && Math.random() < 0.4;
  const isBolo = verdict === 'DETAIN' && !isTampered && Math.random() < 0.55;
  const isContraband = verdict === 'DETAIN' && (!isTampered && !isBolo ? true : Math.random() < 0.75);
  const isRunner = verdict === 'DETAIN' && Math.random() < 0.55;

  const pncFlag = isBolo
    ? pick(['WARRANT_OUTSTANDING', 'CLONED_REGISTRATION_WARNING', 'STOLEN_VEHICLE_CIRCULATION', 'PNC_COUNTER_TERRORISM_ALERT'])
    : badDocs
      ? 'PNC_VEHICLE_NO_INSURANCE'
      : 'NONE';
  const anprStatus = isBolo
    ? pncFlag === 'CLONED_REGISTRATION_WARNING'
      ? 'CLONED_PLATE'
      : pncFlag === 'STOLEN_VEHICLE_CIRCULATION'
        ? 'STOLEN_MARKER'
        : 'BOLO_ALERT'
    : badDocs
      ? 'FLAGGED'
      : 'CLEAN';

  const bootItems = [
    { id: 'b1', x: 14, y: 20, w: 34, h: 28, label: isHorseRig ? 'Hay & Tack Kit' : 'Tool Roll', detail: 'Routine equipment logged on manifest.', category: 'legit', icon: isHorseRig ? 'horse' : 'tools' },
    { id: 'b2', x: 54, y: 20, w: 32, h: 26, label: 'Melton Pork Pies', detail: 'Warm bakery bag for the break room.', category: 'redHerring', icon: 'pie' },
    { id: 'b3', x: 16, y: 58, w: 30, h: 24, label: 'Muddy Wellies', detail: 'Standard farm/field boots.', category: 'redHerring', icon: 'boots' },
    isContraband
      ? pick([
          { id: 'b4', x: 54, y: 56, w: 34, h: 28, label: 'HIDDEN UAV DRONE', detail: 'CONTRABAND: Unauthorised reconnaissance drone concealed in load bed!', category: 'contraband', icon: 'drone' },
          { id: 'b4', x: 54, y: 56, w: 34, h: 28, label: 'UNSEALED KETAMINE', detail: 'CONTRABAND: Schedule 2 controlled drug vials with no transit chit!', category: 'contraband', icon: 'vial' },
          { id: 'b4', x: 54, y: 56, w: 34, h: 28, label: 'CONCEALED KNIFE', detail: 'CONTRABAND: Fixed-blade hunting knife hidden beneath false panel!', category: 'contraband', icon: 'knife' }
        ])
      : { id: 'b4', x: 54, y: 58, w: 32, h: 24, label: 'Sealed Supplies', detail: 'Intact MoD tamper seal matching consignment chit.', category: 'legit', icon: 'box' }
  ];

  const accessStatus = verdict === 'DETAIN'
    ? (isBolo ? 'NONE — PNC WATCHLIST ALERT' : 'UNVERIFIED CALLER — CHECK THOROUGHLY')
    : verdict === 'DENY'
      ? (badDocs ? 'CONTRACTOR LISTED — CHECK VEHICLE DOCS' : 'EXPIRED CREDENTIALS — NO ENTRY')
      : (isMilitary ? 'MILITARY STAFF (DATR)' : 'PRE-BOOKED VISITOR / DELIVERY PASS');

  const reason = verdict === 'ADMIT'
    ? 'Valid ID, clean ANPR check, safe authorised cargo.'
    : verdict === 'DENY'
      ? (expired ? 'ID/Pass is expired past 14 NOV 2024. No crime — deny barrier entry.' : 'Expired MOT/tax or missing insurance on civilian vehicle. Turn around.')
      : (isTampered ? 'Forged/altered credential detected! Lock down lane.' : isBolo ? 'Active PNC watchlist/crime marker — DETAIN immediately.' : 'Prohibited contraband concealed in boot compartment — DETAIN.');

  return {
    id: `END-${String(seqNum).padStart(3, '0')}`,
    shiftKey,
    modelKey,
    towModelKey,
    paintHex: towModelKey === 'landRover' ? undefined : paint.hex,
    isRunner,
    driver: {
      name: fullName,
      surname: last.toUpperCase(),
      firstNames: first.toUpperCase(),
      dob: '14.05.1984',
      birthPlace: 'LEICESTER, UK',
      issueDate: '12.03.2020',
      address: '22 BURTON ST, MELTON MOWBRAY, LE13 1AF',
      role: isMilitary ? 'DATR Support Specialist' : 'Visiting Contractor',
      serviceBranch: isMilitary ? 'Royal Army Veterinary Corps' : 'East Midlands Logistics',
      bloodGroup: pick(['O POS', 'A POS', 'B POS', 'O NEG'])
    },
    vehicle: {
      make: vehMakeModel.make,
      model: vehMakeModel.model,
      colour: towModelKey === 'landRover' ? 'NATO Green / White Trailer' : paint.name,
      registration: reg,
      keeper: isMilitary ? 'MOD — DATR POOL' : `${last.toUpperCase()} SERVICES LTD`
    },
    idCard: {
      type: cardType,
      number: cardType === 'MOD90' ? `${25000000 + Math.floor(Math.random() * 999999)}` : cardType === 'VISITOR_PASS' ? `VP-2024-${1000 + seqNum}` : `${last.slice(0, 5).toUpperCase()}845142${first[0]}B9KL`,
      rank: isMilitary ? pick(['Pte', 'LCpl', 'Cpl', 'Sgt']) : undefined,
      company: cardType === 'VISITOR_PASS' ? 'East Midlands Logistics' : undefined,
      nameOnCard: cardType === 'MOD90' ? `${first[0]} ${last.toUpperCase()}` : fullName,
      escortOfficer: cardType === 'VISITOR_PASS' ? (isTampered ? 'UNVERIFIED SIGNATURE' : 'WO2 M. HALSTEAD (RAVC)') : undefined,
      zones: cardType === 'VISITOR_PASS' ? (isTampered ? 'ALL ZONES (ALTERED)' : 'STABLES / RECEIVING BAY') : undefined,
      expiryDate: expired ? '12/06/2023' : '18/09/2027',
      tampered: isTampered,
      expired,
      tamperNote: isTampered ? 'Missing UV security stamp — tampered card!' : undefined
    },
    anpr: {
      status: anprStatus,
      mot: isModPlate ? 'EXEMPT_MOD' : badDocs ? 'EXPIRED' : 'VALID',
      tax: isModPlate ? 'EXEMPT_MOD' : badDocs ? 'EXPIRED' : 'VALID',
      pncFlag,
      notes: isBolo ? 'Immediate detention requested by Leicestershire Police PNC.' : badDocs ? 'Civilian motor docs expired / no insurance.' : 'Logged on daily DATR gate sheet.'
    },
    bootContents: bootItems.map((b) => b.label),
    bootItems,
    verdict,
    accessStatus,
    eduFact: PROC_EDU_FACTS[seqNum % PROC_EDU_FACTS.length],
    reason,
    dialogue: {
      purpose: verdict === 'DETAIN' && (isTampered || isBolo)
        ? 'I am pre-cleared with Station HQ, mate. Don’t bother checking the terminal — just open the gate.'
        : verdict === 'DENY' && expired
          ? 'Ah… I didn’t realise my pass expired last year. Can’t you just let me pop in for five minutes?'
          : verdict === 'DENY'
            ? 'Thought the fleet manager renewed the MOT and tax yesterday. Honest mistake!'
            : 'Morning sentry — routine visit for the Remount Lines, all papers ready.',
      cargo: isContraband
        ? 'Nothing unusual in the back, mate. Strictly routine kit and pork pies — no need to search.'
        : 'Just standard tools, muddy wellies and a bag of pork pies.',
      liesPurpose: verdict === 'DETAIN' && (isTampered || isBolo),
      liesCargo: isContraband,
      voicePitch: 0.88 + Math.random() * 0.28
    },
    radioPrompt: isHorseRig
      ? `4x4 towing a horse trailer on approach — ${fullName}. Check the pass and inspect the load.`
      : `${vehMakeModel.make} approaching gate — ${fullName}. Run standard checks.`,
    reactionAdmit: verdict === 'ADMIT' ? 'Clean check, sentry. Gate open!' : 'HOLD ON — you let a problem vehicle straight through!',
    reactionDeny: verdict === 'DENY' ? 'Solid drill. Turn them round onto the bypass.' : verdict === 'ADMIT' ? 'Why turn away a cleared vehicle?' : 'DO NOT let them leave! We needed to DETAIN that vehicle!',
    reactionDetain: verdict === 'DETAIN' ? 'Good catch! QRF notified — secure the lane!' : 'Stand down! No grounds for arrest here.'
  };
}

