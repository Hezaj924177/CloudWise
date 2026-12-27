import { NextResponse } from 'next/server';
import { calculateEstimate } from '@/calculations/costCalculator';
import { DatabaseNotConfiguredError } from '@/database/prisma';
import { getScenarioById } from '@/services/scenarioService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const idA = searchParams.get('a')?.trim() ?? '';
  const idB = searchParams.get('b')?.trim() ?? '';

  if (!idA || !idB) {
    return NextResponse.json(
      { error: 'Provide both query parameters: ?a=<scenarioId>&b=<scenarioId>' },
      { status: 400 }
    );
  }

  try {
    const [scenarioA, scenarioB] = await Promise.all([
      getScenarioById(idA),
      getScenarioById(idB),
    ]);

    if (!scenarioA || !scenarioB) {
      return NextResponse.json(
        { error: 'One or both scenarios could not be found.' },
        { status: 404 }
      );
    }

    const estimateA = calculateEstimate(scenarioA.workload);
    const estimateB = calculateEstimate(scenarioB.workload);

    return NextResponse.json(
      {
        a: { scenario: scenarioA, estimate: estimateA },
        b: { scenario: scenarioB, estimate: estimateB },
        delta: {
          cheapestMonthlyCostDiffInr: Number(
            (scenarioB.cheapestMonthlyCostInr - scenarioA.cheapestMonthlyCostInr).toFixed(2)
          ),
          usersDiff: scenarioB.workload.users - scenarioA.workload.users,
          elasticSavingsDiffInr: Number(
            (
              estimateB.elasticity.moneySavedMonthlyInr -
              estimateA.elasticity.moneySavedMonthlyInr
            ).toFixed(2)
          ),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: 'DB_NOT_CONFIGURED' },
        { status: 503 }
      );
    }
    console.error('GET /api/compare failed:', err);
    return NextResponse.json({ error: 'Failed to compare scenarios.' }, { status: 500 });
  }
}
