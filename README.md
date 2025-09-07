# VeloxPay Backend

A production-ready NestJS backend for VeloxPay, a decentralized remittance platform using Solana devnet + USDC (SPL token) for transfers.

## Features

- 🔐 **Authentication & Authorization**: JWT-based auth with RBAC (USER, ADMIN roles)
- 🏦 **KYC Simulation**: Know Your Customer verification system
- 💰 **USDC Transfers**: Solana devnet integration for USDC transfers
- 📊 **Admin Dashboard**: Comprehensive admin interface with statistics
- 🔄 **Background Jobs**: BullMQ for transfer confirmation and webhook delivery
- 🛡️ **Security**: Rate limiting, input validation, audit logging
- 📚 **API Documentation**: Swagger/OpenAPI documentation
- 🐳 **Docker Support**: Full containerization with docker-compose

## Tech Stack

- **Runtime**: Node.js 20, NestJS 10
- **Database**: PostgreSQL 15 + TypeORM
- **Cache/Queue**: Redis + BullMQ
- **Blockchain**: Solana devnet + @solana/web3.js
- **Auth**: JWT (access + refresh tokens)
- **Validation**: class-validator, class-transformer
- **Documentation**: Swagger (OpenAPI v3)
- **Testing**: Jest (unit + e2e)
- **Container**: Docker + docker-compose

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Git

### 1. Clone the Repository

```bash
git clone <repository-url>
cd veloxpay-backend
```

### 2. Environment Setup

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
# Application
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=veloxpay
DB_USER=velox
DB_PASS=velox

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Auth (Generate strong secrets)
JWT_ACCESS_SECRET=your-super-secret-access-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key

# Solana (Devnet)
SOLANA_RPC_URL=https://api.devnet.solana.com
USDC_MINT_ADDRESS=4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU
PLATFORM_WALLET_SECRET=your-platform-wallet-secret-key-base58
```

### 3. Start with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop services
docker-compose down
```

### 4. Development Setup

```bash
# Install dependencies
npm install

# Start development server
npm run start:dev

# Run migrations
npm run migration:run

# Seed database
npm run seed:run
```

## API Documentation

Once the server is running, visit:

- **Swagger UI**: http://localhost:3000/docs
- **Health Check**: http://localhost:3000/health

## API Endpoints

### Authentication
- `POST /v1/auth/register` - Register new user
- `POST /v1/auth/login` - Login user
- `POST /v1/auth/refresh` - Refresh access token
- `POST /v1/auth/logout` - Logout user

### Users
- `GET /v1/users/me` - Get current user profile
- `PATCH /v1/users/me` - Update user profile

### KYC
- `POST /v1/kyc` - Submit KYC information
- `GET /v1/kyc/me` - Get KYC status

### Wallets
- `POST /v1/wallets` - Create/link Solana wallet
- `GET /v1/wallets/me` - Get user wallets
- `GET /v1/wallets/:id/balances` - Get wallet balances

### Transfers
- `POST /v1/transfers` - Create transfer
- `GET /v1/transfers` - Get user transfers
- `GET /v1/transfers/:id` - Get transfer details
- `POST /v1/transfers/:id/cancel` - Cancel transfer

### Admin (Admin only)
- `GET /v1/admin/stats/overview` - Get overview statistics
- `GET /v1/admin/kyc/queue` - Get pending KYC profiles
- `POST /v1/admin/kyc/:userId/approve` - Approve KYC
- `POST /v1/admin/kyc/:userId/reject` - Reject KYC

## Database Schema

### Core Entities

- **Users**: User accounts with roles and status
- **KycProfiles**: KYC verification data
- **Wallets**: Solana wallet mappings
- **Transfers**: USDC transfer records
- **ComplianceEvents**: Compliance check results
- **AuditLogs**: System audit trail

## Solana Integration

### USDC on Devnet

The application uses USDC on Solana devnet for transfers. Key features:

- **Mint Address**: `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`
- **Decimals**: 6 (standard for USDC)
- **Network**: Solana Devnet

### Getting Test USDC

