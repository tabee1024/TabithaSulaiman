import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import portrait from "../../assets/images/ascii-portrait.webp";
import { mountAsciiPortrait } from "./asciiPortrait";


export default function HomeHero() {
  const stage = useRef(null);
  const reveal = useRef(null);
  const ring = useId();
  const [color, setColor] = useState(false);

  useEffect(() => mountAsciiPortrait(stage.current, reveal.current, portrait, setColor), []);

  return (
    <section className="ts-editorial-hero" aria-labelledby="editorial-hero-title">
      <div className="hero-portal">
        <div className="ascii-stage" ref={stage} role="img" aria-label="ASCII interpretation of Tabitha Sulaiman's portfolio portrait">
          <canvas className="ascii-mono" aria-hidden="true" />
          <canvas className="ascii-color" aria-hidden="true" />
          <span className="ascii-fallback">Portrait artwork unavailable.</span>
        </div>
        <button type="button" className="ascii-reveal" ref={reveal} aria-pressed={color} aria-label={color ? "Show monochrome ASCII portrait" : "Reveal color ASCII portrait"}>
          {color ? "Mono" : "Color"} <span aria-hidden="true">{color ? "◑" : "◐"}</span>
        </button>
      </div>
      <div className="hero-name">
        <h1 id="editorial-hero-title">Tabitha<br /><em>Sulaiman.</em></h1>
        <div className="discipline-stickers" aria-label="Engineering, Product, Design">
          <span className="discipline-sticker eng">Engineering</span>
          <span className="discipline-sticker prod">Product</span>
          <span className="discipline-sticker des">Design</span>
        </div>
        <div className="hero-links">
          <Link to="/projects" className="explore-inline"><span>Explore work</span><span className="explore-arrow" aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <Link to="/projects" className="hero-orbit" aria-label="Explore Work">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs><path id={ring} d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0" /></defs>
          <text><textPath href={`#${ring}`}>EXPLORE WORK · EXPLORE WORK · </textPath></text>
          <path d="M45 75L76 44M53 44H76V67" stroke="currentColor" strokeWidth="2" fill="none" />
        </svg>
      </Link>
    </section>
  );
}
