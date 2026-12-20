import { useState } from "react";
import { Link } from "react-router-dom";
import usePublicProjects from "../../hooks/usePublicProjects";
import trainPreview from "../../assets/images/train-preview.webp";
import verychatPreview from "../../assets/images/verychat-preview.webp";


function imageSource(project) {
  return project.media?.find?.((media) => media?.type === "image" && typeof media.src === "string" && (/^https:\/\//i.test(media.src) || /^\/(?!\/)/.test(media.src)))?.src || "";
}

function projectArtwork(project) {
  const name = `${project.title || ""} ${project.id || ""}`.toLowerCase();
  // Approved V15 captures are fallback assets for these two specific projects only.
  if (/\btrain\b/.test(name)) return { kind: "phone", source: imageSource(project) || trainPreview, fallback: trainPreview };
  if (/very\s*chat/.test(name)) return { kind: "monitor", source: imageSource(project) || verychatPreview, fallback: verychatPreview };
  return { kind: "photo", source: imageSource(project), fallback: "" };
}

function PreviewImage({ source, fallback, alt, ...props }) {
  const [failed, setFailed] = useState(0);
  const url = failed === 0 ? source : failed === 1 && fallback !== source ? fallback : "";
  if (!url) return <span className="ts-preview-empty">Image unavailable</span>;
  return <img src={url} alt={alt} loading="lazy" onError={() => setFailed((n) => n + 1)} {...props} />;
}

function PreviewCard({ project }) {
  const { kind, source, fallback } = projectArtwork(project);
  const title = project.title || "Untitled entry";
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Direct port of the V2 pointer mapping and press animation, using React events.
  function move(event) {
    if (reducedMotion() || event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    event.currentTarget.style.setProperty("--tx", `${x * 13}px`);
    event.currentTarget.style.setProperty("--ty", `${y * 9}px`);
    event.currentTarget.style.setProperty("--tilt", `${x * 5}deg`);
  }
  function leave(event) {
    for (const key of ["--tx", "--ty", "--tilt"]) event.currentTarget.style.removeProperty(key);
  }
  function press(event) {
    if (!reducedMotion()) event.currentTarget.querySelector(".ts-preview-art")?.animate?.([{ scale: 1 }, { scale: .96 }, { scale: 1.025 }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  const skills = Array.isArray(project.skills) ? project.skills.filter((x) => typeof x === "string").slice(0, 2) : [];
  const type = { project: "Project", "case-study": "Case study", experience: "Experience", leadership: "Community", community: "Community" }[project.displayType];
  return (
    <Link className="ts-preview-entry" to={`/projects/${encodeURIComponent(project.id)}`} onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) window.scrollTo({ top: 0, behavior: "instant" }); }} onPointerMove={move} onPointerLeave={leave} onPointerDown={press}>
      <figure className="ts-preview-figure">
        <div className={`ts-preview-art ts-preview-${kind}`}>
          {kind === "phone" ? <><div className="ts-preview-phone"><PreviewImage key={source} source={source} fallback={fallback} alt={`${title} interface`} /><div className="ts-preview-phone-bottom" /></div><div className="ts-preview-screen-detail" aria-hidden="true"><PreviewImage key={source} source={source} fallback={fallback} alt="" /></div></> : kind === "monitor" ? <div className="ts-preview-monitor"><PreviewImage key={source} source={source} fallback={fallback} alt={`${title} interface`} /><span /></div> : source ? <div className="ts-preview-photo-frame"><PreviewImage key={source} source={source} alt={`${title} preview`} /></div> : <div className="ts-preview-placeholder"><span>{title}</span><small>Image unavailable</small></div>}
        </div>
        <span className="ts-preview-open" aria-hidden="true">↗</span>
      </figure>
      <div className="ts-preview-copy"><h3>{title}</h3>{project.summary && <p>{project.summary}</p>}<small>{[type, ...skills].filter(Boolean).join(" · ")}</small></div>
    </Link>
  );
}

export default function SneakPeek() {
  const { projects, isLoading, error, reload } = usePublicProjects();
  const published = projects.filter((project) => project.id != null && (project.featured ?? project.isFeatured ?? false)).sort((a,b) => Number(a.order ?? 999) - Number(b.order ?? 999)).slice(0,2);
  return (
    <section className="ts-sneak-peek" id="projects" aria-labelledby="ts-sneak-title">
      <h2 id="ts-sneak-title">Sneak Peek</h2>
      {isLoading ? <p role="status">Loading work…</p> : error ? <div role="alert"><p>{error}</p><button type="button" className="ts-preview-retry" onClick={reload}>Try again</button></div> : published.length ? <div className="ts-sneak-grid">{published.map((project) => <PreviewCard key={project.id} project={project} />)}</div> : <p>No featured work yet.</p>}
    </section>
  );
}
