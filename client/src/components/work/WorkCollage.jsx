import { useId } from "react";
import { Link } from "react-router-dom";
import collage from "../../assets/images/work-collage.webp";



export const workCategories = [
  { value: "projects", label: "Projects & Case Studies", position: "projects" },
  { value: "communities", label: "Communities", position: "communities" },
  { value: "experience", label: "Experience", position: "experience" },
];

export function workArchivePath(category = "all") {
  return `/projects?category=${category}#work-archive`;
}

export default function WorkCollage({ heading = "h2" }) {
  const titleId = useId();
  const Heading = heading;
  return (
    <section className="ts-work-collage-section" aria-labelledby={titleId}>
      <Heading className="ts-preview-sr-only" id={titleId}>Work.</Heading>
      <div className="ts-work-collage">
        <img src={collage} alt="Translucent gaming television and controller, New York corner-store groceries, and terracotta pottery, denim and a sketchbook" width="1038" height="699" loading="lazy" />
        <Link className="ts-collage-all" to={workArchivePath()}>View all work ↓</Link>
        {workCategories.map(({ value, label, position }) => (
          <Link key={value} className={`ts-cutout ts-cutout-${position}`} to={workArchivePath(value)} aria-label={label}>
            <span className="ts-cutout-tag">{value === "projects" ? <>Projects &amp;<br />Case Studies</> : label}</span>
          </Link>
        ))}
      </div>
      <nav className="ts-mobile-categories" aria-label="Work categories">
        {workCategories.map(({ value, label }) => <Link key={value} to={workArchivePath(value)}>{label}<span aria-hidden="true">↗</span></Link>)}
      </nav>
    </section>
  );
}
