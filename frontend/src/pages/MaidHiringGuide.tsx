import { Link } from "react-router-dom";
import PublicSiteFooter from "@/components/PublicSiteFooter";
import PublicSiteNavbar from "@/components/PublicSiteNavbar";

const helperTypes = [
  {
    name: "New or fresh helper",
    location: "Currently outside Singapore",
    points: [
      "Discuss previous household or care experience and ask what references are available.",
      "Plan time for arrival, orientation and learning your household's routines.",
      "Confirm current work-pass and placement requirements with the agency.",
    ],
  },
  {
    name: "Transfer helper",
    location: "Currently in Singapore and seeking a new employer",
    points: [
      "Ask about the reason for transfer, previous duties and current availability.",
      "Check whether the helper's experience matches the responsibilities in your home.",
      "Confirm transfer eligibility, timing and required steps before making plans.",
    ],
  },
  {
    name: "Ex-Singapore helper",
    location: "Previously worked in Singapore and is currently overseas",
    points: [
      "Discuss previous Singapore duties and how recently that experience took place.",
      "Ask about current skills, expectations and availability rather than assuming they are unchanged.",
      "Confirm the current placement and work-pass process for the individual case.",
    ],
  },
];

const comparisonFactors = [
  ["Current location", "Outside Singapore", "In Singapore", "Outside Singapore"],
  ["Experience to review", "Overseas work and references", "Recent duties and reason for transfer", "Previous Singapore work and references"],
  ["What to plan for", "Arrival and household orientation", "Transfer steps and current eligibility", "Return placement steps and updated availability"],
];

const faqs = [
  {
    question: "How do I choose between a new, transfer or ex-Singapore helper?",
    answer: "Start with the duties and care needs in your household. Compare each candidate's recorded experience, skills, communication preferences and current circumstances. The category alone does not determine suitability.",
  },
  {
    question: "Does a transfer helper always start sooner?",
    answer: "Not necessarily. Timing depends on the individual case, current eligibility, approvals and arrangements. Confirm the latest requirements and expected steps with the agency before making plans.",
  },
  {
    question: "Does a profile guarantee that a helper is available?",
    answer: "No. Profile details and availability can change. Ask the agency to confirm current availability and verify any important experience or reference before deciding.",
  },
  {
    question: "What should I ask before arranging an interview?",
    answer: "Explain the duties, schedule and care needs clearly. Ask about relevant experience, communication, expectations and any training needs, then confirm the interview time and format with the agency.",
  },
];

const MaidHiringGuide = () => (
  <div className="min-h-screen bg-white text-slate-900">
    <PublicSiteNavbar />
    <main>
      <header className="bg-[#F4F7F6]">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-[#0E4E5E]">
            AT The Agency · Singapore
          </p>
          <h1 className="max-w-4xl font-display text-4xl font-bold leading-tight text-[#0B2024] sm:text-5xl">
            A practical guide to choosing a domestic helper
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-700">
            Compare a household&apos;s needs with each candidate&apos;s recorded experience and current
            circumstances. This guide explains common placement categories and questions to ask;
            it is not a substitute for checking current Ministry of Manpower requirements.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/search-maids/"
              className="inline-flex items-center rounded-md bg-[#0E4E5E] px-5 py-3 font-semibold text-white hover:bg-[#0a3a47]"
            >
              Browse helper profiles
            </Link>
            <Link
              to="/enquiry2/"
              className="inline-flex items-center rounded-md border border-[#0E4E5E] px-5 py-3 font-semibold text-[#0E4E5E] hover:bg-white"
            >
              Ask the agency
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <h2 className="font-display text-3xl font-bold text-[#0B2024]">
          Compare placement categories
        </h2>
        <p className="mt-3 max-w-3xl leading-7 text-slate-700">
          These labels describe a candidate&apos;s current or previous location, not her personality,
          ability or suitability. Review the individual profile and confirm details with the agency.
        </p>
        <div className="mt-7 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="bg-[#F4F7F6] text-[#0B2024]">
              <tr>
                <th scope="col" className="p-4 font-semibold">Factor</th>
                <th scope="col" className="p-4 font-semibold">New or fresh</th>
                <th scope="col" className="p-4 font-semibold">Transfer</th>
                <th scope="col" className="p-4 font-semibold">Ex-Singapore</th>
              </tr>
            </thead>
            <tbody>
              {comparisonFactors.map(([factor, fresh, transfer, exSingapore]) => (
                <tr key={factor} className="border-t border-slate-200 align-top">
                  <th scope="row" className="p-4 font-semibold text-slate-800">{factor}</th>
                  <td className="p-4 leading-6 text-slate-700">{fresh}</td>
                  <td className="p-4 leading-6 text-slate-700">{transfer}</td>
                  <td className="p-4 leading-6 text-slate-700">{exSingapore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          The comparison is general. Eligibility, processing and timing depend on current rules and
          the candidate&apos;s circumstances; confirm them before committing.
        </p>
      </section>

      <section className="bg-[#F4F7F6]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-3">
          {helperTypes.map((type) => (
            <article key={type.name} className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="font-display text-xl font-bold text-[#0B2024]">{type.name}</h2>
              <p className="mt-2 text-sm font-medium text-[#0E4E5E]">{type.location}</p>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
                {type.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#0B2024]">
            Questions to ask when comparing profiles
          </h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-slate-700">
            <li>Which duties and care responsibilities has the candidate actually performed?</li>
            <li>What languages does the profile record, and how would you communicate day to day?</li>
            <li>What are the candidate&apos;s expectations, availability and preferred working arrangements?</li>
            <li>Which details or references should the agency confirm before an interview?</li>
          </ul>
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold text-[#0B2024]">
            A considered selection process
          </h2>
          <ol className="mt-5 list-decimal space-y-3 pl-5 leading-7 text-slate-700">
            <li>Write down the household duties, schedule and care needs.</li>
            <li>Shortlist profiles using recorded experience and skills relevant to those needs.</li>
            <li>Ask the agency to confirm current availability and any important profile details.</li>
            <li>Discuss expectations directly during an interview and leave time for questions.</li>
            <li>Before deciding, review the written terms and confirm current official requirements.</li>
          </ol>
        </div>
      </section>

      <section className="bg-[#0B2024] text-white">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          <h2 className="font-display text-3xl font-bold">Frequently asked questions</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {faqs.map((faq) => (
              <article key={faq.question} className="rounded-xl border border-white/15 p-5">
                <h3 className="text-lg font-semibold">{faq.question}</h3>
                <p className="mt-2 leading-7 text-white/80">{faq.answer}</p>
              </article>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-5 text-sm font-semibold">
            <Link to="/darjeeling-maids-singapore/" className="underline underline-offset-4">
              Explore North East Indian recruitment
            </Link>
            <Link to="/faq/" className="underline underline-offset-4">
              Read all hiring FAQs
            </Link>
            <Link to="/services/elderly-care/" className="underline underline-offset-4">
              Explore elderly-care experience
            </Link>
          </div>
        </div>
      </section>
    </main>
    <PublicSiteFooter />
  </div>
);

export default MaidHiringGuide;
