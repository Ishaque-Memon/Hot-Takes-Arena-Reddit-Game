export type Round = {
  id: string;
  topic: string;
  statements: [string, string, string, string];
  fakeIndex: 0 | 1 | 2 | 3;
  explainer: string;
};

// --- 15 hand-crafted rounds (tricky fakes — plausible but wrong) ---

export const ROUNDS: Round[] = [
  {
    id: 'r01',
    topic: 'Honey',
    statements: [
      'Honey never spoils — edible honey has been found in 3,000-year-old Egyptian tombs.',
      'Bees must visit roughly 2 million flowers to produce one pound of honey.',
      'Honey is the only food that contains all the nutrients necessary to sustain human life.',
      'Honey is naturally antibacterial due to its low moisture content and hydrogen peroxide production.',
    ],
    fakeIndex: 2,
    explainer: 'Honey lacks several essential vitamins and proteins — you cannot survive on honey alone. The other three facts are genuine.',
  },
  {
    id: 'r02',
    topic: 'The Eiffel Tower',
    statements: [
      'The Eiffel Tower was originally intended to be dismantled after 20 years.',
      'The tower grows about 15 cm taller in summer due to thermal expansion of the iron.',
      'Gustave Eiffel had a secret private apartment at the very top of the tower.',
      'The Eiffel Tower was the world\'s tallest man-made structure for over 50 years.',
    ],
    fakeIndex: 3,
    explainer: 'The Chrysler Building surpassed the Eiffel Tower in 1930 — only 41 years after its 1889 completion, not 50+.',
  },
  {
    id: 'r03',
    topic: 'Sharks',
    statements: [
      'Sharks are older than trees — they evolved around 450 million years ago.',
      'Most shark species must keep swimming to breathe or they will suffocate.',
      'Sharks have no bones; their skeletons are made entirely of cartilage.',
      'Bull sharks can survive in both salt water and fresh water.',
    ],
    fakeIndex: 1,
    explainer: 'Many sharks (like nurse sharks and wobbegongs) can breathe while stationary by pumping water over their gills. Only "obligate ram ventilators" need to swim constantly.',
  },
  {
    id: 'r04',
    topic: 'The Great Wall of China',
    statements: [
      'The Great Wall is not actually visible from space with the naked eye, despite the popular myth.',
      'Millions of workers died during its construction; many were buried within the wall itself.',
      'The wall is not one continuous structure — it has gaps, branches, and parallel sections.',
      'The Great Wall stretches over 21,000 kilometers including all its branches.',
    ],
    fakeIndex: 1,
    explainer: 'Bodies were not buried in the wall — that\'s a long-standing legend. Workers were buried in cemeteries nearby; embedding bodies would have weakened the structure.',
  },
  {
    id: 'r05',
    topic: 'Bananas',
    statements: [
      'Bananas are technically berries, but strawberries are not botanically berries.',
      'The bananas sold in the 1950s (Gros Michel variety) were wiped out by a fungal plague.',
      'Bananas are slightly radioactive due to their potassium-40 content.',
      'Bananas grow on trees — the tall trunk is a woody stem that grows new bark each year.',
    ],
    fakeIndex: 3,
    explainer: 'Banana plants are not trees — the "trunk" is a pseudostem made of tightly packed leaf bases, with no true woody tissue. They\'re technically giant herbaceous plants.',
  },
  {
    id: 'r06',
    topic: 'Human Sleep',
    statements: [
      'Humans are the only mammals that willingly delay sleep.',
      'You can\'t sneeze while you\'re asleep — the reflex is suppressed during sleep.',
      'The record for the longest a human has gone without sleep is about 11 days.',
      'We dream only during REM sleep; non-REM sleep produces no dreams at all.',
    ],
    fakeIndex: 3,
    explainer: 'Dreams do occur in non-REM sleep — they tend to be less vivid and narrative, but sleep studies confirm non-REM dreaming. Only REM dreams are reliably recalled.',
  },
  {
    id: 'r07',
    topic: 'The Moon',
    statements: [
      'The Moon is slowly drifting away from Earth at about 3.8 cm per year.',
      'The Moon has moonquakes, caused by tidal forces from Earth\'s gravity.',
      'The same side of the Moon always faces Earth because the Moon doesn\'t rotate at all.',
      'Footprints left by Apollo astronauts could persist for millions of years.',
    ],
    fakeIndex: 2,
    explainer: 'The Moon does rotate — it just rotates once per orbit (tidal locking), so the same face always points at Earth. It\'s rotating, not stationary.',
  },
  {
    id: 'r08',
    topic: 'Coffee',
    statements: [
      'Coffee beans are actually the seeds of a fruit — often called a "coffee cherry."',
      'Finland has the highest per-capita coffee consumption in the world.',
      'Decaf coffee still contains caffeine — typically 2–15 mg per cup versus 80–100 mg in regular.',
      'Coffee was the first product to be freeze-dried, pioneered by Nestlé in the 1920s.',
    ],
    fakeIndex: 3,
    explainer: 'Freeze-drying was pioneered during World War II, not by Nestlé in the 1920s. The process was developed for military rations before being commercialized for coffee.',
  },
  {
    id: 'r09',
    topic: 'Cleopatra',
    statements: [
      'Cleopatra lived closer in time to the Moon landing than to the construction of the Great Pyramid.',
      'Cleopatra was not Egyptian by ancestry — she was of Macedonian Greek descent.',
      'Cleopatra was the first ruler of her dynasty to actually speak the Egyptian language.',
      'Cleopatra and Julius Caesar never met in person; their relationship was conducted entirely through envoys.',
    ],
    fakeIndex: 3,
    explainer: 'Cleopatra and Caesar absolutely met in person — she famously had herself smuggled to him rolled in a carpet (or linen sack). They had a son, Caesarion.',
  },
  {
    id: 'r10',
    topic: 'Lightning',
    statements: [
      'Lightning is about five times hotter than the surface of the Sun.',
      'The average lightning bolt is about 1–2 cm wide, despite appearing much larger visually.',
      'Lightning always strikes from clouds downward — ground-to-cloud lightning does not exist.',
      'Rubber-soled shoes provide almost no protection against a lightning strike.',
    ],
    fakeIndex: 2,
    explainer: 'Ground-to-cloud lightning (upward lightning) absolutely exists — it originates from tall structures like towers and skyscrapers and travels upward.',
  },
  {
    id: 'r11',
    topic: 'Octopuses',
    statements: [
      'Octopuses have three hearts and blue blood.',
      'Octopuses have been observed using tools, such as carrying coconut shells for shelter.',
      'Each of an octopus\'s arms has its own small brain that can act semi-independently.',
      'Octopuses can regenerate a severed arm within just a few days.',
    ],
    fakeIndex: 3,
    explainer: 'Octopuses can regenerate lost arms, but it takes weeks to months — not a few days. The process involves significant tissue regrowth including nerve reconstruction.',
  },
  {
    id: 'r12',
    topic: 'Mount Everest',
    statements: [
      'Mount Everest is not the closest point to space — that honor goes to Mount Chimborazo in Ecuador.',
      'Everest grows a few millimeters taller each year due to ongoing tectonic uplift.',
      'Over 300 bodies remain on Everest because recovering them is too dangerous and expensive.',
      'The first successful summit in 1953 was kept secret for two days so the news could break on Queen Elizabeth II\'s coronation morning.',
    ],
    fakeIndex: 3,
    explainer: 'The timing was coincidental, not orchestrated — the summit news reached London on coronation morning due to communication delays, but it was not deliberately held back as a PR stunt.',
  },
  {
    id: 'r13',
    topic: 'Walt Disney',
    statements: [
      'Walt Disney was afraid of mice, which makes the origin of Mickey Mouse somewhat ironic.',
      'Disney World in Florida is roughly the same size as San Francisco.',
      'Walt Disney was the first person to use the word "Imagineering" — he coined it for his theme park designers.',
      'Walt Disney\'s body was not cryogenically frozen — he was cremated two days after his death.',
    ],
    fakeIndex: 0,
    explainer: 'Walt Disney was not afraid of mice — that\'s an urban legend. He actually kept pet mice as a child and reportedly found them charming, which inspired Mickey.',
  },
  {
    id: 'r14',
    topic: 'Space & Astronauts',
    statements: [
      'In space, astronauts can\'t cry — tears form but won\'t fall, clumping into floating bubbles around the eye.',
      'Astronauts on the ISS experience 16 sunrises and sunsets every 24 hours.',
      'NASA has a strict rule that astronauts must be at least 157 cm (5\'2") tall to qualify.',
      'Astronauts grow up to 3% taller in space due to spinal decompression in microgravity.',
    ],
    fakeIndex: 2,
    explainer: 'NASA\'s height requirement is between 157–190 cm (62–75 inches) for mission specialists, but there is no strict minimum of exactly 157 cm — the requirement varies by role and spacecraft, and has changed over time.',
  },
  {
    id: 'r15',
    topic: 'Ancient Rome',
    statements: [
      'Romans used urine as a mouthwash and teeth-whitener due to its ammonia content.',
      'The Romans built such durable roads that several are still in use today, 2,000 years later.',
      'Gaius Julius Caesar was never actually an emperor — he died before the Empire was established.',
      'Roman gladiatorial fights almost always ended in the death of the loser.',
    ],
    fakeIndex: 3,
    explainer: 'Most gladiatorial bouts did NOT end in death — gladiators were expensive to train and feed. Refereed matches often ended when one combatant yielded; death was relatively rare and required crowd/patron approval.',
  },

  // TODO: Add 25 more rounds here. Suggested topics:
  // DNA & genetics, the Internet's origin, black holes, the human eye,
  // Antarctica, the Titanic, Newton's apple, Einstein's grades,
  // Napoleon's height, Viking helmets, goldfish memory, chameleons,
  // the Great Fire of London, Nikola Tesla, penguins, sugar & hyperactivity,
  // the tongue taste map myth, carrots and night vision, blood color in veins,
  // the five senses (humans actually have ~20), fingerprints, identical twins DNA,
  // the 10% brain myth, cracking knuckles causes arthritis, hair/nails after death.
];

export const getTodaysRound = (): Round => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  const round = ROUNDS[dayOfYear % ROUNDS.length];
  if (!round) throw new Error('No round found for today');
  return round;
};

export const getTodaysDateKey = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
