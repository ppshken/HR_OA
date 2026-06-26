const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  const companies = await prisma.company.findMany();
  console.log("Companies:", companies.map(c => ({id: c.id, name: c.name})));
  
  const branches = await prisma.branch.findMany();
  console.log("Branches:", branches.map(b => ({id: b.id, name: b.name, companyId: b.companyId})));

  const depts = await prisma.department.findMany();
  console.log("Departments:", depts.map(d => ({id: d.id, name: d.name, companyId: d.companyId, branchId: d.branchId})));
}

test().catch(console.error).finally(() => prisma.$disconnect());
