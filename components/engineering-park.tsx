"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Cloud, CodeXml, Compass, FileText,
  Github, Linkedin, Mail, Map, MapPin, Pause, Play, RotateCcw, Sparkles, Ticket, TrainFront, X,
} from "lucide-react";
import { attractions, retrieve, sampleQuestions, type Attraction, type AttractionId } from "@/lib/park";

const ParkScene = dynamic(() => import("./park-scene"), { ssr: false });
const icons = { backend: CodeXml, cloud: Cloud, ai: Sparkles };
type Panel = AttractionId | "contact" | "guide";
const classicSections = new Set(["#work", "#expertise", "#lab", "#notes", "#contact"]);

function Dialog({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      trigger?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="park-dialog"
      aria-labelledby="park-dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="park-dialog-inner">
        <button className="park-icon-button park-close" type="button" aria-label="Close panel" onClick={onClose}><X size={20} /></button>
        {children}
      </div>
    </dialog>
  );
}

function RetrievalDemo() {
  const [question, setQuestion] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState(false);
  const result = submitted === null ? [] : retrieve(submitted);

  function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (question.trim()) setSubmitted(question.trim());
  }

  return (
    <section className="park-demo" aria-labelledby="park-demo-title">
      <h3 id="park-demo-title">Ask the exhibit</h3>
      <p>This browser-only demo uses keyword retrieval and curated answers.</p>
      <form onSubmit={ask}>
        <label htmlFor="park-question">Question about Zahraa’s work</label>
        <div className="park-demo-input">
          <input id="park-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={200} placeholder="Where did you use SQS?" required />
          <button className="park-button park-button-dark" type="submit">Ask</button>
        </div>
      </form>
      <div className="park-demo-actions">
        <button type="button" onClick={() => { setQuestion(sampleQuestions[0].question); setSubmitted(sampleQuestions[0].question); }}>Try catalog question</button>
        <button type="button" aria-expanded={evaluation} onClick={() => setEvaluation(!evaluation)}>{evaluation ? "Hide" : "Run"} evaluation</button>
      </div>
      <div aria-live="polite">
        {submitted !== null && (
          <div className="park-demo-result">
            <strong>{submitted}</strong>
            <p>{result[0]?.answer ?? "I couldn’t find enough evidence in the portfolio notes to answer that."}</p>
            {result.length > 0 && <small>Retrieved {result.map((doc) => `${doc.title} (${doc.score} matches)`).join(" · ")}</small>}
          </div>
        )}
        {evaluation && (
          <ul className="park-evaluation">
            {sampleQuestions.map(({ question, expected }) => {
              const match = retrieve(question)[0]?.id ?? null;
              return <li key={question}><strong>{match === expected ? "Pass" : "Fail"}</strong> {question}</li>;
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

function Exhibit({ attraction }: { attraction: Attraction }) {
  const Icon = icons[attraction.id];
  return (
    <>
      <div className={`park-exhibit-icon park-${attraction.id}`}><Icon size={26} /></div>
      <p className="park-kicker">{attraction.category}</p>
      <h2 id="park-dialog-title">{attraction.name}</h2>
      <p className="park-exhibit-headline">{attraction.headline}</p>
      <p className="park-exhibit-description">{attraction.description}</p>
      <div className="park-exhibits">
        {attraction.exhibits.map((item) => (
          <section key={item.title}><h3>{item.title}</h3><p>{item.text}</p></section>
        ))}
      </div>
      {attraction.id === "ai" && <RetrievalDemo />}
      <ul className="park-stack" aria-label="Skills and technologies">
        {attraction.stack.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </>
  );
}

export function EngineeringPark() {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [visited, setVisited] = useState<AttractionId[]>([]);
  const [nearby, setNearby] = useState<AttractionId | null>(null);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  const [destination, setDestination] = useState<{ id: AttractionId | "entrance"; request: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const nextRequest = useRef(0);
  const exhibit = attractions.find((item) => item.id === panel);

  useEffect(() => {
    function openClassicSection() {
      if (classicSections.has(window.location.hash)) {
        window.location.replace(`/classic/${window.location.hash}`);
      }
    }
    openClassicSection();
    window.addEventListener("hashchange", openClassicSection);
    return () => window.removeEventListener("hashchange", openClassicSection);
  }, []);

  function goTo(id: AttractionId | "entrance") {
    setDestination({ id, request: ++nextRequest.current });
  }

  function openAttraction(id: AttractionId) {
    goTo(id);
    setVisited((stamps) => stamps.includes(id) ? stamps : [...stamps, id]);
    setPanel(id);
  }

  function start() {
    if (ready !== true) {
      setPanel("guide");
      return;
    }
    stage.current?.focus({ preventScroll: true });
    stage.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  return (
    <main className="park-page">
      <header className="park-header">
        <div className="park-shell park-header-inner">
          <Link className="park-brand" href="/" aria-label="Zahraa’s Park home">
            <span className="park-logo"><Sparkles size={23} strokeWidth={1.8} /></span>
            <span>ZAHRAA’S<small>ENGINEERING PARK</small></span>
          </Link>
          <nav aria-label="Portfolio">
            <a href="#attractions"><Map size={17} /> Attractions</a>
            <Link href="/classic"><CodeXml size={18} /> Classic portfolio</Link>
          </nav>
          <button type="button" className="park-button park-header-contact" onClick={() => setPanel("contact")}><Mail size={17} /> <span>Get in touch</span></button>
        </div>
      </header>

      <section className="park-hero park-shell" aria-labelledby="park-title">
        <div className="park-intro">
          <div className="park-welcome"><Ticket size={16} /> WELCOME TO THE PARK</div>
          <h1 id="park-title">Zahraa’s<br /><em>Engineering</em><br />Park<span>.</span></h1>
          <p>I’m <strong>Zahraa Mahmood</strong>, a backend engineer. Take the tram through the systems I build, the AWS services I work with, and an AI exhibit you can try.</p>
          <div className="park-hero-actions">
            <button type="button" className="park-button park-button-dark" onClick={start}><TrainFront size={18} /> Start exploring</button>
            <a href="#attractions" className="park-view-work">View my work</a>
          </div>
          <div className="park-location"><MapPin size={15} /> Mosul, Iraq <span aria-hidden="true">/</span> Working remotely</div>
        </div>

        <div className="park-map-wrap">
          <div className="park-map-heading"><Compass size={18} /><span>THE PARK MAP</span></div>
          <div
            className="park-map"
            ref={stage}
            tabIndex={0}
            role="group"
            aria-label="Interactive park map"
            aria-describedby="park-drive-instructions"
            data-state={ready === null ? "loading" : ready ? "ready" : "fallback"}
          >
            <ParkScene destination={destination} paused={paused} active={!panel} onReady={setReady} onNearby={setNearby} onInteract={() => nearby && openAttraction(nearby)} />
            {ready === null && <span className="park-map-message" role="status">Opening the park…</span>}
            {ready === false && <div className="park-map-message"><Map size={30} /><p>Explore the park through its attraction links.</p></div>}
            {attractions.map((item) => {
              const Icon = icons[item.id];
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`park-pin park-${item.id}`}
                  data-map-pin={item.id}
                  onClick={() => openAttraction(item.id)}
                >
                  <span className="park-pin-icon"><Icon size={15} /></span> {item.name}
                  {visited.includes(item.id) && <Check size={14} aria-label="Visited" />}
                </button>
              );
            })}
            <span data-tram-pin className="park-tram-pin">YOU</span>
            <div className="park-touch" aria-label="Touch tram controls">
              <button type="button" data-drive="ArrowUp" aria-label="Drive up"><ArrowUp size={18} /></button>
              <button type="button" data-drive="ArrowLeft" aria-label="Drive left"><ArrowLeft size={18} /></button>
              <button type="button" data-drive="ArrowDown" aria-label="Drive down"><ArrowDown size={18} /></button>
              <button type="button" data-drive="ArrowRight" aria-label="Drive right"><ArrowRight size={18} /></button>
            </div>
            <div className="park-map-tools">
              {nearby && <button type="button" className="park-button park-interact" onClick={() => openAttraction(nearby)}><Ticket size={16} /> Visit {attractions.find((item) => item.id === nearby)?.name}</button>}
              <button type="button" className="park-icon-button" title="Return tram to entrance" aria-label="Return tram to entrance" onClick={() => goTo("entrance")}><RotateCcw size={17} /></button>
              <button type="button" className="park-icon-button park-ride-motion" title={paused ? "Resume rides" : "Pause rides"} aria-label={paused ? "Resume rides" : "Pause rides"} onClick={() => setPaused(!paused)}>{paused ? <Play size={17} /> : <Pause size={17} />}</button>
            </div>
          </div>
          <div className="park-map-footer">
            <span id="park-drive-instructions"><span className="park-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span className="park-desktop-instructions">or arrow keys to drive</span><span className="park-touch-instructions">Use the on-screen arrows to drive</span></span>
            <button type="button" onClick={() => setPanel("guide")}><Ticket size={17} /> Park pass <strong aria-live="polite">{visited.length}/{attractions.length}</strong></button>
          </div>
        </div>
      </section>

      <section className="park-attractions" id="attractions" aria-labelledby="park-attractions-title">
        <div className="park-shell">
          <div className="park-section-heading">
            <h2 id="park-attractions-title"><Map size={20} /> Explore the attractions</h2>
            <span>Choose a stop to see what’s inside</span>
          </div>
          <div className="park-card-grid">
            {attractions.map((item) => {
              const Icon = icons[item.id];
              return (
                <button className={`park-card park-${item.id}`} type="button" key={item.id} onClick={() => openAttraction(item.id)}>
                  <span className="park-card-icon"><Icon size={24} strokeWidth={1.8} /></span>
                  <span><strong>{item.name}</strong><small>{item.caption}</small></span>
                  {visited.includes(item.id) ? <Check className="park-card-more" size={18} /> : <ArrowRight className="park-card-more" size={18} />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="park-footer park-shell">
        <span><Sparkles size={16} /> Zahraa Mahmood</span>
        <div>
          <a href="https://github.com/ZahraaMahmood">GitHub</a>
          <a href="https://www.linkedin.com/in/zahraa-mahmood/">LinkedIn</a>
          <a href="mailto:zahraamahmood222@gmail.com">Email</a>
        </div>
      </footer>

      {panel && (
        <Dialog onClose={() => setPanel(null)}>
          {exhibit && <Exhibit attraction={exhibit} />}
          {panel === "guide" && (
            <>
              <div className="park-exhibit-icon park-backend"><Ticket size={26} /></div>
              <h2 id="park-dialog-title">Your park pass</h2>
              <p className="park-exhibit-description">Focus the map and use WASD or the arrow keys to drive. Press Enter at a stop to visit, or open any attraction directly. Each visit earns a stamp.</p>
              <ul className="park-stamps">
                {attractions.map((item) => <li key={item.id}><button type="button" onClick={() => openAttraction(item.id)}>{item.name} <span>{visited.includes(item.id) ? "Stamped" : "Visit"}</span></button></li>)}
              </ul>
              {visited.length === attractions.length && <p className="park-complete"><Check size={18} /> You visited every attraction.</p>}
            </>
          )}
          {panel === "contact" && (
            <>
              <div className="park-exhibit-icon park-cloud"><Mail size={26} /></div>
              <h2 id="park-dialog-title">Get in touch</h2>
              <p className="park-exhibit-description">Have a backend, AWS, or AI project in mind? I’d love to hear from you.</p>
              <div className="park-contact-links">
                <a href="mailto:zahraamahmood222@gmail.com"><Mail size={19} /> zahraamahmood222@gmail.com</a>
                <a href="https://www.linkedin.com/in/zahraa-mahmood/"><Linkedin size={19} /> LinkedIn</a>
                <a href="https://github.com/ZahraaMahmood"><Github size={19} /> GitHub</a>
                <Link href="/classic#contact"><FileText size={19} /> Contact form</Link>
              </div>
            </>
          )}
        </Dialog>
      )}
    </main>
  );
}
