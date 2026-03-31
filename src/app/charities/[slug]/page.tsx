"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Heart,
  Users,
  TrendingUp,
  Globe,
  Calendar,
  MapPin,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Spinner } from "@/components/ui/loading";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Charity, CharityEvent, UserProfile } from "@/types";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.45, ease: "easeOut" as const },
  }),
} as const;

export default function CharityProfilePage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [charity, setCharity] = useState<Charity | null>(null);
  const [events, setEvents] = useState<CharityEvent[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    async function load() {
      setLoading(true);

      // Fetch charity by slug
      const { data: charityData, error } = await supabase
        .from("charities")
        .select("*")
        .eq("slug", slug)
        .single();

      if (error || !charityData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setCharity(charityData as Charity);

      // Fetch upcoming events
      const { data: eventData } = await supabase
        .from("charity_events")
        .select("*")
        .eq("charity_id", charityData.id)
        .gte("event_date", new Date().toISOString())
        .order("event_date", { ascending: true })
        .limit(5);

      if (eventData) {
        setEvents(eventData as CharityEvent[]);
      }

      // Check if user is logged in
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (authUser) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .single();

        if (profileData) {
          setUser(profileData as UserProfile);
        }
      }

      setLoading(false);
    }

    load();
  }, [slug]);

  // -- Loading state --
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-gray-50">
        <Navbar />
        <div className="flex flex-1 items-center justify-center pt-[72px]">
          <Spinner size="lg" />
        </div>
        <Footer />
      </div>
    );
  }

  // -- Not found --
  if (notFound || !charity) {
    return (
      <div className="flex min-h-screen flex-col bg-gray-50">
        <Navbar />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 pt-[72px] text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-100">
            <Heart className="h-9 w-9 text-gray-300" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            Charity Not Found
          </h1>
          <p className="max-w-md text-gray-500">
            The charity you are looking for does not exist or may have been
            removed.
          </p>
          <Link href="/charities">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Back to Charities
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar user={user} />

      {/* ---------------------------------------------------------------- */}
      {/* Hero Section */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 pt-[72px]">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -top-32 right-10 h-[400px] w-[400px] rounded-full bg-emerald-600/20 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-20 left-0 h-[250px] w-[350px] rounded-full bg-amber-400/10 blur-[80px]" />

        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-16 lg:px-8 lg:pb-28 lg:pt-24">
          {/* Back link */}
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Link
              href="/charities"
              className="group mb-8 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-emerald-200 backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              All Charities
            </Link>
          </motion.div>

          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:gap-12">
            {/* Charity image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="shrink-0"
            >
              <div className="h-32 w-32 overflow-hidden rounded-2xl border-4 border-white/20 bg-white/10 shadow-2xl shadow-black/20 lg:h-40 lg:w-40">
                {charity.logo_url || charity.image_url ? (
                  <img
                    src={charity.logo_url ?? charity.image_url}
                    alt={charity.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-100 to-emerald-200">
                    <Heart className="h-16 w-16 text-emerald-400" />
                  </div>
                )}
              </div>
            </motion.div>

            {/* Charity info */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex-1"
            >
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <Badge
                  variant="success"
                  className="border-0 bg-emerald-400/20 text-emerald-200"
                >
                  {charity.category}
                </Badge>
                {charity.featured && (
                  <Badge
                    variant="warning"
                    className="border-0 bg-amber-400/20 text-amber-200"
                  >
                    <Sparkles className="h-3 w-3" />
                    Featured Partner
                  </Badge>
                )}
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {charity.name}
              </h1>

              <p className="mt-3 max-w-2xl text-lg leading-relaxed text-emerald-100/70">
                {charity.short_description}
              </p>

              {charity.website_url && (
                <a
                  href={charity.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300 transition-colors hover:text-white"
                >
                  <Globe className="h-4 w-4" />
                  {charity.website_url.replace(/^https?:\/\/(www\.)?/, "")}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </motion.div>
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg
            viewBox="0 0 1440 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full"
            preserveAspectRatio="none"
          >
            <path
              d="M0 24C240 56 480 56 720 40C960 24 1200 0 1440 24V56H0V24Z"
              className="fill-gray-50"
            />
          </svg>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Stats Bar */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto -mt-4 w-full max-w-7xl px-6 lg:px-8">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={0}
          className="grid grid-cols-2 gap-4 sm:grid-cols-3"
        >
          <Card className="flex flex-col items-center p-6 text-center">
            <TrendingUp className="mb-2 h-6 w-6 text-emerald-600" />
            <p className="text-2xl font-extrabold text-gray-900">
              {formatCurrency(charity.total_raised)}
            </p>
            <p className="mt-0.5 text-sm text-gray-500">Total Raised</p>
          </Card>

          <Card className="flex flex-col items-center p-6 text-center">
            <Users className="mb-2 h-6 w-6 text-emerald-600" />
            <p className="text-2xl font-extrabold text-gray-900">
              {charity.supporter_count.toLocaleString()}
            </p>
            <p className="mt-0.5 text-sm text-gray-500">Supporters</p>
          </Card>

          <Card className="col-span-2 flex flex-col items-center p-6 text-center sm:col-span-1">
            <Calendar className="mb-2 h-6 w-6 text-emerald-600" />
            <p className="text-2xl font-extrabold text-gray-900">
              {events.length}
            </p>
            <p className="mt-0.5 text-sm text-gray-500">Upcoming Events</p>
          </Card>
        </motion.div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Main Content */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto w-full max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-3">
          {/* Left: Description */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="lg:col-span-2"
          >
            <Card>
              <CardBody className="space-y-4">
                <h2 className="text-xl font-bold text-gray-900">
                  About {charity.name}
                </h2>
                <div className="prose prose-gray max-w-none text-[15px] leading-relaxed text-gray-600">
                  {charity.description.split("\n").map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              </CardBody>
            </Card>

            {/* Upcoming Events */}
            {events.length > 0 && (
              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                custom={2}
                className="mt-8"
              >
                <h2 className="mb-4 text-xl font-bold text-gray-900">
                  Upcoming Events
                </h2>
                <div className="space-y-4">
                  {events.map((event, i) => (
                    <motion.div
                      key={event.id}
                      variants={fadeUp}
                      initial="hidden"
                      animate="visible"
                      custom={2 + i * 0.5}
                    >
                      <Card hoverable>
                        <CardBody>
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-gray-900">
                                {event.title}
                              </h3>
                              <p className="mt-1 text-sm leading-relaxed text-gray-500">
                                {event.description}
                              </p>
                              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                                <span className="inline-flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                                  {formatDate(event.event_date)}
                                </span>
                                {event.location && (
                                  <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                                    {event.location}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="shrink-0">
                              <Badge variant="info">Upcoming</Badge>
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Right: CTA Sidebar */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1.5}
          >
            <div className="sticky top-[96px] space-y-6">
              {/* Support CTA */}
              <Card className="overflow-hidden">
                <div className="bg-gradient-to-br from-emerald-700 to-emerald-600 p-6">
                  <Heart className="mb-3 h-8 w-8 text-emerald-200" />
                  <h3 className="text-lg font-bold text-white">
                    Support This Charity
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-emerald-100/80">
                    Subscribe to GolfGives and direct a portion of your
                    subscription to {charity.name}. Play golf, win prizes, and
                    make an impact.
                  </p>
                </div>
                <CardBody>
                  {user ? (
                    <Link href="/dashboard/settings">
                      <Button size="lg" className="w-full">
                        <Heart className="h-4 w-4" />
                        Choose This Charity
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/auth/signup">
                      <Button size="lg" className="w-full">
                        <Heart className="h-4 w-4" />
                        Sign Up to Support
                      </Button>
                    </Link>
                  )}
                  <p className="mt-3 text-center text-xs text-gray-400">
                    {user
                      ? "Update your preferred charity in settings."
                      : "Create a free account and subscribe to get started."}
                  </p>
                </CardBody>
              </Card>

              {/* Quick stats card */}
              <Card>
                <CardBody className="space-y-4">
                  <h4 className="text-sm font-semibold text-gray-900">
                    Quick Facts
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Category</span>
                      <Badge variant="neutral">{charity.category}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Total Raised</span>
                      <span className="font-semibold text-gray-900">
                        {formatCurrency(charity.total_raised)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Supporters</span>
                      <span className="font-semibold text-gray-900">
                        {charity.supporter_count.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Partner Since</span>
                      <span className="font-semibold text-gray-900">
                        {formatDate(charity.created_at)}
                      </span>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Website link */}
              {charity.website_url && (
                <a
                  href={charity.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 py-3",
                    "text-sm font-medium text-gray-600 transition-all",
                    "hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-700"
                  )}
                >
                  <Globe className="h-4 w-4" />
                  Visit Official Website
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
