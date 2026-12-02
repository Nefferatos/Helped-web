import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import PublicSiteFooter from "@/components/PublicSiteFooter";
import PublicSiteNavbar from "@/components/PublicSiteNavbar";

const regions = ["Darjeeling", "Sikkim", "Manipur", "Mizoram", "Arunachal Pradesh", "Assam"];

const DarjeelingMaidsPage = () => (
  <div className="min-h-screen bg-white text-slate-900">
    <PublicSiteNavbar />
    <main>
      <section className="bg-[#F4F7F6]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-[#0E4E5E]">
              Indian domestic helpers in Singapore
            </p>
            <h1 className="font-display text-4xl font-bold leading-tight text-[#0B2024] sm:text-5xl">
              Darjeeling &amp; North East Indian Helpers
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-700">
              AT The Agency helps Singapore families explore domestic-helper profiles from
              Darjeeling and other North East Indian regions. Tell us about your household and
              care needs, then ask our team about suitable profiles and current availability.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/search-maids/"
                className="inline-flex items-center gap-2 rounded-md bg-[#0E4E5E] px-5 py-3 font-semibold text-white hover:bg-[#0a3a47]"
              >
                Browse helper profiles <ArrowRight size={17} />
              </Link>
              <Link
                to="/enquiry2/"
                className="inline-flex items-center gap-2 rounded-md border border-[#0E4E5E] px-5 py-3 font-semibold text-[#0E4E5E] hover:bg-white"
              >
                Ask about candidates <MessageCircle size={17} />
              </Link>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-md">
            <img
              src="/darjeeling-domestic-helper-singapore.png"
              alt="Illustrative domestic helper portrait on AT The Agency's Darjeeling and North East Indian recruitment page"
              width={500}
              height={500}
              fetchPriority="high"
              decoding="async"
              className="aspect-square w-full rounded-xl object-cover shadow-lg"
            />
            <figcaption className="mt-2 text-sm text-slate-600">
              An illustrative portrait. Candidate background and experience vary by profile.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-18">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#0B2024]">
              Looking for a Darjeeling maid in Singapore?
            </h2>
            <p className="mt-4 leading-7 text-slate-700">
              Families searching for a Darjeeling maid agency in Singapore can start by
              comparing each candidate&apos;s experience, skills, language preferences and
              suitability for the household. AT The Agency also recruits from Sikkim, Manipur,
              Mizoram, Arunachal Pradesh and Assam.
            </p>
            <p className="mt-4 leading-7 text-slate-700">
              A candidate&apos;s region does not determine her language, religion, care
              experience or preferences. Review each profile and discuss your requirements with
              the agency before making a decision. Current profiles and availability can change.
            </p>
            <Link
              to="/about/"
              className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0E4E5E] underline underline-offset-4"
            >
              Read about our North East Indian recruitment experience <ArrowRight size={16} />
            </Link>
          </div>

          <aside className="rounded-xl bg-[#F4F7F6] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-[#0B2024]">
              Regions we recruit from
            </h2>
            <ul className="mt-5 space-y-3">
              {regions.map((region) => (
                <li key={region} className="flex items-start gap-3 text-slate-700">
                  <CheckCircle2 className="mt-0.5 shrink-0 text-[#0E4E5E]" size={19} />
                  <span>{region}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/search-maids/"
              className="mt-6 inline-flex font-semibold text-[#0E4E5E] underline underline-offset-4"
            >
              Search available helpers
            </Link>
          </aside>
        </div>
      </section>

      <section className="bg-[#0B2024] text-white">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          <h2 className="font-display text-3xl font-bold">Find a suitable match for your family</h2>
          <p className="mt-4 max-w-3xl leading-7 text-white/80">
            Share the work and care responsibilities, experience and preferences that matter to
            your household. Our team can help you review relevant profiles and explain the next
            steps. A match depends on individual suitability and current availability.
          </p>
          <Link
            to="/enquiry2/"
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#FCD34D] px-5 py-3 font-semibold text-[#0B2024] hover:bg-[#ffdd66]"
          >
            Enquire with AT The Agency <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </main>
    <PublicSiteFooter />
  </div>
);

export default DarjeelingMaidsPage;
