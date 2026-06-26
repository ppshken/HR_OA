const { PrismaClient, Role, UserStatus, EmployeeStatus, LeaveTypeCategory } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding (JavaScript)...');

  // 1. Create Default Company
  const company = await prisma.company.upsert({
    where: { code: 'ENT001' },
    update: {},
    create: {
      name: 'Enterprise Corp',
      code: 'ENT001',
      domain: 'company.com',
      status: 'ACTIVE',
      subscriptionType: 'ENTERPRISE',
    },
  });
  console.log(`🏢 Company created: ${company.name}`);

  // 2. Create Default Branch
  const branch = await prisma.branch.create({
    data: {
      companyId: company.id,
      name: 'Main Office Branch',
      address: '123 Sukhumvit Road, Bangkok, Thailand',
      phone: '+66 2 123 4567',
    },
  });
  console.log(`📍 Branch created: ${branch.name}`);

  // 3. Create Default Department
  const department = await prisma.department.create({
    data: {
      companyId: company.id,
      branchId: branch.id,
      name: 'Engineering',
    },
  });
  console.log(`📂 Department created: ${department.name}`);

  // 4. Create Default Position
  const position = await prisma.position.create({
    data: {
      companyId: company.id,
      departmentId: department.id,
      name: 'Software Architect',
      grade: 'G-10',
      salaryRangeMin: 80000,
      salaryRangeMax: 150000,
    },
  });
  console.log(`💼 Position created: ${position.name}`);

  // 5. Create Default Leave Types
  const leaveTypesData = [
    { category: LeaveTypeCategory.ANNUAL, name: 'Annual Leave', maxDays: 12 },
    { category: LeaveTypeCategory.SICK, name: 'Sick Leave', maxDays: 30 },
    { category: LeaveTypeCategory.PERSONAL, name: 'Personal Leave', maxDays: 6 },
  ];

  const leaveTypes = [];
  for (const item of leaveTypesData) {
    const lt = await prisma.leaveType.create({
      data: {
        companyId: company.id,
        category: item.category,
        name: item.name,
        maxDays: item.maxDays,
        isPaid: true,
      },
    });
    leaveTypes.push(lt);
  }
  console.log('📅 Leave Types initialized');

  // Password hashes
  const superAdminPassword = await bcrypt.hash('Welcome@SUPERADMIN', 10);
  const hrAdminPassword = await bcrypt.hash('Welcome@HRADMIN', 10);
  const managerPassword = await bcrypt.hash('Welcome@MANAGER', 10);
  const employeePassword = await bcrypt.hash('Welcome@EMP001', 10);

  // 6. Create Users & Employees
  const usersToSeed = [
    {
      email: 'superadmin@company.com',
      passwordHash: superAdminPassword,
      role: Role.SUPER_ADMIN,
      code: 'EMP-000',
      first: 'Super',
      last: 'Administrator',
      salary: 120000,
    },
    {
      email: 'hradmin@company.com',
      passwordHash: hrAdminPassword,
      role: Role.HR_ADMIN,
      code: 'EMP-001',
      first: 'Jane',
      last: 'HRAdmin',
      salary: 60000,
    },
    {
      email: 'manager@company.com',
      passwordHash: managerPassword,
      role: Role.MANAGER,
      code: 'EMP-002',
      first: 'John',
      last: 'Manager',
      salary: 80000,
    },
    {
      email: 'employee@company.com',
      passwordHash: employeePassword,
      role: Role.EMPLOYEE,
      code: 'EMP-003',
      first: 'Robert',
      last: 'Employee',
      salary: 40000,
    },
  ];

  const currentYear = new Date().getFullYear();

  for (const userSeed of usersToSeed) {
    const user = await prisma.user.create({
      data: {
        email: userSeed.email,
        passwordHash: userSeed.passwordHash,
        role: userSeed.role,
        status: UserStatus.ACTIVE,
        companyId: userSeed.role === Role.SUPER_ADMIN ? null : company.id,
        isEmailVerified: true,
      },
    });

    const employee = await prisma.employee.create({
      data: {
        userId: user.id,
        employeeCode: userSeed.code,
        firstName: userSeed.first,
        lastName: userSeed.last,
        gender: 'MALE',
        birthday: new Date('1990-01-01'),
        nationalId: `NAT-${userSeed.code}`,
        email: userSeed.email,
        phone: '+66 81 234 5678',
        address: 'Bangkok, Thailand',
        departmentId: department.id,
        positionId: position.id,
        hireDate: new Date('2024-01-01'),
        status: EmployeeStatus.ACTIVE,
        baseSalary: userSeed.salary,
      },
    });

    // Seed balances
    for (const lt of leaveTypes) {
      await prisma.leaveBalance.create({
        data: {
          employeeId: employee.id,
          leaveTypeId: lt.id,
          balance: lt.maxDays,
          usedDays: 0,
          pendingDays: 0,
          year: currentYear,
        },
      });
    }
  }

  console.log('👤 Users and Employees seeded with default Leave Balances');
  console.log('🎉 Seeding successfully completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
