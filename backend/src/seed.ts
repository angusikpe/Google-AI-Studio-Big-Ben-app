import { PrismaClient, UserRole, PackageTier } from '@prisma/client';
import { hashPassword } from './utils/auth.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // Create Admin user
  console.log('Creating admin user...');
  const adminPassword = await hashPassword('Admin123!');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@shshealth.com' },
    update: {},
    create: {
      email: 'admin@shshealth.com',
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });
  console.log('✓ Admin user created');

  // Create Staff users
  console.log('Creating staff users...');
  const staffPassword = await hashPassword('Staff123!');
  
  const staff1 = await prisma.user.upsert({
    where: { email: 'dr.smith@shshealth.com' },
    update: {},
    create: {
      email: 'dr.smith@shshealth.com',
      passwordHash: staffPassword,
      role: UserRole.STAFF,
      isActive: true,
      staffProfile: {
        create: {
          firstName: 'John',
          lastName: 'Smith',
          phone: '+1-555-0101',
          specialization: 'General Medicine',
          licenseNumber: 'MD-123456',
        },
      },
    },
  });

  const staff2 = await prisma.user.upsert({
    where: { email: 'dr.jones@shshealth.com' },
    update: {},
    create: {
      email: 'dr.jones@shshealth.com',
      passwordHash: staffPassword,
      role: UserRole.STAFF,
      isActive: true,
      staffProfile: {
        create: {
          firstName: 'Emily',
          lastName: 'Jones',
          phone: '+1-555-0102',
          specialization: 'Cardiology',
          licenseNumber: 'MD-789012',
        },
      },
    },
  });
  console.log('✓ Staff users created');

  // Create Client users
  console.log('Creating client users...');
  const clientPassword = await hashPassword('Client123!');
  
  const client1 = await prisma.user.upsert({
    where: { email: 'john.doe@example.com' },
    update: {},
    create: {
      email: 'john.doe@example.com',
      passwordHash: clientPassword,
      role: UserRole.CLIENT,
      isActive: true,
      clientProfile: {
        create: {
          firstName: 'John',
          lastName: 'Doe',
          dateOfBirth: new Date('1985-06-15'),
          gender: 'Male',
          phone: '+1-555-0201',
          addressLine1: '123 Main Street',
          addressLine2: 'Apt 4B',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'USA',
          emergencyName: 'Jane Doe',
          emergencyPhone: '+1-555-0202',
          emergencyRelation: 'Spouse',
          medicalHistory: {
            conditions: ['hypertension'],
            medications: ['Lisinopril 10mg'],
            allergies: ['Penicillin'],
          },
        },
      },
    },
  });

  const client2 = await prisma.user.upsert({
    where: { email: 'sarah.wilson@example.com' },
    update: {},
    create: {
      email: 'sarah.wilson@example.com',
      passwordHash: clientPassword,
      role: UserRole.CLIENT,
      isActive: true,
      clientProfile: {
        create: {
          firstName: 'Sarah',
          lastName: 'Wilson',
          dateOfBirth: new Date('1992-03-22'),
          gender: 'Female',
          phone: '+1-555-0203',
          addressLine1: '456 Oak Avenue',
          city: 'Los Angeles',
          state: 'CA',
          zipCode: '90001',
          country: 'USA',
          emergencyName: 'Michael Wilson',
          emergencyPhone: '+1-555-0204',
          emergencyRelation: 'Brother',
          medicalHistory: {
            conditions: [],
            medications: [],
            allergies: [],
          },
        },
      },
    },
  });
  console.log('✓ Client users created');

  // Create Screening Packages
  console.log('Creating screening packages...');
  
  const basicPackage = await prisma.screeningPackage.upsert({
    where: { id: 'pkg-basic' },
    update: {},
    create: {
      id: 'pkg-basic',
      name: 'Basic Health Screening',
      tier: PackageTier.BASIC,
      description: 'Essential health screening for general wellness monitoring. Includes vital signs assessment and basic blood work.',
      price: 99.99,
      duration: 30,
      testsIncluded: [
        'Vital Signs (Blood Pressure, Heart Rate, Temperature)',
        'Height & Weight',
        'BMI Calculation',
        'Basic Blood Work (CBC)',
        'Blood Glucose',
      ],
      isActive: true,
    },
  });

  const standardPackage = await prisma.screeningPackage.upsert({
    where: { id: 'pkg-standard' },
    update: {},
    create: {
      id: 'pkg-standard',
      name: 'Standard Health Screening',
      tier: PackageTier.STANDARD,
      description: 'Comprehensive screening with extended blood work and urinalysis for detailed health assessment.',
      price: 199.99,
      duration: 60,
      testsIncluded: [
        'All Basic Package Tests',
        'Complete Blood Count (CBC)',
        'Lipid Panel (Cholesterol)',
        'Kidney Function Tests',
        'Liver Function Tests',
        'Urinalysis',
        'Blood Type',
      ],
      isActive: true,
    },
  });

  const premiumPackage = await prisma.screeningPackage.upsert({
    where: { id: 'pkg-premium' },
    update: {},
    create: {
      id: 'pkg-premium',
      name: 'Premium Health Screening',
      tier: PackageTier.PREMIUM,
      description: 'Advanced screening with specialized tests including thyroid function and vitamin levels for optimal health management.',
      price: 349.99,
      duration: 90,
      testsIncluded: [
        'All Standard Package Tests',
        'Thyroid Function (TSH, T3, T4)',
        'Vitamin D Level',
        'Vitamin B12 Level',
        'HbA1c (Diabetes marker)',
        'Uric Acid',
        'ECG (Electrocardiogram)',
      ],
      isActive: true,
    },
  });

  const comprehensivePackage = await prisma.screeningPackage.upsert({
    where: { id: 'pkg-comprehensive' },
    update: {},
    create: {
      id: 'pkg-comprehensive',
      name: 'Comprehensive Health Screening',
      tier: PackageTier.COMPREHENSIVE,
      description: 'Complete health evaluation with advanced imaging and specialized testing for thorough health assessment.',
      price: 599.99,
      duration: 120,
      testsIncluded: [
        'All Premium Package Tests',
        'Chest X-Ray',
        'Abdominal Ultrasound',
        'Prostate-Specific Antigen (PSA) - for men',
        'CA-125 (Ovarian cancer marker) - for women',
        'Tumor Markers Panel',
        'Stress Test',
        'Vision & Hearing Test',
        'Bone Density Scan',
      ],
      isActive: true,
    },
  });
  console.log('✓ Screening packages created');

  // Create sample appointments
  console.log('Creating sample appointments...');
  
  const clientProfile1 = await prisma.clientProfile.findUnique({
    where: { userId: client1.id },
  });

  const staffProfile1 = await prisma.staffProfile.findUnique({
    where: { userId: staff1.id },
  });

  if (clientProfile1 && staffProfile1) {
    await prisma.appointment.create({
      data: {
        clientId: clientProfile1.id,
        packageId: standardPackage.id,
        staffId: staffProfile1.id,
        scheduledDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        scheduledTime: '10:00',
        status: 'SCHEDULED',
        notes: 'First time screening',
      },
    });
  }
  console.log('✓ Sample appointments created');

  // Create system settings
  console.log('Creating system settings...');
  
  await prisma.systemSettings.upsert({
    where: { key: 'facility_name' },
    update: {},
    create: {
      key: 'facility_name',
      value: 'SHS Health Screening Center',
      category: 'facility_info',
    },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'facility_email' },
    update: {},
    create: {
      key: 'facility_email',
      value: 'info@shshealth.com',
      category: 'facility_info',
    },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'facility_phone' },
    update: {},
    create: {
      key: 'facility_phone',
      value: '+1-555-0123',
      category: 'facility_info',
    },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'business_hours' },
    update: {},
    create: {
      key: 'business_hours',
      value: JSON.stringify({
        monday: { open: '08:00', close: '18:00' },
        tuesday: { open: '08:00', close: '18:00' },
        wednesday: { open: '08:00', close: '18:00' },
        thursday: { open: '08:00', close: '18:00' },
        friday: { open: '08:00', close: '18:00' },
        saturday: { open: '09:00', close: '14:00' },
        sunday: { closed: true },
      }),
      category: 'business_hours',
    },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'ai_enabled' },
    update: {},
    create: {
      key: 'ai_enabled',
      value: 'true',
      category: 'ai_config',
    },
  });

  await prisma.systemSettings.upsert({
    where: { key: 'ai_disclaimer' },
    update: {},
    create: {
      key: 'ai_disclaimer',
      value: 'AI-generated interpretations are suggestions only and must be reviewed and approved by qualified medical personnel before being shared with patients.',
      category: 'ai_config',
    },
  });
  console.log('✓ System settings created');

  console.log('');
  console.log('====================================');
  console.log('Database seeding completed successfully!');
  console.log('====================================');
  console.log('');
  console.log('Test Accounts:');
  console.log('');
  console.log('Admin:');
  console.log('  Email: admin@shshealth.com');
  console.log('  Password: Admin123!');
  console.log('');
  console.log('Staff:');
  console.log('  Email: dr.smith@shshealth.com');
  console.log('  Password: Staff123!');
  console.log('');
  console.log('Client:');
  console.log('  Email: john.doe@example.com');
  console.log('  Password: Client123!');
  console.log('');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
