const domainName = 'https://uploads.octaprize.com/';
const mediaDomainName = 'https://media.octaprize.com/';
export const env = {
  nodeEnv: 'development',

  // server
  port: 7004,
  host: '0.0.0.0',
  domain: domainName,

  // uploads
  maxFiles: 20,
  maxFileSize: 100 * 1024 * 1024,
  diskName: 'fastify-local',

  // db
  db: {
    host: '127.0.0.1',
    port: 5433,
    database: 'octa_api',
    user: 'jervi',
    password: 'jervi175',
    max: 10,
    idleTimeoutMillis: 30_000,
  },

  // buckets
  buckets: {
    products: {
      root: 'products',
      baseUrl: mediaDomainName + 'products',
    },
    op: {
      root: 'op',
      baseUrl: mediaDomainName + 'op',
    },
    os: {
      root: 'os',
      baseUrl: mediaDomainName + 'os',
    },
    ogm: {
      root: 'ogm',
      baseUrl: mediaDomainName + 'ogm',
    },
    sparks: {
      root: 'sparks',
      baseUrl: mediaDomainName + 'sparks',
    },
    chat: {
      root: 'chat',
      baseUrl: mediaDomainName + 'chat',
    },
    collections: {
      root: 'collections',
      baseUrl: mediaDomainName + 'collections',
    },
  },
} as const;
