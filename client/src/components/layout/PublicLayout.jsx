import { createContext, useEffect, useLayoutEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import tsLogo from "../../assets/brand/ts-logo.png";


// Existing pages still render their legacy Navbar/Footer. The context tells
// those components that the persistent public shell already supplies them.
export const PublicLayoutContext = createContext(false);

const destinations = [
	{ label: "Home", to: "/" },
	{ label: "Work", to: "/projects" },
	{ label: "About", to: "/about" },
	{ label: "Contact", to: "/contact" },
];

function activeDestination(pathname) {
	if (/^\/(projects|work|case-studies|experience|communities)(\/|$)/.test(pathname)) return "/projects";
	return destinations.find(({ to }) => to === pathname)?.to;
}

// Explicit global navigation starts at the top. Do not reset scroll for
// ordinary detail links or browser Back/Forward (archive restoration is separate).
function startAtTop(event) {
	if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
		window.scrollTo({ top: 0, behavior: "instant" });
	}
}

function PublicNavbar() {
	const { pathname } = useLocation();
	const active = activeDestination(pathname);
	const headerRef = useRef(null);
	const navRef = useRef(null);

	useLayoutEffect(() => {
		const nav = navRef.current;
		if (!nav) return;
		const update = () => {
			const link = nav.querySelector('[aria-current="page"]');
			if (!link) {
				nav.removeAttribute("data-indicator-ready");
				return;
			}
			nav.style.setProperty("--indicator-x", `${link.offsetLeft}px`);
			nav.style.setProperty("--indicator-width", `${link.offsetWidth}px`);
			nav.setAttribute("data-indicator-ready", "true");
		};
		update();
		window.addEventListener("resize", update);
		const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
		observer?.observe(nav);
		nav.querySelectorAll("a").forEach((link) => observer?.observe(link));
		return () => {
			observer?.disconnect();
			window.removeEventListener("resize", update);
		};
	}, [active]);

	useEffect(() => {
		const header = headerRef.current;
		const update = () => header?.toggleAttribute("data-scrolled", window.scrollY > 8);
		update();
		window.addEventListener("scroll", update, { passive: true });
		return () => window.removeEventListener("scroll", update);
	}, []);

	return (
		<header ref={headerRef} className="ts-editorial-header">
			<div className="ts-editorial-wrap ts-editorial-header-inner">
				<Link className="ts-editorial-brand" to="/" onClick={startAtTop} aria-label="Tabitha Sulaiman home">
					<img src={tsLogo} alt="" />
					<span>Tabitha Sulaiman</span>
				</Link>
				<nav ref={navRef} className="ts-editorial-nav" aria-label="Main navigation">
					{destinations.map(({ label, to }) => (
						<Link key={to} to={to} onClick={startAtTop} aria-current={active === to ? "page" : undefined}>{label}</Link>
					))}
					<span className="ts-editorial-nav-indicator" aria-hidden="true" />
				</nav>
			</div>
		</header>
	);
}

function PublicFooter() {
	return (
		<footer className="ts-editorial-wrap ts-editorial-footer">
			<Link className="ts-editorial-footer-brand" to="/" onClick={startAtTop} aria-label="Tabitha Sulaiman home">
				<img src={tsLogo} alt="" />
			</Link>
			<nav className="ts-editorial-footer-nav" aria-label="Footer navigation">
				{destinations.map(({ label, to }) => <Link key={to} to={to} onClick={startAtTop}>{label}</Link>)}
			</nav>
			<div className="ts-editorial-footer-socials">
				<a href="https://github.com/tabee1024" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
				<a href="https://www.linkedin.com/in/tabithasulaiman/" target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span></a>
			</div>
		</footer>
	);
}

export default function PublicLayout() {
	const contentRef = useRef(null);
	return (
		<PublicLayoutContext.Provider value={true}>
			<div className="ts-editorial-shell">
				<a className="ts-editorial-skip" href="#editorial-content" onClick={(event) => {
					event.preventDefault();
					contentRef.current?.focus();
					contentRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
				}}>Skip to content</a>
				<PublicNavbar />
				<div className="ts-editorial-content" id="editorial-content" ref={contentRef} tabIndex={-1}>
					<Outlet />
				</div>
				<PublicFooter />
			</div>
		</PublicLayoutContext.Provider>
	);
}
