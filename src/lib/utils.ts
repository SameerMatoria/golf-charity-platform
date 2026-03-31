import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(amount: number, currency = 'GBP') {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

export function getMonthName(month: number) {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return months[month - 1];
}

// Calculate matching numbers between user scores and draw numbers
export function calculateMatches(userScores: number[], drawNumbers: number[]): number {
  const drawSet = new Set(drawNumbers);
  return userScores.filter((s) => drawSet.has(s)).length;
}

// Prize pool distribution percentages
export const PRIZE_DISTRIBUTION = {
  5: 0.40, // 40% for 5-match
  4: 0.35, // 35% for 4-match
  3: 0.25, // 25% for 3-match
} as const;

// Subscription pricing (in GBP pence for Stripe)
export const PLANS = {
  monthly: {
    name: 'Monthly',
    price: 9.99,
    priceId: process.env.NEXT_PUBLIC_STRIPE_MONTHLY_PRICE_ID,
    interval: 'month' as const,
  },
  yearly: {
    name: 'Yearly',
    price: 89.99,
    priceId: process.env.NEXT_PUBLIC_STRIPE_YEARLY_PRICE_ID,
    interval: 'year' as const,
    savings: '25%',
  },
};

// Portion of each subscription that goes to prize pool
export const PRIZE_POOL_PERCENTAGE = 0.50;
// Min charity percentage
export const MIN_CHARITY_PERCENTAGE = 10;
