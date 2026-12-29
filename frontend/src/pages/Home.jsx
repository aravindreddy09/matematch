import { useState } from "react";
import { LayoutGrid, Rows2, Search, SlidersHorizontal, ArrowDownUp, Plus, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useApp, types, shared } from "../api";
import { compareProfiles } from "../compatibility";
import AdCard from "../components/AdCard";
import { Modal, Input } from "../components/UI";
const empty = { kind: "", room: "", min: "", max: "", match: false };
export default function Home({ saved = false }) {
  const { user, members, city, setCity, listings, feedReady, feedError, refresh } = useApp();
  const [search, setSearch] = useState(""),
    [filters, apply] = useState(empty),
    [open, set] = useState(false),
    [sort, order] = useState("Newest");
  const [grid, setGrid] = useState(true);
  const count = Object.values(filters).filter(Boolean).length;
  const match = (a) =>
    a.owner === user._id ? 0 : shared(user, members[a.owner]).length;
  const results = listings.filter(
    (a) =>
      a.active &&
      members[a.owner] &&
      (!saved || user.saved.includes(a._id)) &&
      (!city || city === a.city) &&
      (!filters.kind || a.type === filters.kind) &&
      (!filters.room || a.room === filters.room || a.room === "Either") &&
      a.rent >= Number(filters.min) &&
      (!filters.max || a.rent <= Number(filters.max)) &&
      (!filters.match || match(a)) &&
      [a.title, a.type, a.city, a.area, a.details, members[a.owner].name]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  if (sort === "Best match") {
    const scores = new Map();
    for (const { owner } of results) {
      if (owner !== user._id && !scores.has(owner)) {
        scores.set(owner, compareProfiles(user, members[owner]).percent ?? -1);
      }
    }
    results.sort((a, b) => (scores.get(b.owner) ?? -2) - (scores.get(a.owner) ?? -2));
  }
  if (sort === "Lowest rent") results.sort((a, b) => a.rent - b.rent);
  if (sort === "Highest rent") results.sort((a, b) => b.rent - a.rent);
  function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if (values.max && Number(values.min) > Number(values.max)) {
      e.currentTarget.elements.max.setCustomValidity(
        "Increase the maximum rent.",
      );
      e.currentTarget.reportValidity();
      return;
    }
    apply(values);
    set(false);
  }
  function reset() {
    apply(empty);
    setCity("");
    setSearch("");
  }
  if (feedError && !feedReady) return (
    <div className="panel center" role="alert">
      <p>Listings could not be loaded.</p>
      <button className="outline" onClick={refresh}>Try again</button>
    </div>
  );
  if (!feedReady) return <p role="status">Loading listings...</p>;
  return (
    <>
      <div className="row between hero">
        <div className="skyline" aria-hidden="true">
          <i /><i /><i /><i /><i />
        </div>
        <div>
          <h1>
            {saved ? (
              "Saved listings"
            ) : (
              <>
                Find your <em>next home.</em>
              </>
            )}
          </h1>
          <p>
            {saved
              ? "Rooms and people you’ve bookmarked."
              : "Explore rooms and roommates" +
                (city ? " in " + city : " across cities") +
                "."}
          </p>
        </div>
        <Link className="primary" to="/connect">
          <Plus />
          Post ad
        </Link>
      </div>
      <div className="toolbar">
        <span className="input">
          <Search />
          <input
            aria-label="Search listings"
            type="search"
            placeholder="Search by area, city or name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </span>
        <button
          className={"outline " + (count ? "selected" : "")}
          onClick={() => set(true)}
        >
          <SlidersHorizontal />
          Filters {count || ""}
        </button>
        <label className="sort">
          <ArrowDownUp />
          <select
            aria-label="Sort"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            {["Newest", "Best match", "Lowest rent", "Highest rent"].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </label>
      </div>
      <div className="listing-tools row between">
        <div className="row" role="group" aria-label="Listing type">
          {["", ...types].map((kind, i) => (
            <button key={kind} aria-pressed={filters.kind === kind}
              onClick={() => apply({ ...filters, kind })}>
              {["All", "Rooms", "Roommates"][i]}
            </button>
          ))}
        </div>
        <div className="views row" role="group" aria-label="Layout">
          <button aria-label="Grid view" aria-pressed={grid} onClick={() => setGrid(true)}><LayoutGrid /></button>
          <button aria-label="List view" aria-pressed={!grid} onClick={() => setGrid(false)}><Rows2 /></button>
        </div>
      </div>
      <div className="row between results">
        <b>
          {results.length} {results.length === 1 ? "listing" : "listings"}
        </b>
        {count || city || search ? (
          <button className="text" onClick={reset}>
            <X />
            Clear all
          </button>
        ) : user.demo ? (
          <small>Sample listings</small>
        ) : null}
      </div>
      <div className={grid ? "stack listings" : "stack"}>
        {results.map((a) => (
          <AdCard ad={a} key={a._id} />
        ))}
      </div>
      {!results.length && (
        <div className="panel center">
          <h2>{saved ? "No saved listings here" : "No listings found"}</h2>
          <p>
            {count || city || search
              ? "Try another city or clear your filters."
              : saved
                ? "Tap the bookmark on a listing to save it."
                : "Post the first ad in your area."}
          </p>
          <Link className="text" to={saved ? "/" : "/connect"}>
            {saved ? "Browse listings" : "Post ad"}
          </Link>
        </div>
      )}
      {open && (
        <Modal title="Filter listings" close={() => set(false)}>
          <form
            className="stack"
            onInput={(e) => e.currentTarget.elements.max.setCustomValidity("")}
            onSubmit={submit}
          >
            <label>
              Listing type
              <select name="kind" defaultValue={filters.kind}>
                <option value="">All listings</option>
                {types.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Room type
              <select name="room" defaultValue={filters.room}>
                <option value="">Any room</option>
                <option>Private</option>
                <option>Shared</option>
              </select>
            </label>
            <div className="split">
              <Input
                label="Minimum ₹"
                type="number"
                min="0"
                name="min"
                defaultValue={filters.min}
              />
              <Input
                label="Maximum ₹"
                name="max"
                type="number"
                min="0"
                defaultValue={filters.max}
                onChange={(e) => e.target.setCustomValidity("")}
              />
            </div>
            <label className="row">
              <input
                type="checkbox"
                name="match"
                defaultChecked={!!filters.match}
              />
              Shared interests only
            </label>
            <button className="primary">Apply filters</button>
            <button
              type="button"
              className="text"
              onClick={() => {
                apply(empty);
                set(false);
              }}
            >
              Reset filters
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
