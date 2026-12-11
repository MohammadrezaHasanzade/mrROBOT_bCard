import "server-only";

import { createHash } from "node:crypto";
import type { Document } from "mongodb";

import { getAuthCollections } from "@/lib/mongodb";

export async function consumeRateLimit(
  identifier: string,
  maxRequests: number,
  windowMs: number
): Promise<boolean> {
  const { rateLimits } = await getAuthCollections();

  const now = new Date();

  const key = createHash("sha256")
    .update(identifier)
    .digest("hex");

  const windowStart = new Date(now.getTime() - windowMs);

  const pipeline: Document[] = [
    {
      $set: {
        _reset: {
          $or: [
            {
              $eq: [
                { $type: "$windowStartedAt" },
                "missing",
              ],
            },
            {
              $lte: ["$windowStartedAt", windowStart],
            },
          ],
        },
      },
    },
    {
      $set: {
        windowStartedAt: {
          $cond: [
            "$_reset",
            now,
            "$windowStartedAt",
          ],
        },
        count: {
          $cond: [
            "$_reset",
            1,
            {
              $add: [
                { $ifNull: ["$count", 0] },
                1,
              ],
            },
          ],
        },
        expiresAt: new Date(
          now.getTime() + windowMs * 2
        ),
      },
    },
    {
      $unset: "_reset",
    },
  ];

  await rateLimits.updateOne(
    { _id: key },
    pipeline,
    { upsert: true }
  );

  const record = await rateLimits.findOne({
    _id: key,
  });

  return (record?.count ?? 0) <= maxRequests;
}