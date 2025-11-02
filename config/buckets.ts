import { env } from './env';

export type BucketConfig = { root: string; baseUrl: string };
export const BUCKETS: Record<string, BucketConfig> = {
  products: env.buckets.products,
  op: env.buckets.op,
  os: env.buckets.os,
  ogm: env.buckets.ogm,
  sparks: env.buckets.sparks,
  chat: env.buckets.chat,
  collections: env.buckets.collections,
};

export function isValidBucket(b: string) {
  return Boolean(BUCKETS[b]);
}
