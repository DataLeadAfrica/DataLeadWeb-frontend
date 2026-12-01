import { useState } from "react";

import Seo from "../../components/Seo/component";
import "./page.css";

// The 16 Days of Activism campaign page, linked from the homepage band.
//
// The page stays up all year. Only the band on the homepage appears and
// disappears with the campaign dates, so a link shared in December still
// works in March.
//
// Everything here is set as real type rather than as the campaign fliers
// themselves. Text in a JPEG cannot be searched, read aloud, translated or
// reflowed on a phone, and the five slides came to about 1.5 MB.

const FORMS = [
  "Physical",
  "Sexual",
  "Psychological",
  "Emotional",
  "Economic",
  "Harmful traditional practices",
];

const FIGURES = [
  {
    fig: "21%",
    say: "of women aged 15 to 49 have ever experienced physical or sexual violence.",
  },
  {
    fig: "23%",
    say: "of women who have ever had a partner experienced physical, sexual or emotional violence from them.",
  },
  {
    fig: "58%",
    say: "of women who experienced violence neither sought help nor told anyone.",
    loud: true,
  },
];

const EFFECTS = [
  "Physical injuries, disability and death.",
  "Depression, trauma, anxiety and emotional distress.",
  "Unwanted pregnancies and sexually transmitted infections.",
  "School dropout and reduced educational opportunities.",
  "Loss of employment and economic independence.",
  "Poverty, social exclusion and family instability.",
];

const VIDEO_ID = "E5tIkqH1W5g";

export default function SixteenDays() {
  // A facade, not an iframe. YouTube's player is close to a megabyte before
  // anyone presses play, on a page plenty of people will open on mobile
  // data. The poster shows first and the player is only mounted on click,
  // in the same frame, so the visitor never leaves the site.
  const [playing, setPlaying] = useState(false);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "16 Days of Activism Against Gender-Based Violence",
    description:
      "What gender-based violence is, what the 2024 Nigeria Demographic and Health Survey found, and the harm it leads to.",
    publisher: { "@type": "Organization", name: "Data-Lead Africa" },
  };

  return (
    <>
      <Seo
        title="16 Days of Activism Against Gender-Based Violence | Data-Lead Africa"
        description="What gender-based violence is, what the 2024 Nigeria Demographic and Health Survey found about it, and the harm it leads to."
        jsonLd={jsonLd}
      />

      <main className="gbvp">
        <section className="gbvp__hero grid-tex has-figure">
          <svg
            className="hero__swoosh"
            viewBox="0 0 240 140"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path d="M-10 128C40 128 96 110 126 78 156 46 196 30 246 34" stroke="#f56e0f" strokeWidth="18" strokeLinecap="round" opacity=".8" />
            <path d="M-10 146C48 146 112 124 144 90 172 60 210 48 250 52" stroke="#ffb257" strokeWidth="10" strokeLinecap="round" opacity=".6" />
          </svg>
          <div className="gbvp__in">
            <p className="eyebrow">25 November to 10 December</p>
            <h1>
              16 Days of Activism <span className="mark">Against</span>{" "}
              Gender-Based Violence
            </h1>
            <p className="theme">
              This year&rsquo;s theme is Unite to End Violence Against Women and
              Girls: Ensure Justice, Protect Survivors and End Impunity.
            </p>
            <div className="acts">
              <a href="#video">Watch the video</a>
            </div>
          </div>
          <img className="figure" src="/assets/16-days/a_wrists.webp" alt="" aria-hidden="true" />
        </section>

        <section className="gbvp__video" id="video">
          <div className="gbvp__in">
            <div className="videotext">
              <p className="eyebrow">Watch</p>
              <h2>Hear it from the women themselves.</h2>
              <p className="note">
                Women talking about what gender-based violence looks like, why
                so many cases are never reported, and what has to change.
              </p>

              <div className="videoaside">
                <h3>What counts as gender-based violence</h3>
                <p>
                  Any harmful act done to someone because of their gender. It
                  shows up in these forms, and all of them count.
                </p>
                <div className="forms">
                  {FORMS.map((f) => (
                    <span key={f}>{f}</span>
                  ))}
                </div>
                <p>
                  It affects women and girls the most. Men and boys go through
                  it too.
                </p>
              </div>
            </div>

            {playing ? (
              <iframe
                className="videoframe videoframe--live"
                src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`}
                title="16 Days of Activism: women speaking against gender-based violence"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <button
                className="videoframe"
                type="button"
                onClick={() => setPlaying(true)}
                aria-label="Play the video"
              >
                <img
                  className="videoframe__poster"
                  src={`https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`}
                  alt=""
                  loading="lazy"
                />
                <span className="videoframe__play" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </button>
            )}
          </div>
        </section>

        <section className="gbvp__scale grid-tex" id="numbers">
          <div className="gbvp__in">
            <h2>What the latest national survey found.</h2>
            <div className="cards">
              {FIGURES.map((c) => (
                <div className={"card" + (c.loud ? " card--loud" : "")} key={c.fig}>
                  <span className="card__fig">{c.fig}</span>
                  <span className="card__say">{c.say}</span>
                </div>
              ))}
            </div>
            <p className="source">
              Source: Nigeria Demographic and Health Survey 2024, which
              interviewed 39,050 women and got a 99% response rate. The figures
              overlap, so do not add them up.
            </p>
          </div>
        </section>

        <section className="gbvp__effects has-figure">
          <div className="gbvp__in">
            <p className="eyebrow">What it leads to</p>
            <h2>The effects go well past the injury.</h2>
            <p className="note">
              The damage reaches beyond the person it happened to, and lasts
              long after it happened.
            </p>
            <ul className="effects">
              {EFFECTS.map((e) => (
                <li key={e}>
                  <span>{e}</span>
                </li>
              ))}
            </ul>
          </div>
          <img className="figure" src="/assets/16-days/c_yellow.webp" alt="" aria-hidden="true" />
        </section>
      </main>
    </>
  );
}
