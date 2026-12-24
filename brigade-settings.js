/* TERREY HILLS HUB: BRIGADE SETTINGS

   The brigade's own lists in one place: trucks, seats, activities, roles, teams, the voting
   rule, contacts and checklists. Everything after // on a line is a note, not a setting.

   BEFORE CHANGING ANYTHING
   - Keep the quotes and commas. For an apostrophe inside quotes, type \' as in driver\'s.
   - Never change an "id". Saved records point to it. Changing the wording beside an id is fine.
   - Activities, roles, skills and event types have no id: records keep the words themselves, so
     renaming one does not rename it in older records.
   - The Google backend keeps its own copy of some lists: BRIGADE, near the top of Code.gs. Change
     both, or the backend will refuse records it doesn't recognise. A test checks that they match.
   - The backend address is not here. It is in config.js. */
window.TH_BRIGADE = {

  // ── People ────────────────────────────────────────────────────────────────

  // Dietary requirements to choose from. (Also in Code.gs)
  DIETS: ['Vegetarian', 'Vegan', 'Gluten free', 'Dairy free', 'Halal', 'Kosher', 'Nut allergy', 'Other allergy'],

  // Members with these roles belong to the executive. (Also in Code.gs)
  EXEC_ROLES: ['Captain', 'Senior Deputy Captain', 'Deputy Captain', 'President', 'Vice President', 'Secretary', 'Treasurer', 'Personnel Officer', 'IT Officer'],

  // Only these roles can approve a crew while the shared executive code is in use. Once officers sign
  // in by email, ACCESS in Code.gs decides what each role can do. (Also in Code.gs)
  APPROVERS: ['Captain', 'Senior Deputy Captain'],

  SKILLS: [
    { group: 'Crew leader', list: ['Captain', 'SDC', 'DC', 'CL', 'AF', 'BF'] },
    { group: 'Boat and BA', list: ['Skipper', 'FBC', 'SFF', 'BAO'] },
    { group: 'Driving (response)', list: ['HC Response', 'HR Response', 'MR Response'] },
    { group: 'Driving (non-response)', list: ['HC Non Response', 'HR Non Response', 'MR Non Response'] }
  ],

  // Teams with a task when someone joins or leaves. (Also in Code.gs)
  JOINING_TEAMS: [
    { id: 'training', name: 'Training' },
    { id: 'social', name: 'Social Media' },
    { id: 'o365', name: 'Office 365' },
    { id: 'personnel', name: 'Personnel' }
  ],
  LEAVING_TEAMS: [
    { id: 'personnel', name: 'Personnel' },
    { id: 'o365', name: 'Office 365' },
    { id: 'social', name: 'Social Media' },
    { id: 'secretary', name: 'Secretary' }
  ],

  // Email addresses in Settings, in this order. address is used until an executive saves another.
  // (Also in Code.gs)
  EMAILS: [
    { id: 'training', name: 'Training team', address: 'training@example.com' },
    { id: 'social', name: 'Social Media', address: 'social@example.com' },
    { id: 'o365', name: 'Office 365 admin', address: 'o365@example.com' },
    { id: 'personnel', name: 'Personnel', address: 'personnel@thrfb.org.au' },
    { id: 'dc', name: 'Deputy Captains (FYI copies)', address: 'deputies@example.com' },
    { id: 'secretary', name: 'Secretary (leaving only)', address: 'secretary@example.com' },
    { id: 'captain', name: 'Captain', address: 'captain@thrfb.org.au' },
    { id: 'fcc', name: 'Fire Control Centre (crew emails)', address: 'fcc@example.com' },
    { id: 'cso', name: 'Community Safety Officer (hydrant faults)', address: 'cso@example.com' }
  ],

  // ── Attendance and voting ─────────────────────────────────────────────────

  // The buttons on the station iPad, in this order. (Also in Code.gs)
  ACTIVITIES: [
    'General Meeting',
    'Training Meeting',
    'Duty Crew',
    'Social / Coffee',
    'Fire Call / Incident',
    'Ops / Exec Meeting',
    'Training Course',
    'Equipment Maintenance',
    'Admin',
    'Strike Team / Deployment',
    'Community Engagement',
    'Standby / TOBAN'
  ],
  VISITOR_REASONS: ['Visitor', 'Prospective member', 'Contractor / trades', 'Family or friend', 'Other agency', 'Other'],

  // Operational voting status: how many activities a member needs in a brigade year, and which count.
  // The same activity twice in one day counts once, except for the activities in countEveryTime.
  // A seat on a committed crew of type committedCrewType counts as committedCrewActivity.
  VOTING: {
    needed: 10,
    yearStartsInMonth: 4, // April, so a brigade year is 1 April to 31 March
    counts: [
      { heading: 'Duty crew', activity: 'Duty Crew' },
      { heading: 'Incident call', activity: 'Fire Call / Incident' },
      { heading: 'Deployment', activity: 'Strike Team / Deployment' },
      { heading: 'Training meeting', activity: 'Training Meeting' },
      { heading: 'Community engagement', activity: 'Community Engagement' }
    ],
    countEveryTime: ['Fire Call / Incident'],
    committedCrewType: 'Strike Team',
    committedCrewActivity: 'Strike Team / Deployment'
  },

  // ── Trucks and crews ──────────────────────────────────────────────────────

  // id is used by Crews and checkId by Truck checks. baSets is how many BA sets the truck carries.
  // (Ids and seats are also in Code.gs)
  APPLIANCES: [
    { id: 'pumper', checkId: 'p', name: 'Terrey Hills Pumper', short: 'Pumper', baSets: 4,
      seats: ['OIC', 'Driver', 'Crew 1', 'Crew 2', 'Crew 3', 'Crew 4'] },
    { id: 'th1', checkId: '1', name: 'Terrey Hills 1', short: 'TH 1', baSets: 2,
      seats: ['OIC', 'Driver', 'Crew 1', 'Crew 2', 'Crew 3', 'Crew 4'] },
    { id: 'th9', checkId: '9', name: 'Terrey Hills 9', short: 'TH 9', baSets: 0, colour: 'vp',
      seats: ['OIC', 'Driver'] },
    { id: 'thpc', checkId: 'pc', name: 'Terrey Hills PC', short: 'PC', baSets: 0, colour: 'vpc',
      seats: ['OIC', 'Driver', 'Crew 1', 'Crew 2', 'Crew 3'] }
  ],

  // (Also in Code.gs)
  EVENT_TYPES: ['Hazard Reduction', 'Strike Team', 'Hazard Reduction & Strike Team', 'Other'],

  // ── Calendar ──────────────────────────────────────────────────────────────
  // (All of this is also in Code.gs, except the colour names and codes)

  CALENDAR: {
    maxUpload: 500, // rows in one spreadsheet
    // The colours an executive can choose from. light is used with white writing, dark with black.
    colours: [
      { id: 'red', name: 'Red', light: '#b8282e', dark: '#ff8a80' },
      { id: 'orange', name: 'Orange', light: '#ad4a00', dark: '#ffab66' },
      { id: 'yellow', name: 'Yellow', light: '#766000', dark: '#f2d04b' },
      { id: 'green', name: 'Green', light: '#2e7d32', dark: '#7fd685' },
      { id: 'teal', name: 'Teal', light: '#00727a', dark: '#4fd8d0' },
      { id: 'blue', name: 'Blue', light: '#1d5fb8', dark: '#8cc2ff' },
      { id: 'navy', name: 'Navy', light: '#2b2f7f', dark: '#adb0ff' },
      { id: 'purple', name: 'Purple', light: '#7b2fa8', dark: '#d9a3f5' },
      { id: 'pink', name: 'Pink', light: '#b8246b', dark: '#ff9ccb' },
      { id: 'brown', name: 'Brown', light: '#6b4423', dark: '#d3a98a' },
      { id: 'grey', name: 'Grey', light: '#5a5a5a', dark: '#c2bdb5' }
    ],
    // The categories a new hub starts with. After that they are kept in the Sheet's Categories tab
    // and changed on the calendar page, so changing them here does nothing to an existing hub.
    categories: [
      { id: 'duty', name: 'Duty crew', colour: 'blue' },
      { id: 'training', name: 'Training', colour: 'green' },
      { id: 'meeting', name: 'Meeting', colour: 'purple' },
      { id: 'hr', name: 'Hazard reduction', colour: 'orange' },
      { id: 'strike', name: 'Strike team / deployment', colour: 'red' },
      { id: 'community', name: 'Community engagement', colour: 'teal' },
      { id: 'social', name: 'Social', colour: 'pink' },
      { id: 'maintenance', name: 'Maintenance', colour: 'brown' },
      { id: 'other', name: 'Other', colour: 'grey' }
    ],
    // The category an event gets when it is created in Crews, by its type
    crewCategory: { 'Hazard Reduction': 'hr', 'Strike Team': 'strike', 'Hazard Reduction & Strike Team': 'hr', 'Other': 'other' }
  },

  // ── Hydrants ──────────────────────────────────────────────────────────────

  HYDRANTS: {
    checkEveryMonths: 24, // until an executive saves a different number on the hydrant page
    tasks: [
      { id: 'located', text: 'Found the hydrant' },
      { id: 'cleared', text: 'Cleared around it' },
      { id: 'cleaned', text: 'Cleaned out inside' },
      { id: 'flushed', text: 'Flushed with standpipe' },
      { id: 'painted', text: 'Cover painted yellow' },
      { id: 'marked', text: 'Road marking done (blue cat\'s eye + H)' }
    ],
    flow: ['Good', 'Poor', 'No water', 'Not tested'] // (Also in Code.gs)
  },

  // ── Fire trails ───────────────────────────────────────────────────────────

  TRAILS: {
    checkEveryMonths: 12, // the RFS standards ask for a check before every fire season, and after severe weather
    types: ['Strategic', 'Tactical', 'Track/other', 'Not listed'], // (Also in Code.gs)
    categories: ['1', '7', '9'],                                   // (Also in Code.gs)
    results: ['Open', 'Open with problems', 'Closed'],             // (Also in Code.gs)
    items: [                                                       // (ids also in Code.gs)
      { id: 'width', text: 'Wide enough, no slips or washouts' },
      { id: 'clear', text: 'No fallen trees or low branches' },
      { id: 'surface', text: 'Surface firm, no deep ruts' },
      { id: 'drains', text: 'Drains and cross banks working' },
      { id: 'crossings', text: 'Creek crossings and culverts sound' },
      { id: 'turning', text: 'Passing and turning areas clear' },
      { id: 'signs', text: 'Signs there and readable' },
      { id: 'gates', text: 'Gates and locks working' }
    ]
  },

  // ── Contacts on the New Member page ───────────────────────────────────────

  CONTACTS: [
    { letter: 'C', colour: '#b8282e', name: 'Captain', about: 'General enquiries', email: 'captain@thrfb.org.au' },
    // PUT THE VICE PRESIDENT'S EMAIL HERE, in place of vicepresident@example.com. Keep the quotes.
    { letter: 'V', colour: '#1d5fb8', name: 'Vice President', about: 'Onboarding · Application status', email: 'vicepresident@example.com' },
    { letter: 'D', colour: '#8a5a00', name: 'Senior Deputy Captain', about: 'Operations · Duty crews and turnout', email: 'sdc@example.com' },
    { letter: 'T', colour: '#2e7d32', name: 'Training Team', about: 'Training questions · Induction certificates', email: 'training@example.com' },
    { letter: 'S', colour: '#555', name: 'Secretary', about: 'Administrative matters', email: 'secretary@example.com' }
  ],
  FIRE_CONTROL: { name: 'NB Fire Control Centre', about: 'Northern Beaches district', phone: '02 9450 3000' },

  // ── Truck checklists ──────────────────────────────────────────────────────

  /* The checklists a new hub starts with. Equipment officers and executives change them on the truck
     checks page (Weekly, then Edit the checklists). Once a truck's list has been changed there, it is kept
     in the Sheet's Checklists tab, and changing its items here does nothing.
     One checklist per truck, by its checkId. Each item is [id, wording].
     A saved check remembers each item by its id, so:
     - to reword an item, change the wording and leave the id;
     - to add one, put it where you like with an id that list has never used, such as 'n1';
     - to remove one, delete its line and never use its id again. */
  CHECKLISTS: {
    'p': {
      title: 'Cat 10 Pumper checklist',
      readings: ['Pump hours', 'A Class foam level', 'B Class foam level'],
      sections: [
        { name: 'Driver\'s position', items: [
          ['0.0', 'External radio external speaker'],
          ['0.1', 'Vehicle horn'],
          ['0.2', 'Perimeter / locker lights'],
          ['0.3', 'Scene lights'],
          ['0.4', 'Mast light (switch in cab)'],
          ['0.5', 'Hazard lights'],
          ['0.6', 'Reversing light and warning sound'],
          ['0.7', 'Brake lights'],
          ['0.8', 'Rotating red/blue roof lights'],
          ['0.9', 'Front/side/rear LED flashing lights'],
          ['0.10', 'Siren, yelp and wail (not before 10am)']
        ] },
        { name: 'OIC position and console', items: [
          ['1.0', '6 x fireground radios + mics (test FG20), four in chargers'],
          ['1.1', 'Keys'],
          ['1.2', 'PMR / GRN radio'],
          ['1.3', 'Truck fireground radio (on FG20)'],
          ['1.4', 'Lighting tower remote control'],
          ['1.5', 'Fuel card'],
          ['1.6', 'GRN battery charger and spare battery'],
          ['1.7', 'Hi-vis vest (door card)'],
          ['1.8', 'Commander vest (red) and Safety Officer vest (yellow)'],
          ['1.9', 'Black hard cover clipboard']
        ] },
        { name: 'Black clipboard (quarterly)', items: [
          ['2.0', 'Topo maps (Hornsby, Parramatta River, Broken Bay, Cowan, Mona Vale, Sydney Heads)'],
          ['2.1', 'State radio channel list'],
          ['2.2', 'Status panel fact sheet'],
          ['2.3', 'Compass'],
          ['2.4', 'Ruler'],
          ['2.5', '4 x pens'],
          ['2.6', 'Whiteboard marker'],
          ['2.7', 'T-cards'],
          ['2.8', 'Radio operations instructions']
        ] },
        { name: 'OIC overhead locker', items: [
          ['3.0', 'Kestrel'],
          ['3.1', 'Dangerous Goods guide'],
          ['3.2', 'Notebook'],
          ['3.3', 'Aircraft procedures booklet'],
          ['3.4', 'Packet of matches'],
          ['3.5', 'Binoculars (small)'],
          ['3.6', 'UBD street directory']
        ] },
        { name: 'Driver\'s overhead glovebox', items: [
          ['4.0', 'Logbook and pen'],
          ['4.1', 'Isuzu operation booklet'],
          ['4.2', 'Hi-vis vest (door card)']
        ] },
        { name: 'Fire blanket pouches', items: [
          ['5.0', '4 x fire over-run blankets'],
          ['5.1', '4 x hi-vis vests'],
          ['5.2', 'Box of Dettol wipes'],
          ['5.3', '2 x helmet torches'],
          ['5.4', 'Box of disposable gloves'],
          ['5.5', 'Spare disposable masks']
        ] },
        { name: 'Rear of cabin (inside)', items: [
          ['6.0', 'Spare tyre release handle'],
          ['6.1', 'Jack bar'],
          ['6.2', 'Wheel chock (passenger side)'],
          ['6.3', 'Wheel chock (driver\'s side)']
        ] },
        { name: 'PTO pump and mechanics', items: [
          ['7.0', 'Start PTO pump'],
          ['7.1', 'Test high pressure live reel'],
          ['7.2', 'Turn off PTO pump'],
          ['7.3', 'Cabin security latch (slide roof ladder back if tilting cab)'],
          ['7.4', 'Engine oil level (under passenger side cab)'],
          ['7.5', 'Brake fluid level (cab must be tilted)'],
          ['7.6', 'Coolant level (under passenger side cab)'],
          ['7.7', 'Windscreen washer level'],
          ['7.8', 'Tyre pressures (gauge in EO locker)']
        ] },
        { name: 'Rear of pumper', items: [
          ['8.0', '2-stage rescue ladder'],
          ['8.1', 'Roof ladder'],
          ['8.2', 'Spare tyre security'],
          ['8.3', 'Panel lighting']
        ] },
        { name: 'Driver\'s front locker', items: [
          ['9.0', '6 x raincoats, 6 x pants (check 2 seals)'],
          ['9.1', 'Knapsack'],
          ['9.2', '3 pairs of gumboots'],
          ['9.3', '100mm float with chain'],
          ['9.4', '38mm float with chain'],
          ['9.5', '2 x chainsaw kits'],
          ['9.6', '2 x chainsaw helmets'],
          ['9.7', '2 x earmuffs'],
          ['9.8', 'Chainsaw chaps'],
          ['9.9', 'Rope'],
          ['9.10', 'Tarp box (2 canvas, 2 grey, 1 yellow)'],
          ['9.11', 'Pumper tool kit'],
          ['9.12', 'Smoke hazard sign (check latch)'],
          ['9.13', 'Lighting tower control'],
          ['9.14', 'Drip torch fuel'],
          ['9.15', 'Unleaded fuel'],
          ['9.16', '2-stroke fuel'],
          ['9.17', '2 x axes (with covers)'],
          ['9.18', 'Brush saw'],
          ['9.19', '2 x funnels'],
          ['9.20', 'Blower'],
          ['9.21', 'STIHL chainsaw'],
          ['9.22', 'Milwaukee chainsaw'],
          ['9.23', 'Hose washer'],
          ['9.24', 'Ram fan'],
          ['9.25', 'Dry chem extinguisher'],
          ['9.26', 'CO2 extinguisher'],
          ['9.27', 'Foam extinguisher'],
          ['9.28', 'Multipurpose ladder behind driver\'s cab (check latch)']
        ] },
        { name: 'Driver\'s centre locker', items: [
          ['10.0', 'Truck breakdown triangles'],
          ['10.1', 'Roof ladder handle'],
          ['10.2', 'Wheel nut brace with handle'],
          ['10.3', '2 x truck jack blocks'],
          ['10.4', 'Live reel winding handle'],
          ['10.5', '6 x Dräger face masks + spare filter box'],
          ['10.6', 'Truck jack'],
          ['10.7', '2 x Milwaukee work lights with batteries'],
          ['10.8', 'Milwaukee battery saw'],
          ['10.9', '6 x Milwaukee batteries with spare saw blades'],
          ['10.10', 'Milwaukee battery charger'],
          ['10.11', 'Spare O2 bottle'],
          ['10.12', 'Large red trauma kit'],
          ['10.13', 'Small red first aid kit'],
          ['10.14', 'AED (green tick)'],
          ['10.15', 'Oxygen resuscitator'],
          ['10.16', '4 x trauma teddies'],
          ['10.17', 'P2 masks'],
          ['10.18', 'Ladies pack']
        ] },
        { name: 'Driver\'s rear locker', items: [
          ['11.0', 'Foam pickup tube'],
          ['11.1', '38mm variable flow nozzle, foam branch and inductor'],
          ['11.2', '2 x 25mm perc hose'],
          ['11.3', '65mm long filler hose'],
          ['11.4', '3 x 65mm short filler hose'],
          ['11.5', '2 x 38mm perc hose'],
          ['11.6', 'Ground monitor + 2 x 20L B Class foam'],
          ['11.7', '38-38 adaptor'],
          ['11.8', '2 x 25mm in-line control valves'],
          ['11.9', '38mm AWG branch'],
          ['11.10', '38-38 controllable breach'],
          ['11.11', '76-65 reducer'],
          ['11.12', '2 x 25mm dial-a-jet'],
          ['11.13', '38-25 reducer with 25-25 adaptor']
        ] },
        { name: 'Passenger side behind cab', items: [
          ['12.0', '2 x standpipes and hydrant bars (check latch)'],
          ['12.1', '8 x large witches hats']
        ] },
        { name: 'Passenger front locker, top', items: [
          ['13.0', 'Wide head broom'],
          ['13.1', 'Short handle shovel'],
          ['13.2', 'Battery box (FG radio, 9V, AA, AAA, C, D, lantern)'],
          ['13.3', 'Mop and bucket, dustpan and brush'],
          ['13.4', '2 x McLeod tool heads and 1 broom head'],
          ['13.5', '2 x absorbent pillows'],
          ['13.6', 'Bag of road flare bases'],
          ['13.7', '2 x traffic wands (check)'],
          ['13.8', '6 x Dolphin torches (check)'],
          ['13.9', '2 x squeegee heads']
        ] },
        { name: 'Passenger through locker', items: [
          ['14.0', '3 x 38mm suction hose (1 with strainer)'],
          ['14.1', '4 x 100mm suction hose (1 with strainer)'],
          ['14.2', 'Blue pinch bar'],
          ['14.3', 'Hand pole saw'],
          ['14.4', '2 x yellow handles'],
          ['14.5', 'Long yellow handle'],
          ['14.6', 'Ceiling hook']
        ] },
        { name: 'Passenger middle slide-out shelf', items: [
          ['15.0', 'Fridge (check contents)'],
          ['15.1', '3 x bags of Dry Sorb'],
          ['15.2', 'Stage 2 BACO board'],
          ['15.3', 'Glass hammer'],
          ['15.4', 'Large bolt cutters'],
          ['15.5', 'Asbestos kit (check 2 seals)'],
          ['15.6', 'Garbage bags + 3 rolls hazard tape'],
          ['15.7', '4 x road flares'],
          ['15.8', 'Block splitter'],
          ['15.9', '2 x forcible entry tools'],
          ['15.10', 'Crowbar'],
          ['15.11', 'Fire blanket']
        ] },
        { name: 'Passenger bottom shelf', items: [
          ['16.0', 'Portable pump (check operation)'],
          ['16.1', 'Water jerry can for portable pump (full)'],
          ['16.2', '2 x bags of Dry Sorb'],
          ['16.3', 'Stage 1 BACO board']
        ] },
        { name: 'Middle CABA locker', items: [
          ['17.0', '4 x CABA sets (see BA set checks)'],
          ['17.1', '4 x spare cylinders'],
          ['17.2', 'TIC (battery and operation)'],
          ['17.3', '2 x Modiewalks'],
          ['17.4', '30m guide rope'],
          ['17.5', '4 x 4m guide ropes'],
          ['17.6', 'Side cutters'],
          ['17.7', '4 x logbooks'],
          ['17.8', 'Staging mat'],
          ['17.9', 'Cleaning kit'],
          ['17.10', 'Gas detector'],
          ['17.11', 'BACO vest'],
          ['17.12', 'Whistle'],
          ['17.13', 'China pencil'],
          ['17.14', 'Pencil sharpener'],
          ['17.15', 'Cleaning solution']
        ] },
        { name: 'Rear locker', items: [
          ['18.0', '6 x 38mm non-perc hose'],
          ['18.1', '4 x 65mm non-perc hose'],
          ['18.2', '65mm long filler hose'],
          ['18.3', '65mm short filler hose'],
          ['18.4', '100-65mm reducer'],
          ['18.5', '2 x 65-38mm reducers'],
          ['18.6', '65-52mm reducer'],
          ['18.7', '65mm controlled breach'],
          ['18.8', '38mm controlled breach'],
          ['18.9', '2 x hose spanners'],
          ['18.10', '4 x female 65mm thread/Storz'],
          ['18.11', '2 x male 65mm thread/Storz'],
          ['18.12', '2 x 38mm variable flow nozzles'],
          ['18.13', '52-52mm adaptor'],
          ['18.14', '3 x Storz keys']
        ] },
        { name: 'Rear flaked hose lockers', items: [
          ['19.0', 'Passenger side: 3 x 38mm non-perc'],
          ['19.1', 'Passenger side: 38mm variable flow nozzle'],
          ['19.2', 'Driver\'s side: 65mm non-perc'],
          ['19.3', 'Driver\'s side: 65-65mm controlled breaching piece']
        ] }
      ]
    },
    '1': {
      title: 'Cat 1 Tanker checklist',
      readings: ['Engine hours', 'Pump hours'],
      sections: [
        { name: 'Driver\'s position', items: [
          ['0.0', 'Ignition keys (1 set)'],
          ['0.1', 'Fuel card (in slot in dash)'],
          ['0.2', 'Safety vest (door pocket)'],
          ['0.3', 'Logbook and pen (up to date)'],
          ['0.4', 'Seat belt (working order)'],
          ['0.5', 'Diesel fuel level (min ¾)'],
          ['0.6', 'Horn (not before 10am)'],
          ['0.7', 'Windscreen wipers and washers (test)'],
          ['0.8', 'Headlights (high and low beam)'],
          ['0.9', 'Brake lights'],
          ['0.10', 'Reverse lights and buzzer'],
          ['0.11', 'Clearance / park lights'],
          ['0.12', 'Work lights'],
          ['0.13', 'Spotlights (4)'],
          ['0.14', 'Lights under tray (5)'],
          ['0.15', 'Lights above pump (2)'],
          ['0.16', 'Refuge bay lights (2)'],
          ['0.17', 'Indicator and hazard lights'],
          ['0.18', 'All locker lights, incl. chainsaw box and toolbox']
        ] },
        { name: 'Centre console', items: [
          ['1.0', 'GRN radio (channel 131)'],
          ['1.1', 'Fireground radio (channel 20)'],
          ['1.2', 'Tait UHF CB (channel 40)'],
          ['1.3', 'Map reading lamp (working)'],
          ['1.4', 'MDT working and charging'],
          ['1.5', 'External rear speaker (not before 10am)']
        ] },
        { name: 'OIC position', items: [
          ['2.0', 'Handheld GPS (overhead console)'],
          ['2.1', 'Dangerous Goods book (overhead console)'],
          ['2.2', 'Kestrel (overhead console)'],
          ['2.3', 'Compass (overhead console)'],
          ['2.4', 'Laminated truck checklist (current)'],
          ['2.5', 'Gate keys (hanging on dash)'],
          ['2.6', 'Incident Controller tabard (next to seat)'],
          ['2.7', 'Safety vest (door pocket)'],
          ['2.8', 'Seat belt (working order)']
        ] },
        { name: 'OIC pouch and document folder', items: [
          ['3.0', 'Document folder (pocket behind OIC seat)'],
          ['3.1', 'UBD street directory (pocket behind OIC seat)'],
          ['3.2', '2 x pens'],
          ['3.3', 'McArthur meter / grassland fire spread meter'],
          ['3.4', 'Topo maps'],
          ['3.5', '20 x T-cards'],
          ['3.6', 'Aviation procedures'],
          ['3.7', 'Fire trail register']
        ] },
        { name: 'Back seat and pockets', items: [
          ['4.0', 'Medical gloves'],
          ['4.1', '6 x fire blankets'],
          ['4.2', '4 x seat belts (working order)'],
          ['4.3', '4 x safety vests'],
          ['4.4', 'Binoculars'],
          ['4.5', '2 x traffic wands'],
          ['4.6', 'Spare tyre lowering handle (under rear seat)'],
          ['4.7', 'Spare wheel extension bar (under seat)']
        ] },
        { name: 'Fireground radios', items: [
          ['5.0', 'Handheld fireground radios (test)'],
          ['5.1', '6 x rechargeable battery packs (test, cycle spares onto radios)']
        ] },
        { name: 'Passenger side', items: [
          ['6.0', 'Radiator overflow tank (full)'],
          ['6.1', 'Engine oil (full)'],
          ['6.2', '2 x knapsacks (fill, test, store empty)'],
          ['6.3', 'Knapsack security strap'],
          ['6.4', 'Cab security latch'],
          ['6.5', 'Knapsack filler (test, behind cab)']
        ] },
        { name: 'Suction hose locker', items: [
          ['7.0', '4 x 70mm suction hoses with strainer'],
          ['7.1', '3 x 38mm suction hoses with strainer'],
          ['7.2', '5 x McLeod tools (driver\'s side)'],
          ['7.3', 'Hose locker security latch'],
          ['7.4', 'Standpipe (check washers and latch)']
        ] },
        { name: 'Portable pump and esky', items: [
          ['8.0', 'Portable pump full of fuel, oil and water'],
          ['8.1', 'Check seals'],
          ['8.2', 'Test pump (run 1 minute, drain water)'],
          ['8.3', 'Esky (min 18 bottles of water)']
        ] },
        { name: 'Locker 1, top shelf', items: [
          ['9.0', 'Foam branch with inductor'],
          ['9.1', 'Hose washer (behind stay drys)'],
          ['9.2', 'Funnel (behind stay drys)'],
          ['9.3', '70mm float with chain and carabiner'],
          ['9.4', '38mm float with chain and carabiner'],
          ['9.5', '2 x 25mm non-perc stay drys, 2m (red)'],
          ['9.6', '2 x 38mm non-perc stay drys, 2m (red)'],
          ['9.7', '2 x 38mm non-perc canvas hoses (white)']
        ] },
        { name: 'Locker 1, bottom shelf', items: [
          ['10.0', '25mm fog nozzle'],
          ['10.1', '2 x 25mm in-line control valves'],
          ['10.2', '38mm in-line control valve'],
          ['10.3', '2 x 38mm AWG branches'],
          ['10.4', 'AWG foam adaptor (Quenchmaster)'],
          ['10.5', '38mm fog nozzle'],
          ['10.6', '2 x 38mm variable flow branches'],
          ['10.7', '2 x hydrant bars'],
          ['10.8', '4 x Storz spanners'],
          ['10.9', '2 x 38/38mm controlled breaching pieces'],
          ['10.10', '38/25mm controlled breaching piece'],
          ['10.11', '4 x 38/25mm reducers'],
          ['10.12', '38/38mm male-female adaptor'],
          ['10.13', '52/38mm reducer'],
          ['10.14', '65/65mm male-female adaptor'],
          ['10.15', '65/52mm reducer'],
          ['10.16', '25/25mm male-female adaptor'],
          ['10.17', '2 x 65/38mm reducers'],
          ['10.18', '72/65mm reducer'],
          ['10.19', 'All nozzles and branches left open, seals checked']
        ] },
        { name: 'Locker 2', items: [
          ['11.0', '6 x 25mm perc hose (yellow)'],
          ['11.1', '6 x 38mm perc hose (yellow)'],
          ['11.2', '3 x 65mm perc hose (yellow)'],
          ['11.3', '65/65mm controlled breaching piece']
        ] },
        { name: 'Rear tray lock box', items: [
          ['12.0', 'Small portable pump (run 1 min+, drain, store empty)'],
          ['12.1', '2 x blocks of wood'],
          ['12.2', '2 x lengths of rope (10m)'],
          ['12.3', '3 pairs of gumboots']
        ] },
        { name: 'Rear tray', items: [
          ['13.0', 'Unleaded fuel 20L full (red)'],
          ['13.1', 'Drip torch fuel 20L full (green)'],
          ['13.2', 'Hose roller (check security pin)'],
          ['13.3', 'Spare tyre (secure)'],
          ['13.4', '2 x 25mm in-line control valves on live reels'],
          ['13.5', '2 x drip torches (full, check operation)'],
          ['13.6', 'BFFF, green, inside position (full)'],
          ['13.7', 'SFFF, blue, outside position (full)'],
          ['13.8', '2 x wheel chocks (behind driver\'s rear wheel)']
        ] },
        { name: 'Pump', items: [
          ['14.0', 'Pump oil level (full)'],
          ['14.1', '6 x fuses'],
          ['14.2', 'Start and run pump'],
          ['14.3', 'Test primer'],
          ['14.4', 'Test throttle (manual and electric)'],
          ['14.5', 'Check LED level indicators'],
          ['14.6', 'Pump work lights'],
          ['14.7', 'Test live reels and valves'],
          ['14.8', '2 x Storz keys (box under tray)'],
          ['14.9', '2 x 25mm brass in-line control valves (live reels)'],
          ['14.10', 'Seals and blanking caps on all inlets and outlets']
        ] },
        { name: 'Locker 3, CABA locker', items: [
          ['15.0', '2 x CABA sets (CABA operators only, also do the BA booklet)'],
          ['15.1', '2 x CABA DSUs'],
          ['15.2', '2 x CABA torches'],
          ['15.3', '2 x spare CABA cylinders'],
          ['15.4', '2 x CABA logbooks (up to date)'],
          ['15.5', 'BACO board (check clock time)'],
          ['15.6', 'BACO vest'],
          ['15.7', 'Tarpaulin / salvage sheet (3x3m)'],
          ['15.8', 'Pouch (pencils, sharpener, whistle)'],
          ['15.9', '2 x CABA safety lines and reels'],
          ['15.10', 'CABA mask cleaner (check date)'],
          ['15.11', 'Box of 9V batteries']
        ] },
        { name: 'Locker 4', items: [
          ['16.0', 'Emergency ration box'],
          ['16.1', '4 x half face respirators'],
          ['16.2', '2 x full face respirators'],
          ['16.3', '2 x earmuffs'],
          ['16.4', '2 x chainsaw backpacks (chaps, toolkits)'],
          ['16.5', '2 x chainsaw helmets'],
          ['16.6', 'Forcible entry tool (Halligan)'],
          ['16.7', 'Sledge axe'],
          ['16.8', 'Large bolt cutter'],
          ['16.9', 'BA staging mat'],
          ['16.10', 'Milwaukee reciprocating saw'],
          ['16.11', 'Box of recipro blades'],
          ['16.12', '2 x Milwaukee LED lights'],
          ['16.13', '4 x Milwaukee 5Ah batteries']
        ] },
        { name: 'Locker 5', items: [
          ['17.0', 'First aid kit (red bag)'],
          ['17.1', 'Oxygen resuscitator'],
          ['17.2', 'Ladies pack (in tub)'],
          ['17.3', '2 x trauma teddies'],
          ['17.4', 'Insect repellent, sunscreen, RFS emergency tape (min 2)']
        ] },
        { name: 'Front tray', items: [
          ['18.0', 'Fuel cap (secure)'],
          ['18.1', 'Standpipe (check washers)'],
          ['18.2', 'Brake fluid level (full)'],
          ['18.3', 'Tanker battery (no corrosion)']
        ] },
        { name: 'Locker 6, toolbox', items: [
          ['19.0', 'Safety triangles'],
          ['19.1', 'Wheel brace and bar'],
          ['19.2', 'Length of pipe / lever bar'],
          ['19.3', 'Jack and handle'],
          ['19.4', 'Jumper leads'],
          ['19.5', '4 x rope (20m)'],
          ['19.6', 'Vehicle tool kit'],
          ['19.7', '2 x tarpaulins (medium)'],
          ['19.8', 'Large animal rescue harness']
        ] },
        { name: 'Locker 7, chainsaw box', items: [
          ['20.0', 'Large chainsaw: fuel, oil, test (operators only)'],
          ['20.1', 'Small chainsaw: fuel, oil, test (operators only)'],
          ['20.2', 'Fuel / oil container (full)'],
          ['20.3', '2 x bush saws with cover and 2 spare blades'],
          ['20.4', 'Chainsaw tool kit'],
          ['20.5', 'Box clean and tidy']
        ] },
        { name: 'Top of tank', items: [
          ['21.0', '5 x small traffic cones'],
          ['21.1', '6 x large traffic cones'],
          ['21.2', '2 x brooms'],
          ['21.3', 'Pulaski tool with cover'],
          ['21.4', '2 x brush hooks and covers (sharp)'],
          ['21.5', '2 x axes and covers'],
          ['21.6', '38mm suction hose'],
          ['21.7', 'Shovel'],
          ['21.8', 'All items secured under straps']
        ] },
        { name: 'Refuge bay', items: [
          ['22.0', 'Smoke / traffic hazard sign'],
          ['22.1', 'Pump controls (test)']
        ] },
        { name: 'Tanker protection', items: [
          ['23.0', 'Start and run pump'],
          ['23.1', 'Test tanker protection (all sprays)'],
          ['23.2', 'Test tyre spray'],
          ['23.3', 'Test manual and electric throttles'],
          ['23.4', 'Stop pump (at rear)']
        ] }
      ]
    },
    '9': {
      title: 'Terrey Hills 9 checklist',
      readings: ['Fuel gauge reading'],
      sections: [
        { name: 'Vehicle controls and indicators', items: [
          ['0.0', 'Interior light'],
          ['0.1', 'Hazard lights'],
          ['0.2', 'Park lights'],
          ['0.3', 'Headlights, low and high beam'],
          ['0.4', 'Horn'],
          ['0.5', 'Driving spotlights'],
          ['0.6', 'Response lights (roof)'],
          ['0.7', 'Response lights (bullbar)'],
          ['0.8', 'Siren, wail / yelp (not before 10am)'],
          ['0.9', 'Left indicator'],
          ['0.10', 'Right indicator'],
          ['0.11', 'Brake lights'],
          ['0.12', 'Reversing lights'],
          ['0.13', 'Windscreen wipers']
        ] },
        { name: 'Vehicle mechanics', items: [
          ['1.0', 'Engine oil level'],
          ['1.1', 'Brake fluid level'],
          ['1.2', 'Coolant level'],
          ['1.3', 'Power steering level'],
          ['1.4', 'Battery terminals (no corrosion)'],
          ['1.5', 'Windscreen washer level'],
          ['1.6', 'Tyre pressures'],
          ['1.7', 'Spare tyre pressure and security']
        ] },
        { name: 'Cabin', items: [
          ['2.0', 'Passenger door: hi-vis vest'],
          ['2.1', 'Passenger door: fireground radio'],
          ['2.2', 'Driver door: hi-vis vest'],
          ['2.3', 'Driver door: fireground radio']
        ] },
        { name: 'Console and dash', items: [
          ['3.0', '2 x fireground radio batteries'],
          ['3.1', 'Fuel card'],
          ['3.2', 'Portable PSN radio with spare battery'],
          ['3.3', 'ICS tabard'],
          ['3.4', 'Fire trail register'],
          ['3.5', 'Northern Beaches key ring (W1, FTL etc)']
        ] },
        { name: 'Glove box', items: [
          ['4.0', 'Compass'],
          ['4.1', 'Matches'],
          ['4.2', 'Notebook with pen'],
          ['4.3', 'Bushfire danger meter'],
          ['4.4', 'Kestrel weather meter'],
          ['4.5', 'Portable Garmin GPS'],
          ['4.6', 'Sunscreen'],
          ['4.7', 'Insect repellent'],
          ['4.8', 'Dangerous Goods guide'],
          ['4.9', 'T-cards']
        ] },
        { name: 'Behind passenger seat', items: [
          ['5.0', 'Spare wheel release handle'],
          ['5.1', 'AED (green tick)'],
          ['5.2', 'Jack'],
          ['5.3', '2 x fire blankets']
        ] },
        { name: 'Driver\'s side locker', items: [
          ['6.0', '2 x wheel chocks'],
          ['6.1', 'Fuel funnel'],
          ['6.2', 'Chainsaw bag'],
          ['6.3', 'Chainsaw helmet'],
          ['6.4', '10L drinking water (empty and refill)'],
          ['6.5', 'Portable pump (check operation)'],
          ['6.6', 'Chainsaw fuel / bar oil (full)'],
          ['6.7', 'Chainsaw (check operation)']
        ] },
        { name: 'Passenger side locker, top shelf', items: [
          ['7.0', '2 x 25mm fog nozzles'],
          ['7.1', '38mm fog nozzle'],
          ['7.2', '38mm pistol grip'],
          ['7.3', '25mm foam branch'],
          ['7.4', '38mm controlled breaching piece'],
          ['7.5', '6 x bottled water'],
          ['7.6', 'RFS hazard tape'],
          ['7.7', '2 x 25mm in-line control valves'],
          ['7.8', '25mm Storz to BSP male and female'],
          ['7.9', '38mm Storz to BSP male and female'],
          ['7.10', '3 x 38/25mm reducers'],
          ['7.11', '2 x 65/38mm reducers'],
          ['7.12', 'First aid kit']
        ] },
        { name: 'Passenger side locker, bottom shelf', items: [
          ['8.0', '2 x 38mm perc hose'],
          ['8.1', '4 x 25mm perc hose'],
          ['8.2', '38mm filler hose'],
          ['8.3', '25mm stay dry hose']
        ] },
        { name: 'Top plastic storage box', items: [
          ['9.0', '2 x wet weather jackets'],
          ['9.1', '38mm float'],
          ['9.2', 'Jumper leads']
        ] },
        { name: 'Rear of tanker', items: [
          ['10.0', 'Standpipe + 65/38mm reducer'],
          ['10.1', 'Hydrant bar'],
          ['10.2', 'Knapsack filler'],
          ['10.3', 'McLeod tool'],
          ['10.4', '3 x 38mm suction hose + 1 filter'],
          ['10.5', 'Drip torch (full)'],
          ['10.6', 'BFFF foam (full)'],
          ['10.7', 'Brush hook'],
          ['10.8', 'Axe'],
          ['10.9', 'Extinguisher (check pressure)']
        ] },
        { name: 'Pump', items: [
          ['11.0', 'Pump primer'],
          ['11.1', 'Pump oil pressure'],
          ['11.2', 'Pump operation'],
          ['11.3', 'Live reel test']
        ] },
        { name: 'Fuel locker', items: [
          ['12.0', 'Unleaded 10L'],
          ['12.1', 'Drip torch fuel 10L']
        ] }
      ]
    },
    'pc': {
      title: 'Terrey Hills PC checklist',
      readings: ['Fuel gauge reading'],
      sections: [
        { name: 'Vehicle controls and indicators', items: [
          ['0.0', 'Interior light'],
          ['0.1', 'Hazard lights'],
          ['0.2', 'Park lights'],
          ['0.3', 'Headlights, low and high beam'],
          ['0.4', 'Horn'],
          ['0.5', 'Driving spotlights'],
          ['0.6', 'Response lights (roof)'],
          ['0.7', 'Response lights (bullbar)'],
          ['0.8', 'Siren, wail / yelp (not before 10am)'],
          ['0.9', 'Left indicator'],
          ['0.10', 'Right indicator'],
          ['0.11', 'Brake lights'],
          ['0.12', 'Reversing lights'],
          ['0.13', 'Windscreen wipers']
        ] },
        { name: 'Vehicle mechanics', items: [
          ['1.0', 'Engine oil level'],
          ['1.1', 'Brake fluid level'],
          ['1.2', 'Coolant level'],
          ['1.3', 'Power steering level'],
          ['1.4', 'Battery terminals (no corrosion)'],
          ['1.5', 'Windscreen washer level'],
          ['1.6', 'Tyre pressures'],
          ['1.7', 'Spare tyre pressure and security']
        ] },
        { name: 'Cabin', items: [
          ['2.0', 'Passenger door: hi-vis vest'],
          ['2.1', 'Driver door: hi-vis vest']
        ] },
        { name: 'Console', items: [
          ['3.0', 'Tyre pressure gauge'],
          ['3.1', 'Portable Garmin GPS'],
          ['3.2', 'Trailer plug adapter'],
          ['3.3', 'Northern Beaches key ring (W1, FTL etc)'],
          ['3.4', 'Box of batteries']
        ] },
        { name: 'Glove box', items: [
          ['4.0', 'Sunscreen'],
          ['4.1', 'Matches'],
          ['4.2', 'Notebook with pen'],
          ['4.3', 'Box of nitrile gloves']
        ] },
        { name: 'Passenger seat storage', items: [
          ['5.0', 'Fireground radio'],
          ['5.1', 'Portable GRN radio with spare battery'],
          ['5.2', 'Div. Com vest'],
          ['5.3', '2 x hi-vis vests'],
          ['5.4', 'UBD street directory'],
          ['5.5', 'T-cards'],
          ['5.6', 'Dangerous Goods guide'],
          ['5.7', 'Hazchem card']
        ] },
        { name: 'Driver\'s seat storage', items: [
          ['6.0', 'Fireground radio'],
          ['6.1', 'Hi-vis vest'],
          ['6.2', 'Aircraft accident procedure guide'],
          ['6.3', 'Fire trail register'],
          ['6.4', 'Fire hydrant maps'],
          ['6.5', 'Compass'],
          ['6.6', 'Pens and pencils'],
          ['6.7', 'Topo maps (Broken Bay, Mona Vale, Cowan, Hornsby, Parramatta River, Sydney Heads)']
        ] },
        { name: 'Underneath rear seat', items: [
          ['7.0', 'Spare wheel release handle'],
          ['7.1', 'Jack'],
          ['7.2', 'Tool kit']
        ] },
        { name: 'Rear tray', items: [
          ['8.0', 'AED (green tick)'],
          ['8.1', 'Oxy Viva'],
          ['8.2', 'Fire trail grab bag'],
          ['8.3', '8 x small witches hats'],
          ['8.4', 'First aid kit'],
          ['8.5', 'Female hygiene bag'],
          ['8.6', 'Esky']
        ] },
        { name: 'Silver box', items: [
          ['9.0', 'Bow saw'],
          ['9.1', '1kg dry chemical extinguisher'],
          ['9.2', 'Bolt cutters'],
          ['9.3', 'Jumper leads (12V)'],
          ['9.4', 'Ropes'],
          ['9.5', 'Chamois'],
          ['9.6', 'Haversack with toilet paper'],
          ['9.7', '2 x flashing traffic wands (check)'],
          ['9.8', '5 x wet weather jackets'],
          ['9.9', 'Roll of RFS hazard tape'],
          ['9.10', 'Roll of gaffa tape']
        ] }
      ]
    }
  },

  BA_STEPS: [
    'Inspect all components (torches and DSU)',
    'Harness and mask straps fully slackened',
    'Cylinder and band correctly fitted',
    'Cylinder pressure (min 240 bar)',
    'Operate positive pressure demand valve',
    'Bypass constant flow valve',
    'Leak test (max 10 bar per minute)',
    'Warning whistle (55 bar)',
    'Operate positive pressure demand valve again',
    'Fill out the CABA logbook for the set'
  ]
};
