import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PRIZE_POOL_PERCENTAGE } from '@/lib/utils';
import type { Draw } from '@/types';

// ---------------------------------------------------------------------------
// GET /api/draws — Fetch published draws with pagination
// Query params: page (default 1), limit (default 10)
// ---------------------------------------------------------------------------
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') ?? '10')));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const supabase = await createServerSupabaseClient();

    const { data: draws, error, count } = await supabase
      .from('draws')
      .select('*', { count: 'exact' })
      .eq('status', 'published')
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .range(from, to);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      draws,
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    });
  } catch (err) {
    console.error('[GET /api/draws]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/draws — (Admin only) Create a new draw
// Body: { month: number; year: number; draw_type: 'random' | 'algorithmic' }
// ---------------------------------------------------------------------------
export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();

    // --- Auth + admin check ---
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden — admin only' }, { status: 403 });
    }

    // --- Parse body ---
    const body = await request.json();
    const { month, year, draw_type } = body as {
      month: number;
      year: number;
      draw_type: Draw['draw_type'];
    };

    if (!month || !year || !draw_type) {
      return NextResponse.json(
        { error: 'month, year, and draw_type are required' },
        { status: 400 },
      );
    }

    if (month < 1 || month > 12) {
      return NextResponse.json(
        { error: 'month must be between 1 and 12' },
        { status: 400 },
      );
    }

    if (!['random', 'algorithmic'].includes(draw_type)) {
      return NextResponse.json(
        { error: 'draw_type must be "random" or "algorithmic"' },
        { status: 400 },
      );
    }

    // --- Check for duplicate ---
    const { data: existing } = await supabase
      .from('draws')
      .select('id')
      .eq('month', month)
      .eq('year', year)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: 'A draw already exists for this month/year' },
        { status: 409 },
      );
    }

    // --- Calculate prize pool from active subscribers ---
    const { count: activeCount } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('subscription_status', 'active');

    const subscriberCount = activeCount ?? 0;
    // Average monthly contribution per subscriber (using monthly plan price)
    const avgMonthlyRevenue = 9.99;
    const prizePoolTotal = subscriberCount * avgMonthlyRevenue * PRIZE_POOL_PERCENTAGE;

    // --- Fetch any jackpot rollover from the most recent published draw ---
    const { data: lastDraw } = await supabase
      .from('draws')
      .select('jackpot_rollover')
      .eq('status', 'published')
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .limit(1)
      .maybeSingle();

    const rollover = lastDraw?.jackpot_rollover ?? 0;

    // --- Insert draw ---
    const { data: draw, error: insertError } = await supabase
      .from('draws')
      .insert({
        month,
        year,
        draw_type,
        status: 'pending',
        winning_numbers: [],
        prize_pool_total: prizePoolTotal,
        five_match_pool: 0,
        four_match_pool: 0,
        three_match_pool: 0,
        jackpot_rollover: rollover,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ draw }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/draws]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
