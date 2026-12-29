import PhotoButton, { portraits } from "./PhotoButton";
import { Link } from "react-router-dom";
import { ChevronLeft, MessageCircle } from "lucide-react";
import { Avatar } from "./UI";
import { categories, compareProfiles, visibleAnswer } from "../compatibility";

const sections = [
  ["Background", [["age", "Age"], ["gender", "Gender"], ["city", "City"], ["nativePlace", "Native place"],
    ["work", "Work or studies"], ["languages", "Languages"]]],
  ["Life at home", [...categories.filter(([key]) => !["age", "alcohol", "smoking", "languages", "interests"].includes(key)),
    ["habits", "Living habits"]]],
  ["Personal", [["alcohol", "Alcohol use"], ["smoking", "Smoking"], ["healthIssues", "Major health issues"]]],
  ["Interests & hobbies", [["interests", "Interests"]]],
  ["About & contact", [["bio", "About me"], ["instagram", "Instagram"]]],
];

function display(person, key) {
  const value = visibleAnswer(person, key);
  if (Array.isArray(value)) return value.join(", ");
  return key === "instagram" && value ? "@" + value : value;
}

export default function Comparison({ user, person, title, back }) {
  const { shared, count, percent } = compareProfiles(user, person);
  const common = categories.filter(([key]) => shared[key]);
  return (
    <div className="comparison">
      <button className="text" onClick={back}><ChevronLeft /> Back to listing</button>
      <div className="pair names">
        {[user, person].map(p => (
          <div key={p._id}>
            {p.avatar ? (
              <PhotoButton photos={portraits(p)} label={p.name}>
                <Avatar person={p} />
              </PhotoButton>
            ) : <Avatar person={p} />}
            <strong>{p === user ? "You" : p.name}</strong>
            <small>{p === user ? p.name : p.demo ? "Sample profile" : ""}</small>
          </div>
        ))}
      </div>
      <div className="pair profile-pictures">
        {[user, person].map(p => (
          <div key={p._id}>
            {p.profilePhotos?.length ? p.profilePhotos.map((url, i) => (
              <PhotoButton key={url} photos={p.profilePhotos} index={i} label={p.name} />
            )) : <small>No photos added</small>}
          </div>
        ))}
      </div>
      {sections.map(([heading, fields]) => {
        return (
          <div className="comparison-group" key={heading}>
            <h3>{heading}</h3>
            {fields.map(([key, label]) => (
              <div className="pair" key={key}>
                {[user, person].map(p => (
                  <div key={p._id}>
                    <strong>{label}</strong>
                    {display(p, key) || "Not shared"}
                  </div>
                ))}
              </div>
            ))}
          </div>
        );
      })}
      <div className="match-total">
        {count ? (
          <>
            <strong>{percent}% match</strong>
            <progress max="100" value={percent} aria-label="Match percentage" />
            <div>Based on {count} {count === 1 ? "category" : "categories"} you both answered.</div>
            <small>Only answers both members share count. Age matches exactly. Health notes and photos never count. Languages and interests use shared choices divided by all distinct choices.</small>
          </>
        ) : (
          <>No comparable answers yet. Both profiles need at least one answer in the same scored category.</>
        )}
      </div>
      <div className="common-details">
        <h3>What you have in common</h3>
        {common.length ? (
          <dl>
            {common.map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{shared[key].map(item => item[0].toUpperCase() + item.slice(1)).join(", ")}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>{count ? "No shared answers in the compared categories." : "Shared answers will appear here when both profiles have comparable details."}</p>
        )}
      </div>
      <Link to={"/chats/" + person._id} state={{ title }} className="primary">
        <MessageCircle /> Message {person.name.split(" ")[0]}
      </Link>
    </div>
  );
}
