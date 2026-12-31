import "server-only";
import type { Redis } from "@upstash/redis";
import { moveKeys, oldName } from "@/server/old-keys";
import { accountKeys } from "./keys";

/**
 * Until January 2027 the keys had no prefix, like Gipfelfenster's in the same database. An account is moved when it is
 * next used: only this site's visitors have its session cookies, passkeys and Google hashes, so Gipfelfenster's
 * accounts stay where they are. Remove this file in 2029, when the last old key has expired.
 */

/** The account that a session, a passkey or a Google account (`index`, its key) belongs to. */
export async function findAccount(redis: Redis, index: string): Promise<string | null> {
  const userId = await redis.get<string>(index);
  if (userId) {
    return userId;
  }
  const unmoved = await redis.get<string>(oldName(index));
  if (unmoved) {
    const { account, sessions } = await accountKeys(redis, unmoved, oldName);
    await moveKeys(redis, new Set([...account, ...sessions, index]));
  }
  // Again even when there was nothing to move: another request may just have moved it.
  return redis.get<string>(index);
}
