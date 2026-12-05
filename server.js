require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const initSockets = require('./src/sockets');

if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
  console.error('Missing JWT_SECRET or MONGO_URI. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const PORT = process.env.PORT || 5003;
const server = http.createServer(app);
initSockets(new Server(server));

connectDB().then(() => server.listen(PORT, () => console.log(`CineBuzz running at http://localhost:${PORT}`)));
