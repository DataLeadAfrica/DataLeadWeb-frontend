import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import "./component.css";
import { routes } from "../../pages/routes";
import { trackHomeView } from "../../lib/pollEvents";

// The campaign ribbon at the top of the homepage.
//
// It carries one campaign at a time, with the same look:
//   1. the Nigeria 2027 poll, until the poll closes (POLL_UNTIL below);
//   2. otherwise the 16 Days of Activism, 25 November to 10 December.
//
// THE POLL. The ribbon goes straight to the poll (/poll#poll), not to the
// article that /poll opens on. "?from=home" tells the poll page the visit
// came from this ribbon, for the engagement figures; the page then takes
// it off the address. /poll is a static page in /public, so it
// is a plain <a href>, not a React Router <Link>.
//
// THE 16 DAYS, as first written:
//
// WHY IT IS HERE. The campaign runs from 25 November to 10 December
// every year, and the homepage is the only page most people see. The
// band says the campaign is on, puts one statistic in front of them,
// and sends them to the campaign page. It scrolls away with the rest of
// the page: it is an announcement, not furniture.
//
// IT TAKES ITSELF DOWN. There is no switch to remember to flip on the
// 11th of December. The component works out whether today falls inside
// this year's campaign and renders nothing if it does not, so the band
// appears and disappears on its own, this year and every year after.
// The campaign PAGE stays up all year; only the band comes and goes.
//
// NOTE ON THE CLOCK. The window is read from the visitor's own device,
// not from Lagos. Somebody whose clock is a day out sees the band a day
// early or a day late. That is the right trade for a banner: the
// alternative is asking a server what the date is, for no real gain.

/** The four lines, shown one at a time. */
const LINES: { stat: string; say: string }[] = [
  {
    stat: "1 in 3",
    say: "women worldwide experience physical or sexual violence in their lifetime.",
  },
  {
    stat: "21%",
    say: "of Nigerian women aged 15 to 49 have experienced physical or sexual violence.",
  },
  {
    stat: "58%",
    say: "of those women never sought help of any kind.",
  },
  {
    stat: "16 days",
    say: "of activism, and a year of evidence. Data-Lead Africa stands with survivors.",
  },
];

/** The poll's four lines, shown one at a time. */
const POLL_LINES: { stat: string; say: string }[] = [
  {
    stat: "Your voice.",
    say: "Your choice. Share your view in the Nigeria 2027 public opinion poll.",
  },
  {
    stat: "7 elections",
    say: "From President to councillor, including your local area.",
  },
  {
    stat: "16 Jan 2027",
    say: "Presidential poll closes on election day.",
  },
  {
    stat: "No names.",
    say: "Your responses are recorded without your name. This is not an official election result.",
  },
];

/**
 * The poll's last fixed closing time: governorship and State House of
 * Assembly, 6 February 2027 at 08:00 Nigeria time (WAT is UTC+1). After
 * this the ribbon goes back to its 16 Days job.
 */
const POLL_UNTIL = new Date("2027-02-06T07:00:00Z");

/** How long each line is held, in milliseconds. */
const HOLD = 4000;

/**
 * True from the first moment of 25 November to the last moment of
 * 10 December, in whatever year the visitor is in.
 */
function inCampaign(now: Date = new Date()): boolean {
  const year = now.getFullYear();
  const from = new Date(year, 10, 25); // 25 November, month is zero based
  const until = new Date(year, 11, 11); // midnight at the end of 10 December
  return now >= from && now < until;
}

