import { useState, useEffect, useCallback, useRef } from "react";
import {
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  House,
  MessagesSquare,
  Heart,
  SquarePlus,
  UserRound,
  MapPin,
  ChevronDown,
  Bell,
  Bookmark,
} from "lucide-react";
import { Context, api, time } from "./api";
import { Logo, Modal, Avatar } from "./components/UI";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Chats from "./pages/Chats";
import Connect from "./pages/Connect";
import Account from "./pages/Account";
import About from "./pages/About";
const nav = [
  ["/", "Home", House],
  ["/chats", "Chats", MessagesSquare],
  ["/about", "About", Heart],
  ["/connect", "Connect", SquarePlus],
  ["/account", "Account", UserRound],
];
export default function App() {
  const [session, setSession] = useState(null),
    [err, setErr] = useState("");
  useEffect(() => {
    api("/session")
      .then(setSession)
      .catch(() =>
        setErr("Could not reach MateMatch. Check the server and reload."),
      );
    function expire() {
      setSession((s) => ({ ...s, user: null }));
    }
    window.addEventListener("expired", expire);
    return () => window.removeEventListener("expired", expire);
  }, []);
  if (!session) return <p className="center">{err || "Opening MateMatch…"}</p>;
  const enter = (user) => setSession({ ...session, user });
  if (!session.user)
    return (
      <Routes>
        {["login", "register", "reset"].map((mode) => (
          <Route
            path={"/" + mode}
            key={mode}
            element={
              <Login key={mode} mode={mode} demo={session.demo} enter={enter} />
            }
          />
        ))}
        <Route path="*" element={<Navigate replace to="/login" />} />
      </Routes>
    );
  return <Workspace user={session.user} enter={enter} />;
}
function Workspace({ user, enter }) {
  const [feed, setFeed] = useState(null),
    [feedError, setFeedError] = useState(false),
    [messages, setMessages] = useState([]);
  const [popup, setPopup] = useState(""),
    [city, setCity] = useState(""),
    [toast, setToast] = useState("");
  const navigate = useNavigate(),
    { pathname } = useLocation();
  const timer = useRef(),
    seq = useRef(0);
  const notify = useCallback((text) => {
    setToast(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 3600);
  }, []);
  const refresh = useCallback(
    () =>
      api("/feed")
        .then((data) => {
          setFeed(data);
          setFeedError(false);
        })
        .catch((e) => {
          setFeedError(true);
          notify(e.message);
        }),
    [notify],
  );
  const read = useCallback(async () => {
    const id = ++seq.current;
    try {
      const list = await api("/messages");
      if (seq.current !== id) return;
      setMessages(list);
      const ids = list.filter(m => m.to === user._id && !m.read && !m.delivered)
        .slice(0, 500).map(m => m._id);
      if (ids.length) await api("/receipts", "PUT", { ids, status: "delivered" });
    } catch (e) {
      notify(e.message);
    }
  }, [notify, user._id]);
  useEffect(() => {
    refresh();
    setPopup("");
    window.scrollTo(0, 0);
  }, [pathname, refresh]);
  useEffect(() => {
    read();
    const t = setInterval(read, 3000),
      f = setInterval(refresh, 15000);
    return () => {
      clearInterval(t);
      clearInterval(f);
      clearTimeout(timer.current);
    };
  }, [read, refresh]);
  const members = Object.fromEntries(
    [...(feed?.members ?? []), user].map((p) => [p._id, p]),
  );
  const unread = messages.filter(
    (m) => m.to === user._id && !m.read && members[m.from],
  );
  const cities = [
    ...new Set(feed?.listings.filter((a) => a.active).map((a) => a.city)),
  ];
  const profile = async (data) => {
    const result = await api("/profile", "PUT", data);
    enter(result);
    return result;
  };
  return (
    <Context.Provider
      value={{
        user,
        enter,
        city,
        setCity,
        notify,
        members,
        listings: feed?.listings ?? [],
        feedReady: !!feed,
        feedError,
        messages,
        refresh,
        read,
        profile,
      }}
    >
      <header>
        <div className="bar">
          <Link to="/">
            <Logo />
          </Link>
          <button className="city" onClick={() => setPopup("Location")}>
            <MapPin />
            <span>{city || "All cities"}</span>
            <ChevronDown />
          </button>
          <div className="row">
            <NavLink className="icon" to="/saved" aria-label="Saved listings">
              <Bookmark />
            </NavLink>
            <button
              className="icon"
              aria-label="Notifications"
              onClick={() => setPopup("Notifications")}
            >
              <Bell />
              {!!unread.length && <i />}
            </button>
            <Link className="me" aria-label="Profile" to="/account">
              <Avatar person={user} />
            </Link>
          </div>
        </div>
      </header>
      <main className="container">
        {user.demo && <p className="badge peach">Shared demo account. Use fictional details and photos only.</p>}
        <Routes>
          <Route path="/" element={<Home key="home" />} />
          <Route path="/saved" element={<Home key="saved" saved />} />
          <Route path="/chats/:id?" element={<Chats />} />
          <Route path="/interests" element={<Navigate replace to="/about" />} />
          <Route path="/about" element={<About />} />
          <Route path="/connect" element={<Connect />} />
          <Route path="/account" element={<Account />} />
          <Route
            path="/login"
            element={
              <Navigate replace to={user.city || user.bio ? "/" : "/setup"} />
            }
          />
          <Route path="/setup" element={<Account setup />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </main>
      <nav>
        {nav.map(([path, title, Icon]) => (
          <NavLink key={title} to={path}>
            <Icon />
            {title}
            {path === "/chats" && unread.length > 0 && <i />}
          </NavLink>
        ))}
      </nav>
      {popup && (
        <Modal title={popup} close={() => setPopup("")}>
          {popup === "Location" ? (
            <>
              <p>Choose a city for your Home feed.</p>
              {["", ...cities].map((c) => (
                <button
                  key={c}
                  className={"option " + (c === city ? "selected" : "")}
                  onClick={() => {
                    setCity(c);
                    setPopup("");
                    navigate("/");
                  }}
                >
                  <MapPin />
                  {c || "All cities"}
                </button>
              ))}
            </>
          ) : (
            <>
              {!unread.length && (
                <p>You’re all caught up. New messages will appear here.</p>
              )}
              {unread
                .slice()
                .reverse()
                .map((m) => (
                  <Link
                    key={m._id}
                    className="option"
                    onClick={() => setPopup("")}
                    to={"/chats/" + m.from}
                  >
                    <Avatar person={members[m.from]} />
                    <div>
                      <b>{members[m.from].name}</b> · {time(m.created)}
                      <p>{m.text}</p>
                    </div>
                  </Link>
                ))}
            </>
          )}
        </Modal>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </Context.Provider>
  );
}
