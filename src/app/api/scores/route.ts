import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { GolfScore } from '@/types';

// ---------------------------------------------------------------------------
// GET /api/scores — Fetch the authenticated user's latest 5 scores
// ---------------------------------------------------------------------------
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    const { data: scores, error } = await supabase
      .from('golf_scores')
      .select('*')
      .eq('user_id', user.id)
      .order('played_at', { ascending: false })
      .limit(5);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ scores });
  } catch (err) {
    console.error('[GET /api/scores]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/scores — Add a new score (Stableford 1–45)
// Body: { score: number; played_at: string }
// After inserting, prune so the user keeps at most 5 scores.
// ---------------------------------------------------------------------------
export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    const body = await request.json();
    const { score, played_at } = body as {
      score: number;
      played_at: string;
    };

    // --- Check if scores are locked (draw already published this month) ---
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const { data: publishedDraw } = await supabase
      .from('draws')
      .select('id')
      .eq('month', currentMonth)
      .eq('year', currentYear)
      .eq('status', 'published')
      .maybeSingle();

    if (publishedDraw) {
      return NextResponse.json(
        { error: 'Scores are locked — this month\'s draw has already been published. You can update scores again next month.' },
        { status: 403 },
      );
    }

    // --- Validate ---
    if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 45) {
      return NextResponse.json(
        { error: 'Score must be an integer between 1 and 45' },
        { status: 400 },
      );
    }

    if (!played_at) {
      return NextResponse.json(
        { error: 'played_at is required' },
        { status: 400 },
      );
    }

    // Validate date
    const parsedDate = new Date(played_at);
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { error: 'Invalid date format' },
        { status: 400 },
      );
    }
    if (parsedDate > new Date()) {
      return NextResponse.json(
        { error: 'Score date cannot be in the future' },
        { status: 400 },
      );
    }

    // --- Insert ---
    const { data: newScore, error: insertError } = await supabase
      .from('golf_scores')
      .insert({
        user_id: user.id,
        score: Math.round(score),
        played_at,
      })
      .select()
      .single();

    if (insertError) {
      console.error('[POST /api/scores]', insertError);
      return NextResponse.json(
        { error: 'Failed to save score' },
        { status: 500 },
      );
    }

    // --- Prune: keep only the latest 5 scores ---
    const { data: allScores } = await supabase
      .from('golf_scores')
      .select('id')
      .eq('user_id', user.id)
      .order('played_at', { ascending: false });

    if (allScores && allScores.length > 5) {
      const idsToDelete = allScores.slice(5).map((s: { id: string }) => s.id);
      await supabase
        .from('golf_scores')
        .delete()
        .in('id', idsToDelete);
    }

    return NextResponse.json({ score: newScore as GolfScore }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/scores]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
