import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AboutPortrait from '../components/about/AboutPortrait';
import beach from '../assets/images/about-beach-still.webp';
import beachMotion from '../assets/images/about-beach-motion.mp4';
import denim from '../assets/images/about-denim.webp';
import architecture from '../assets/images/about-architecture.webp';



const photographs = [
  { id: 'ocean', src: beach, video: beachMotion, alt: 'Illustrated blue ocean, pale sand and a distant sailboat', caption: 'Beach motion study' },
  { id: 'fashion', src: denim, alt: 'Washed denim and black handbag fashion inspiration', caption: 'Fashion reference' },
  { id: 'architecture', src: architecture, alt: 'Terracotta architecture with curved steps beside water', caption: 'Architecture reference' },
];

function PhotoSpread() {
  const [selected, setSelected] = useState(null);
  const dialog = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (selected && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [selected]);
  function close() {
    dialog.current?.querySelector('video')?.pause();
    setSelected(null);
    trigger.current?.focus();
  }
  return <>
    <section className="ts-about-sun" aria-labelledby="ts-about-sun-title">
      <h2 id="ts-about-sun-title">A sun kid.</h2>
      {photographs.map(photo => <figure key={photo.id} className={`ts-about-photo ts-about-${photo.id}`}>
        <button type="button" aria-label={photo.video ? `Open ${photo.caption}` : `Enlarge ${photo.caption}`} onClick={event => { trigger.current = event.currentTarget; setSelected(photo); }}>
          <img src={photo.src} alt={photo.alt} loading="lazy" />
          <span className="ts-about-photo-arrow" aria-hidden="true">↗</span>
        </button>
        <figcaption>{photo.caption}{photo.video && <span className="ts-about-motion-hint">Play study ↗</span>}</figcaption>
      </figure>)}
      <p className="ts-about-sun-note">Outside of work, I love being in the water, drawing, gaming, listening to music and watching old films and K-dramas.</p>
    </section>
    <dialog ref={dialog} className="ts-about-lightbox" aria-labelledby="ts-about-lightbox-title" onClose={close} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      {selected && <div className="ts-about-lightbox-inner">
        <div className="ts-about-lightbox-head"><h2 id="ts-about-lightbox-title">{selected.caption}</h2><button type="button" autoFocus aria-label="Close enlarged image" onClick={() => dialog.current?.close()}>×</button></div>
        {selected.video ? <>
          <video controls playsInline preload="none" poster={selected.src} aria-label={selected.alt}>
            <source src={selected.video} type="video/mp4" />
            Your browser does not support video playback.
          </video>
          <p className="ts-about-motion-note">A short, silent motion study assembled from the original reference frames.</p>
        </> : <img src={selected.src} alt={selected.alt} />}
      </div>}
    </dialog>
  </>;
}

function startAtTop(event) {
  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) window.scrollTo({ top: 0, behavior: 'instant' });
}

export default function About() {
  return <main className="ts-editorial-wrap ts-about-page">
    <section className="ts-about-spread" aria-labelledby="ts-about-title">
      <AboutPortrait />
      <div className="ts-about-copy">
        <h1 id="ts-about-title">About me.</h1>
        <p>I'm Tabitha Sulaiman, a Computer Science graduate interested in software engineering, product management and UI/UX design.</p>
        <p>I connect product thinking, UX/UI design, software engineering and systems thinking to understand problems clearly and build solutions that are practical, readable and maintainable.</p>
        <Link className="ts-about-link" to="/projects" onClick={startAtTop}>Explore my work <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
    <PhotoSpread />
    <nav className="ts-about-end" aria-label="Continue exploring">
      <Link className="ts-about-link" to="/projects" onClick={startAtTop}>Work <span aria-hidden="true">↗</span></Link>
      <Link className="ts-about-link" to="/contact" onClick={startAtTop}>Get in touch <span aria-hidden="true">↗</span></Link>
    </nav>
  </main>;
}
