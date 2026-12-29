import { useState, useEffect, useRef } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { ArrowLeft, Send, Check, CheckCheck } from "lucide-react";
import { useApp, time, api } from "../api";
import { Avatar } from "../components/UI";
function Receipt({ message }) {
  const status = message.read ? "Read" : message.delivered ? "Delivered" : "Sent";
  const Icon = status === "Sent" ? Check : CheckCheck;
  return (
    <span className={"receipt " + status.toLowerCase()} role="img" aria-label={status} title={status}>
      <Icon aria-hidden="true" />
    </span>
  );
}

export default function Chats() {
  const { user, members, messages } = useApp(),
    { id } = useParams();
  const recent = new Map();
  for (const m of messages.slice().reverse()) {
    const key = m.to === user._id ? m.from : m.to;
    if (!recent.has(key) && members[key]) recent.set(key, m);
  }
  return (
    <>
      <h1>Chats</h1>
      <section className={"chatbox " + (id ? "talking" : "")}>
        <div className="threads">
          <h3>Conversations</h3>
          {Array.from(recent, ([key, m]) => (
            <Link
              className={"option " + (id === key ? "selected" : "")}
              key={key}
              to={"/chats/" + key}
            >
              <Avatar person={members[key]} />
              <div>
                <b>{members[key].name}</b>
                <small>{m.from === user._id && <Receipt message={m} />}{m.text}</small>
              </div>
              {m.to === user._id && !m.read && <i />}
            </Link>
          ))}
          {!recent.size && (
            <p>
              Open a listing or a match to start a chat.{" "}
              <Link to="/">Find a roommate</Link>
            </p>
          )}
        </div>
        {members[id] && id !== user._id ? (
          <Thread key={id} person={members[id]} />
        ) : (
          <div className="center blank">
            {id ? (
              <Link to="/chats">Back to chats</Link>
            ) : (
              "Select a conversation to read messages."
            )}
          </div>
        )}
      </section>
    </>
  );
}
function Thread({ person }) {
  const { messages, read, notify, user } = useApp(),
    { state } = useLocation();
  const [draft, set] = useState(
      state?.title ? "Hi! I’m interested in “" + state.title + "”. " : "",
    ),
    [busy, wait] = useState(false);
  const list = messages.filter(
    (m) => m.to === person._id || m.from === person._id,
  );

  const scroll = useRef(null);
  useEffect(() => {
    scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [list.length]);
  useEffect(() => {
    const ids = messages.filter(m => m.from === person._id && m.to === user._id && !m.read)
      .slice(0, 500).map(m => m._id);
    if (!ids.length) return;
    function markRead() {
      if (document.visibilityState !== "visible" || !scroll.current?.getClientRects().length) return;
      api("/receipts", "PUT", { ids, status: "read" })
        .then(read)
        .catch(e => notify(e.message));
    }
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [messages, person._id, user._id, read, notify]);
  async function send(e) {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    wait(true);
    try {
      await api("/messages/" + person._id, "POST", { text: draft });
      set("");
      await read();
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="thread">
      <div className="row">
        <Link className="icon" to="/chats" aria-label="Back">
          <ArrowLeft />
        </Link>
        <Avatar person={person} />
        <div>
          <b>{person.name}</b>
          <small>{person.demo ? "Sample account" : person.city}</small>
        </div>
      </div>
      <div ref={scroll} className="history">
        {!list.length && (
          <p>Say hello to {person.name}. Keep personal details private.</p>
        )}
        {list.map((m) => (
          <div
            className={"bubble " + (m.from === user._id ? "mine" : "")}
            key={m._id}
          >
            {m.text}
            <small>{time(m.created)} {m.from === user._id && <Receipt message={m} />}</small>
          </div>
        ))}
      </div>
      <form className="row" onSubmit={send}>
        <input
          aria-label="Message"
          placeholder="Write a message…"
          value={draft}
          disabled={busy}
          onChange={(e) => set(e.target.value)}
          maxLength={1200}
        />
        <button
          className="primary"
          disabled={busy || !draft.trim()}
          aria-label="Send message"
        >
          <Send />
        </button>
      </form>
    </div>
  );
}
