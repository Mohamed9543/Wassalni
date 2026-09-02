const dns = require("dns");
const mongoose = require("mongoose");

// Some Windows setups (certain routers/ISP DNS/VPNs) can't resolve the SRV
// records used by "mongodb+srv://" URIs through Node's default resolver,
// which fails with "querySrv ECONNREFUSED". Forcing public DNS resolvers
// fixes this without changing the connection string.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in the environment");
  }
  await mongoose.connect(uri);
  console.log(`[db] connected to MongoDB (${mongoose.connection.name})`);
}

module.exports = connectDB;
