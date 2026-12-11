"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Brand } from "@/components/Brand";
import { Icon } from "@/components/Icon";
import { SiteHeader } from "@/components/SiteHeader";
import styles from "@/app/traveler-home/traveler-home.module.css";

const promptIdeas = [
  {
    label: "Ooty · 7 Days · ₹50k",
    prompt:
      "Plan a 7-day Ooty trip for 2 people under ₹50,000 with heritage stays and the Nilgiri toy train.",
  },
  {
    label: "Coorg · 4 Days · ₹25k",
    prompt:
      "Plan a 4-day Coorg escape under ₹25,000 with a coffee plantation stay and waterfall hikes.",
  },
  {
    label: "Jaipur · 5 Days · ₹35k",
    prompt:
      "Plan a 5-day Jaipur and Udaipur trip under ₹35,000 with heritage stays and local food.",
  },
  {
    label: "Hampi · 4 Days · ₹20k",
    prompt:
      "Plan a 4-day Hampi trip under ₹20,000 with local guides and a relaxed itinerary.",
  },
];

const recommendedTrips = [
  {
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85",
    details: "4 DAYS · UNDER ₹30,000",
    title: "Coorg Coffee & Mist Sanctuary",
    description: "Private plantation cottages + guided waterfall hikes",
  },
  {
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=85",
    details: "3 DAYS · UNDER ₹20,000",
    title: "Nilgiri Steam Rail Weekend",
    description: "A heritage escape for two, at an easy pace",
  },
  {
    image: "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=900&q=85",
    details: "5 DAYS · UNDER ₹35,000",
    title: "Jaipur & Udaipur Courtyards",
    description: "Restored havelis & sunset lake views",
  },
];

type TravelerHomeExperienceProps = {
  travelerName: string;
};

type TravelPlanResponse = {
  answer: string;
  flight_results?: string;
  hotel_results?: string;
  thread_id?: string;
};

function isTravelPlanResponse(value: unknown): value is TravelPlanResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "answer" in value &&
    typeof value.answer === "string" &&
    (!("flight_results" in value) || typeof value.flight_results === "string") &&
    (!("hotel_results" in value) || typeof value.hotel_results === "string") &&
    (!("thread_id" in value) || typeof value.thread_id === "string")
  );
}

function getTravelErrorMessage(value: unknown) {
  if (typeof value !== "object" || value === null) {
    return "Unable to generate your trip plan. Please try again.";
  }

  if ("message" in value && typeof value.message === "string") {
    return value.message;
  }

  if ("detail" in value && typeof value.detail === "string") {
    return value.detail;
  }

  if ("error" in value && typeof value.error === "string") {
    return value.error;
  }

  return "Unable to generate your trip plan. Please try again.";
}

