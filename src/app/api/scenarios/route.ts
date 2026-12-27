import { NextResponse } from 'next/server';
import { DatabaseNotConfiguredError } from '@/database/prisma';
import { workloadSchema } from '@/lib/validation';
import { createScenario, listScenarios } from '@/services/scenarioService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const scenarios = await listScenarios(50);
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: 'DB_NOT_CONFIGURED', scenarios: [] },
        { status: 503 }
      );
    }
    console.error('GET /api/scenarios failed:', err);
    return NextResponse.json(
      { error: 'Failed to load scenarios from Neon PostgreSQL.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = workloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed. Please review your workload fields.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const { scenario, estimate } = await createScenario(parsed.data);
    return NextResponse.json(
      {
        scenario,
        sharePath: `/scenario/${scenario.id}`,
        estimate,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: 'DB_NOT_CONFIGURED' },
        { status: 503 }
      );
    }
    console.error('POST /api/scenarios failed:', err);
    return NextResponse.json(
      { error: 'Failed to save scenario to Neon PostgreSQL.' },
      { status: 500 }
    );
  }
}
