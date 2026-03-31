import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { Charity } from '@/types';

// ---------------------------------------------------------------------------
// GET /api/charities — Fetch charities with optional search & category filter
// Query params: q (search), category, page, limit
// ---------------------------------------------------------------------------
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.trim() ?? '';
    const category = searchParams.get('category')?.trim() ?? '';
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') ?? '20')));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const supabase = await createServerSupabaseClient();

    let builder = supabase
      .from('charities')
      .select('*', { count: 'exact' });

    // Text search — match against name or short description
    if (query) {
      // Sanitize query to prevent PostgREST filter injection
      const sanitized = query.replace(/[%_,.()"'\\]/g, '');
      if (sanitized) {
        builder = builder.or(
          `name.ilike.%${sanitized}%,short_description.ilike.%${sanitized}%`,
        );
      }
    }

    // Category filter
    if (category) {
      builder = builder.eq('category', category);
    }

    const { data: charities, error, count } = await builder
      .order('featured', { ascending: false })
      .order('supporter_count', { ascending: false })
      .range(from, to);

    if (error) {
      console.error('[GET /api/charities]', error);
      return NextResponse.json({ error: 'Failed to fetch charities' }, { status: 500 });
    }

    return NextResponse.json({
      charities: charities as Charity[],
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    });
  } catch (err) {
    console.error('[GET /api/charities]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/charities — (Admin only) Create a new charity
// Body: Charity fields (name, slug, description, etc.)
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
    const {
      name,
      slug,
      description,
      short_description,
      image_url,
      logo_url,
      website_url,
      category,
      featured,
    } = body as Partial<Charity>;

    if (!name || !slug || !description || !short_description || !category) {
      return NextResponse.json(
        { error: 'name, slug, description, short_description, and category are required' },
        { status: 400 },
      );
    }

    // --- Check slug uniqueness ---
    const { data: existing } = await supabase
      .from('charities')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: 'A charity with this slug already exists' },
        { status: 409 },
      );
    }

    // --- Insert ---
    const { data: charity, error: insertError } = await supabase
      .from('charities')
      .insert({
        name,
        slug,
        description,
        short_description,
        image_url: image_url ?? '',
        logo_url: logo_url ?? null,
        website_url: website_url ?? null,
        category,
        featured: featured ?? false,
        total_raised: 0,
        supporter_count: 0,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ charity }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/charities]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
