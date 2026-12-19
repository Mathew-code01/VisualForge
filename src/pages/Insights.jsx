import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getVideos } from "../firebase/uploadVideo.js";
import { selectPublicVideos } from "../firebase/publicVideos.js";
import SmartVideo from "../components/SmartVideo";
import "../styles/pages/insights.css";

export default function Insights() {
  const [videos, setVideos] = useState([]);
  const [status, setStatus] = useState("loading");
  const [email, setEmail] = useState("");
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    let active = true;
    getVideos().then((items) => {
      if (active) { setVideos(selectPublicVideos(items, "insights")); setStatus("ready"); }
    }).catch((error) => {
      console.error("Insights video load failed:", error);
      if (active) setStatus("error");
    });
    return () => { active = false; };
  }, []);

  const requestSignup = (event) => { event.preventDefault(); if (email) setRequested(true); };
  return <main className="insights-page">
    <section className="insights-hero theme-dark" data-theme="dark">
      <div className="container insights-hero__inner">
        <span className="eyebrow">Studio journal</span>
        <h1 className="insights-hero__title">Stories in <span className="gradient-text">motion.</span></h1>
        <p className="insights-hero__text">A closer look at selected work and the ideas behind it.</p>
        <Link to="/work" className="btn btn-primary btn-lg">Explore the work <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
    <section className="section theme-light" data-theme="light"><div className="container">
      <span className="eyebrow">Selected films</span>
      {status === "loading" && <p role="status">Loading published films…</p>}
      {status === "error" && <p role="alert">Films could not be loaded. Please try again later.</p>}
      {status === "ready" && videos.length === 0 && <p>No films are currently published in this section. Visit <Link to="/work">the full work archive</Link>.</p>}
      {videos.map((video) => <article className="insights-card" key={video.id}>
        <SmartVideo project={video} className="insights-card__video" />
        <h2>{video.title || "Untitled film"}</h2>
        {video.category && <p>{video.category}</p>}
        {video.description && <p>{video.description}</p>}
        <Link to={`/work/${video.id}`}>View project <span aria-hidden="true">↗</span></Link>
      </article>)}
    </div></section>
    <section className="insights-newsletter theme-dark" data-theme="dark"><div className="container">
      <h2>Studio notes</h2><p>Newsletter signup is not connected yet. No subscription will be created.</p>
      <form onSubmit={requestSignup} className="insights-newsletter__form">
        <label htmlFor="insights-email">Email address</label><input id="insights-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <button type="submit" className="btn btn-primary">Request by email</button>
      </form>
      {requested && <p role="status">No subscription was created. <a href={`mailto:hello@bigday.com?subject=${encodeURIComponent("Newsletter request")}&body=${encodeURIComponent(`Please add ${email} to the Big Day newsletter.`)}`}>Send your request by email</a>.</p>}
    </div></section>
  </main>;
}
