// Services emit events, the socket layer listens (keeps HTTP and real-time code apart)
module.exports = new (require('events'))();
