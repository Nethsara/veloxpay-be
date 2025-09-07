import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole, UserStatus } from '../../modules/users/entities/user.entity';
import { KycProfile, KycStatus, DocumentType } from '../../modules/kyc/entities/kyc-profile.entity';
import { Wallet } from '../../modules/wallets/entities/wallet.entity';

export class InitialDataSeed {
  public async run(dataSource: DataSource): Promise<void> {
    const userRepository = dataSource.getRepository(User);
    const kycRepository = dataSource.getRepository(KycProfile);
    const walletRepository = dataSource.getRepository(Wallet);

    // Create admin user
    const adminUser = userRepository.create({
      email: 'admin@veloxpay.com',
      passwordHash: await bcrypt.hash('Admin123!', 12),
      firstName: 'Admin',
      lastName: 'User',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    });

    const savedAdmin = await userRepository.save(adminUser);

    // Create test users
    const testUsers = [
      {
        email: 'user1@example.com',
        password: 'User123!',
        firstName: 'John',
        lastName: 'Doe',
      },
      {
        email: 'user2@example.com',
        password: 'User123!',
        firstName: 'Jane',
        lastName: 'Smith',
      },
      {
        email: 'user3@example.com',
        password: 'User123!',
        firstName: 'Bob',
        lastName: 'Johnson',
      },
    ];

    const savedUsers = [];
    for (const userData of testUsers) {
      const user = userRepository.create({
        email: userData.email,
        passwordHash: await bcrypt.hash(userData.password, 12),
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: UserRole.USER,
        status: UserStatus.ACTIVE,
        emailVerified: true,
      });

      const savedUser = await userRepository.save(user);
      savedUsers.push(savedUser);
    }

    // Create KYC profiles
    const kycProfiles = [
      {
        userId: savedUsers[0].id,
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: new Date('1990-01-01'),
        nationality: 'US',
        documentType: DocumentType.PASSPORT,
        documentNumber: 'A1234567',
        status: KycStatus.APPROVED,
        reviewedBy: savedAdmin.id,
        reviewedAt: new Date(),
      },
      {
        userId: savedUsers[1].id,
        firstName: 'Jane',
        lastName: 'Smith',
        dateOfBirth: new Date('1985-05-15'),
        nationality: 'CA',
        documentType: DocumentType.DRIVERS_LICENSE,
        documentNumber: 'DL9876543',
        status: KycStatus.PENDING,
      },
      {
        userId: savedUsers[2].id,
        firstName: 'Bob',
        lastName: 'Johnson',
        dateOfBirth: new Date('1992-12-10'),
        nationality: 'UK',
        documentType: DocumentType.NATIONAL_ID,
        documentNumber: 'NI123456789',
        status: KycStatus.REJECTED,
        notes: 'Document quality insufficient',
        reviewedBy: savedAdmin.id,
        reviewedAt: new Date(),
      },
    ];

    for (const kycData of kycProfiles) {
      const kycProfile = kycRepository.create(kycData);
      await kycRepository.save(kycProfile);
    }

    // Create sample wallets (using dummy Solana addresses for demo)
    const sampleWallets = [
      {
        userId: savedUsers[0].id,
        solanaPublicKey: '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM',
        associatedUsdcAddress: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
        label: 'Main Wallet',
      },
      {
        userId: savedUsers[1].id,
        solanaPublicKey: '5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1',
        associatedUsdcAddress: '8xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsV',
        label: 'Trading Wallet',
      },
    ];

    for (const walletData of sampleWallets) {
      const wallet = walletRepository.create(walletData);
      await walletRepository.save(wallet);
    }

    console.log('✅ Initial data seeded successfully');
    console.log('📧 Admin email: admin@veloxpay.com');
    console.log('🔑 Admin password: Admin123!');
    console.log('👥 Test users created with password: User123!');
  }
}

