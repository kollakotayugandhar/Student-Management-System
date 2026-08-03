import { Link } from "react-router-dom";
import { useCollegeBranding } from "../context/BrandingContext";

function MainLayout({ children }) {
  const { branding, logoSrc } = useCollegeBranding();

  return (
    <div className="flex min-h-screen bg-slate-950 text-white">

      <div className="w-64 bg-slate-900 p-5">

        <div className="mb-6 flex items-center gap-3">
          {logoSrc && (
            <img src={logoSrc} alt={`${branding.collegeName} logo`} className="h-10 w-10 rounded-xl object-cover" />
          )}
          <h1 className="text-2xl font-bold text-cyan-400">
            {branding.collegeName}
          </h1>
        </div>

        <Link to="/home" className="block py-2">Home</Link>
        <Link to="/students" className="block py-2">Students</Link>
        <Link to="/add-student" className="block py-2">Add Student</Link>
        <Link to="/attendance" className="block py-2">Attendance</Link>
        <Link to="/results" className="block py-2">Results</Link>
        <Link to="/profile" className="block py-2">Profile</Link>
        <Link to="/settings" className="block py-2">Settings</Link>

      </div>

      <div className="flex-1 p-6">
        {children}
      </div>

    </div>
  );
}

export default MainLayout;
