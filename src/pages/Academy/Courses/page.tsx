import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

import "../academy.css";
import "./page.css";
import Seo from "../../../components/Seo/component";
import Breadcrumb from "../ui/Breadcrumb";
import AcadStage from "../ui/AcadStage";
import CourseCardTile from "../ui/CourseCard";
import EmptyState from "../ui/EmptyState";
import { ArrowIcon } from "../ui/Icons";
import { routes } from "../../routes";
import { ACADEMY_PUBLIC, SITE_ORIGIN } from "../../../lib/site";
import { useSearchParams } from "react-router";

import { areaIconKey } from "../../../../api/_cover-art.js";
import { GoalIcon } from "../ui/Icons";
import {
  areasOf,
  getLanding,
  getCatalogue,
  matches,
  type CourseCard,
  type LandingArea,
} from "../../../lib/catalogue";
import Popup from "../ui/Popup";

// /lms/courses. Every published course, with a search box, filters and
// a sort.
//
// THE ADDRESS NEVER CHANGES. Typing in the search box or pressing a
// filter changes the list on the page and nothing else: no query
// string, no history entry, no new address. That is deliberate. Every
// combination of filters would otherwise be an address a search engine
// could find, and it would find twenty thin pages that each say almost
// the same thing, instead of one strong page that says all of it. The
// edge function's canonical drops any query string for the same reason.
//
// The cost is that a filtered view cannot be shared as a link. For a
// catalogue of a dozen courses that is a fair trade, and if it ever
// stops being one, the answer is real pages per area with their own
// words, not query strings.

/** Which filters there are, in the order they are drawn. */
const GROUPS = ["area", "tool", "level", "price", "length"] as const;
const GROUP_WORDS: Record<string, string> = {
  area: "Area",
  tool: "Tool",
  level: "Level",
  price: "Price",
  length: "Length",
};

type Picked = Record<string, string[]>;
type Opt = { value: string; label: string; count: number; icon?: string };

const PRICE: Record<string, (c: CourseCard) => boolean> = {
  free: (c) => (c.price_kobo || 0) <= 0,
  module: (c) => (c.price_kobo || 0) > 0 && Boolean(c.first_module_free),
  paid: (c) => (c.price_kobo || 0) > 0,
};
const PRICE_WORDS: Record<string, string> = {
  free: "Free",
  module: "Free first module",
  paid: "Paid",
};

/* The first bucket is the landing page's own promise, "Under 90
   minutes", said once here in seconds. "See short courses" arrives with
   it already ticked, so the two have to mean the same thing or the
   catalogue shows fewer courses than the page that sent them. */
const LENGTH: Record<string, (c: CourseCard) => boolean> = {
  short: (c) => (c.total_seconds || 0) > 0 && c.total_seconds <= 5400,
  mid: (c) => c.total_seconds > 5400 && c.total_seconds <= 10800,
  long: (c) => c.total_seconds > 10800,
};
const LENGTH_WORDS: Record<string, string> = {
  short: "Under 90 minutes",
  mid: "90 minutes to three hours",
  long: "Over three hours",
};

/** Beginner first, whatever order the database hands them back in. */
const LEVEL_ORDER = (level: string) => {
  const i = ["Beginner", "Intermediate", "Advanced"].indexOf(level);
  return i === -1 ? 9 : i;
};

const TITLE = "All courses | Data-Lead Academy";
const DESCRIPTION =
  "Every self paced Data-Lead Academy course by tool, level, length and price. Free courses and free first modules included. Certificates you can verify.";