1. Visit [Solana Faucet](https://faucet.solana.com/)
2. Request SOL for your wallet
3. Use [SPL Token Faucet](https://spl-token-faucet.com/) to get USDC

## Development

### Available Scripts

```bash
# Development
npm run start:dev          # Start with hot reload
npm run start:debug        # Start with debugging

# Building
npm run build              # Build for production
npm run start:prod         # Start production build

# Database
npm run migration:generate # Generate new migration
npm run migration:run      # Run migrations
npm run migration:revert   # Revert last migration
npm run seed:run           # Run seed data

# Testing
npm run test               # Run unit tests
npm run test:watch         # Run tests in watch mode
npm run test:cov           # Run tests with coverage
npm run test:e2e           # Run e2e tests

# Code Quality
npm run lint               # Run ESLint
npm run format             # Format code with Prettier
```

### Project Structure

```
src/
├── common/                 # Shared utilities
│   ├── decorators/        # Custom decorators
│   ├── dto/              # Common DTOs
│   ├── entities/         # Shared entities
│   ├── filters/          # Exception filters
│   ├── guards/           # Auth guards
│   ├── interceptors/     # Request interceptors
│   ├── middleware/       # Custom middleware
│   └── types/            # TypeScript types
├── config/               # Configuration files
├── database/             # Database config & migrations
├── modules/              # Feature modules
│   ├── auth/            # Authentication
│   ├── users/           # User management
│   ├── kyc/             # KYC verification
│   ├── wallets/         # Wallet management
│   ├── transfers/       # Transfer operations
│   ├── compliance/      # Compliance checks
│   ├── admin/           # Admin functions
│   ├── webhooks/        # Webhook handling
│   └── jobs/            # Background jobs
├── providers/            # External service providers
│   └── solana/          # Solana integration
└── health/              # Health check endpoints
```

## Testing

### Unit Tests

```bash
npm run test
```

### E2E Tests

```bash
npm run test:e2e
```

### Test Coverage

```bash
npm run test:cov
```

## Security

### Implemented Security Measures

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: Request rate limiting
- **Input Validation**: Request validation with class-validator
- **JWT Authentication**: Secure token-based auth
- **RBAC**: Role-based access control
- **Audit Logging**: Comprehensive audit trail
- **Idempotency**: Duplicate request prevention

### Security Headers

The application includes security headers via Helmet:

- X-Content-Type-Options
- X-Frame-Options
- X-XSS-Protection
- Strict-Transport-Security

## Monitoring & Logging

### Health Checks

- **Endpoint**: `/health`
- **Checks**: Database, Redis, application status

### Logging

- **Format**: JSON structured logging
- **Levels**: Error, Warn, Info, Debug
- **Request ID**: Unique request tracking
- **Audit Trail**: All actions logged

## Deployment

### Docker Production

```bash
# Build production image
docker build -t veloxpay-api .

# Run with docker-compose
docker-compose up -d
```

### Environment Variables

Required environment variables for production:

```env
NODE_ENV=production
DB_HOST=your-db-host
DB_PASS=your-secure-password
JWT_ACCESS_SECRET=your-strong-secret
JWT_REFRESH_SECRET=your-strong-secret
PLATFORM_WALLET_SECRET=your-wallet-secret
```

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check PostgreSQL is running
   - Verify connection credentials
   - Ensure database exists

2. **Redis Connection Failed**
   - Check Redis is running
   - Verify Redis configuration

3. **Solana Transfer Failed**
   - Check RPC URL is accessible
   - Verify wallet has sufficient SOL for fees
   - Ensure USDC mint address is correct

4. **Migration Errors**
   - Check database permissions
   - Verify migration files are valid
   - Run migrations manually if needed

### Logs

```bash
# View application logs
docker-compose logs -f api

# View database logs
docker-compose logs -f postgres

# View Redis logs
docker-compose logs -f redis
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions:

- Create an issue in the repository
- Check the documentation
- Review the API documentation at `/docs`

## Roadmap

- [ ] Multi-currency support
- [ ] Advanced compliance rules
- [ ] Real-time notifications
- [ ] Mobile API optimization
- [ ] Advanced analytics
- [ ] Multi-signature wallets

# veloxpay-be
# veloxpay-be
