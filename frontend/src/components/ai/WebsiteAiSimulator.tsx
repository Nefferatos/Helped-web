import { useEffect, useState } from "react";
import {
  BarChart3,
  Bot,
  BriefcaseBusiness,
  Check,
  FileCheck2,
  FileText,
  Headset,
  MessageCircle,
  PenTool,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Workflow,
} from "lucide-react";

const aiOffice = [
  {
    name: "Website receptionist",
    agent: "Receptionist",
    icon: MessageCircle,
    location: "Public website chat",
    receives: "A visitor’s question",
    does: "Checks public FAQs, approved website information, and published maid profiles.",
    returns: "A visitor-friendly reply and matching maid cards when relevant.",
  },
  {
    name: "Maid matching desk",
    agent: "Maid Recommendation",
    icon: Search,
    location: "Employer portal",
    receives: "Employer preferences and budget",
    does: "Compares those preferences with employer-accessible maid profiles.",
    returns: "Ranked matches with reasons and missing preference questions.",
  },
  {
    name: "Employer help desk",
    agent: "Employer Support",
    icon: Headset,
    location: "Employer portal",
    receives: "An employer’s account or process question",
    does: "Uses information scoped to that employer’s account.",
    returns: "A status explanation or a practical next step.",
  },
  {
    name: "Agency operations desk",
    agent: "Agency Assistant",
    icon: BriefcaseBusiness,
    location: "Agency portal and Command Center",
    receives: "A staff operations question or drafting task",
    does: "Uses the supplied agency summary and public maid profile context.",
    returns: "An operations summary, recommendation, or draft for staff review.",
  },
  {
    name: "Applicant review desk",
    agent: "Applicant Screening",
    icon: FileCheck2,
    location: "Recruitment / ATS",
    receives: "An FDW application for review",
    does: "Checks completeness and identifies follow-up points for staff.",
    returns: "A readiness report and missing details for human review.",
  },
  {
    name: "Analytics desk",
    agent: "Admin Analytics",
    icon: BarChart3,
    location: "Admin tools and scheduled summaries",
    receives: "Authorized aggregate operations data",
    does: "Looks for trends, bottlenecks, and records needing attention.",
    returns: "A report and measurable next steps.",
  },
  {
    name: "Content studio",
    agent: "Content Generation",
    icon: PenTool,
    location: "Agency AI tools",
    receives: "Facts and a requested content format",
    does: "Writes from the supplied source details and avoids unsupported claims.",
    returns: "A profile description, advertisement, FAQ, email, or other draft.",
  },
  {
    name: "Campaign workshop",
    agent: "AI Direct Marketing",
    icon: Sparkles,
    location: "AI direct marketing tools",
    receives: "A campaign goal, tone, audience, and selected maid profiles",
    does: "Builds campaign content for the selected audience and contact list.",
    returns: "A campaign draft for review before sending.",
  },
  {
    name: "Workflow planning desk",
    agent: "Workflow Automation",
    icon: Workflow,
    location: "Agency AI tools",
    receives: "A repetitive task or process to improve",
    does: "Maps triggers, conditions, actions, and approval points.",
    returns: "An automation plan for staff review; it does not execute the changes.",
  },
];

const officeLanes = [
  { title: "Website and employer services", subtitle: "Public and employer-facing AI", deskIndexes: [0, 1, 2], botName: "Milo" },
  { title: "Agency and recruitment", subtitle: "Staff operations and applicant support", deskIndexes: [3, 4], botName: "Ari" },
  { title: "Admin and campaign tools", subtitle: "Reports, drafts, campaigns, and plans", deskIndexes: [5, 6, 7, 8], botName: "Nova" },
];

const makeScenarios = [
  { title: "Website receptionist", detail: "Visitor message → Make AI gateway → answer and helper matches", icon: MessageCircle },
  { title: "AI Command Center", detail: "Staff request → Make AI agent → response or proposed action", icon: Workflow },
  { title: "Daily WhatsApp campaign", detail: "Master draft → AI rephrase → scheduled broadcast message", icon: Sparkles },
];

