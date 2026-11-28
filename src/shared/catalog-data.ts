export interface DemoTitleSeed {
  id: string
  title: string
  kind: 'movie' | 'series'
  year: number
  rating: string
  duration: string
  genres: string[]
  description: string
  featured?: boolean
  kids?: boolean
  clip: string
}

/**
 * Fictional catalog used for the demo experience. All artwork and clips are
 * generated locally by `npm run assets`, so the app works offline.
 */
export const demoTitles: DemoTitleSeed[] = [
  { id: 'aurora-skies', title: 'Aurora Skies', kind: 'movie', year: 2024, rating: 'TV-14', duration: '2h 06m', genres: ['Sci-Fi', 'Drama'], description: 'When the northern lights begin broadcasting signals from another world, a disgraced astronomer races to decode the message before the sky goes dark forever.', featured: true, clip: 'scifi' },
  { id: 'crimson-harbor', title: 'Crimson Harbor', kind: 'movie', year: 2023, rating: 'R', duration: '1h 58m', genres: ['Thriller', 'Mystery'], description: 'A retired detective returns to the fishing town she escaped twenty years ago, only to find the same secrets washing ashore.', clip: 'thriller' },
  { id: 'the-last-signal', title: 'The Last Signal', kind: 'series', year: 2025, rating: 'TV-14', duration: '2 Seasons', genres: ['Sci-Fi', 'Mystery'], description: 'A deep-space relay team intercepts a distress call from a ship that vanished three decades ago. The voice on the radio sounds exactly like their commander.', clip: 'scifi' },
  { id: 'paper-moons', title: 'Paper Moons', kind: 'movie', year: 2022, rating: 'PG-13', duration: '1h 52m', genres: ['Drama', 'Romance'], description: 'Two strangers keep a shared notebook of the small wonders they observe. Years later, one of them decides to find the other.', clip: 'drama' },
  { id: 'neon-district', title: 'Neon District', kind: 'series', year: 2024, rating: 'TV-MA', duration: '1 Season', genres: ['Action', 'Thriller'], description: 'In a city that never sleeps, an off-duty courier accidentally delivers a package that every powerful person wants back.', clip: 'action' },
  { id: 'golden-hour', title: 'Golden Hour', kind: 'movie', year: 2021, rating: 'PG-13', duration: '1h 44m', genres: ['Romance', 'Drama'], description: 'A wedding photographer and a reluctant groom discover that the best love stories are the ones that happen between the planned moments.', clip: 'drama' },
  { id: 'deep-blue', title: 'Deep Blue', kind: 'movie', year: 2023, rating: 'TV-PG', duration: '1h 24m', genres: ['Documentary'], description: 'A breathtaking journey through the ocean twilight zone, where sunlight fades and life finds its own light.', clip: 'documentary' },
  { id: 'wild-card', title: 'Wild Card', kind: 'series', year: 2025, rating: 'TV-14', duration: '3 Seasons', genres: ['Comedy'], description: 'A poker-playing math teacher inherits a failing casino and turns it into the most unlikely family business in town.', clip: 'comedy' },
  { id: 'shadow-play', title: 'Shadow Play', kind: 'series', year: 2022, rating: 'TV-MA', duration: '2 Seasons', genres: ['Thriller', 'Mystery'], description: 'A theater director casts unknown actors in a production that begins predicting real crimes before they happen.', clip: 'thriller' },
  { id: 'orbit-nine', title: 'Orbit Nine', kind: 'movie', year: 2025, rating: 'PG-13', duration: '2h 12m', genres: ['Sci-Fi', 'Adventure'], description: 'Nine strangers wake aboard a derelict station orbiting a dying star. Only one of them remembers the mission.', featured: true, clip: 'scifi' },
  { id: 'the-bakery-on-main', title: 'The Bakery on Main', kind: 'movie', year: 2020, rating: 'PG', duration: '1h 38m', genres: ['Comedy', 'Romance'], description: 'A small-town bakery faces a corporate takeover, and the heirs discover that the secret recipe was never about flour.', clip: 'comedy' },
  { id: 'northbound', title: 'Northbound', kind: 'movie', year: 2024, rating: 'PG-13', duration: '2h 01m', genres: ['Adventure', 'Drama'], description: 'Two brothers push a handcart across a frozen wilderness to deliver a promise their mother made decades ago.', clip: 'adventure' },
  { id: 'static', title: 'Static', kind: 'movie', year: 2023, rating: 'R', duration: '1h 46m', genres: ['Horror', 'Mystery'], description: 'A late-night radio host starts receiving calls from listeners who describe her apartment in perfect detail.', clip: 'thriller' },
  { id: 'little-cosmos', title: 'Little Cosmos', kind: 'series', year: 2024, rating: 'TV-Y', duration: '2 Seasons', genres: ['Animation', 'Kids'], description: 'Join Pip and the crew of the tiny starship Button as they explore planets made of clouds, cookies and curiosity.', kids: true, clip: 'kids' },
  { id: 'jungle-express', title: 'Jungle Express', kind: 'series', year: 2023, rating: 'TV-Y7', duration: '1 Season', genres: ['Animation', 'Kids', 'Adventure'], description: 'A cheerful train conductor and her animal friends deliver mail to every corner of the Whispering Rainforest.', kids: true, clip: 'kids' },
  { id: 'the-long-way-home', title: 'The Long Way Home', kind: 'movie', year: 2019, rating: 'PG-13', duration: '2h 18m', genres: ['Drama'], description: 'A documentary filmmaker hitchhikes across three countries to return a camera to the family that lost it in a war.', clip: 'drama' },
  { id: 'midnight-menu', title: 'Midnight Menu', kind: 'series', year: 2025, rating: 'TV-MA', duration: '1 Season', genres: ['Comedy'], description: 'A burned-out chef opens a restaurant that only serves customers between midnight and sunrise. The reviews are impossible.', clip: 'comedy' },
  { id: 'iron-orchard', title: 'Iron Orchard', kind: 'movie', year: 2022, rating: 'R', duration: '1h 56m', genres: ['Action', 'Thriller'], description: 'A former stunt driver is hired to move a silent cargo across the desert, with no questions and no brakes.', clip: 'action' },
  { id: 'blue-horizon', title: 'Blue Horizon', kind: 'series', year: 2024, rating: 'TV-G', duration: '1 Season', genres: ['Documentary'], description: 'Six adventurers sail the last unmapped coastline, documenting cultures and creatures rarely seen by cameras.', clip: 'documentary' },
  { id: 'after-the-storm', title: 'After the Storm', kind: 'series', year: 2021, rating: 'TV-14', duration: '3 Seasons', genres: ['Drama', 'Mystery'], description: 'A coastal town rebuilds after a hurricane, but the storm left behind an heirloom that changes everything.', clip: 'drama' },
  { id: 'pixel-hearts', title: 'Pixel Hearts', kind: 'movie', year: 2025, rating: 'PG', duration: '1h 32m', genres: ['Animation', 'Kids', 'Comedy'], description: 'Two arcade mascots escape their cabinet and discover the real world is a much bigger game than they imagined.', kids: true, clip: 'kids' },
  { id: 'cold-case-files', title: 'Cold Case Files', kind: 'series', year: 2020, rating: 'TV-14', duration: '4 Seasons', genres: ['Documentary', 'Mystery'], description: 'Investigators reopen forgotten cases with modern forensics and find that time never really closes a file.', clip: 'documentary' },
  { id: 'echo-valley', title: 'Echo Valley', kind: 'series', year: 2023, rating: 'TV-14', duration: '2 Seasons', genres: ['Mystery', 'Thriller'], description: 'Every resident of a remote valley hears the same voice in their dreams. Then the voice starts naming names.', clip: 'thriller' },
  { id: 'sunrise-runner', title: 'Sunrise Runner', kind: 'movie', year: 2024, rating: 'PG-13', duration: '1h 49m', genres: ['Action', 'Adventure'], description: 'A marathoner with one last shot at the Olympics uncovers a conspiracy hidden in the race she has trained for all her life.', clip: 'action' },
]

export const genreOrder = [
  'Sci-Fi',
  'Action',
  'Thriller',
  'Drama',
  'Comedy',
  'Adventure',
  'Documentary',
  'Mystery',
  'Romance',
  'Animation',
  'Kids',
  'Horror',
]
