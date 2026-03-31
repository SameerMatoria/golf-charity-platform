export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: 'user' | 'admin';
  subscription_status: 'active' | 'inactive' | 'cancelled' | 'past_due';
  subscription_plan?: 'monthly' | 'yearly';
  subscription_end_date?: string;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  selected_charity_id?: string;
  charity_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface GolfScore {
  id: string;
  user_id: string;
  score: number; // 1-45 Stableford
  played_at: string;
  created_at: string;
}

export interface Charity {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  image_url: string;
  logo_url?: string;
  website_url?: string;
  category: string;
  featured: boolean;
  total_raised: number;
  supporter_count: number;
  upcoming_events?: CharityEvent[];
  created_at: string;
}

export interface CharityEvent {
  id: string;
  charity_id: string;
  title: string;
  description: string;
  event_date: string;
  location: string;
}

export interface Draw {
  id: string;
  month: number;
  year: number;
  draw_type: 'random' | 'algorithmic';
  status: 'pending' | 'simulated' | 'published';
  winning_numbers: number[];
  prize_pool_total: number;
  five_match_pool: number;
  four_match_pool: number;
  three_match_pool: number;
  jackpot_rollover: number;
  executed_at?: string;
  published_at?: string;
  created_at: string;
}

export interface DrawEntry {
  id: string;
  draw_id: string;
  user_id: string;
  scores: number[];
  match_count: number;
  prize_amount: number;
  created_at: string;
}

export interface Winner {
  id: string;
  draw_id: string;
  user_id: string;
  match_type: 3 | 4 | 5;
  prize_amount: number;
  verification_status: 'pending' | 'submitted' | 'approved' | 'rejected';
  proof_image_url?: string;
  payment_status: 'pending' | 'paid';
  user?: UserProfile;
  draw?: Draw;
  created_at: string;
}

export interface PrizePool {
  total: number;
  five_match: number;
  four_match: number;
  three_match: number;
  jackpot_rollover: number;
  active_subscribers: number;
}

export interface DashboardStats {
  total_users: number;
  active_subscribers: number;
  total_prize_pool: number;
  total_charity_contributions: number;
  draws_completed: number;
  pending_verifications: number;
}
