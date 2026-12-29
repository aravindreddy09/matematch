import { useState } from "react";
import { Check, Moon, Globe, Sparkles, LockKeyhole } from "lucide-react";
import { useApp } from "../api";
import { Photos } from "../components/UI";
const personal = { alcohol: "Alcohol use", smoking: "Smoking", healthIssues: "Major health issues" };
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
const preferences = [
  ["schedule", "Sleep routine", ["Early riser", "Night owl", "Flexible", "Shift work"]],
  ["food", "Food habits", ["Vegetarian", "Vegan", "Non-vegetarian", "Eggetarian", "Pescatarian", "No preference"]],
  ["cleanliness", "Hygiene & cleaning", ["Clean after every use", "Daily tidy-up", "Weekly cleaning", "Flexible"]],
  ["noise", "Noise at home", ["Quiet most of the time", "Quiet at night", "Comfortable with music", "Flexible"]],
  ["guests", "Guests", ["Prefer no guests", "Ask first", "Weekends only", "Guests welcome"]],
];

export default function About() {
  const { user, profile, notify } = useApp();
  const [selected, set] = useState(user.interests);
  const [photos, setPhotos] = useState(user.profilePhotos || []);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function save(event) {
    event.preventDefault();
    if (event.currentTarget.querySelector("input[type=file]:disabled"))
      return notify("Wait for your photos to finish uploading.");
    const data = new FormData(event.currentTarget);
    const fields = Object.fromEntries(data);
    delete fields.sharePersonal;
    if (!user.demo) fields.sharePersonal = data.getAll("sharePersonal");
    fields.age = fields.age === "" ? "" : Number(fields.age);
    fields.profilePhotos = photos;
    setStatus("");
    setBusy(true);
    try {
      const submitted = { ...fields, interests: selected };
      const saved = await profile(submitted);
      const incomplete = Object.entries(submitted).some(([key, value]) => {
        const expected = typeof value === "string" ? value.trim() : value;
        const normalized = key === "instagram" ? expected.replace(/^@/, "") : expected;
        return JSON.stringify(saved[key]) !== JSON.stringify(normalized);
      });
      if (incomplete) {
        setStatus("Some details were not saved. Restart the MateMatch server and try saving again.");
        return;
      }
      setStatus("About saved.");
    } catch (e) {
      setStatus(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="narrow">
      <h1>About</h1>
      <p>All fields are optional. Signed-in members can see your age, photos and other answers. You choose what to share from Personal.</p>
      <form className="stack about" onChange={() => setStatus("")} onSubmit={save}>
        <section className="panel stack">
          <h2><Globe /> Background & contact</h2>
          <label>Gender (optional)
            <input name="gender" defaultValue={user.gender} maxLength={80}
              placeholder="Enter your gender" />
          </label>
          <label>Age
            <input type="number" name="age" min="1" max="120" defaultValue={user.age} />
          </label>
          <div>
            <h3>Photos of yourself</h3>
            <Photos value={photos} change={value => { setStatus(""); setPhotos(value); }} />
            <small>Add up to four photos for your comparison profile. Your account avatar stays separate.</small>
          </div>
          <div className="split">
            <label>Native place
              <input name="nativePlace" defaultValue={user.nativePlace} maxLength={80} placeholder="Your hometown" />
            </label>
            <label>Languages spoken
              <input name="languages" defaultValue={user.languages} maxLength={80} placeholder="Telugu, Hindi, English" />
            </label>
          </div>
          <label>Work or studies
            <input
              name="work"
              defaultValue={user.work}
              maxLength={80}
              placeholder="Software engineer, student, freelancer"
            />
          </label>
          <label>Instagram ID
            <input name="instagram" defaultValue={user.instagram} maxLength={31} placeholder="@username" autoCapitalize="none" spellCheck={false} />
            <small>Leave blank to keep your handle private.</small>
          </label>
        </section>
        <section className="panel stack">
          <h2><LockKeyhole /> Personal</h2>
          {user.demo ? (
            <small>Sign in with your own account to add private details. This demo account is shared.</small>
          ) : (
            <>
              <small>Private by default. Select below what other signed-in members can see.</small>
              <div className="split">
                {["alcohol", "smoking"].map((name) => (
                  <label key={name}>
                    {name === "alcohol" ? "Alcohol use" : "Smoking"}
                    <select name={name} defaultValue={user[name] || ""}>
                      <option value="">Prefer not to say</option>
                      <option>Never</option>
                      <option>Occasionally</option>
                      <option>Regularly</option>
                      <option>Formerly</option>
                    </select>
                  </label>
                ))}
              </div>
              <label>
                Major health issues
                <textarea name="healthIssues" defaultValue={user.healthIssues}
                  rows={4} maxLength={500} autoComplete="off" />
                <small>Up to 500 characters. Clear the box and save to remove your note.</small>
              </label>
              <fieldset className="sharing stack">
                <legend>Share with all signed-in members</legend>
                {Object.entries(personal).map(([key, label]) => (
                  <label key={key} className="row">
                    <input type="checkbox" name="sharePersonal" value={key}
                      defaultChecked={user.sharePersonal?.includes(key)} />
                    {label}
                  </label>
                ))}
                <small>Shared alcohol and smoking answers count toward your match. Health notes are for reading only. Uncheck and save to stop sharing.</small>
              </fieldset>
            </>
          )}
        </section>
        <section className="panel stack">
          <h2><Moon /> Life at home</h2>
          <div className="split">
            {preferences.map(([name, label, choices]) => (
              <label key={name}>{label}
                <select name={name} defaultValue={user[name] || ""}>
                  <option value="">Prefer not to say</option>
                  {user[name] && !choices.includes(user[name]) && <option>{user[name]}</option>}
                  {choices.map(choice => <option key={choice}>{choice}</option>)}
                </select>
              </label>
            ))}
          </div>
        </section>
      <section className="panel stack">
        <h2><Sparkles /> Interests & hobbies</h2>
        {Object.entries(groups).map(([title, items]) => (
          <div key={title}>
            <h3>{title}</h3>
            <div className="row wrap">
              {items.map((i) => {
                const on = selected.includes(i);
                return (
                  <button
                    type="button"
                    key={i}
                    className={"chip " + (on ? "selected" : "")}
                    aria-pressed={on}
                    onClick={() => {
                      setStatus("");
                      set(
                        on ? selected.filter((x) => x !== i) : [...selected, i],
                      );
                    }}
                  >
                    {on && <Check />}
                    {i}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>
        <section className="panel stack">
          <h2><label htmlFor="about-bio">About me</label></h2>
          <textarea
            id="about-bio"
            name="bio"
            rows={6}
            defaultValue={user.bio}
            maxLength={500}
            aria-describedby="bio-hint"
          />
          <small id="bio-hint">
            Describe your personality, daily life, or what you look for in a roommate. Up to 500 characters.
          </small>
        </section>
        {status && <div role="status" className={status === "About saved." ? "match" : "error"}>{status}</div>}
        <button className="primary" disabled={busy}>
          {busy ? "Saving..." : "Save About"}
        </button>
      </form>
    </div>
  );
}
