import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bookmark, Heart, LogOut, SquarePlus, Pencil } from "lucide-react";
import { Input, Avatar, Photos } from "../components/UI";
import { api, useApp } from "../api";
export default function Account({ setup = false }) {
  const { user, profile, enter, notify } = useApp();
  const [edit, set] = useState(setup),
    [avatar, setAvatar] = useState(user.avatar ? [user.avatar] : []);
  const navigate = useNavigate();
  async function save(e) {
    e.preventDefault();
    if (e.currentTarget.querySelector("input[type=file]:disabled"))
      return notify("Wait for the photo to finish uploading.");
    try {
      await profile({
        ...Object.fromEntries(new FormData(e.currentTarget)),
        avatar: avatar[0] || "",
      });
      notify("Profile saved");
      if (setup) navigate("/interests");
      else set(false);
    } catch (e) {
      notify(e.message);
    }
  }
  async function logout() {
    try {
      await api("/logout", "POST");
      enter(null);
      navigate("/login");
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <div className="narrow">
      <h1>{setup ? "Set up your profile" : "Account"}</h1>
      <p>
        {edit
          ? "Share what you’d like future roommates to know. Your phone and email stay private."
          : user.demo
            ? "Demo account · Use sample information only."
            : "Your profile and preferences."}
      </p>
      {edit ? (
        <form className="panel stack" onSubmit={save}>
          <Photos max={1} value={avatar} change={setAvatar} />
          <Input
            label="Full name"
            name="name"
            required
            maxLength={60}
            defaultValue={user.name}
          />
          <div className="split">
            {[
              ["city", "City"],
              ["nativePlace", "Hometown"],
              ["work", "Occupation or studies"],
              ["gender", "Gender (optional)"],
              ["habits", "Living habits"],
            ].map(([name, label]) => (
              <Input
                key={name}
                name={name}
                label={label}
                maxLength={80}
                defaultValue={user[name]}
                required={name === "city"}
              />
            ))}
            <label>
              Daily routine
              <select name="schedule" defaultValue={user.schedule}>
                <option value="">Choose a routine</option>
                <option>Early riser</option>
                <option>Night owl</option>
                <option>Flexible</option>
              </select>
            </label>
          </div>
          <label>
            About me
            <textarea name="bio" defaultValue={user.bio} maxLength={500} />
          </label>
          <button className="primary">
            {setup ? "Continue to interests" : "Save profile"}
          </button>
          {setup ? (
            <Link className="text" to="/">
              Skip for now
            </Link>
          ) : (
            <button type="button" onClick={() => set(false)}>
              Cancel
            </button>
          )}
        </form>
      ) : (
        <div className="stack">
          <section className="panel">
            <div className="row between wrap">
              <div className="row">
                <Avatar person={user} />
                <div>
                  <h2>{user.name}</h2>
                  <small>
                    {user.email} {user.phone}
                  </small>
                </div>
              </div>
              <button
                className="outline"
                onClick={() => {
                  setAvatar(user.avatar ? [user.avatar] : []);
                  set(true);
                }}
              >
                <Pencil />
                Edit profile
              </button>
            </div>
            <p>
              {[
                user.work,
                user.city,
                user.nativePlace && "From " + user.nativePlace,
                user.gender,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p>{user.bio}</p>
            <p>{[user.schedule, user.habits].filter(Boolean).join(" · ")}</p>
            <div className="row wrap">
              {user.interests.map((i) => (
                <span className="chip selected" key={i}>
                  {i}
                </span>
              ))}
            </div>
          </section>
          <section className="panel">
            <Link to="/interests" className="option">
              <Heart />
              Interests & hobbies
            </Link>
            <Link to="/saved" className="option">
              <Bookmark />
              Saved listings
            </Link>
            <Link to="/connect?tab=mine" className="option">
              <SquarePlus />
              My ads
            </Link>
            <button className="option danger" onClick={logout}>
              <LogOut />
              Log out
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
