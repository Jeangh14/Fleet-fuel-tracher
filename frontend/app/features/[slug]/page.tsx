
import Link from "next/link";
import { notFound } from "next/navigation";

export const instant = false;

const featureDetails = {
  "fuel-tracking": {
    number: "01",
    title: "Track Fuel Consumption",
    subtitle: "Understand how every vehicle uses fuel.",
    description:
      "Keep accurate records of fuel refills and odometer readings. Monitor vehicle fuel consumption over time and use reliable information to identify unusual fuel usage.",
    color: "from-blue-600 to-blue-900",
    icon: "⛽",
    functions: [
      {
        title: "Record Fuel Refills",
        description:
          "Record the vehicle, fuel quantity in litres, odometer reading, refill date, and assigned driver.",
      },
      {
        title: "Calculate Fuel Consumption",
        description:
          "Calculate fuel consumption in litres per 100 kilometres using fuel quantities and odometer readings.",
      },
      {
        title: "View Fuel History",
        description:
          "Review previous fuel records and follow the fuel usage history of each vehicle.",
      },
      {
        title: "Identify Unusual Consumption",
        description:
          "Highlight unusually high fuel consumption so fleet managers can investigate possible problems.",
      },
    ],
    benefits: [
      "Maintain accurate fuel records.",
      "Understand vehicle fuel usage.",
      "Identify unusual fuel consumption.",
      "Support better fleet decisions.",
    ],
  },

  expenses: {
    number: "02",
    title: "Monitor Expenses",
    subtitle: "Build better control over fleet fuel spending.",
    description:
      "Keep fuel information organized to support financial monitoring, spending reviews, and better budget planning across your fleet.",
    color: "from-emerald-500 to-emerald-800",
    icon: "📊",
    functions: [
      {
        title: "Organize Fuel Records",
        description:
          "Keep fuel quantities, dates, vehicles, and drivers organized for easier review.",
      },
      {
        title: "Review Fuel Activity",
        description:
          "Examine fuel records over different periods to understand how your fleet uses fuel.",
      },
      {
        title: "Compare Vehicle Activity",
        description:
          "Review fuel records across vehicles to identify differences in fuel usage.",
      },
      {
        title: "Support Budget Planning",
        description:
          "Use organized fuel information as a foundation for future fuel expense tracking and budget decisions.",
      },
    ],
    benefits: [
      "Keep fuel information organized.",
      "Make spending reviews easier.",
      "Compare fuel activity across vehicles.",
      "Support informed budget planning.",
    ],
  },

  efficiency: {
    number: "03",
    title: "Improve Efficiency",
    subtitle: "Discover opportunities to reduce fuel waste.",
    description:
      "Analyze fuel consumption and vehicle mileage to understand fleet performance, identify unusual usage, and make informed operational decisions.",
    color: "from-orange-500 to-orange-800",
    icon: "🚘",
    functions: [
      {
        title: "Analyze Vehicle Performance",
        description:
          "Review fuel consumption information to understand how individual vehicles perform.",
      },
      {
        title: "Compare Fuel Consumption",
        description:
          "Compare consumption between vehicles and identify vehicles that use more fuel.",
      },
      {
        title: "Monitor Mileage",
        description:
          "Use odometer readings to follow vehicle mileage and fuel usage over time.",
      },
      {
        title: "Identify Improvement Opportunities",
        description:
          "Use performance information to investigate unusual consumption and identify opportunities to reduce fuel waste.",
      },
    ],
    benefits: [
      "Understand fleet performance.",
      "Identify vehicles with high consumption.",
      "Monitor vehicle mileage.",
      "Make informed efficiency decisions.",
    ],
  },

  "fleet-management": {
    number: "04",
    title: "Keep Your Fleet on Track",
    subtitle: "Manage vehicles, drivers, and fleet information.",
    description:
      "Bring important fleet information together in one platform. Manage vehicles and drivers, maintain reliable records, and monitor fleet activities.",
    color: "from-violet-600 to-violet-900",
    icon: "🛡️",
    functions: [
      {
        title: "Manage Vehicles",
        description:
          "Maintain vehicle information, registration plates, and fleet records.",
      },
      {
        title: "Manage Drivers",
        description:
          "Maintain driver details, contact information, licence information, and driver status.",
      },
      {
        title: "Connect Drivers to Fuel Records",
        description:
          "Associate fuel records with drivers to improve accountability and record keeping.",
      },
      {
        title: "Monitor Fleet Activities",
        description:
          "Review vehicle and fuel information to support daily fleet operations.",
      },
    ],
    benefits: [
      "Keep vehicle information organized.",
      "Maintain driver records.",
      "Improve fleet accountability.",
      "Support daily fleet management.",
    ],
  },
};

