# CineBuzz - Movie Ticket Booking (BookMyShow style, dark theme)

Full-stack capstone project: browse movies with posters, pick a city, see theatre-wise showtimes, choose exact seats (Classic / Prime / Recliner), pay (demo), get an email and a ticket.

**Stack:** Node.js, Express, MongoDB + Mongoose, JWT + bcrypt, GitHub OAuth (Passport), Nodemailer, Socket.IO. Front end is plain HTML/CSS/JS (no framework).

## Pages
| Page | URL | Login needed |
|---|---|---|
| Sign in / Create account (+ GitHub) | `/login.html` | no |
| Home: banner carousel, Recommended, Coming soon | `/index.html` | no |
| All movies with language / genre filters, search | `/movies.html` | no |
| Movie details: poster, rating, cast | `/movie.html?id=` | no |
| Showtimes: date strip, theatres, time pills | `/shows.html?movie=` | no |
| Seat selection (live) | `/seats.html?show=` | **yes** |
| Checkout (demo payment) | `/checkout.html` | **yes** |
| Ticket with booking ID | `/ticket.html?id=` | **yes** |
| My bookings: upcoming, past, cancelled | `/bookings.html` | **yes** |
| Profile | `/profile.html` | **yes** |
| Admin panel | `/admin.html` | **admin** |

Like BookMyShow, browsing is open; you are asked to sign in when you pick seats. If you want the login page to appear before everything else, set `LOGIN_FIRST = true` at the top of `public/js/core.js`.

## Posters
Every movie gets unique poster artwork generated in the browser (SVG), styled by its genre. The titles are fictional, so there is no copyrighted artwork. To use a real poster, open Admin -> Movies -> Edit and paste an image URL in "Poster image URL". If that link is broken, the generated artwork is shown instead.

## Run locally
1. Install Node.js 18+ and MongoDB Community + Compass. Make sure MongoDB is running.
2. In this folder:
   ```
   npm install
   copy .env.example .env        (Mac/Linux: cp .env.example .env)
   ```
3. Set `JWT_SECRET` in `.env` (any long random text).
4. `npm run seed` (11 movies, 10 theatres in Delhi / Mumbai / Bengaluru, about 500 shows for the next 6 days)
5. `npm run dev` and open http://localhost:5003
6. Compass: connect to `mongodb://127.0.0.1:27017`, open database `cinebuzz` (collections: users, movies, theatres, shows, bookings).

Demo logins: `user@cinebuzz.test / User@123` and `admin@cinebuzz.test / Admin@123`.
Port **5003**, database **cinebuzz**, so it can run beside the other projects.

Re-run `npm run seed` any day to get fresh showtimes for the coming days (it wipes and recreates the data).

## GitHub login (optional)
GitHub -> Settings -> Developer settings -> OAuth Apps -> New OAuth App. Homepage `http://localhost:5003`, **Redirect URI / callback** `http://localhost:5003/api/auth/github/callback`. Put the Client ID and Secret in `.env` and restart. The "Continue with GitHub" button only appears when these are set.

## Email (optional)
Gmail App Password (needs 2-Step Verification) -> `EMAIL_USER`, `EMAIL_PASS`. Without them, emails are only logged in the console.

## API
| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET / PUT | `/api/auth/me` | login |
| GET | `/api/movies` (`status, genre, language, q, featured`), `/api/movies/:id` | public |
| POST / PUT / DELETE | `/api/movies`, `/api/movies/:id` | **admin** |
| GET | `/api/theatres?city=` | public |
| POST / DELETE | `/api/theatres` | **admin** |
| GET | `/api/shows?movie=&city=&from=&to=`, `/api/shows/:id` | public |
| POST / DELETE | `/api/shows` | **admin** |
| POST | `/api/bookings` `{showId, seats, paymentMethod}` | login (409 if a seat is taken) |
| GET | `/api/bookings/mine`, `/api/bookings/:id` | login (owner or admin) |
| PATCH | `/api/bookings/:id/cancel` | login (owner or admin, before show starts) |
| GET | `/api/bookings`, `/api/admin/stats` | **admin** |

Socket.IO: `show:watch` / `show:unwatch` -> server sends `seats:update`, `viewers`, and (to everyone) `show:left`; users get `booking:confirmed`, admins get `admin:booking`.

## Test checklist (screenshots for the capstone phases)
1. Compass collections after seeding.
2. Register, login, wrong password (401), GitHub login.
3. Customer opening `/admin.html` is redirected; `POST /api/movies` as a user gives 403; as admin gives 201.
4. Book seats: showtimes -> seats -> checkout -> ticket. Book the same seat again: 409 message.
5. Two browsers on the same seat page: the "watching now" count changes, and booking in one greys the seat in the other instantly.
6. Confirmation email screenshot. Cancel a booking: seats free up live.

## Deploy
Use free MongoDB Atlas for the live site. On Render: build `npm install`, start `npm start`; env vars `MONGO_URI`, `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL=https://<app>.onrender.com/api/auth/github/callback`. Create a second GitHub OAuth app for the live URL and run `npm run seed` once against Atlas.

## Viva notes
- Flow: route -> `protect` (JWT) -> `restrictTo('admin')` -> controller -> service/model.
- No double booking: `Show.findOneAndUpdate({ bookedSeats: { $nin: wanted } }, { $push })` is atomic.
- Price tiers: a show has `tiers` (Classic 3 rows, Prime 4 rows, Recliner 2 rows); `describeSeat()` maps a seat label like `H7` to its tier and price.
- Real time: the booking service emits on an event bus; `sockets/index.js` forwards to Socket.IO rooms (`show:<id>`, `user:<id>`, `admins`).
- Showtime day filter: the browser sends the start and end of the chosen day in its own timezone, so server timezone never shifts dates.
- Payment is simulated; the booking is created (and seats locked) when the user clicks Pay.
