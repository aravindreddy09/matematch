import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, MessageCircle } from "lucide-react";
import { useApp, shared } from "../api";
import { Avatar } from "../components/UI";
const groups = {
  "Sport & outdoors": [
    "Cricket",
    "Fitness",
    "Football",
    "Badminton",
    "Travel",
    "Cycling",
    "Yoga",
  ],
  "Arts & entertainment": [
    "Music",
    "Movies",
    "Art",
    "Gaming",
    "Reading",
    "Photography",
    "Dance",
  ],
  "Everyday life": [
    "Cooking",
    "Technology",
    "Gardening",
    "Pets",
    "Coffee",
    "Study groups",
  ],
};
export default function Interests() {
  const { user, profile, notify, members } = useApp();
  const [selected, set] = useState(user.interests);
  const similar = Object.values(members)
    .filter((x) => x._id !== user._id)
    .map((p) => ({ p, same: shared(user, p) }))
    .filter((x) => x.same.length)
    .sort((a, b) => b.same.length - a.same.length);
  async function save() {
    try {
      await profile({ interests: selected });
      notify("Interests saved. Matches updated.");
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <div className="narrow">
      <h1>Interests & hobbies</h1>
      <p>
        Pick the things you enjoy. More shared interests put a roommate higher
        on your list.
      </p>
      <section className="panel stack">
        {Object.entries(groups).map(([title, items]) => (
          <div key={title}>
            <h3>{title}</h3>
            <div className="row wrap">
              {items.map((i) => {
                const on = selected.includes(i);
                return (
                  <button
                    key={i}
                    className={"chip " + (on ? "selected" : "")}
                    aria-pressed={on}
                    onClick={() =>
                      set(
                        on ? selected.filter((x) => x !== i) : [...selected, i],
                      )
                    }
                  >
                    {on && <Check />}
                    {i}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <button className="primary" onClick={save}>
          Save interests ({selected.length})
        </button>
      </section>
      <h2 className="space">People who share your interests</h2>
      {!similar.length && (
        <p>No shared interests yet. Save your choices to see matches.</p>
      )}
      <div className="stack">
        {similar.map(({ p, same }) => (
          <section className="panel" key={p._id}>
            <div className="row between wrap">
              <div className="row">
                <Avatar person={p} />
                <div>
                  <b>{p.name}</b>
                  <div className="muted">
                    {[p.city, p.work, p.schedule].filter(Boolean).join(" · ")}
                  </div>
                </div>
              </div>
              <Link className="outline" to={"/chats/" + p._id}>
                <MessageCircle />
                Chat
              </Link>
            </div>
            <p>{p.bio}</p>
            <b className="match">
              {same.length} in common · {same.join(", ")}
            </b>
          </section>
        ))}
      </div>
    </div>
  );
}