type FeatureSlug = keyof typeof featureDetails;

export default async function FeaturePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (!Object.prototype.hasOwnProperty.call(featureDetails, slug)) {
    notFound();
  }

  const feature = featureDetails[slug as FeatureSlug];

  return (
    <main className="min-h-screen bg-[#f3f6ff] text-[#101b3b]">
      {/* HEADER */}
      <header className="border-b border-blue-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-xl font-extrabold">
            Fleet Fuel <span className="text-blue-600">Tracker</span>
          </Link>

          <Link
            href="/"
            className="rounded-lg border border-blue-600 px-4 py-2 text-sm font-bold text-blue-600 transition hover:bg-blue-50"
          >
            ← Back to Home
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section
        className={`bg-gradient-to-br ${feature.color} px-6 py-20 text-center text-white sm:py-28`}
      >
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-white/75">
            Fleet Fuel Tracker · Feature {feature.number}
          </p>

          <div className="mt-7 text-6xl" aria-hidden="true">
            {feature.icon}
          </div>

          <h1 className="mt-7 text-4xl font-black sm:text-5xl lg:text-6xl">
            {feature.title}
          </h1>

          <p className="mt-6 text-xl font-semibold text-white/90">
            {feature.subtitle}
          </p>

          <p className="mx-auto mt-5 max-w-3xl leading-8 text-white/80">
            {feature.description}
          </p>

          <Link
            href="/login"
            className="mt-9 inline-block rounded-xl bg-white px-7 py-4 font-bold text-blue-700 shadow-lg transition hover:bg-blue-50"
          >
            Sign In to Your Account
          </Link>
        </div>
      </section>

      {/* FUNCTIONS */}
      <section className="px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="font-bold uppercase tracking-widest text-blue-600">
              What You Can Do
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Features and Functions
            </h2>

            <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">
              Explore the main functions designed to help you manage your
              fleet more effectively.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {feature.functions.map((item, index) => (
              <article
                key={item.title}
                className="rounded-2xl border border-blue-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 font-extrabold text-blue-700">
                  {index + 1}
                </div>

                <h3 className="mt-5 text-xl font-bold">
                  {item.title}
                </h3>

                <p className="mt-3 leading-7 text-slate-600">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="border-y border-blue-100 bg-white px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <p className="font-bold uppercase tracking-widest text-blue-600">
              Why It Matters
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Key Benefits
            </h2>
          </div>

          <div className="mx-auto mt-10 grid max-w-3xl gap-5 sm:grid-cols-2">
            {feature.benefits.map((benefit) => (
              <div
                key={benefit}
                className="flex items-start gap-3 rounded-xl bg-[#f3f6ff] p-5"
              >
                <span className="font-black text-emerald-600">✓</span>
                <p className="font-semibold text-slate-700">
                  {benefit}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="bg-[#071a3d] px-6 py-16 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-extrabold">
            Take Control of Your Fleet
          </h2>

          <p className="mt-5 leading-7 text-blue-100">
            Sign in to explore the Fleet Fuel Consumption Tracker and
            access the features available to your account.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              href="/login"
              className="rounded-xl bg-blue-600 px-7 py-4 font-bold text-white transition hover:bg-blue-700"
            >
              Sign In
            </Link>

            <Link
              href="/"
              className="rounded-xl border border-white/40 px-7 py-4 font-bold text-white transition hover:bg-white/10"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#06142f] px-6 py-6 text-center text-sm text-blue-100">
        © 2026 Fleet Fuel Consumption Tracker. All rights reserved.
      </footer>
    </main>
  );
}
