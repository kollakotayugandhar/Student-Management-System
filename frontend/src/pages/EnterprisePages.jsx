import { useMemo } from "react";
import { useParams } from "react-router-dom";
import EnterpriseResourcePage from "./EnterpriseResourcePage";

const pageConfigs = {
    placements: {
        title: "Placement Drives",
        description: "Track placement drives, company engagement, and hiring outcomes.",
        endpoint: "/enterprise/placements",
        primaryField: "companyName",
        emptyMessage: "No placement drives recorded yet.",
        accent: "emerald",
        fields: [
            { name: "companyName", label: "Company", placeholder: "Company name", required: true },
            { name: "role", label: "Role", placeholder: "Job role", required: true },
            { name: "driveDate", label: "Drive Date", type: "date", required: true },
            { name: "eligibility", label: "Eligibility", placeholder: "Eligibility criteria" },
            { name: "status", label: "Status", type: "select", defaultValue: "scheduled", options: [{ value: "scheduled", label: "Scheduled" }, { value: "ongoing", label: "Ongoing" }, { value: "completed", label: "Completed" }] },
            { name: "selectedStudents", label: "Selected Students", type: "number", placeholder: "0" }
        ]
    },
    events: {
        title: "College Events",
        description: "Manage upcoming academic and cultural events for the campus.",
        endpoint: "/enterprise/events",
        primaryField: "title",
        emptyMessage: "No events have been created yet.",
        accent: "fuchsia",
        fields: [
            { name: "title", label: "Title", placeholder: "Event title", required: true },
            { name: "type", label: "Type", type: "select", defaultValue: "event", options: [{ value: "event", label: "Event" }, { value: "workshop", label: "Workshop" }, { value: "seminar", label: "Seminar" }, { value: "conference", label: "Conference" }, { value: "hackathon", label: "Hackathon" }] },
            { name: "eventDate", label: "Event Date", type: "date", required: true },
            { name: "venue", label: "Venue", placeholder: "Venue" },
            { name: "description", label: "Description", type: "textarea", placeholder: "Short description" },
            { name: "registrations", label: "Registrations", type: "number", placeholder: "0" }
        ]
    },
    alumni: {
        title: "Alumni Records",
        description: "Maintain alumni engagement details and professional updates.",
        endpoint: "/enterprise/alumni",
        primaryField: "name",
        emptyMessage: "No alumni profiles added yet.",
        accent: "cyan",
        fields: [
            { name: "name", label: "Name", placeholder: "Full name", required: true },
            { name: "email", label: "Email", type: "email", placeholder: "Email address", required: true },
            { name: "graduationYear", label: "Graduation Year", type: "number", placeholder: "2023", required: true },
            { name: "department", label: "Department", placeholder: "Department" },
            { name: "currentCompany", label: "Current Company", placeholder: "Company" },
            { name: "designation", label: "Designation", placeholder: "Designation" }
        ]
    },
    hr: {
        title: "HR Employees",
        description: "Keep employee onboarding and HR records centralized.",
        endpoint: "/enterprise/employees",
        primaryField: "employeeName",
        emptyMessage: "No HR employee records available yet.",
        accent: "emerald",
        fields: [
            { name: "employeeName", label: "Employee Name", placeholder: "Full name", required: true },
            { name: "designation", label: "Designation", placeholder: "Designation" },
            { name: "department", label: "Department", placeholder: "Department" },
            { name: "joiningDate", label: "Joining Date", type: "date", required: true },
            { name: "experienceYears", label: "Experience Years", type: "number", placeholder: "0" },
            { name: "status", label: "Status", type: "select", defaultValue: "active", options: [{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }] }
        ]
    }
};

function EnterprisePages() {
    const { section } = useParams();

    const config = useMemo(() => pageConfigs[section] || pageConfigs.placements, [section]);

    return <EnterpriseResourcePage {...config} />;
}

export default EnterprisePages;
