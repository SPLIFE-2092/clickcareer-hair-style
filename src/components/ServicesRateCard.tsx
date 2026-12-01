import React from 'react';
import {
  CONSULTATIONS,
  MAINTENANCE_TIERS,
  SERVICE_ADDONS,
  COMMON_USER_PROBLEMS
} from '../data/services';

export default function ServicesRateCard() {
  return (
    <section className="mt-16 sm:mt-24 pt-12 border-t border-stone-200">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs uppercase font-bold tracking-widest text-primary bg-stone-900 px-3 py-1 rounded-full">
          Transparent Studio Pricing
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal mt-3">
          Hair Patch Fixing & Maintenance Rate Chart
        </h2>
        <p className="text-sm text-stone-600 mt-2">
          Master technician craftsmanship for routine re-bonding, deep hygiene, tear repair, and volume reconstruction across our Kolkata branches.
        </p>
      </div>

      {/* 1. FREE CONSULTATIONS */}
      <div className="mb-14">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xl">✨</span>
          <h3 className="font-serif text-xl font-bold text-charcoal">
            Consultations & First-Time Fittings
          </h3>
          <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
            100% Free / Included
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {CONSULTATIONS.map((c) => (
            <div
              key={c.id}
              className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-stone-300 transition"
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-base text-charcoal">{c.name}</h4>
                  {c.badge && (
                    <span className="text-[10px] bg-stone-100 text-stone-700 font-semibold px-2 py-0.5 rounded-full border border-stone-200">
                      {c.badge}
                    </span>
                  )}
                </div>
                <div className="font-serif font-bold text-xl text-emerald-700 mb-2">
                  {c.priceDisplay}
                </div>
                <p className="text-xs text-stone-600 leading-relaxed mb-4">
                  {c.description}
                </p>
                <ul className="space-y-1.5 border-t border-stone-100 pt-3">
                  {c.includedFeatures.map((feat, idx) => (
                    <li key={idx} className="text-xs text-stone-600 flex items-start gap-2">
                      <span className="text-emerald-600 font-bold shrink-0">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-5 pt-3 border-t border-stone-100">
                <a
                  href={`#booking-form`}
                  className="block text-center w-full py-2 bg-stone-100 hover:bg-stone-200 text-charcoal font-semibold text-xs rounded-xl transition"
                >
                  Book Free Visit
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. HAIR PATCH FIXING & MAINTENANCE TIERS */}
      <div className="mb-14">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xl">🔧</span>
          <h3 className="font-serif text-xl font-bold text-charcoal">
            Hair Patch Maintenance & Service Tiers
          </h3>
          <span className="text-xs font-semibold bg-primary/20 text-charcoal px-2 py-0.5 rounded-full font-mono">
            6 Specialized Levels
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {MAINTENANCE_TIERS.map((tier) => (
            <div
              key={tier.id}
              className={`bg-white border rounded-2xl p-6 shadow-sm flex flex-col justify-between transition hover:shadow-md ${
                tier.badge === 'Most Popular'
                  ? 'border-primary ring-1 ring-primary/40 relative'
                  : 'border-stone-200/90'
              }`}
            >
              {tier.badge === 'Most Popular' && (
                <div className="absolute -top-3 right-5 bg-primary text-charcoal font-bold text-[10px] uppercase tracking-wider px-3 py-0.5 rounded-full shadow-sm">
                  Most Popular Choice
                </div>
              )}
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-base text-charcoal">{tier.name}</h4>
                  {tier.badge !== 'Most Popular' && tier.badge && (
                    <span className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full border border-stone-200">
                      {tier.badge}
                    </span>
                  )}
                </div>
                <div className="font-mono font-bold text-2xl text-charcoal mb-2">
                  {tier.priceDisplay}
                </div>
                <p className="text-xs text-stone-600 leading-relaxed mb-4">
                  {tier.description}
                </p>

                <div className="border-t border-stone-100 pt-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-stone-400 mb-2">
                    What's Included:
                  </div>
                  <ul className="space-y-1.5">
                    {tier.includedFeatures.map((feat, idx) => (
                      <li key={idx} className="text-xs text-stone-600 flex items-start gap-2">
                        <span className="text-emerald-600 font-bold shrink-0">✓</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-stone-100">
                <a
                  href={`/book-appointment?type=maintenance&tier=${tier.id}#booking-form`}
                  className={`block text-center w-full py-2.5 font-bold text-xs rounded-xl transition ${
                    tier.badge === 'Most Popular'
                      ? 'bg-primary hover:bg-primary-dark text-charcoal shadow-sm'
                      : 'bg-stone-100 hover:bg-stone-200 text-charcoal'
                  }`}
                >
                  Schedule This Service →
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. OPTIONAL A LA CARTE ADD-ONS */}
      <div className="mb-14">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xl">✂️</span>
          <h3 className="font-serif text-xl font-bold text-charcoal">
            A La Carte Add-Ons
          </h3>
          <span className="text-xs font-semibold bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
            Available with any service
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SERVICE_ADDONS.map((addon) => (
            <div
              key={addon.id}
              className="bg-white border border-stone-200/80 rounded-xl p-4 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="font-bold text-sm text-charcoal mb-1">{addon.name}</div>
                <div className="font-mono font-bold text-base text-primary mb-2">
                  {addon.priceDisplay}
                </div>
                <p className="text-xs text-stone-500 leading-relaxed">
                  {addon.description}
                </p>
              </div>
              <ul className="mt-3 pt-2 border-t border-stone-100 space-y-1">
                {addon.includedFeatures.map((feat, i) => (
                  <li key={i} className="text-[11px] text-stone-500 flex items-center gap-1.5">
                    <span className="text-emerald-600">✓</span> {feat}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* 4. COMMON USER PROBLEMS SOLVED */}
      <div className="bg-stone-900 text-stone-200 rounded-3xl p-6 sm:p-10 shadow-lg">
        <div className="max-w-xl mx-auto text-center mb-8">
          <span className="text-[11px] uppercase tracking-widest text-primary font-bold">
            Troubleshooting Guide
          </span>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white mt-1">
            Common Hair Patch Problems Solved
          </h3>
          <p className="text-xs text-stone-400 mt-2">
            Not sure which service tier you need? Match your daily hair system challenge below.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {COMMON_USER_PROBLEMS.map((prob, idx) => (
            <div
              key={idx}
              className="bg-stone-800/80 border border-stone-700/60 rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-rose-400 font-bold text-sm">Issue:</span>
                  <span className="font-semibold text-sm text-white">{prob.title}</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  {prob.solution}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-700/60 flex items-center justify-between">
                <span className="text-[11px] text-primary font-medium">Expert Studio Fix</span>
                <a
                  href="#booking-form"
                  className="text-xs text-white hover:text-primary transition underline font-medium"
                >
                  Book Fix Now →
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
