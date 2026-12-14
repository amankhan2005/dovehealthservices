// MongoDB connection, shared by the API (server.js) and the admin scripts. Never logs the URI.

import mongoose from "mongoose";

export async function connectMongo(uri, options = {}) {
  if (String(uri).startsWith("mongodb+srv://")) {
    console.warn("⚠️ MONGO_URI uses mongodb+srv:// — affected by GHSA-qmhq-mh7j-xr7c on MongoDB driver 6.x. Switch to the standard mongodb:// connection string (SECURITY.md §2).");
  }
  await mongoose.connect(uri, options);
  return mongoose.connection;
}
