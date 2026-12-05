// npm run seed  ->  wipes the database and loads demo users, movies, theatres and shows
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Movie = require('../src/models/Movie');
const Theatre = require('../src/models/Theatre');
const Show = require('../src/models/Show');
const Booking = require('../src/models/Booking');

const at = (dayOffset, h, m) => { const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d; };

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany(), Movie.deleteMany(), Theatre.deleteMany(), Show.deleteMany(), Booking.deleteMany()]);

  await User.create({ name: 'CineBuzz Admin', email: 'admin@cinebuzz.test', password: 'Admin@123', role: 'admin' });
  await User.create({ name: 'Demo User', email: 'user@cinebuzz.test', password: 'User@123' });

  // Fictional titles: posters are generated artwork, so there is no copyrighted material
  const movies = await Movie.create([
    { title: 'Neon Mumbai', genres: ['sci-fi', 'thriller'], languages: ['Hindi', 'English'], durationMins: 148, certificate: 'UA', rating: 8.7, votes: 48200, releaseDate: at(-6, 0, 0), featured: true, cast: ['Aarav Kapoor', 'Meera Nair', 'Rohan Desai', 'Tara Singh'], director: 'Ishaan Verma', description: 'In a rain-soaked Mumbai of 2049, a street detective discovers that the city\'s neon skyline hides a memory-trading syndicate.' },
    { title: 'Dhoom Nagar', genres: ['action'], languages: ['Hindi', 'Telugu', 'Tamil'], durationMins: 156, certificate: 'UA', rating: 8.2, votes: 61000, releaseDate: at(-9, 0, 0), featured: true, cast: ['Vikram Rathore', 'Anaya Sharma', 'Dev Malhotra'], director: 'Kabir Anand', description: 'A retired stunt rider is dragged back into one last high-speed job across five cities in five nights.' },
    { title: 'Chai & Chaos', genres: ['comedy'], languages: ['Hindi'], durationMins: 134, certificate: 'U', rating: 7.9, votes: 23400, releaseDate: at(-12, 0, 0), cast: ['Sanjay Mehra', 'Pooja Bhatt', 'Karan Oberoi'], director: 'Neha Kulkarni', description: 'Three roommates, one tea stall and a wedding that was never supposed to happen.' },
    { title: 'The Last Monsoon', genres: ['drama'], languages: ['Hindi', 'English'], durationMins: 162, certificate: 'UA', rating: 9.0, votes: 18900, releaseDate: at(-4, 0, 0), featured: true, cast: ['Naseem Qureshi', 'Ila Menon', 'Arjun Pillai'], director: 'Meera Joshi', description: 'A farming family waits for rain that may never come, and discovers what they are willing to give up to stay together.' },
    { title: 'Starlight Express', genres: ['animation', 'comedy'], languages: ['English', 'Hindi'], durationMins: 112, certificate: 'U', rating: 8.4, votes: 31200, releaseDate: at(-3, 0, 0), featured: true, cast: ['Voices: Riya Kapoor', 'Aman Verma', 'Zoya Khan'], director: 'Pixel Studio', description: 'A small train that runs on starlight must carry a lost comet home before sunrise.' },
    { title: 'Midnight Bazaar', genres: ['horror', 'thriller'], languages: ['Hindi'], durationMins: 127, certificate: 'A', rating: 7.6, votes: 15800, releaseDate: at(-10, 0, 0), cast: ['Rhea Sen', 'Kunal Bajaj', 'Madhav Rao'], director: 'Aditya Sood', description: 'A night market appears only after 12 a.m. Everything on sale has a price, and the price is never money.' },
    { title: 'Kabir\'s Road', genres: ['romance', 'drama'], languages: ['Hindi'], durationMins: 150, certificate: 'UA', rating: 8.1, votes: 27700, releaseDate: at(-7, 0, 0), cast: ['Imran Siddiqui', 'Kavya Reddy', 'Suman Das'], director: 'Anjali Rao', description: 'A truck driver and a travelling photographer share one highway, one winter and one unfinished song.' },
    { title: 'Orbit 9', genres: ['sci-fi', 'action'], languages: ['English'], durationMins: 141, certificate: 'UA', rating: 8.5, votes: 40100, releaseDate: at(-5, 0, 0), cast: ['Nora Hayes', 'Leo Marsh', 'Priya Nambiar'], director: 'Daniel Rowe', description: 'Nine astronauts, one failing station and a signal that should not exist.' },
    { title: 'Royal Heist', genres: ['thriller', 'action'], languages: ['Hindi', 'English'], durationMins: 143, certificate: 'UA', rating: 0, votes: 0, status: 'coming_soon', releaseDate: at(14, 0, 0), cast: ['Zain Ahmed', 'Sneha Kapur', 'Rudra Pratap'], director: 'Farhan Lalwani', description: 'A crew of misfits plans to steal a palace\'s crown jewels during its own centenary gala.' },
    { title: 'Monsoon Melody', genres: ['romance', 'music'], languages: ['Hindi', 'Tamil'], durationMins: 138, certificate: 'U', rating: 0, votes: 0, status: 'coming_soon', releaseDate: at(21, 0, 0), cast: ['Ira Banerjee', 'Dhruv Menon'], director: 'Lakshmi Iyer', description: 'Two rival street musicians team up for a single rainy-season concert.' },
    { title: 'Pind Da Munda', genres: ['comedy', 'drama'], languages: ['Punjabi', 'Hindi'], durationMins: 129, certificate: 'U', rating: 0, votes: 0, status: 'coming_soon', releaseDate: at(30, 0, 0), cast: ['Gippy Sandhu', 'Mannat Kaur'], director: 'Harpreet Gill', description: 'A village boy inherits a failing cinema hall and decides to save it with one big festival.' },
  ]);

  const theatreData = [
    ['Delhi', 'PVR Select Citywalk', 'Saket', ['Dolby Atmos', 'Recliners', 'Food court']],
    ['Delhi', 'INOX Nehru Place', 'Nehru Place', ['4K Projection', 'Food court']],
    ['Delhi', 'Cinepolis DLF Avenue', 'Saket', ['Recliners', 'Dolby Atmos']],
    ['Delhi', 'Wave Cinemas', 'Sector 18, Noida', ['Dolby Atmos', 'Parking']],
    ['Mumbai', 'PVR Icon', 'Andheri West', ['Dolby Atmos', 'Recliners']],
    ['Mumbai', 'INOX Metro', 'Marine Lines', ['4K Projection', 'Heritage hall']],
    ['Mumbai', 'Cinepolis Viviana', 'Thane', ['Recliners', 'Food court']],
    ['Bengaluru', 'PVR Orion Mall', 'Rajajinagar', ['Dolby Atmos', 'Recliners']],
    ['Bengaluru', 'INOX Garuda', 'MG Road', ['4K Projection', 'Food court']],
    ['Bengaluru', 'Cinepolis Nexus', 'Koramangala', ['Recliners', 'Dolby Atmos']],
  ];
  const theatres = await Theatre.create(theatreData.map(([city, name, area, amenities]) => ({ city, name, area, amenities })));

  const nowShowing = movies.filter((m) => m.status === 'now_showing');
  const slots = [[10, 30], [13, 45], [17, 0], [20, 15], [22, 45]];
  const formats = ['2D', '3D', 'IMAX 2D', '2D', '3D', '2D', '2D', 'IMAX 2D'];
  const cityFactor = { Delhi: 1, Mumbai: 1.2, Bengaluru: 1.1 };
  const round10 = (n) => Math.round(n / 10) * 10;

  const shows = [];
  for (const city of Object.keys(cityFactor)) {
    const cityTheatres = theatres.filter((t) => t.city === city);
    nowShowing.forEach((m, mi) => {
      for (let day = 0; day < 6; day++) {
        [0, 1].forEach((k) => {
          const th = cityTheatres[(mi + day + k) % cityTheatres.length];
          [0, 1].forEach((j) => {
            const [h, mm] = slots[(mi + k * 2 + j + day) % slots.length];
            const startsAt = at(day, h, mm);
            if (startsAt < new Date(Date.now() + 30 * 60 * 1000)) return; // skip shows too close to now
            const format = formats[mi];
            const f = cityFactor[city] * (format.startsWith('IMAX') ? 1.4 : format === '3D' ? 1.2 : 1);
            shows.push({
              movie: m._id, theatre: th._id, screen: `Audi ${1 + ((mi + k) % 4)}`, format,
              language: m.languages[(day + k) % m.languages.length], startsAt, seatsPerRow: 14,
              tiers: [
                { name: 'Classic', rows: 3, price: round10(160 * f) },
                { name: 'Prime', rows: 4, price: round10(240 * f) },
                { name: 'Recliner', rows: 2, price: round10(420 * f) },
              ],
            });
          });
        });
      }
    });
  }
  await Show.create(shows);

  console.log(`Seeded ${movies.length} movies, ${theatres.length} theatres, ${shows.length} shows.`);
  console.log('  Admin: admin@cinebuzz.test / Admin@123');
  console.log('  User : user@cinebuzz.test / User@123');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
