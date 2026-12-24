import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  MapPin,
  Sparkles,
  ArrowUpRight,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, money, useApp, types, shared } from "../api";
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
  const common = shared(user, person);
  const photo = ad.photos[0] || person.avatar;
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
      <button
        className="picture"
        aria-label={"Open " + ad.title}
        onClick={() => set(true)}
      >
        {photo ? (
          <img alt={room ? "Room" : "Member"} src={photo} />
        ) : (
          <>
            <Avatar person={person} />
            <b>{person.name}</b>
            <small>{person.work}</small>
          </>
        )}
      </button>
      <div className="summary">
        <div className="row between">
          <div className="row wrap">
            <span className={"badge " + (room ? "mint" : "peach")}>
              {ad.type}
            </span>
            {!own && common.length > 0 && (
              <span className="match">
                <Sparkles />
                {common.length} in common
              </span>
            )}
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
      {details && (
        <Modal title={ad.type} close={() => set(false)}>
          {!!ad.photos.length && (
            <div className="gallery">
              <img src={ad.photos[index] || ad.photos[0]} alt="Listing photo" />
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
          {ad.preference && <p>Preferences · {ad.preference}</p>}
          <hr />
          <div className="row">
            <Avatar person={person} />
            <div>
              <b>{person.name}</b>{" "}
              {person.demo && <small>Sample profile</small>}
              <div className="muted">
                {[person.work, person.schedule, person.habits]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
          </div>
          <p>{person.bio}</p>
          {!own && common.length > 0 && (
            <p className="match">
              <Sparkles />
              You both like {common.join(", ")}
            </p>
          )}
          {own ? (
            <Link to="/connect?tab=mine" className="primary">
              Manage my ads
            </Link>
          ) : (
            <Link
              to={"/chats/" + person._id}
              state={{ title: ad.title }}
              className="primary"
            >
              <MessageCircle />
              Message {person.name.split(" ")[0]}
            </Link>
          )}
        </Modal>
      )}
    </article>
  );
}
