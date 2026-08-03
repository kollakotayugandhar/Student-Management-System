import { useCollegeBranding } from "../context/BrandingContext";

function BrandFooter() {
    const { branding } = useCollegeBranding();
    const details = [
        branding.address,
        branding.phoneNumber,
        branding.email,
        branding.website
    ].filter(Boolean);

    return (
        <footer className="border-t border-white/10 bg-slate-950 px-6 py-6 text-slate-400">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm md:flex-row md:items-center md:justify-between">
                <div>
                    <p className="font-semibold text-slate-100">{branding.collegeName}</p>
                    <p className="mt-1">{branding.motto}</p>
                </div>
                <div className="text-left md:text-right">
                    <p>{branding.academicYear ? `Academic Year ${branding.academicYear}` : "College ERP"}</p>
                    {details.length > 0 && <p className="mt-1">{details.join(" | ")}</p>}
                </div>
            </div>
        </footer>
    );
}

export default BrandFooter;
