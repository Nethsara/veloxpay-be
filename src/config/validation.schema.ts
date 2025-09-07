import * as Joi from 'joi';

export const JoiValidationSchema = Joi.object({
  // Application
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3000),
  API_VERSION: Joi.string().default('v1'),

  // Database
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().default(5432),
  DB_NAME: Joi.string().required(),
  DB_USER: Joi.string().required(),
  DB_PASS: Joi.string().required(),

  // Redis
  REDIS_HOST: Joi.string().required(),
  REDIS_PORT: Joi.number().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').optional(),

  // Auth
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_TTL: Joi.number().default(900),
  JWT_REFRESH_TTL: Joi.number().default(1209600),
  PASSWORD_SALT_ROUNDS: Joi.number().default(12),

  // Solana
  SOLANA_RPC_URL: Joi.string().uri().required(),
  SOLANA_COMMITMENT: Joi.string().valid('processed', 'confirmed', 'finalized').default('confirmed'),
  USDC_MINT_ADDRESS: Joi.string().required(),
  PLATFORM_FEE_BPS: Joi.number().min(0).max(10000).default(25),
  PLATFORM_WALLET_SECRET: Joi.string().min(32).required(),

  // Webhooks
  WEBHOOK_SECRET: Joi.string().min(16).required(),
  SENDGRID_API_KEY: Joi.string().allow('').optional(),
  EMAIL_FROM: Joi.string().allow('').optional(),

  // Rate limiting
  THROTTLE_TTL: Joi.number().default(60),
  THROTTLE_LIMIT: Joi.number().default(100),

  // File upload
  MAX_FILE_SIZE: Joi.number().default(10485760), // 10MB
  UPLOAD_DEST: Joi.string().default('./uploads'),

  // Compliance
  KYC_REQUIRED_THRESHOLD: Joi.number().default(1000),
  DAILY_LIMIT_PER_USER: Joi.number().default(10000),
});
