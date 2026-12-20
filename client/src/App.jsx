import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import ProjectDetails from "./pages/ProjectDetails";
import Contact from "./pages/Contact";
import AdminDashboard from "./pages/AdminDashboard";
import About from "./pages/About";
import PublicLayout from "./components/layout/PublicLayout";

function LegacyWorkRedirect({ category }) {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  params.set("category", category);
  return <Navigate replace to={`/projects?${params.toString()}#work-archive`} />;
}

function NotFound() {
  return <main className="ts-editorial-wrap ts-detail-page">
    <div className="ts-detail-status">
      <h1>Page not found.</h1>
      <p>This page may have moved.</p>
      <Link to="/">Return home</Link> <span aria-hidden="true"> / </span> <Link to="/projects">View all work</Link>
    </div>
  </main>;
}

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:projectId" element={<ProjectDetails />} />
        <Route path="/case-studies" element={<LegacyWorkRedirect category="projects" />} />
        <Route path="/experience" element={<LegacyWorkRedirect category="experience" />} />
        <Route path="/communities" element={<LegacyWorkRedirect category="communities" />} />
        <Route path="/work" element={<LegacyWorkRedirect category="all" />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/admin" element={<AdminDashboard />} />
    </Routes>
  );
}

export default App;
