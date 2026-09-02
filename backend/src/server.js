require("dotenv").config();
require("./models");
const http = require("http");
const { Server } = require("socket.io");
const createApp = require("./app");
const connectDB = require("./config/db");
const registerVehicleSocket = require("./sockets/vehicleSocket");

async function start() {
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: { origin: process.env.CORS_ORIGIN || "*" },
  });
  app.set("io", io);
  registerVehicleSocket(io);

  const port = process.env.PORT || 5000;
  server.listen(port, () => {
    console.log(`[server] Wassalni API listening on port ${port}`);
  });
}

start().catch((err) => {
  console.error("[server] failed to start:", err);
  process.exit(1);
});
