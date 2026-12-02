import * as dotenv from 'dotenv';
import * as argon2 from 'argon2';
import { DataSource } from 'typeorm';
import { User } from '../modules/users/entities/user.entity';
import { UserRole } from '../common/constants/enums';

dotenv.config({ path: ['.env', '../.env'] });

const DEFAULT_STAFF_USERS = [
  {
    email: 'maria.santos@caresync.org',
    firstName: 'Maria',
    lastName: 'Santos',
    role: UserRole.RECEPTIONIST,
    department: 'Reception & Triage Desk',
  },
  {
    email: 'joyce.ramirez@caresync.org',
    firstName: 'Joyce',
    lastName: 'Ramirez',
    role: UserRole.TRIAGE_NURSE,
    department: 'Emergency & Triage Bay',
  },
  {
    email: 'sarah.chen@caresync.org',
    firstName: 'Sarah',
    lastName: 'Chen',
    role: UserRole.PHYSICIAN,
    department: 'General Practice',
  },
  {
    email: 'marcus.vance@caresync.org',
    firstName: 'Marcus',
    lastName: 'Vance',
    role: UserRole.PHYSICIAN,
    department: 'Cardiology',
  },
  {
    email: 'elena.rostova@caresync.org',
    firstName: 'Elena',
    lastName: 'Rostova',
    role: UserRole.LABORATORY_USER,
    department: 'Diagnostic Laboratory',
  },
  {
    email: 'admin@caresync.org',
    firstName: 'System',
    lastName: 'Administrator',
    role: UserRole.ADMINISTRATOR,
    department: 'IT & Compliance',
  },
];

async function seed() {
  const dbUrl = process.env.DATABASE_URL;
  const dbHost = process.env.DB_HOST || 'localhost';
  const isCloudDb =
    (dbUrl && (dbUrl.includes('neon.tech') || dbUrl.includes('aws') || dbUrl.includes('sslmode=require'))) ||
    dbHost.includes('neon.tech') ||
    dbHost.includes('aws') ||
    process.env.DB_SSL === 'true';

  const dataSource = new DataSource({
    type: 'postgres',
    ...(dbUrl
      ? { url: dbUrl }
      : {
          host: dbHost,
          port: Number(process.env.DB_PORT || 5432),
          username: process.env.DB_USER || 'caresync',
          password: process.env.DB_PASSWORD || 'caresync_secure_password_2026',
          database: process.env.DB_NAME || 'caresync_db',
        }),
    ssl: isCloudDb ? { rejectUnauthorized: false } : false,
    entities: [User],
    synchronize: true,
  });

  await dataSource.initialize();
  console.log('Connected to PostgreSQL for CareSync seed...');

  // Ensure TRIAGE_NURSE and PATIENT exist in PostgreSQL enum if table was created prior to role additions
  for (const roleVal of ['TRIAGE_NURSE', 'PATIENT']) {
    try {
      await dataSource.query(`ALTER TYPE "users_role_enum" ADD VALUE IF NOT EXISTS '${roleVal}'`);
    } catch {
      // Enum already up-to-date or managed by synchronize
    }
  }

  const userRepo = dataSource.getRepository(User);
  const passwordHash = await argon2.hash('CareSync@2026!', {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  for (const staff of DEFAULT_STAFF_USERS) {
    const existing = await userRepo.findOne({ where: { email: staff.email } });
    if (!existing) {
      await userRepo.save(
        userRepo.create({
          ...staff,
          passwordHash,
          isActive: true,
          sessionLocked: false,
        }),
      );
      console.log(`Seeded user: ${staff.email} (${staff.role})`);
    } else {
      console.log(`User already exists: ${staff.email}`);
    }
  }

  await dataSource.destroy();
  console.log('CareSync database seed complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