export default function AcademyCourses() {
  const [courses, setCourses] = useState<CourseCard[] | null>(null);
  const [loaded, setLoaded] = useState(false);
  // Separate from "no courses". An empty list because the database could
  // not be reached must not be shown as "the first courses are on their
  // way", which sends somebody away believing there is nothing here.
  const [trouble, setTrouble] = useState(false);
  const [query, setQuery] = useState("");
  const [areaList, setAreaList] = useState<LandingArea[]>([]);

  // THE FILTERS COME IN THE ADDRESS, and only on the way in.
  //
  // "See free courses" and "See short courses" on the landing page open
  // this page with that toggle already on, and the Explore by area strip
  // opens it filtered to an area. Any other way in starts with nothing
  // on, which is what the brief asks for: somebody who typed
  // /lms/courses wants the catalogue, not whatever the last person
  // looked at.
  //
  // The address is read ONCE, as the starting state. Pressing a filter
  // afterwards does not change the address: a page per combination of
  // filters is a page per combination for a search engine to find, and
  // the canonical already says this page is one page.
  const [params] = useSearchParams();
  const [picked, setPicked] = useState<Picked>(() => {
    const start: Picked = {};
    const area = params.get("area");
    if (area) start.area = [area];
    // "See free courses" means free to start, which is both of these:
    // wholly free, and paid with the first module open.
    if (params.get("free") === "1") start.price = ["free", "module"];
    if (params.get("short") === "1") start.length = ["short"];
    return start;
  });
  // On a phone the rail is folded away until it is asked for.
  const [railOpen, setRailOpen] = useState(false);

  const chosen = (group: string) => picked[group] || [];
  const on = (group: string, value: string) => chosen(group).includes(value);
  const toggle = (group: string, value: string) =>
    setPicked((was) => {
      const now = { ...was };
      const have = now[group] || [];
      const next = have.includes(value)
        ? have.filter((v) => v !== value)
        : [...have, value];
      if (next.length === 0) delete now[group];
      else now[group] = next;
      return now;
    });
  const clearAll = () => {
    setPicked({});
    setQuery("");
  };
  const pickedCount = Object.values(picked).reduce((n, v) => n + v.length, 0);

  useEffect(() => {
    let alive = true;
    getCatalogue().then((got) => {
      if (!alive) return;
      setTrouble(!got.ok);
      setCourses(got.courses);
      setLoaded(true);
    });
    // The areas, with their icons and their order, from the database.
    // Worked out from the catalogue the page already has would give the
    // areas that happen to have a course in them, in whatever order the
    // courses came back, and no icons.
    getLanding().then((got) => {
      if (alive) setAreaList(got.landing.areas);
    });
    return () => {
      alive = false;
    };
  }, []);

  const all = useMemo(() => courses || [], [courses]);

  // The areas to offer. From the database when it answered, and from
  // the catalogue itself otherwise, so a database without file 16 still
  // gets filters rather than none.
  const areas = useMemo(() => {
    if (areaList.length > 0) {
      const have = new Set(all.map((c) => (c.area || "").trim()));
      return areaList.filter((a) => have.has(a.name)).map((a) => ({
        name: a.name,
        icon: a.icon_key,
      }));
    }
    return areasOf(all).map((name) => ({ name, icon: areaIconKey(name) }));
  }, [areaList, all]);

  /** Does one course pass one group of filters? Nothing chosen passes. */
  const passes = (c: CourseCard, group: string, values: string[]) => {
    if (values.length === 0) return true;
    if (group === "area") return values.includes((c.area || "").trim());
    if (group === "tool") return values.includes((c.tool || "").trim());
    if (group === "level") return values.includes((c.level || "").trim());
    if (group === "price") return values.some((v) => PRICE[v] && PRICE[v](c));
    if (group === "length") return values.some((v) => LENGTH[v] && LENGTH[v](c));
    return true;
  };

  /** Every group but one, so a group can count its own options fairly. */
  const passesExcept = (c: CourseCard, skip: string) =>
    GROUPS.every((g) => g === skip || passes(c, g, chosen(g))) &&
    matches(c, query);

  const shown = useMemo(
    () => all.filter((c) => GROUPS.every((g) => passes(c, g, picked[g] || [])) && matches(c, query)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, picked, query],
  );

  /** The options to draw in one group, each with how many it would
      leave. A group with fewer than two options is not a choice, so it
      is not drawn at all: with three courses in the catalogue nobody
      needs a Level filter with one entry in it. */
  function optionsFor(group: string): Opt[] {
    const base = all.filter((c) => passesExcept(c, group));
    const count = (hit: (c: CourseCard) => boolean) => base.filter(hit).length;

    if (group === "area") {
      return areas
        .map((a) => ({
          value: a.name,
          label: a.name,
          icon: a.icon,
          count: count((c) => (c.area || "").trim() === a.name),
        }))
        .filter((o) => o.count > 0 || on("area", o.value));
    }
    if (group === "tool" || group === "level") {
      const seen: string[] = [];
      for (const c of all) {
        const v = ((group === "tool" ? c.tool : c.level) || "").trim();
        if (v && !seen.includes(v)) seen.push(v);
      }
      if (group === "level") seen.sort((a, b) => LEVEL_ORDER(a) - LEVEL_ORDER(b));
      return seen
        .map((v) => ({
          value: v,
          label: v,
          count: count((c) => ((group === "tool" ? c.tool : c.level) || "").trim() === v),
        }))
        .filter((o) => o.count > 0 || on(group, o.value));
    }
    const words = group === "price" ? PRICE_WORDS : LENGTH_WORDS;
    const tests = group === "price" ? PRICE : LENGTH;
    return Object.keys(words)
      .map((v) => ({ value: v, label: words[v], count: count(tests[v]) }))
      .filter((o) => o.count > 0 || on(group, o.value));
  }

  return (
    <AcadStage width="wide">
      <Seo
        title={TITLE}
        description={DESCRIPTION}
        canonicalPath={routes.academyCourses}
        // The launch switch. See the note on the landing page.
        noindex={!ACADEMY_PUBLIC}
        robots="noindex, follow"
        // Two blocks, the same two the edge function writes: the list of
        // courses, and the trail that matches the breadcrumb a person
        // reads at the top of the page. The edge's copies are removed
        // before these are added, so the finished page has one of each.
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Data-Lead Academy courses",
            numberOfItems: all.length,
            itemListElement: all.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${SITE_ORIGIN}/lms/courses/${c.slug}`,
              name: c.title,
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Academy",
                item: `${SITE_ORIGIN}/lms`,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Courses",
                item: `${SITE_ORIGIN}/lms/courses`,
              },
            ],
          },
        ]}
      />

      <Breadcrumb
        items={[
          { label: "Academy", to: routes.academy },
          { label: "Courses" },
        ]}
      />

      <div className="acad-courses__head">
        <div>
          <h1 className="acad-h1 acad-courses__h1">Self paced data courses</h1>
          <p className="acad-lead">
            Every course teaches one tool, in short video lessons with a check
            after each one.
          </p>
        </div>
        {loaded && all.length > 0 ? (
          <p className="acad-courses__count">
            <b>{shown.length}</b>
            <span>
              {shown.length === 1 ? "course" : "courses"}
              {shown.length !== all.length ? ` of ${all.length}` : ""}
            </span>
          </p>
        ) : null}
      </div>

      <div className="acad-cat">
        {loaded && all.length > 0 ? (
          <aside className="acad-filters" aria-label="Narrow the list">
            {/* ONE RAIL, NOT A ROW OF PILLS. A catalogue people are meant
                to narrow down needs its questions in one place, each one
                readable on its own line, with how many courses the answer
                would leave. A row of pills along the top can hold two
                questions before it wraps into a wall. */}
            <button
              type="button"
              className="acad-filters__toggle"
              aria-expanded={railOpen}
              onClick={() => setRailOpen((v) => !v)}
            >
              {railOpen ? "Hide filters" : "Filters"}
              {pickedCount > 0 ? ` (${pickedCount})` : ""}
            </button>

            <div className={`acad-filters__body${railOpen ? " is-open" : ""}`}>
              <label className="acad-filters__search">
                <span className="acad-sr">Search courses or tools</span>
                <input
                  type="search"
                  value={query}
                  placeholder="Search"
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>

              {GROUPS.map((group) => {
                const options = optionsFor(group);
                // A question with one answer is not a question.
                if (options.length < 2) return null;
                return (
                  <fieldset key={group} className="acad-filters__group">
                    <legend>{GROUP_WORDS[group]}</legend>
                    {options.map((o) => (
                      <label
                        key={o.value}
                        className={`acad-filters__row${on(group, o.value) ? " is-on" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={on(group, o.value)}
                          onChange={() => toggle(group, o.value)}
                        />
                        {o.icon ? (
                          <GoalIcon area={o.icon} className="acad-filters__ico" />
                        ) : null}
                        <span className="acad-filters__name">{o.label}</span>
                        <span className="acad-filters__n acad-mono">{o.count}</span>
                      </label>
                    ))}
                  </fieldset>
                );
              })}

              {pickedCount > 0 || query ? (
                <button type="button" className="acad-link acad-filters__clear" onClick={clearAll}>
                  Clear everything
                </button>
              ) : null}
            </div>
          </aside>
        ) : null}

        <div className="acad-cat__list" aria-live="polite">
          {/* The list reads itself out when it changes: the wrapper
              above carries aria-live, so somebody using a screen reader
              hears the count change as they type. */}
        {!loaded ? (
          <div className="acad-grid3" aria-hidden="true">
            <div className="acad-skeleton" />
            <div className="acad-skeleton" />
            <div className="acad-skeleton" />
            <div className="acad-skeleton" />
            <div className="acad-skeleton" />
            <div className="acad-skeleton" />
          </div>
        ) : shown.length > 0 ? (
          <div className="acad-grid3">
            {shown.map((c) => (
              <CourseCardTile key={c.id} course={c} />
            ))}
          </div>
        ) : all.length > 0 ? (
          <p className="acad-empty-line">
            Nothing matches that.{" "}
            <button
              type="button"
              className="acad-link"
              onClick={clearAll}
            >
              Clear the search and the filters
            </button>
            .
          </p>
        ) : trouble ? (
          <div className="acad-courses__empty">
            <EmptyState label="Courses" title="We could not load the courses">
              Something went wrong on our side, not yours. Please try again in
              a moment.
            </EmptyState>
            <p className="acad-courses__emptygo">
              <button
                type="button"
                className="acad-btn acad-btn--auto"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </p>
          </div>
        ) : (
          <div className="acad-courses__empty">
            <EmptyState label="Courses" title="The first courses are on their way">
              We are recording them now. Create an account today and it will be
              waiting when they open.
            </EmptyState>
            <p className="acad-courses__emptygo">
              <Link className="acad-btn acad-btn--auto" to={routes.academySignUp}>
                Create a free account
                <ArrowIcon />
              </Link>
            </p>
          </div>
        )}
        </div>
      </div>
      {/* The one popup for this page, if there is one. A lesson, a
          check and an exam are not on the list, in the database as
          well as here. */}
      <Popup place="courses" />
    </AcadStage>
  );
}
