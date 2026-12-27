/**
 * Demo-ready seed script for Neon PostgreSQL (Prisma).
 * Run after setting DATABASE_URL / DIRECT_URL and running `npx prisma db push`:
 *   npm run db:seed
 */
import { WORKLOAD_TEMPLATES } from '../src/calculations/workloadTemplates';
import { createScenario } from '../src/services/scenarioService';
import { getPrisma } from '../src/database/prisma';

async function main() {
  const prisma = getPrisma();
  const count = await prisma.scenario.count();
  if (count > 0) {
    console.log(`Database already has ${count} scenario(s). Skipping duplicate seed.`);
    return;
  }

  for (const tpl of WORKLOAD_TEMPLATES.slice(0, 4)) {
    const { scenario } = await createScenario(tpl.workload);
    console.log(`Seeded: ${scenario.name} -> /scenario/${scenario.id}`);
  }
  console.log('CloudWise seed complete.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    const prisma = getPrisma();
    await prisma.$disconnect();
  });
