import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_URI_HAS_PLACEHOLDER = MONGODB_URI ? /<[^>]+>/.test(MONGODB_URI) : false;

if (!MONGODB_URI) {
  // Thrown at request time, not at build time, so `next build` still works
  // without a real database configured.
}

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// Reuse the connection across hot reloads / serverless invocations.
declare global {
  // eslint-disable-next-line no-var
  var _memoryRoomMongoose: MongooseCache | undefined;
}

const cached: MongooseCache = global._memoryRoomMongoose ?? { conn: null, promise: null };
global._memoryRoomMongoose = cached;

export async function connectToDatabase() {
  if (cached.conn) return cached.conn;

  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not set. Copy .env.example to .env.local and add your MongoDB Atlas connection string."
    );
  }

  if (MONGODB_URI_HAS_PLACEHOLDER) {
    throw new Error(
      "MONGODB_URI still contains template placeholders like <user>, <password>, or <cluster>. Replace it with your real MongoDB Atlas connection string."
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
