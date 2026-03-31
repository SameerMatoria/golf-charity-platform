import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  generateWinningNumbers,
  getMatchCount,
  calculatePrizePools,
} from '@/lib/draw-engine';
import { PRIZE_DISTRIBUTION } from '@/lib/utils';
import type { Draw } from '@/types';

// ---------------------------------------------------------------------------
// POST /api/draws/execute — (Admin only) Execute / simulate a draw
// Body: { draw_id: string; publish?: boolean }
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
    const { draw_id, publish = false } = body as {
      draw_id: string;
      publish?: boolean;
    };

    if (!draw_id) {
      return NextResponse.json(
        { error: 'draw_id is required' },
        { status: 400 },
      );
    }

    // --- Fetch draw ---
    const { data: draw, error: drawError } = await supabase
      .from('draws')
      .select('*')
      .eq('id', draw_id)
      .single();

    if (drawError || !draw) {
      return NextResponse.json(
        { error: 'Draw not found' },
        { status: 404 },
      );
    }

    const typedDraw = draw as Draw;

    if (typedDraw.status === 'published') {
      return NextResponse.json(
        { error: 'This draw has already been published and cannot be re-executed' },
        { status: 400 },
      );
    }

    // Clean up previous simulation data if re-simulating
    if (typedDraw.status === 'simulated') {
      await supabase.from('winners').delete().eq('draw_id', draw_id);
      await supabase.from('draw_entries').delete().eq('draw_id', draw_id);
    }

    // --- Generate winning numbers ---
    let allUserScores: number[] | undefined;

    if (typedDraw.draw_type === 'algorithmic') {
      const { data: scoreRows } = await supabase
        .from('golf_scores')
        .select('score');

      allUserScores = scoreRows?.map((r: { score: number }) => r.score) ?? [];
    }

    const winningNumbers = generateWinningNumbers({
      type: typedDraw.draw_type,
      allUserScores,
    });

    // --- Calculate prize pools ---
    const pools = calculatePrizePools(
      typedDraw.prize_pool_total,
      typedDraw.jackpot_rollover,
    );

    // --- Fetch all active subscribers who have exactly 5 scores ---
    const { data: subscribers } = await supabase
      .from('profiles')
      .select('id')
      .eq('subscription_status', 'active');

    const entries: {
      draw_id: string;
      user_id: string;
      scores: number[];
      match_count: number;
      prize_amount: number;
    }[] = [];

    const winners: {
      draw_id: string;
      user_id: string;
      match_type: 3 | 4 | 5;
      prize_amount: number;
      verification_status: string;
      payment_status: string;
    }[] = [];

    // Track winner counts per tier for prize splitting
    const tierCounts: Record<3 | 4 | 5, string[]> = { 3: [], 4: [], 5: [] };

    if (subscribers) {
      for (const sub of subscribers) {
        const { data: userScores } = await supabase
          .from('golf_scores')
          .select('score')
          .eq('user_id', sub.id)
          .order('played_at', { ascending: false })
          .limit(5);

        if (!userScores || userScores.length < 5) continue;

        const scores = userScores.map((s: { score: number }) => s.score);
        const matchCount = getMatchCount(scores, winningNumbers);

        entries.push({
          draw_id: typedDraw.id,
          user_id: sub.id,
          scores,
          match_count: matchCount,
          prize_amount: 0, // will be calculated after counting all winners
        });

        if (matchCount >= 3) {
          tierCounts[matchCount as 3 | 4 | 5].push(sub.id);
        }
      }
    }

    // --- Calculate prize amounts per tier ---
    const tierPools: Record<3 | 4 | 5, number> = {
      5: pools.fiveMatch,
      4: pools.fourMatch,
      3: pools.threeMatch,
    };

    for (const entry of entries) {
      if (entry.match_count >= 3) {
        const tier = entry.match_count as 3 | 4 | 5;
        const winnersInTier = tierCounts[tier].length;
        const prizePerWinner =
          winnersInTier > 0 ? tierPools[tier] / winnersInTier : 0;

        entry.prize_amount = Math.round(prizePerWinner * 100) / 100;

        winners.push({
          draw_id: typedDraw.id,
          user_id: entry.user_id,
          match_type: tier,
          prize_amount: entry.prize_amount,
          verification_status: 'pending',
          payment_status: 'pending',
        });
      }
    }

    // --- Batch insert draw_entries ---
    if (entries.length > 0) {
      const { error: entriesError } = await supabase
        .from('draw_entries')
        .insert(entries);

      if (entriesError) {
        console.error('Error inserting draw entries:', entriesError);
      }
    }

    // --- Batch insert winners ---
    if (winners.length > 0) {
      const { error: winnersError } = await supabase
        .from('winners')
        .insert(winners);

      if (winnersError) {
        console.error('Error inserting winners:', winnersError);
      }
    }

    // --- Handle jackpot rollover ---
    // If no 5-match winner, carry the five-match pool forward
    const newJackpotRollover =
      tierCounts[5].length === 0 ? pools.fiveMatch : 0;

    // --- Update draw record ---
    const now = new Date().toISOString();
    const newStatus: Draw['status'] = publish ? 'published' : 'simulated';

    const { data: updatedDraw, error: updateError } = await supabase
      .from('draws')
      .update({
        winning_numbers: winningNumbers,
        five_match_pool: pools.fiveMatch,
        four_match_pool: pools.fourMatch,
        three_match_pool: pools.threeMatch,
        jackpot_rollover: newJackpotRollover,
        status: newStatus,
        executed_at: now,
        ...(publish ? { published_at: now } : {}),
      })
      .eq('id', typedDraw.id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({
      draw: updatedDraw,
      summary: {
        winning_numbers: winningNumbers,
        total_entries: entries.length,
        winners_by_tier: {
          five_match: tierCounts[5].length,
          four_match: tierCounts[4].length,
          three_match: tierCounts[3].length,
        },
        jackpot_rollover: newJackpotRollover,
        status: newStatus,
      },
    });
  } catch (err) {
    console.error('[POST /api/draws/execute]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