export function TravelerHomeExperience({
  travelerName,
}: TravelerHomeExperienceProps) {
  const [tripPrompt, setTripPrompt] = useState("");
  const [plannerStatus, setPlannerStatus] = useState("");
  const [travelPlan, setTravelPlan] = useState<TravelPlanResponse | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState("");
  const fullName = travelerName?.trim() || "Traveler";
  const nameParts = fullName.split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] ?? "Traveler";
  const shortName =
    nameParts.length > 1
      ? `${firstName} ${nameParts[1]?.charAt(0) ?? ""}.`
      : firstName;

  async function handlePlanSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = tripPrompt.trim();
    if (!message) {
      setPlannerStatus("Add a destination or choose a trip idea to get started.");
      return;
    }

    const requestThreadId =
      threadId ?? `user_${crypto.randomUUID().replaceAll("-", "")}`;
    setThreadId(requestThreadId);
    setIsPlanning(true);
    setPlannerStatus("");
    setTravelPlan(null);

    try {
      const response = await fetch("/api/travel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          latitude: 18.99535164168404,
          longitude: 73.12681291731744,
          thread_id: requestThreadId,
        }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        throw new Error(getTravelErrorMessage(result));
      }

      if (!isTravelPlanResponse(result)) {
        throw new Error("The travel service returned an invalid trip plan.");
      }

      if (result.thread_id) setThreadId(result.thread_id);
      setTravelPlan(result);
    } catch (error) {
      setPlannerStatus(
        error instanceof Error
          ? error.message
          : "Unable to generate your trip plan. Please try again.",
      );
    } finally {
      setIsPlanning(false);
    }
  }

  function handleNewsletterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNewsletterStatus("Newsletter sign-up is not connected in this preview yet.");
  }

  return (
    <>
      <SiteHeader page="traveler-home" travelerName={shortName} />
      <main className={styles.page} id="top">
        <div className={styles.content}>
          <div className={styles.accountNotice}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span>
              Signed in as <strong>{fullName}</strong>
            </span>
            <span className={styles.noticeDivider} aria-hidden="true">
              ·
            </span>
            <span className={styles.creditStatus}>₹500 Credit Active</span>
          </div>

          <section className={styles.welcome} aria-labelledby="welcome-title">
            <div>
              <h1 id="welcome-title">
                Welcome to TripBuddy, {firstName}. Plan your first trip.
              </h1>
              <p>
                Describe your trip in plain language and TripBuddy will search
                flights, stays matched to your Travel DNA, and build your
                day-by-day itinerary.
              </p>
            </div>
            <div className={styles.welcomeActions}>
              <Link className={styles.secondaryAction} href="#travel-dna">
                <Icon name="sparkles" />
                Tune Travel DNA
              </Link>
              <Link className={styles.secondaryAction} href="#my-trips">
                <Icon name="ticket" />
                My Trips (3)
              </Link>
            </div>
          </section>

          <section
            className={styles.plannerCard}
            id="planner"
            aria-labelledby="planner-title"
          >
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.headingIcon} aria-hidden="true">
                  <Icon name="sparkles" />
                </span>
                <h2 id="planner-title">Start a New AI Trip Plan</h2>
              </div>
              <span className={styles.plannerCoverage}>
                Flights + Stays + Day-by-Day Itinerary
              </span>
            </div>

            <form
              className={styles.promptForm}
              onSubmit={handlePlanSubmit}
              aria-busy={isPlanning}
            >
              <label className={styles.visuallyHidden} htmlFor="trip-prompt">
                Describe your trip
              </label>
              <textarea
                id="trip-prompt"
                value={tripPrompt}
                onChange={(event) => {
                  setTripPrompt(event.target.value);
                  setPlannerStatus("");
                  setTravelPlan(null);
                }}
                placeholder="Plan me a trip to Ooty for 7 days for 2 people under ₹50,000 with heritage stays and the Nilgiri toy train."
                rows={2}
                maxLength={5000}
              />
              <button
                className={styles.generateButton}
                type="submit"
                disabled={isPlanning}
              >
                <Icon name="sparkles" />
                {isPlanning ? "Generating..." : "Generate Trip Plan"}
              </button>
            </form>

            {isPlanning && (
              <p className={styles.formStatus} role="status">
                Generating your trip plan. This may take a little while.
              </p>
            )}

            {plannerStatus && (
              <p className={styles.formStatus} role="status">
                {plannerStatus}
              </p>
            )}

            {travelPlan && (
              <section className={styles.tripPlan} aria-labelledby="trip-plan-title">
                <h3 id="trip-plan-title">Your Trip Plan</h3>
                <div className={styles.tripPlanAnswer}>{travelPlan.answer}</div>
                {travelPlan.flight_results && (
                  <details>
                    <summary>Flight details</summary>
                    <div className={styles.tripPlanAnswer}>
                      {travelPlan.flight_results}
                    </div>
                  </details>
                )}
                {travelPlan.hotel_results && (
                  <details>
                    <summary>Stay details</summary>
                    <div className={styles.tripPlanAnswer}>
                      {travelPlan.hotel_results}
                    </div>
                  </details>
                )}
              </section>
            )}

            <div className={styles.promptIdeas} aria-label="Try a trip idea">
              <span>Try a prompt:</span>
              {promptIdeas.map((idea) => (
                <button
                  key={idea.label}
                  type="button"
                  onClick={() => {
                    setTripPrompt(idea.prompt);
                    setPlannerStatus("");
                  }}
                >
                  {idea.label}
                </button>
              ))}
            </div>
          </section>

          <section className={styles.summaryCards} aria-label="Your travel overview">
            <article className={`${styles.summaryCard} ${styles.walletCard}`}>
              <div className={styles.summaryIcon}>
                <Icon name="ticket" />
              </div>
              <div className={styles.summaryContent}>
                <span className={styles.cardEyebrow}>TRIPBUDDY WALLET</span>
                <strong className={styles.walletAmount}>₹500 Credit</strong>
                <span className={styles.walletCode}>Code WELCOME500 applied</span>
              </div>
              <span className={styles.walletBadge}>₹</span>
            </article>

            <article
              className={styles.summaryCard}
              id="travel-dna"
              aria-labelledby="travel-dna-title"
            >
              <div className={styles.summaryIcon}>
                <Icon name="leaf" />
              </div>
              <div className={styles.summaryContent}>
                <span className={styles.cardEyebrow}>YOUR TRAVEL DNA</span>
                <strong id="travel-dna-title">Nature &amp; Heritage</strong>
                <span className={styles.preferenceList}>
                  Pure Vegetarian, Slow &amp; Scenic, 2 Adults
                </span>
              </div>
              <span className={styles.roundIcon} aria-hidden="true">
                <Icon name="compass" />
              </span>
            </article>

            <article className={styles.summaryCard} aria-labelledby="saved-title">
              <div className={styles.summaryIcon}>
                <Icon name="compass" />
              </div>
              <div className={styles.summaryContent}>
                <span className={styles.cardEyebrow}>SAVED &amp; ACTIVE</span>
                <strong id="saved-title">No trips planned yet</strong>
                <span className={styles.preferenceList}>Generate your first itinerary</span>
              </div>
              <Link className={styles.roundIcon} href="#my-trips" aria-label="View your trips">
                <Icon name="arrow-right" />
              </Link>
            </article>
          </section>

          <section className={styles.starterSection} id="my-trips">
            <div className={styles.sectionTitleRow}>
              <div>
                <h2>Popular Starter Trips</h2>
                <p>Quickly generate and customize these popular starts</p>
              </div>
              <Link className={styles.viewAllLink} href="#explore">
                Explore all
                <Icon name="arrow-right" />
              </Link>
            </div>

            <div className={styles.recommendations}>
              {recommendedTrips.map((trip) => (
                <Link className={styles.recommendationCard} href="#planner" key={trip.title}>
                  <span
                    className={styles.recommendationImage}
                    role="img"
                    aria-label={trip.title}
                    style={{ backgroundImage: `url("${trip.image}")` }}
                  >
                    <span className={styles.recommendationBadge}>{trip.details}</span>
                  </span>
                  <span className={styles.recommendationText}>
                    <strong>{trip.title}</strong>
                    <span>{trip.description}</span>
                    <span className={styles.useTemplate}>
                      Use this prompt
                      <Icon name="arrow-right" />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section className={styles.trustGrid} aria-label="TripBuddy service highlights">
            <article className={styles.trustCard}>
              <Icon name="shield" />
              <div>
                <h2>AI Best Price Match</h2>
                <p>Smart pricing for flights, stays and refunds.</p>
              </div>
            </article>
            <article className={styles.trustCard}>
              <Icon name="compass" />
              <div>
                <h2>Verified Stays</h2>
                <p>Handpicked luxury and boutique properties.</p>
              </div>
            </article>
            <article className={styles.trustCard}>
              <Icon name="support" />
              <div>
                <h2>24/7 Concierge</h2>
                <p>On-demand human &amp; AI travel assistance.</p>
              </div>
            </article>
          </section>
        </div>
      </main>

      <footer className={styles.footer} id="community">
        <div className={styles.footerInner}>
          <div className={styles.footerMain}>
            <section className={styles.footerBrand}>
              <Brand compact homeHref="/traveler-home" />
              <p>
                Balancing precision logistics with the romance of a journey.
                Curated stays, transparent pricing, and instant intelligence.
              </p>
              <form className={styles.newsletter} onSubmit={handleNewsletterSubmit}>
                <label htmlFor="newsletter-email">Subscribe to travel intel</label>
                <div>
                  <input
                    id="newsletter-email"
                    type="email"
                    placeholder="Enter your email"
                    required
                    onChange={() => setNewsletterStatus("")}
                  />
                  <button type="submit">Join</button>
                </div>
                {newsletterStatus && (
                  <span className={styles.formStatus} role="status">
                    {newsletterStatus}
                  </span>
                )}
              </form>
            </section>

            <section className={styles.footerGroup}>
              <h2>Curated Stays</h2>
              <Link href="#explore">Boutique Eco Villas</Link>
              <Link href="#explore">Historic Heritage Havens</Link>
              <Link href="#explore">Nomad Workspace Hubs</Link>
              <Link href="#explore">Mountain Sanctuaries</Link>
            </section>

            <section className={styles.footerGroup} id="explore">
              <h2>Exploration</h2>
              <Link href="#planner">Flight Route Finder</Link>
              <Link href="#planner">Scenic Rail Passes</Link>
              <Link href="#my-trips">Local Cultural Guides</Link>
              <Link href="#planner">Seasonal Packing Kits</Link>
            </section>

            <section className={styles.footerGroup}>
              <h2>Platform</h2>
              <Link href="#top">About TripBuddy</Link>
              <Link href="#top">Privacy Policy</Link>
              <Link href="#top">Terms of Service</Link>
              <Link href="#top">Trust &amp; Safety</Link>
            </section>
          </div>

          <div className={styles.footerBottom}>
            <span>© 2025 TripBuddy Technologies Inc. All rights reserved.</span>
            <div>
              <Link href="#top">Sitemap</Link>
              <Link href="#top">Security</Link>
              <Link href="#top">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
