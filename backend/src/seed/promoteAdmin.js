require("dotenv").config();
const connectDB = require("../config/db");
const User = require("../models/User");

async function promote() {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: npm run promote-admin -- <email>");
    process.exit(1);
  }

  await connectDB();
  const user = await User.findOneAndUpdate({ email: email.toLowerCase() }, { role: "admin" }, { new: true });

  if (!user) {
    console.error(`[promote-admin] No user found with email ${email}. Register the account in the app first.`);
    process.exit(1);
  }

  console.log(`[promote-admin] ${user.email} is now an admin.`);
  process.exit(0);
}

promote().catch((err) => {
  console.error("[promote-admin] failed:", err);
  process.exit(1);
});
