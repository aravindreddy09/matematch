import { Link, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { Pencil, Trash2, Plus } from "lucide-react";
import { Input, Photos } from "../components/UI";
import { api, useApp, types, money, residentCount } from "../api";
export default function Connect() {
  const { listings, user, refresh, notify, feedReady, feedError } = useApp();
  const [params, setParams] = useSearchParams();
  const mine = params.get("tab") === "mine",
    own = listings.filter((a) => a.owner === user._id);
  const editing = own.find((a) => a._id === params.get("edit"));
  async function manage(ad, remove) {
    if (remove && !confirm("Delete “" + ad.title + "”?")) return;
    try {
      await api(
        "/ads/" + ad._id,
        remove ? "DELETE" : "PUT",
        remove ? undefined : { active: !ad.active },
      );
      await refresh();
      notify(remove ? "Ad deleted" : "Availability updated");
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <div className="narrow">
      <h1>Connect</h1>
      <div className="tabs">
        <button
          className={!mine ? "selected" : ""}
          onClick={() => setParams({})}
        >
          Post ad
        </button>
        <button
          className={mine ? "selected" : ""}
          onClick={() => setParams({ tab: "mine" })}
        >
          My ads ({own.length})
        </button>
      </div>
      {mine ? (
        <div className="stack">
          {!own.length && (
            <div className="panel center">
              <h2>No ads yet</h2>
              <p>Share a room or post what you’re looking for.</p>
              <Link className="text" to="/connect">
                <Plus />
                Post ad
              </Link>
            </div>
          )}
          {own.map((a) => (
            <section className="panel" key={a._id}>
              <span className={"badge " + (a.active ? "mint" : "peach")}>
                {a.active ? "Active" : "Unavailable"}
              </span>
              <h2>{a.title}</h2>
              <p>
                {a.type} · {a.city} · {money(a.rent)}
                {a.type === types[0] && " · " + residentCount(a)}
              </p>
              <div className="row wrap">
                <button
                  className="outline"
                  onClick={() => setParams({ edit: a._id })}
                >
                  <Pencil />
                  Edit
                </button>
                <button className="outline" onClick={() => manage(a, false)}>
                  {a.active ? "Mark unavailable" : "Publish again"}
                </button>
                <button
                  className="icon danger"
                  aria-label="Delete ad"
                  onClick={() => manage(a, true)}
                >
                  <Trash2 />
                </button>
              </div>
            </section>
          ))}
        </div>
      ) : params.has("edit") && !editing ? (
        feedError ? (
          <button className="outline" onClick={refresh}>Retry loading ads</button>
        ) : feedReady ? (
          <p>This ad is unavailable. <Link to="/connect?tab=mine">View my ads</Link></p>
        ) : (
          <p>Looking up your ad…</p>
        )
      ) : (
        <AdForm
          key={editing?._id || "new"}
          ad={editing}
          done={() => setParams({ tab: "mine" })}
        />
      )}
    </div>
  );
}
function AdForm({ ad = {}, done }) {
  const { refresh, notify } = useApp(),
    [photos, setPhotos] = useState(ad.photos || []),
    [type, setType] = useState(ad.type || types[0]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const room = type === types[0];
  const [count, setCount] = useState(ad.residents?.length ?? "");
  const [residents, setResidents] = useState(ad.residents || []);
  function updateResident(index, key, value) {
    setResidents(previous => {
      const next = [...previous];
      next[index] = { ...next[index], [key]: value };
      return next;
    });
  }
  async function save(e) {
    e.preventDefault();
    if (e.currentTarget.querySelector("input[type=file]:disabled"))
      return setError("Wait for your upload to finish.");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      await api(ad._id ? "/ads/" + ad._id : "/ads", ad._id ? "PUT" : "POST", {
        ...data,
        rent: Number(data.rent),
        residents: room && count !== ""
          ? Array.from({ length: Number(count) }, (_, i) => residents[i] || {})
          : null,
        photos,
        type,
      });
      await refresh();
      done();
      notify(ad._id ? "Ad updated" : "Ad published");
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="panel stack" onSubmit={save}>
      <h2>{ad._id ? "Edit listing" : "Create a listing"}</h2>
      <label>
        Listing type
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <Input
        name="title"
        label="Title"
        placeholder={room ? "Private room in a 2BHK" : "Looking for a flatmate"}
        maxLength={100}
        required
        defaultValue={ad.title}
      />
      <div className="split">
        <Input
          name="city"
          label="City"
          maxLength={80}
          defaultValue={ad.city}
          required
        />
        <Input
          name="area"
          label="Locality"
          maxLength={80}
          required
          defaultValue={ad.area}
        />
      </div>
      <div className="split">
        <Input
          name="rent"
          label={room ? "Rent per person (₹/month)" : "Budget (₹/month)"}
          type="number"
          min="1"
          max="1000000"
          required
          defaultValue={ad.rent}
        />
        <label>
          Room type
          <select name="room" defaultValue={ad.room}>
            <option>Private</option>
            <option>Shared</option>
            {!room && <option>Either</option>}
          </select>
        </label>
      </div>
      <Input
        label={room ? "Available from" : "Move-in date"}
        type="date"
        name="available"
        defaultValue={ad.available}
      />
      <label>
        Roommate gender preference
        <select name="genderPreference" defaultValue={ad.genderPreference || "No preference"}>
          <option>No preference</option>
          <option>Male</option>
          <option>Female</option>
          <option>Non-binary</option>
        </select>
      </label>
      {room && (
        <div className="household stack">
          <label>
            How many people already live in the flat?
            <input type="number" min="0" max="30" value={count}
              placeholder="Not specified" onChange={e => setCount(e.target.value)} />
            <small>Include yourself if you live here. Enter 0 for an empty flat.</small>
          </label>
          {count > 0 && count <= 30 && (
            <>
              <small>Details are optional and visible to members. Ask each person first and leave out contact details.</small>
              {Array.from({ length: Number(count) }, (_, i) => (
                <details key={i}>
                  <summary>Resident {i + 1} {residents[i]?.nickname}</summary>
                  <div className="stack">
                    {[
                      ["nickname", "Nickname", "e.g. Sam", 30],
                      ["work", "Work or studies", "e.g. Graduate student", 60],
                      ["routine", "Routine and living habits", "e.g. Works nights, enjoys cooking", 160],
                    ].map(([key, label, placeholder, limit]) => (
                      <label key={key}>{label}
                        <input placeholder={placeholder} maxLength={limit}
                          value={residents[i]?.[key] || ""}
                          onChange={e => updateResident(i, key, e.target.value)} />
                      </label>
                    ))}
                  </div>
                </details>
              ))}
            </>
          )}
        </div>
      )}
      <Input
        label="Roommate preferences"
        name="preference"
        placeholder="e.g. Early riser, non-smoker"
        maxLength={80}
        defaultValue={ad.preference}
      />
      <label>
        Details
        <textarea
          name="details"
          maxLength={800}
          required
          defaultValue={ad.details}
          placeholder="Describe the space, amenities or what you need"
        />
      </label>
      <div>
        <b>Photos</b>
        <p>Up to 4 photos · JPG, PNG or WebP · 5 MB each</p>
        <Photos value={photos} change={setPhotos} />
      </div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      <button disabled={busy} className="primary">
        {ad._id ? "Save changes" : "Publish ad"}
      </button>
    </form>
  );
}
