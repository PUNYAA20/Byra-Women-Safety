/* ==========================================================================
   Suraksha — static content & reference data
   All educational / legal / statistical content lives here so it can be
   reviewed and updated without touching application logic.
   ========================================================================== */
window.Content = (function () {
  'use strict';

  /* ---------- Helplines (India) ---------- */
  const helplines = [
    { number: '112', name: 'National Emergency', desc: 'Police, fire & ambulance — single emergency number, 24×7', primary: true },
    { number: '181', name: 'Women Helpline', desc: '24×7 support, linked to One Stop Centres (Sakhi)', primary: true },
    { number: '1091', name: 'Women Helpline (Police)', desc: 'Police helpline for women in distress' },
    { number: '7827170170', name: 'NCW Helpline', desc: 'National Commission for Women, 24×7', display: '7827-170-170' },
    { number: '1930', name: 'Cyber Crime Helpline', desc: 'Online harassment, fraud, image abuse' },
    { number: '15100', name: 'NALSA Legal Aid', desc: 'Free legal services helpline' },
    { number: '14416', name: 'Tele-MANAS', desc: 'Free 24×7 mental health support' },
    { number: '1098', name: 'Childline', desc: 'For children (under 18) in distress' }
  ];

  const portals = [
    { name: 'National Cyber Crime Reporting Portal', url: 'https://cybercrime.gov.in', desc: 'Report online harassment, sextortion, image-based abuse and cyber fraud.' },
    { name: 'NCW Online Complaint', url: 'https://ncwapps.nic.in', desc: 'Register a complaint with the National Commission for Women.' },
    { name: 'SHe-Box (Workplace Harassment)', url: 'https://shebox.wcd.gov.in', desc: 'Government portal for complaints of sexual harassment at the workplace.' },
    { name: 'NALSA — Legal Aid', url: 'https://nalsa.gov.in', desc: 'Apply for free legal aid. Women are entitled to free legal services.' },
    { name: 'Ministry of Women & Child Development', url: 'https://wcd.gov.in', desc: 'Schemes including One Stop Centres and Women Helpline.' },
    { name: 'NCRB — Crime in India', url: 'https://ncrb.gov.in', desc: 'Official national crime statistics used on the Crime Awareness page.' }
  ];

  /* ---------- Crime statistics ----------
     Source: NCRB "Crime in India 2022" (published Dec 2023), crimes against women.
     Rate = cases per 1,00,000 female population.
     NOTE: Verify each figure against the official NCRB tables before citing
     in any formal document. Edit this block to update the data. */
  const crime = {
    source: 'National Crime Records Bureau (NCRB), Crime in India 2022 — Crimes against Women',
    sourceUrl: 'https://ncrb.gov.in',
    year: 2022,
    national: { cases: 445256, rate: 66.4, prevCases: 428278 },
    trend: [
      { year: 2018, cases: 378236 },
      { year: 2019, cases: 405326 },
      { year: 2020, cases: 371503 },
      { year: 2021, cases: 428278 },
      { year: 2022, cases: 445256 }
    ],
    categories: [
      { name: 'Cruelty by husband or relatives', share: 31.4 },
      { name: 'Kidnapping & abduction', share: 19.2 },
      { name: 'Assault to outrage modesty', share: 18.7 },
      { name: 'Rape', share: 7.1 },
      { name: 'Other crimes against women', share: 23.6 }
    ],
    states: [
      { name: 'Delhi (UT)', cases: 14247, rate: 144.4, lat: 28.61, lng: 77.21 },
      { name: 'Haryana', cases: 16743, rate: 118.7, lat: 29.06, lng: 76.09 },
      { name: 'Telangana', cases: 22066, rate: 117.0, lat: 18.11, lng: 79.02 },
      { name: 'Rajasthan', cases: 45058, rate: 115.1, lat: 27.02, lng: 74.22 },
      { name: 'Odisha', cases: 23648, rate: 103.0, lat: 20.51, lng: 84.42 },
      { name: 'Andhra Pradesh', cases: 25503, rate: 96.2, lat: 15.91, lng: 79.74 },
      { name: 'Kerala', cases: 15213, rate: 82.0, lat: 10.51, lng: 76.27 },
      { name: 'Assam', cases: 14148, rate: 81.0, lat: 26.2, lng: 92.94 },
      { name: 'Madhya Pradesh', cases: 32765, rate: 78.8, lat: 23.47, lng: 77.95 },
      { name: 'Maharashtra', cases: 45331, rate: 75.1, lat: 19.66, lng: 75.3 },
      { name: 'West Bengal', cases: 34738, rate: 71.8, lat: 23.68, lng: 87.85 },
      { name: 'Uttar Pradesh', cases: 65743, rate: 58.6, lat: 26.85, lng: 80.91 },
      { name: 'Karnataka', cases: 17813, rate: 53.3, lat: 15.32, lng: 75.71 },
      { name: 'Bihar', cases: 20222, rate: 33.5, lat: 25.59, lng: 85.6 },
      { name: 'Tamil Nadu', cases: 9207, rate: 24.0, lat: 11.13, lng: 78.66 },
      { name: 'Gujarat', cases: 7731, rate: 22.1, lat: 22.26, lng: 71.19 }
    ]
  };

  /* ---------- Self-defence ---------- */
  const selfDefence = {
    principles: [
      { title: 'Awareness first', text: 'Most danger can be avoided by noticing it early. Keep your head up, limit headphone volume, and trust the feeling that something is wrong.' },
      { title: 'Avoid & de-escalate', text: 'Create distance, use a firm loud voice ("Back off!"), and move toward people, light and open spaces.' },
      { title: 'Escape is the goal', text: 'Self-defence is not about winning a fight. Strike only to create a chance to get away — then run and call for help.' },
      { title: 'Make noise', text: 'Shouting "Fire!" or "Help — call 112!" draws attention. A personal alarm or whistle works when your voice fails.' },
      { title: 'Target weak points', text: 'Eyes, nose, throat, groin, knees, shins and the top of the foot need little strength to hurt.' },
      { title: 'Report afterwards', text: 'Once safe, alert your contacts, note details, and consider filing a complaint — see the Complaint Guide.' }
    ],
    techniques: [
      {
        name: 'Palm heel strike', when: 'Attacker is in front of you, within arm\'s reach.', target: 'Nose or under the chin',
        steps: ['Bend your wrist back so the heel of your palm leads.', 'Keep fingers curled back to protect them.', 'Drive upward from your legs and hips into the nose or chin.', 'Pull your hand back quickly, then move away.']
      },
      {
        name: 'Elbow strike', when: 'Very close range — the attacker is too close to punch.', target: 'Jaw, temple, throat or ribs',
        steps: ['Bend your arm so your elbow is the striking point.', 'Rotate your hips and shoulder into the strike.', 'Strike sideways, upward or backward depending on position.', 'Follow up or break away immediately.']
      },
      {
        name: 'Knee strike', when: 'Attacker is holding you from the front.', target: 'Groin, thigh or stomach',
        steps: ['Grip the attacker\'s shoulders or clothing for balance.', 'Drive your knee sharply upward.', 'Repeat if needed to loosen their grip.', 'Push away and run toward safety.']
      },
      {
        name: 'Wrist grab release', when: 'Someone grabs your wrist.', target: 'The gap between their thumb and fingers',
        steps: ['Stay calm — do not pull straight back.', 'Rotate your arm toward the attacker\'s thumb (the weakest point of the grip).', 'Jerk your arm out sharply through that gap, bending at the elbow.', 'Step back, shout, and leave.']
      },
      {
        name: 'Bear hug escape (from behind)', when: 'Grabbed around the body from behind.', target: 'Instep, groin, face',
        steps: ['Drop your weight by bending your knees — this makes you harder to lift.', 'Stomp hard on the attacker\'s foot.', 'Strike backward with elbows or a head butt.', 'As the grip loosens, turn and push away, then run.']
      },
      {
        name: 'Hair grab defence', when: 'Your hair is grabbed from front or back.', target: 'Their hand, then face/groin',
        steps: ['Clamp both hands on top of the attacker\'s hand to reduce pulling pain.', 'Move toward the attacker instead of away (reduces tension).', 'Strike with a knee or kick to the shins.', 'Break free and move to safety.']
      },
      {
        name: 'Front choke escape', when: 'Hands around your neck from the front.', target: 'Thumbs, eyes, groin',
        steps: ['Tuck your chin to protect your airway.', 'Sharply raise one arm high and turn your body to break the grip, or pluck at the thumbs.', 'Counter immediately with a knee or palm strike.', 'Escape and call for help.']
      },
      {
        name: 'Ground defence', when: 'You have been knocked to the ground.', target: 'Knees and shins',
        steps: ['Lie on your side or back, protecting your head with one arm.', 'Keep your feet toward the attacker and kick at knees and shins.', 'Rotate on your hip to keep your feet facing them.', 'Get up when there is space: hand on the ground, one leg back, rise and run.']
      }
    ],
    warningSigns: [
      'Someone repeatedly appears where you are or follows you across streets.',
      'A stranger is overly insistent on helping, giving you a lift or isolating you.',
      'Pressure to leave a group, change plans or go somewhere private.',
      'A vehicle slowing down near you repeatedly or circling the area.',
      'Your instinct says something is wrong — that alone is reason enough to leave.'
    ],
    escape: [
      'Note exits whenever you enter a building, train coach or venue.',
      'Move toward lit, busy places — shops, petrol pumps, hospitals, police booths.',
      'Cross the road or change direction if you think you are being followed.',
      'Put barriers (cars, pillars, counters) between you and a threat.',
      'If someone tries to force you into a vehicle, resist loudly — it is usually safer than going with them.',
      'Throw your bag or wallet away from you if someone wants it — run the other way.'
    ],
    disclaimer: 'This information builds awareness only. Practise techniques under a certified self-defence instructor; many police departments run free women\'s self-defence programmes.'
  };

  /* ---------- Preventive safety tips ---------- */
  const safetyTips = [
    {
      id: 'everyday', title: 'Everyday awareness', tips: [
        'Keep your phone charged; carry a small power bank.',
        'Share your plans with someone you trust when going somewhere new.',
        'Walk confidently, with your head up — limit phone and headphone use on quiet streets.',
        'Keep house and vehicle keys in hand before you reach the door.',
        'Save emergency numbers on speed dial and in this app.'
      ]
    },
    {
      id: 'travel', title: 'Travelling alone', tips: [
        'Share your live location with a trusted contact for the whole trip.',
        'Research your route and destination in advance; arrive before dark when possible.',
        'Keep copies of ID and important numbers separately from your phone.',
        'Book accommodation with good reviews from women travellers.',
        'Don\'t announce that you are travelling alone, in person or on social media, until you return.'
      ]
    },
    {
      id: 'cab', title: 'Cabs & autos', tips: [
        'Match the vehicle number, driver photo and name before getting in.',
        'Sit in the back seat; use child locks awareness — check the door opens from inside.',
        'Use the in-app "share trip" and SOS features of ride-hailing apps.',
        'Keep the map open and follow the route; speak up if it deviates.',
        'On a phone call, mention the vehicle number aloud so the driver hears it.'
      ]
    },
    {
      id: 'transport', title: 'Public transport', tips: [
        'Use ladies\' coaches/seats where available, especially late at night.',
        'Stand near the driver, conductor or groups of other women.',
        'Avoid empty bus stops and platforms — wait near ticket counters or security.',
        'If harassed, speak up loudly; others often step in once someone objects.',
        'Report to transport police, 112, or railway helpline 139.'
      ]
    },
    {
      id: 'night', title: 'At night', tips: [
        'Stick to well-lit, busy routes even if they are longer.',
        'Let someone know when you leave and when you reach.',
        'Keep a personal alarm or whistle easily reachable.',
        'Avoid accepting lifts from people you have just met.',
        'Trust your instincts — leave a place if it feels unsafe.'
      ]
    },
    {
      id: 'online', title: 'Online & digital', tips: [
        'Use strong unique passwords and two-factor authentication on all accounts.',
        'Turn off location tagging on posts; avoid posting your real-time location.',
        'Review app permissions and who can see your profile and phone number.',
        'Never share intimate images under pressure; sextortion is a crime — report at cybercrime.gov.in or 1930.',
        'Take screenshots (with date/URL) before blocking a harasser — they are evidence.'
      ]
    },
    {
      id: 'home', title: 'At home', tips: [
        'Verify identity of delivery/service personnel before opening the door; use the chain or peephole.',
        'Don\'t reveal you are alone at home to strangers or callers.',
        'Know your neighbours and keep a trusted neighbour\'s number.',
        'Keep a spare key with someone you trust — not under the mat.'
      ]
    },
    {
      id: 'social', title: 'Social settings', tips: [
        'Never leave your drink unattended; if you do, get a new one.',
        'Go with friends and agree on a plan to leave together.',
        'Arrange your ride home before you go out.',
        'If a friend seems unusually intoxicated, stay with them and get help.'
      ]
    }
  ];

  /* ---------- Laws ---------- */
  const laws = [
    {
      name: 'Bharatiya Nyaya Sanhita (BNS), 2023', short: 'BNS', tags: ['Sexual offences', 'Harassment', 'Domestic'],
      summary: 'India\'s main criminal law, which replaced the Indian Penal Code (IPC) from 1 July 2024. It defines offences against women and their punishments.',
      points: [
        'Sec. 63–64 — Rape and its punishment (earlier IPC 375/376).',
        'Sec. 69 — Sexual intercourse by deceitful means, e.g. false promise of marriage (new offence).',
        'Sec. 74 — Assault or criminal force to outrage a woman\'s modesty (IPC 354).',
        'Sec. 75 — Sexual harassment: unwelcome physical contact, demands for sexual favours, showing pornography, sexually coloured remarks (IPC 354A).',
        'Sec. 76 — Assault with intent to disrobe (IPC 354B).',
        'Sec. 77 — Voyeurism: watching or capturing images of a woman in a private act (IPC 354C).',
        'Sec. 78 — Stalking, including following or monitoring online activity despite clear disinterest (IPC 354D).',
        'Sec. 79 — Words, gestures or acts intended to insult a woman\'s modesty (IPC 509).',
        'Sec. 80 — Dowry death (IPC 304B).',
        'Sec. 85–86 — Cruelty by husband or his relatives (IPC 498A).',
        'Sec. 124 — Acid attack (IPC 326A/326B).'
      ],
      applies: 'Harassment on the street or online, stalking, sexual assault, cruelty in marriage, acid attacks.'
    },
    {
      name: 'Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023', short: 'BNSS', tags: ['Procedure', 'Complaints'],
      summary: 'The criminal procedure law that replaced the CrPC. It sets out how complaints, FIRs, investigation and arrests work.',
      points: [
        'Sec. 173 — Zero FIR: any police station must register an FIR regardless of where the crime happened, and transfer it.',
        'Sec. 173 — e-FIR: information can be given electronically; it must be signed within 3 days to be taken on record.',
        'You are entitled to a free copy of the FIR.',
        'If police refuse to register an FIR, you can send the complaint to the Superintendent of Police, or approach a Magistrate.',
        'Statements of victims of sexual offences are to be recorded by a woman police officer, and medical examination done promptly.',
        'Sec. 43(5) — a woman is ordinarily not to be arrested after sunset and before sunrise, except in exceptional circumstances with a Magistrate\'s permission.',
        'Hospitals must provide free first-aid and medical treatment to victims of sexual offences and acid attacks.'
      ],
      applies: 'Whenever you report a crime, are questioned, or need to know your rights at a police station.'
    },
    {
      name: 'Protection of Women from Domestic Violence Act, 2005', short: 'PWDVA', tags: ['Domestic'],
      summary: 'A civil law giving women quick protection from physical, sexual, verbal, emotional and economic abuse by a husband, partner or relatives in a shared household.',
      points: [
        'Covers wives, live-in partners, mothers, sisters, daughters, widows living in a shared household.',
        'Protection orders stop the abuser from committing violence or contacting you (Sec. 18).',
        'Residence orders protect your right to live in the shared household (Sec. 19).',
        'Monetary relief for expenses and losses (Sec. 20); temporary custody of children (Sec. 21); compensation (Sec. 22).',
        'Complaints can be made through a Protection Officer, a service provider, police, or directly to a Magistrate.'
      ],
      applies: 'Any form of abuse within the home or a domestic relationship.'
    },
    {
      name: 'Sexual Harassment of Women at Workplace (POSH) Act, 2013', short: 'POSH', tags: ['Workplace', 'Harassment'],
      summary: 'Protects women from sexual harassment at the workplace — offices, factories, hospitals, schools, homes (for domestic workers) and work-related travel.',
      points: [
        'Every employer with 10 or more employees must set up an Internal Committee (IC).',
        'Workers in smaller organisations or the unorganised sector can complain to the district Local Committee.',
        'Complaint to be filed within 3 months of the incident (extendable by 3 months).',
        'You may request interim relief, such as transfer of the harasser or leave.',
        'Complaints can also be lodged on the Government\'s SHe-Box portal.'
      ],
      applies: 'Unwelcome sexual behaviour by colleagues, seniors, clients or anyone at work.'
    },
    {
      name: 'Dowry Prohibition Act, 1961', short: 'Dowry Act', tags: ['Domestic'],
      summary: 'Makes giving, taking, or demanding dowry a punishable offence.',
      points: [
        'Demanding dowry directly or indirectly is an offence.',
        'Dowry received must be transferred to the woman.',
        'Dowry Prohibition Officers are appointed in many states.',
        'Read with BNS Sec. 80 (dowry death) and Sec. 85–86 (cruelty).'
      ],
      applies: 'Any demand for money, property or gifts in connection with marriage.'
    },
    {
      name: 'Information Technology Act, 2000', short: 'IT Act', tags: ['Cyber', 'Harassment'],
      summary: 'Covers crimes committed using computers, phones and the internet.',
      points: [
        'Sec. 66E — capturing or sharing images of a person\'s private area without consent.',
        'Sec. 67 / 67A — publishing or transmitting obscene or sexually explicit material electronically.',
        'Sec. 66C / 66D — identity theft and cheating by impersonation (fake profiles).',
        'Report at cybercrime.gov.in or call 1930.'
      ],
      applies: 'Morphed images, revenge porn, fake profiles, sextortion and online harassment.'
    },
    {
      name: 'Indecent Representation of Women (Prohibition) Act, 1986', short: 'IRWA', tags: ['Harassment'],
      summary: 'Prohibits indecent representation of women through advertisements, publications, writings or paintings.',
      points: ['Covers books, pamphlets, posters, advertisements and similar material.', 'Online content may additionally fall under the IT Act.'],
      applies: 'Derogatory or indecent depiction of women in media or publications.'
    },
    {
      name: 'Legal Services Authorities Act, 1987', short: 'Legal aid', tags: ['Complaints', 'Procedure'],
      summary: 'Every woman is entitled to free legal services, regardless of income.',
      points: ['Free lawyer, court fees and legal advice through District/State Legal Services Authorities.', 'Call NALSA helpline 15100 or visit nalsa.gov.in.'],
      applies: 'Whenever you need a lawyer or legal advice for any case.'
    },
    {
      name: 'Protection of Children from Sexual Offences (POCSO) Act, 2012', short: 'POCSO', tags: ['Sexual offences'],
      summary: 'Gender-neutral law protecting all children under 18 from sexual abuse, harassment and pornography.',
      points: ['Reporting is mandatory for anyone aware of an offence.', 'Child-friendly procedures for recording statements and trial.', 'Call 1098 (Childline) or 112.'],
      applies: 'Any sexual offence against a person under 18.'
    }
  ];

  const ipcToBns = [
    ['Rape', '375 / 376', '63 / 64'],
    ['Outraging modesty', '354', '74'],
    ['Sexual harassment', '354A', '75'],
    ['Assault to disrobe', '354B', '76'],
    ['Voyeurism', '354C', '77'],
    ['Stalking', '354D', '78'],
    ['Insulting modesty (words/gestures)', '509', '79'],
    ['Dowry death', '304B', '80'],
    ['Cruelty by husband/relatives', '498A', '85 / 86'],
    ['Acid attack', '326A / 326B', '124']
  ];

  /* ---------- Complaint guidance ---------- */
  const complaintSteps = [
    { title: 'Get to safety', text: 'If you are in danger, call 112 or use the SOS button. Go to a safe place — a police station, hospital, or trusted person\'s home.' },
    { title: 'Preserve evidence', text: 'Keep messages, call logs, photos, clothing, medical reports and CCTV locations. In cases of sexual assault, try not to bathe or change clothes before a medical examination.' },
    { title: 'Write down what happened', text: 'Note date, time, place, what was said or done, descriptions of the person, vehicle numbers and witnesses. Use the incident journal below.' },
    { title: 'Go to any police station', text: 'You can approach any police station — under Zero FIR it must register your complaint even if the incident happened elsewhere.' },
    { title: 'File the FIR', text: 'Narrate the facts clearly. Read the FIR (or have it read to you) before signing. Ask for your free copy and note the FIR number.' },
    { title: 'Medical examination', text: 'For physical or sexual violence, a medical examination should be done promptly. Treatment for victims of sexual assault and acid attacks is free at all hospitals.' },
    { title: 'Follow up & get support', text: 'Track the case with your FIR number. Contact free legal aid (15100), the Women Helpline (181) or a One Stop Centre for counselling and legal help.' }
  ];

  const complaintInfoNeeded = [
    'Your name, address and phone number',
    'Date, time and exact place of the incident',
    'What happened, in your own words, in order',
    'Name or description of the accused (if known)',
    'Names and contacts of witnesses',
    'Details of evidence: screenshots, photos, medical records, messages',
    'Any injuries or property damage'
  ];

  const complaintChannels = [
    { title: 'Online harassment & cyber crime', text: 'Report at cybercrime.gov.in (with an option for anonymous reporting of sexual content) or call 1930.', link: 'https://cybercrime.gov.in' },
    { title: 'Workplace harassment', text: 'Complain in writing to your organisation\'s Internal Committee, the district Local Committee, or via SHe-Box.', link: 'https://shebox.wcd.gov.in' },
    { title: 'Domestic violence', text: 'Contact the Protection Officer of your district, the police, a One Stop Centre, or 181. See the Domestic Violence Support page.', route: '#/dv-support' },
    { title: 'National Commission for Women', text: 'File a complaint online with NCW if you are not getting help from local authorities.', link: 'https://ncwapps.nic.in' }
  ];

  /* ---------- Domestic violence ---------- */
  const dv = {
    forms: [
      { title: 'Physical abuse', text: 'Hitting, slapping, pushing, choking, burning, or any act that causes bodily pain or harm.' },
      { title: 'Sexual abuse', text: 'Any sexual conduct that humiliates, degrades or violates your dignity, including forced sexual acts.' },
      { title: 'Verbal & emotional abuse', text: 'Insults, name-calling, threats, humiliation, ridicule for not having a child or son, isolating you from family and friends.' },
      { title: 'Economic abuse', text: 'Denying money for necessities, taking your salary, stopping you from working, or forcing you out of the home.' },
      { title: 'Dowry harassment', text: 'Demanding money, property or gifts from you or your family, or harassing you for not meeting demands.' }
    ],
    rights: [
      { title: 'Right to live in the shared household', text: 'You cannot be thrown out of the home you share, whether or not you own it.' },
      { title: 'Protection order', text: 'The court can stop the abuser from committing violence, contacting you, or entering your workplace.' },
      { title: 'Monetary relief', text: 'Expenses, loss of earnings, medical costs and maintenance for you and your children.' },
      { title: 'Custody', text: 'Temporary custody of children may be granted to you.' },
      { title: 'Compensation', text: 'Compensation for injuries, including mental torture and emotional distress.' },
      { title: 'Free legal aid', text: 'You are entitled to a free lawyer through Legal Services Authorities.' }
    ],
    help: [
      { title: 'Women Helpline — 181', text: '24×7 helpline for counselling, rescue and referral.' },
      { title: 'One Stop Centres (Sakhi)', text: 'Medical aid, police assistance, legal aid, counselling and temporary shelter under one roof — in every district.' },
      { title: 'Protection Officer', text: 'Appointed in each district under PWDVA to help you file a Domestic Incident Report and approach the court.' },
      { title: 'Police — 112', text: 'For immediate danger, call 112. You can also file a complaint under BNS Sec. 85–86 (cruelty).' },
      { title: 'Shelter homes', text: 'Short-stay homes and Swadhar Greh provide safe accommodation. Ask 181 or a One Stop Centre.' }
    ],
    safetyPlan: [
      'Identify a safe room with a lock and a phone, away from the kitchen and weapons.',
      'Memorise key numbers: 112, 181 and at least one trusted person.',
      'Agree on a code word with a friend or neighbour that means "call for help".',
      'Keep an emergency bag hidden or with someone you trust: ID, cash, keys, medicines, phone charger.',
      'Keep copies of important documents (Aadhaar, bank papers, marriage certificate, children\'s documents).',
      'Plan the safest way out of your home and where you will go.',
      'Keep a record of incidents, injuries and medical visits in a safe place.',
      'Teach children how to call for help and where to go.'
    ]
  };

  /* ---------- Safety gadgets ---------- */
  const gadgets = [
    {
      name: 'Pepper spray', icon: 'spray', query: 'pepper spray for women self defence',
      what: 'A compact canister that sprays an irritant causing temporary burning of the eyes and difficulty breathing.',
      useful: 'Creating time and distance to escape from an attacker at 1–3 metres.',
      tips: ['Check the expiry date; replace yearly.', 'Test-spray once outdoors to learn the range and wind effect.', 'Keep it in your hand, not buried in a bag, when walking alone.', 'Aim for the face, then move away immediately.'],
      legal: 'Generally permitted for self-defence in India. Use only to protect yourself; misuse can be an offence. Not allowed in aircraft cabins.'
    },
    {
      name: 'Personal safety alarm', icon: 'volume', query: 'personal safety alarm keychain',
      what: 'A keychain device that emits a very loud (120–130 dB) siren when a pin is pulled or a button pressed.',
      useful: 'Drawing attention and startling an attacker; useful when shouting is not possible.',
      tips: ['Attach to your bag strap or keys where you can reach it instantly.', 'Test the battery monthly.', 'Choose one with a built-in strobe light for night use.'],
      legal: 'No legal restrictions.'
    },
    {
      name: 'SOS wearable / panic button', icon: 'alert', query: 'SOS panic button wearable women safety',
      what: 'A pendant, bracelet, ring or keychain that sends an alert to your contacts via a paired phone app.',
      useful: 'Discreetly calling for help when you cannot reach your phone.',
      tips: ['Pair and test it with your contacts before relying on it.', 'Check if it works without phone internet (some use SMS).', 'Keep it charged.'],
      legal: 'No legal restrictions.'
    },
    {
      name: 'GPS tracker', icon: 'pin', query: 'personal GPS tracker',
      what: 'A small device that reports its location to a trusted person\'s phone.',
      useful: 'Long commutes, solo travel, and for elderly family members or children.',
      tips: ['Share access only with people you trust completely.', 'Check battery life and SIM requirements.', 'Use your phone\'s built-in location sharing as a free alternative.'],
      legal: 'Track only yourself or with consent — tracking someone secretly may be illegal.'
    },
    {
      name: 'Door-stop alarm', icon: 'home', query: 'door stop alarm travel',
      what: 'A wedge placed under a door that blocks it and sounds an alarm if someone tries to open it.',
      useful: 'Hotel rooms, PGs, hostels and rented accommodation.',
      tips: ['Works best on doors that open inward.', 'Pack one whenever you travel.'],
      legal: 'No legal restrictions.'
    },
    {
      name: 'Safety whistle', icon: 'volume', query: 'emergency safety whistle',
      what: 'A loud, simple, battery-free whistle.',
      useful: 'Attracting attention when you are hurt, trapped or being followed.',
      tips: ['Three short blasts is a recognised distress signal.', 'Keep it on your keychain.'],
      legal: 'No legal restrictions.'
    },
    {
      name: 'Tactical flashlight', icon: 'gadget', query: 'tactical flashlight strobe',
      what: 'A bright torch with a strobe mode that can temporarily dazzle.',
      useful: 'Dark streets, parking areas, power cuts; strobe can disorient an attacker.',
      tips: ['Practise switching to strobe mode quickly.', 'A rechargeable one doubles as a power bank on some models.'],
      legal: 'No legal restrictions.'
    },
    {
      name: 'Hidden camera detector', icon: 'eye', query: 'hidden camera detector',
      what: 'A device that detects camera lenses or RF signals in a room.',
      useful: 'Trial rooms, hotel rooms, rentals and washrooms.',
      tips: ['Also scan rooms with your phone torch — lenses reflect light.', 'Check smoke detectors, clocks, chargers and mirrors.', 'Report anything found to the police (BNS Sec. 77, IT Act 66E).'],
      legal: 'No legal restrictions.'
    }
  ];

  /* ---------- Community ---------- */
  const storyCategories = ['Harassment', 'Stalking', 'Workplace', 'Travel', 'Online', 'Domestic', 'Discrimination', 'Other'];

  /* Sample stories (clearly labelled as samples in the UI) */
  const sampleStories = [
    {
      id: 'sample-1', sample: true, category: 'Travel', author: 'Anonymous', supports: 42,
      createdAt: '2026-10-02T18:30:00Z', title: 'The cab took a turn I didn\'t recognise',
      body: 'I was coming back late from work when the driver left the main road. Because I had the map open, I noticed immediately. I called my sister and loudly read out the vehicle number and our location. The driver went back to the main road right away. Now I always keep the map open and share my trip with someone at home.'
    },
    {
      id: 'sample-2', sample: true, category: 'Online', author: 'Meera_S', supports: 37,
      createdAt: '2026-09-21T10:05:00Z', title: 'Reporting a fake profile actually worked',
      body: 'Someone created a fake profile using my photos and started messaging my friends. I took screenshots of everything with dates and links, reported the profile to the platform, and filed a complaint on cybercrime.gov.in. The profile was taken down within a week. Don\'t delete the evidence before reporting!'
    },
    {
      id: 'sample-3', sample: true, category: 'Workplace', author: 'Anonymous', supports: 58,
      createdAt: '2026-08-14T07:45:00Z', title: 'I finally went to the Internal Committee',
      body: 'A senior kept making comments about my clothes and messaging me late at night. I was scared it would affect my job. I kept a written record of every incident and went to our Internal Committee. The process was confidential and I was given interim relief. Knowing the POSH Act gave me the courage to speak.'
    },
    {
      id: 'sample-4', sample: true, category: 'Stalking', author: 'Riya', supports: 29,
      createdAt: '2026-07-30T16:20:00Z', title: 'Trust your gut when someone keeps showing up',
      body: 'A man kept appearing at my bus stop and then outside my coaching centre. I told my family, changed my routine, and we approached the police with dates and times I had noted. Stalking is a crime — you don\'t have to wait for something worse to happen before reporting it.'
    }
  ];

  /* ---------- Preparedness checklist ---------- */
  const readiness = [
    { id: 'contacts', label: 'Add at least 2 emergency contacts', route: '#/contacts', auto: true },
    { id: 'profile', label: 'Add your name to the SOS message', route: '#/settings', auto: true },
    { id: 'location', label: 'Allow location access', route: '#/location', auto: true },
    { id: 'test', label: 'Send a test alert to your contacts', route: '#/sos', auto: true },
    { id: 'helplines', label: 'Save 112 and 181 in your phone', manual: true },
    { id: 'complaint', label: 'Read the complaint-filing guide', route: '#/complaint', manual: true },
    { id: 'selfdef', label: 'Learn three self-defence moves', route: '#/self-defence', manual: true }
  ];

  return {
    helplines, portals, crime, selfDefence, safetyTips, laws, ipcToBns,
    complaintSteps, complaintInfoNeeded, complaintChannels, dv, gadgets,
    storyCategories, sampleStories, readiness
  };
})();
