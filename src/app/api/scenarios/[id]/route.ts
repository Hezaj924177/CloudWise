import { NextResponse } from 'next/server';
import { calculateEstimate } from '@/calculations/costCalculator';
import { DatabaseNotConfiguredError } from '@/database/prisma';
import { deleteScenarioById, getScenarioById } from '@/services/scenarioService';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ id: string }>;
}

function isValidId(id: string): boolean {
  return Boolean(id && id.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(id));
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { id } = await params;
  if (!isValidId(id)) {
    return NextResponse.json({ error: 'Invalid scenario ID.' }, { status: 400 });
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json({ error: 'Scenario not found.' }, { status: 404 });
    }
    const estimate = calculateEstimate(scenario.workload);
    return NextResponse.json({ scenario, estimate }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: 'DB_NOT_CONFIGURED' },
        { status: 503 }
      );
    }
    console.error('GET /api/scenarios/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to fetch scenario.' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id } = await params;
  if (!isValidId(id)) {
    return NextResponse.json({ error: 'Invalid scenario ID.' }, { status: 400 });
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Scenario not found.' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: 'DB_NOT_CONFIGURED' },
        { status: 503 }
      );
    }
    console.error('DELETE /api/scenarios/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to delete scenario.' }, { status: 500 });
  }
}
