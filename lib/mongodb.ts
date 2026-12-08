import "server-only";

import { MongoClient, ObjectId } from "mongodb";

// Environment Variables
function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error("MONGODB_URI is not defined.");
  }

  return uri;
}

function getDatabaseName(): string {
  const dbName = process.env.MONGODB_DB?.trim();

  if (!dbName) {
    throw new Error("MONGODB_DB is not defined.");
  }

  return dbName;
}

// MongoDB Client Cache
declare global {
  var mongoClientPromise: Promise<MongoClient> | undefined;
}

async function getMongoClient(): Promise<MongoClient> {
  let clientPromise = globalThis.mongoClientPromise;

  if (!clientPromise) {
    clientPromise = new MongoClient(getMongoUri()).connect();

    globalThis.mongoClientPromise = clientPromise;
  }

  try {
    return await clientPromise;
  } catch (error) {
    if (globalThis.mongoClientPromise === clientPromise) {
      globalThis.mongoClientPromise = undefined;
    }

    throw error;
  }
}

// Document Types
export interface UserDocument {
  _id: ObjectId;
  name: string;
  phone: string;
  email?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OtpDocument {
  _id: string;
  phone: string;
  name: string;
  codeHash: string;
  attempts: number;
  createdAt: Date;
  lastSentAt: Date;
  expiresAt: Date;
}

export interface SessionDocument {
  _id: string;
  userId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
}

export interface RateLimitDocument {
  _id: string;
  count: number;
  windowStartedAt: Date;
  expiresAt: Date;
}

// Index Initialization
let indexesPromise: Promise<void> | undefined;

export async function getAuthCollections() {
  const client = await getMongoClient();

  const db = client.db(getDatabaseName());

  if (!indexesPromise) {
    indexesPromise = Promise.all([
      // Users
      db.collection<UserDocument>("users").createIndex(
        { phone: 1 },
        {
          unique: true,
          name: "unique_user_phone",
        },
        undefined,
      ),

      // OTP Challenges
      db.collection<OtpDocument>("otpChallenges").createIndex(
        { expiresAt: 1 },
        {
          expireAfterSeconds: 0,
          name: "otp_expiration",
        },
        undefined,
      ),

      // Sessions
      db.collection<SessionDocument>("sessions").createIndex(
        { expiresAt: 1 },
        {
          expireAfterSeconds: 0,
          name: "session_expiration",
        },
        undefined,
      ),

      // OTP Rate Limits
      db.collection<RateLimitDocument>("otpRateLimits").createIndex(
        { expiresAt: 1 },
        {
          expireAfterSeconds: 0,
          name: "rate_limit_expiration",
        },
        undefined,
      ),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        indexesPromise = undefined;
        throw error;
      });
  }

  await indexesPromise;

  return {
    users: db.collection<UserDocument>("users"),
    otpChallenges: db.collection<OtpDocument>("otpChallenges"),
    sessions: db.collection<SessionDocument>("sessions"),
    otpRateLimits: db.collection<RateLimitDocument>("otpRateLimits"),
  };
}