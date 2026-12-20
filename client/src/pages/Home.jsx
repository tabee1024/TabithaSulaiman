import { Link } from "react-router-dom";
import Hero from "../components/home/HomeHero";
import SneakPeek from "../components/home/SneakPeek";
import WorkCollage from "../components/work/WorkCollage";
import beach from "../assets/images/beach-preview.webp";



function startAtTop(event) {
  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) window.scrollTo({ top: 0, behavior: "instant" });
}

function Home() {
  return (
    <main className="home-page ts-editorial-home">
      <Hero />
      <SneakPeek />
      <div className="ts-home-work"><WorkCollage /></div>
      <section className="ts-home-contact" aria-label="Contact">
        <Link to="/contact" onClick={startAtTop}><h2>Get in touch.</h2><span aria-hidden="true">↗</span></Link>
      </section>
      <section className="ts-home-about" aria-labelledby="ts-home-about-title">
        <div className="ts-home-beach"><img src={beach} alt="Illustrated ocean motion study" loading="lazy" /></div>
        <div><h2 id="ts-home-about-title">About me.</h2><p>Outside of work, you'll find me by the water, drawing, listening to music or playing games.</p><Link to="/about" onClick={startAtTop}>More about me ↗</Link></div>
      </section>
    </main>
  );
}

export default Home;
