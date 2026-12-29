import PhotoButton, { portraits } from "./PhotoButton";
import Comparison from "./Comparison";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  MapPin,
  Sparkles,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, money, useApp, types, residentCount } from "../api";
import { Avatar, Modal } from "./UI";
export default function AdCard({ ad }) {
  const { user, members, enter, notify } = useApp();
  const [details, set] = useState(false),
    [index, move] = useState(0);
  const person = members[ad.owner],
    own = ad.owner === user._id,
    saved = user.saved.includes(ad._id),
    room = ad.type === types[0];
  if (!person) return null;
  const people = portraits(person);
  const previews = ad.photos.length ? ad.photos : people;
  async function bookmark() {
    try {
      enter(await api("/saved/" + ad._id, "PUT", { saved: !saved }));
      notify(saved ? "Removed from saved" : "Listing saved");
    } catch (e) {
      notify(e.message);
    }
  }
  const amount = (
    <div className="amount">
      {!room && <small>Budget </small>}
      {money(ad.rent)}
      <small> / month</small>
    </div>
  );
  const place = (
    <p className="row muted">
      <MapPin />
      {ad.area}, {ad.city}
    </p>
  );
  return (
    <article className="card">
      {previews.length ? (
        <PhotoButton className="picture" photos={previews}
          label={ad.photos.length ? ad.title : person.name} />
      ) : (
        <button className="picture" aria-label={"Open " + ad.title} onClick={() => set(true)}>
          <Avatar person={person} />
          <b>{person.name}</b>
          <small>{person.work}</small>
        </button>
      )}
      <div className="summary">
        <div className="row between">
          <div className="row wrap">
            <span className={"badge " + (room ? "mint" : "peach")}>
              {ad.type}
            </span>

          </div>
          <button
            className="icon save"
            aria-label={saved ? "Unsave listing" : "Save listing"}
            aria-pressed={saved}
            onClick={bookmark}
          >
            <Bookmark fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
        <h2>
          <button onClick={() => set(true)}>{ad.title}</button>
        </h2>
        {place}
        {room && <div><span className="badge mint">{residentCount(ad)}</span></div>}
        <div className="facts">
          {ad.room === "Either" ? "Any room" : ad.room + " room"} · {ad.details}
        </div>
        <div className="row between wrap">
          {amount}
          <button className="text" onClick={() => set(true)}>
            View details <ArrowUpRight />
          </button>
        </div>
      </div>
      {details === "compare" ? (
        <Modal key="compare" title="Match percentage" close={() => set(false)}>
          <Comparison user={user} person={person} title={ad.title} back={() => set(true)} />
        </Modal>
      ) : details && (
        <Modal title={ad.type} close={() => set(false)}>
          {!!ad.photos.length && (
            <div className="gallery">
              <PhotoButton photos={ad.photos} index={ad.photos[index] ? index : 0} label={ad.title} />
              {ad.photos.length > 1 && (
                <>
                  <button
                    className="icon"
                    onClick={() =>
                      move((index + ad.photos.length - 1) % ad.photos.length)
                    }
                    aria-label="Previous"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    className="icon"
                    onClick={() => move((index + 1) % ad.photos.length)}
                    aria-label="Next"
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
            </div>
          )}
          <h2>{ad.title}</h2>
          {place}
          {amount}
          <p>
            {ad.room === "Either" ? "Any room" : ad.room + " room"}
            {ad.available && " · From " + ad.available}
          </p>
          <p>{ad.details}</p>
          <p>Roommate gender preference: {ad.genderPreference || "No preference"}</p>
          {ad.preference && <p>Preferences · {ad.preference}</p>}
          {room && ad.residents && (
            <div className="household">
              <strong>{residentCount(ad)}</strong>
              {ad.residents.map(({ nickname, work, routine }, i) =>
                (nickname || work || routine) ? (
                  <div className="resident" key={i}>
                    <b>{nickname || "Resident " + (i + 1)}</b>
                    {work && <div>{work}</div>}
                    {routine && <div className="muted">{routine}</div>}
                  </div>
                ) : null
              )}
            </div>
          )}
          {people.length > 0 && (
            <div className="poster-photos">
              <h3>Photos of {person.name}</h3>
              <div className="row wrap">
                {people.map((url, i) => (
                  <PhotoButton key={url} photos={people} index={i} label={person.name} />
                ))}
              </div>
            </div>
          )}
          {own ? (
            <Link to="/connect?tab=mine" className="primary">
              Manage my ads
            </Link>
          ) : (
            <button className="primary" onClick={() => set("compare")}>
              <Sparkles /> Match percentage
            </button>
          )}
        </Modal>
      )}
    </article>
  );
}
