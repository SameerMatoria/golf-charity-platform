import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

// ---------------------------------------------------------------------------
// POST /api/winners/verify — Submit winner verification proof
// Body: { winner_id: string; proof_image_url: string }
// Only the winning user can submit proof for their own record.
// ---------------------------------------------------------------------------
export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();

    // --- Auth ---
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // --- Parse body ---
    const body = await request.json();
    const { winner_id, proof_image_url } = body as {
      winner_id: string;
      proof_image_url: string;
    };

    if (!winner_id || !proof_image_url) {
      return NextResponse.json(
        { error: 'winner_id and proof_image_url are required' },
        { status: 400 },
      );
    }

    // Validate proof_image_url is a safe URL
    try {
      const url = new URL(proof_image_url);
      if (!['http:', 'https:'].includes(url.protocol)) {
        return NextResponse.json(
          { error: 'proof_image_url must be a valid HTTP/HTTPS URL' },
          { status: 400 },
        );
      }
    } catch {
      return NextResponse.json(
        { error: 'proof_image_url must be a valid URL' },
        { status: 400 },
      );
    }

    // --- Fetch winner record and verify ownership ---
    const { data: winner, error: fetchError } = await supabase
      .from('winners')
      .select('id, user_id, verification_status')
      .eq('id', winner_id)
      .single();

    if (fetchError || !winner) {
      return NextResponse.json(
        { error: 'Winner record not found' },
        { status: 404 },
      );
    }

    if (winner.user_id !== user.id) {
      return NextResponse.json(
        { error: 'You can only submit proof for your own winnings' },
        { status: 403 },
      );
    }

    if (winner.verification_status !== 'pending') {
      return NextResponse.json(
        { error: `Verification has already been ${winner.verification_status}` },
        { status: 400 },
      );
    }

    // --- Update verification ---
    const { data: updated, error: updateError } = await supabase
      .from('winners')
      .update({
        verification_status: 'submitted',
        proof_image_url,
      })
      .eq('id', winner_id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ winner: updated });
  } catch (err) {
    console.error('[POST /api/winners/verify]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