export default function GbvBand() {
  // One past the end: LINES.length points at the repeat of the first
  // line, which is what makes the last change a swipe UP like the
  // others instead of a rewind back to the top.
  const [step, setStep] = useState(0);
  const [snapping, setSnapping] = useState(false);
  const paused = useRef(false);

  // Somebody who has asked their system for less motion gets the first
  // line and no movement at all.
  const still =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (still) return;
    const id = setInterval(() => {
      // Not while they are reading it, and not in a tab nobody is looking at.
      if (paused.current || document.hidden) return;
      setStep((s) => s + 1);
    }, HOLD);
    return () => clearInterval(id);
  }, [still]);

  // Having swiped onto the repeated first line, go back to the real one
  // with the transition switched off, so the jump cannot be seen.
  useEffect(() => {
    if (!snapping) return;
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setSnapping(false)),
    );
    return () => cancelAnimationFrame(id);
  }, [snapping]);

  const poll = new Date() < POLL_UNTIL;

  // One engagement note each time the homepage shows the poll ribbon.
  useEffect(() => {
    if (poll) trackHomeView();
  }, [poll]);

  if (!poll && !inCampaign()) return null;
  const lines = poll ? POLL_LINES : LINES;

  // What sits inside the link, the same for both campaigns.
  const inside = (
    <>
      {poll ? (
        <span className="gbvband__mark">
          <b>NIGERIA 2027 POLL</b>
          <i>DATA-LEAD AFRICA &middot; HAVE YOUR SAY</i>
        </span>
      ) : (
        <span className="gbvband__mark">
          <b>16 DAYS OF ACTIVISM</b>
          <i>25 NOV TO 10 DEC &middot; AGAINST GBV</i>
        </span>
      )}

      {/* Every line is in the page, not just the one on screen. They
          rotate for the eye; a screen reader gets all four at once
          rather than being made to wait sixteen seconds for them.
          Deliberately NOT a live region: announcing a change every
          four seconds would be unusable. */}
      <span className="gbvband__rota">
        <span
          className={"gbvband__track" + (snapping ? " jump" : "")}
          style={{ "--i": snapping ? 0 : step } as React.CSSProperties}
          onTransitionEnd={() => {
            if (step >= lines.length) {
              setSnapping(true);
              setStep(0);
            }
          }}
        >
          {[...lines, lines[0]].map((line, n) => (
            <span
              className={
                "gbvband__slide" +
                (n === lines.length - 1 ? " gbvband__slide--last" : "")
              }
              key={n}
            >
              <span className="gbvband__say">
                <b className="gbvband__stat">{line.stat}</b> {line.say}
              </span>
            </span>
          ))}
        </span>
      </span>

      <span className="gbvband__go">
        <span>{poll ? "Take part in the poll" : "See more"}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </>
  );

  return (
    <section
      className={"gbvband" + (poll ? " gbvband--poll" : "")}
      aria-label={
        poll
          ? "Nigeria 2027 public opinion poll"
          : "16 Days of Activism against Gender-Based Violence"
      }
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
    >
      <div className="gbvband__bar">
        <div className="gbvband__deco" aria-hidden="true">
          <svg
            className="gbvband__swoosh"
            viewBox="0 0 240 140"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M-10 128C40 128 96 110 126 78 156 46 196 30 246 34" stroke="#f56e0f" strokeWidth="16" strokeLinecap="round" opacity=".85" />
            <path d="M-10 146C48 146 112 124 144 90 172 60 210 48 250 52" stroke="#ffb257" strokeWidth="9" strokeLinecap="round" opacity=".7" />
            <path d="M-10 110C32 110 78 96 104 70 132 42 170 26 214 28" stroke="#ff8225" strokeWidth="5" strokeLinecap="round" opacity=".55" />
          </svg>
        </div>
        <div className="gbvband__edge" aria-hidden="true"></div>

        {poll ? (
          <a className="gbvband__link" href="/poll?from=home#poll">
            {inside}
          </a>
        ) : (
          <Link className="gbvband__link" to={routes.sixteenDays}>
            {inside}
          </Link>
        )}

        {/* Outside the link on purpose: she is decoration, she must not
            be read out, and she must not swallow a click. The poll has
            no picture. */}
        {!poll && (
          <img
            className="gbvband__figure"
            src="/assets/16-days/lady-equal.webp"
            alt=""
            width={338}
            height={460}
          />
        )}
      </div>
    </section>
  );
}
