import "server-only";

import { MongoClient, ObjectId } from "mongodb";
import type { OrderDocument, PaymentDocument } from "@/lib/payment/types";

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
export interface AdminSessionDocument {
  _id: string;
  phone: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface RateLimitDocument {
  _id: string;
  count: number;
  windowStartedAt: Date;
  expiresAt: Date;
}

export interface UserDocument {
  _id: ObjectId;
  name: string;
  phone: string;
  email?: string | null;

  passwordHash?: string;

  phoneVerifiedAt?: Date | null;
  registrationStatus: "unverified" | "verified";

  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerSessionDocument {
  _id: string;
  userId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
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

export interface AdminNoteDocument {
  _id: string | ObjectId;
  text: string;
  isPinned?: boolean;
  createdAt?: Date;
  updatedAt: Date;
  updatedBy?: string;
}

export interface AnnouncementDocument {
  _id: ObjectId;
  title: string;
  body: string;
  status: "draft" | "published" | "archived";
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

export interface AnnouncementReadDocument {
  _id?: ObjectId;
  announcementId: ObjectId;
  userId: ObjectId;
  readAt: Date;
}

export interface CommunityMessageDocument {
  _id?: ObjectId;
  userId: ObjectId;
  senderName: string;
  text: string;
  createdAt: Date;
}

export interface SupportMessageDocument {
  _id?: ObjectId;
  userId: ObjectId;
  senderRole: "customer" | "admin";
  senderName: string;
  text: string;
  createdAt: Date;
  readAt: Date | null;
}

// Index Initialization
let indexesPromise: Promise<void> | undefined;

export async function getAuthCollections() {
  const client = await getMongoClient();

  const db = client.db(getDatabaseName());

  if (!indexesPromise) {
    indexesPromise = Promise.all([
      // chat & notif
      db.collection<CommunityMessageDocument>("communityMessages").createIndex({
        createdAt: -1,
      }),

      db.collection<CommunityMessageDocument>("communityMessages").createIndex({
        userId: 1,
        createdAt: -1,
      }),

      db.collection<SupportMessageDocument>("supportMessages").createIndex({
        userId: 1,
        createdAt: 1,
      }),

      db.collection<SupportMessageDocument>("supportMessages").createIndex({
        userId: 1,
        senderRole: 1,
        readAt: 1,
      }),

      db.collection<OrderDocument>("orders").createIndex(
        { userId: 1, createdAt: -1 },
        { name: "orders_user_created" },
      ),

      db.collection<OrderDocument>("orders").createIndex(
        { status: 1, createdAt: -1 },
        { name: "orders_status_created" },
      ),

      db.collection<OrderDocument>("orders").createIndex(
        { torobClid: 1, createdAt: 1 },
        { name: "orders_torob_created" },
      ),

      db.collection<PaymentDocument>("payments").createIndex(
        { orderId: 1, createdAt: -1 },
        { name: "payments_order_created" },
      ),

      db.collection<PaymentDocument>("payments").createIndex(
        { gateway: 1, authority: 1 },
        {
          unique: true,
          partialFilterExpression: { authority: { $type: "string" } },
          name: "payments_gateway_authority_unique",
        },
      ),

      db.collection<PaymentDocument>("payments").createIndex(
        { gateway: 1, factorId: 1 },
        {
          unique: true,
          partialFilterExpression: { factorId: { $type: "string" } },
          name: "payments_gateway_factor_unique",
        },
      ),

      db.collection<PaymentDocument>("payments").createIndex(
        { orderId: 1, userId: 1 },
        {
          unique: true,
          partialFilterExpression: { status: { $in: ["creating", "pending"] } },
          name: "payments_one_active_attempt_per_order",
        },
      ),
      // messege
      db.collection<AnnouncementDocument>("announcements").createIndex({
        status: 1,
        publishedAt: -1,
      }),

      db.collection<AnnouncementReadDocument>("announcementReads").createIndex(
        {
          announcementId: 1,
          userId: 1,
        },
        { unique: true },
      ),

      db.collection<AnnouncementReadDocument>("announcementReads").createIndex({
        userId: 1,
        readAt: -1,
      }),
      // Users
      db.collection<UserDocument>("users").createIndex(
        { phone: 1 },
        {
          unique: true,
          name: "unique_user_phone",
        },
        undefined,
      ),

      db.collection<CustomerSessionDocument>("customerSessions").createIndex(
        { expiresAt: 1 },
        {
          expireAfterSeconds: 0,
          name: "customer_session_expiration",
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

      db.collection<AdminSessionDocument>("adminSessions").createIndex(
        { expiresAt: 1 },
        {
          expireAfterSeconds: 0,
          name: "admin_session_expiration",
        },
        undefined,
      ),

      db.collection<RateLimitDocument>("rateLimits").createIndex(
        { expiresAt: 1 },
        {
          expireAfterSeconds: 0,
          name: "rate_limit_expiration",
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

    adminSessions: db.collection<AdminSessionDocument>("adminSessions"),
    rateLimits: db.collection<RateLimitDocument>("rateLimits"),

    customerSessions:
      db.collection<CustomerSessionDocument>("customerSessions"),

    adminNotes: db.collection<AdminNoteDocument>("adminNotes"),

    announcements: db.collection<AnnouncementDocument>("announcements"),
    announcementReads:
      db.collection<AnnouncementReadDocument>("announcementReads"),

    communityMessages:
      db.collection<CommunityMessageDocument>("communityMessages"),
    supportMessages: db.collection<SupportMessageDocument>("supportMessages"),
    orders: db.collection<OrderDocument>("orders"),
    payments: db.collection<PaymentDocument>("payments"),
  };
}