export default function WebsiteAiSimulator() {
  const [activeDesk, setActiveDesk] = useState(-1);
  const [tourRunning, setTourRunning] = useState(false);

  useEffect(() => {
    if (!tourRunning) return;
    const timer = window.setTimeout(() => {
      if (activeDesk >= aiOffice.length - 1) setTourRunning(false);
      else setActiveDesk((desk) => desk + 1);
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [activeDesk, tourRunning]);

  const reset = () => {
    setTourRunning(false);
    setActiveDesk(-1);
  };

  const startTour = () => {
    setActiveDesk(0);
    setTourRunning(true);
  };

  const status = tourRunning
    ? `Office tour: ${aiOffice[activeDesk]?.agent} is handling its example task (${activeDesk + 1} of ${aiOffice.length}).`
    : activeDesk === aiOffice.length - 1
      ? "Office tour complete. Select any desk to review its role."
      : "Select a desk to inspect it, or play the office tour.";

  return (
    <section className="website-ai-simulator" aria-labelledby="website-ai-simulator-title">
      <div className="website-ai-simulator-head">
        <div>
          <p className="dash-kicker"><Sparkles size={14} /> Interactive AI office</p>
          <h2 id="website-ai-simulator-title"><Bot size={21} /> How the website’s AI team works</h2>
          <p>Each desk represents a real AI role in the website. Work starts in a website feature, uses only the information allowed for that role, and returns a reply, report, match, or draft.</p>
        </div>
        <div className="website-ai-simulator-controls">
          <button type="button" onClick={reset} disabled={activeDesk < 0 && !tourRunning}><RotateCcw size={15} /> Reset</button>
          <button type="button" className="is-play" onClick={startTour} disabled={tourRunning}><Play size={15} /> {activeDesk < 0 ? "Tour the AI office" : "Replay office tour"}</button>
        </div>
      </div>

      <div className="website-ai-office-intro">
        <div className="website-ai-office-hub"><Bot size={23} /><span>AI office</span><small>Specialist bots + Make</small></div>
        <div className="website-ai-office-explainer"><strong>Watch the bots move between work areas.</strong><span>Select any station to see what that AI role receives, does, and returns.</span></div>
        <div className="website-ai-office-count"><strong>{aiOffice.length}</strong><span>AI roles</span></div>
      </div>

      <section className="website-ai-make-scenarios" aria-label="Make AI scenarios">
        <div className="website-ai-make-heading"><span className="make-orbit"><Bot size={19} /></span><div><strong>Make AI scenario desk</strong><small>Make-powered flows used by website features</small></div><span className="make-badge">MAKE AI</span></div>
        <div className="website-ai-make-grid">{makeScenarios.map((scenario) => { const Icon = scenario.icon; return <div className="website-ai-make-scenario" key={scenario.title}><span><Icon size={15} /></span><div><strong>{scenario.title}</strong><small>{scenario.detail}</small></div><i aria-hidden="true" /></div>; })}</div>
      </section>

      <div className="website-ai-office-floor" aria-label="Animated AI office map">
        {officeLanes.map((lane, laneIndex) => (
          <section className="website-ai-office-lane" key={lane.title} aria-label={lane.title}>
            <div className="website-ai-office-lane-heading"><strong>{lane.title}</strong><span>{lane.subtitle}</span></div>
            <div className={`website-ai-moving-bot bot-lane-${laneIndex + 1}`} aria-hidden="true"><span className="website-ai-bot-face"><Bot size={21} /></span><span className="website-ai-bot-name">{lane.botName}</span><i /></div>
            <div className="website-ai-office-route" aria-hidden="true"><span /></div>
            <div className="website-ai-office-stations">
              {lane.deskIndexes.map((index) => {
                const desk = aiOffice[index];
                const Icon = desk.icon;
                const isActive = activeDesk === index;
                const visited = activeDesk > index;
                return (
                  <button className={`website-ai-office-station${isActive ? " is-active" : ""}${visited ? " is-visited" : ""}`} type="button" key={desk.agent} onClick={() => { setTourRunning(false); setActiveDesk(index); }} aria-pressed={isActive}>
                    <span className="website-ai-office-station-marker">{isActive && tourRunning ? <Sparkles size={16} /> : visited ? <Check size={16} /> : <Icon size={16} />}</span>
                    <span className="website-ai-office-station-copy"><strong>{desk.name}</strong><small>{desk.agent}</small><small className="station-location">{desk.location}</small></span>
                    <span className="website-ai-office-station-arrow" aria-hidden="true">↗</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {activeDesk >= 0 && (
        <article className="website-ai-office-detail" aria-live="polite">
          <div className="website-ai-office-detail-title"><span><FileText size={17} /></span><div><small>At this desk</small><h3>{aiOffice[activeDesk].agent}</h3></div></div>
          <div className="website-ai-office-detail-flow">
            <div><span>Receives</span><strong>{aiOffice[activeDesk].receives}</strong></div>
            <div><span>AI work</span><strong>{aiOffice[activeDesk].does}</strong></div>
            <div><span>Returns</span><strong>{aiOffice[activeDesk].returns}</strong></div>
          </div>
        </article>
      )}

      <div className="website-ai-flow-status" aria-live="polite">
        <span className={tourRunning ? "is-running" : activeDesk === aiOffice.length - 1 ? "is-done" : ""}>{tourRunning ? <Sparkles size={15} /> : activeDesk === aiOffice.length - 1 ? <Check size={15} /> : <Bot size={15} />}</span>
        <p>{status}</p>
      </div>
      <p className="website-ai-simulator-note">The lanes group tools by where they appear; they are separate features, not one chained pipeline. The moving bots are illustrative, and the tour does not run live AI tasks.</p>
    </section>
  );
}
