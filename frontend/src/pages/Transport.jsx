import { useEffect, useState } from "react";
import api from "../api/axios";
import StudentPicker from "../components/StudentPicker";
import SearchablePicker from "../components/SearchablePicker";

const Transport = () => {
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const isStudent = user?.role === "student";
  const canManage = ["admin", "super_admin", "transport_manager"].includes(user?.role);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [buses, setBuses] = useState([]);
  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [assignmentForm, setAssignmentForm] = useState({ studentId: "", vehicleId: "", pickupPoint: "" });
  const [message, setMessage] = useState("");
  const [editingVehicleId, setEditingVehicleId] = useState("");

  const [newBus, setNewBus] = useState({
    busNo: "",
    busName: "",
    driver: "",
    phone: "",
    route: "",
    pickup: "",
    destination: "",
    seats: "",
    available: "",
    fee: "",
    status: "Active",
  });

  useEffect(() => {
    const defaultRoutes = [
      { vehicleNumber: "PALASA-TEKKALI", route: "Palasa-Tekkali" },
      { vehicleNumber: "PALASA-SRIKAKULAM", route: "Palasa-Srikakulam" },
      { vehicleNumber: "PALASA-MANDASA", route: "Palasa-Mandasa" },
      { vehicleNumber: "PALASA-SOMPETA", route: "Palasa-Sompeta" },
      { vehicleNumber: "PALASA-ICCHAPURAM", route: "Palasa-Ichchapuram" }
    ];

    const loadTransport = async () => {
      try {
        if (isStudent) {
          const assignmentResponse = await api.get("/enterprise/transport/assignments/me");
          setAssignments(assignmentResponse.data?.data ? [assignmentResponse.data.data] : []);
          setBuses([]);
          setStudents([]);
          return;
        }
        const vehicleResponse = await api.get("/enterprise/vehicles");
        const existingVehicles = vehicleResponse.data?.data || [];
        const existingRoutes = new Set(existingVehicles.map((vehicle) => String(vehicle.route || "").toLowerCase()));

        await Promise.all(defaultRoutes
          .filter((routeItem) => !existingRoutes.has(routeItem.route.toLowerCase()))
          .map((routeItem) => api.post("/enterprise/vehicles", {
            vehicleNumber: routeItem.vehicleNumber,
            driverName: "To be assigned",
            driverPhone: "-",
            route: routeItem.route,
            capacity: 40,
            occupied: 0,
            status: "active"
          })));

        const [{ data }, studentResponse, assignmentResponse] = await Promise.all([
          api.get("/enterprise/vehicles"),
          api.get("/students"),
          api.get("/enterprise/transport/assignments")
        ]);
        const vehicles = (data?.data || []).map((vehicle) => ({
          id: vehicle._id,
          busNo: vehicle.vehicleNumber,
          busName: vehicle.vehicleNumber,
          driver: vehicle.driverName,
          phone: vehicle.driverPhone || "-",
          route: vehicle.route,
          pickup: "Assigned route",
          destination: "College",
          seats: vehicle.capacity,
          available: Math.max(0, Number(vehicle.capacity || 0) - Number(vehicle.occupied || 0)),
          fee: 0,
          status: vehicle.status === "active" ? "Active" : "Inactive"
        }));
        setBuses(vehicles);
        const studentRecords = Array.isArray(studentResponse.data) ? studentResponse.data : [];
        setStudents(studentRecords.filter((student) => student.status === "active"));
        setAssignments(assignmentResponse.data?.data || []);
      } catch (error) {
        console.error(error);
      }
    };

    loadTransport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const assignStudent = async (event) => {
    event.preventDefault();
    try {
      await api.post("/enterprise/transport/assignments", assignmentForm);
      setAssignmentForm({ studentId: "", vehicleId: "", pickupPoint: "" });
      const [vehicleResponse, assignmentResponse] = await Promise.all([
        api.get("/enterprise/vehicles"),
        api.get("/enterprise/transport/assignments")
      ]);
      setBuses((vehicleResponse.data?.data || []).map((vehicle) => ({
        id: vehicle._id,
        busNo: vehicle.vehicleNumber,
        busName: vehicle.vehicleNumber,
        driver: vehicle.driverName,
        phone: vehicle.driverPhone || "-",
        route: vehicle.route,
        pickup: "Assigned route",
        destination: "College",
        seats: vehicle.capacity,
        available: Math.max(0, Number(vehicle.capacity || 0) - Number(vehicle.occupied || 0)),
        fee: 0,
        status: vehicle.status === "active" ? "Active" : "Inactive"
      })));
      setAssignments(assignmentResponse.data?.data || []);
      setMessage("Student transport assigned.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to assign transport.");
    }
  };

  const handleChange = (e) => {
    setNewBus({
      ...newBus,
      [e.target.name]: e.target.value,
    });
  };

  const addBus = async () => {
    try {
      const payload = {
        vehicleNumber: newBus.busNo,
        driverName: newBus.driver,
        driverPhone: newBus.phone,
        route: newBus.route,
        capacity: Number(newBus.seats || 40),
        occupied: Math.max(0, Number(newBus.seats || 40) - Number(newBus.available || 0)),
        status: newBus.status === "Active" ? "active" : "inactive"
      };
      const response = editingVehicleId
        ? await api.patch(`/enterprise/vehicles/${editingVehicleId}`, payload)
        : await api.post("/enterprise/vehicles", payload);

      const vehicle = response.data?.data;
      const mapped = {
        id: vehicle?._id || editingVehicleId,
        busNo: vehicle?.vehicleNumber || newBus.busNo,
        busName: vehicle?.vehicleNumber || newBus.busNo,
        driver: vehicle?.driverName || newBus.driver,
        phone: vehicle?.driverPhone || newBus.phone,
        route: vehicle?.route || newBus.route,
        pickup: newBus.pickup,
        destination: newBus.destination,
        seats: vehicle?.capacity || newBus.seats,
        available: Math.max(0, Number(vehicle?.capacity || newBus.seats || 0) - Number(vehicle?.occupied ?? payload.occupied ?? 0)),
        fee: newBus.fee,
        status: vehicle?.status === "active" ? "Active" : "Inactive"
      };
      setBuses((current) => editingVehicleId
        ? current.map((bus) => bus.id === editingVehicleId ? mapped : bus)
        : [...current, mapped]);

      setNewBus({
      busNo: "",
      busName: "",
      driver: "",
      phone: "",
      route: "",
      pickup: "",
      destination: "",
      seats: "",
      available: "",
      fee: "",
      status: "Active",
    });

      setShowForm(false);
      setEditingVehicleId("");
      setMessage(editingVehicleId ? "Bus updated successfully." : "Bus created successfully.");
    } catch (error) {
      window.alert(error.response?.data?.message || "Unable to save bus.");
    }
  };

  const deleteBus = async (id) => {
    if (window.confirm("Delete this bus?")) {
      try {
        await api.delete(`/enterprise/vehicles/${id}`);
        setBuses(buses.filter((bus) => bus.id !== id));
        setMessage("Bus deactivated successfully.");
      } catch (error) {
        setMessage(error.response?.data?.message || "Unable to deactivate bus.");
      }
    }
  };

  const editBus = (bus) => {
    setEditingVehicleId(bus.id);
    setNewBus({
      busNo: bus.busNo || "",
      busName: bus.busName || "",
      driver: bus.driver || "",
      phone: bus.phone || "-",
      route: bus.route || "",
      pickup: bus.pickup || "",
      destination: bus.destination || "",
      seats: String(bus.seats || 40),
      available: String(bus.available || 0),
      fee: String(bus.fee || 0),
      status: bus.status === "Active" ? "Active" : "Inactive"
    });
    setShowForm(true);
  };

  const filtered = buses.filter(
    (b) =>
      b.busName.toLowerCase().includes(search.toLowerCase()) ||
      b.driver.toLowerCase().includes(search.toLowerCase()) ||
      b.route.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-10 text-white">

      <div className="mx-auto max-w-[1600px] space-y-8">

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-500/10">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">Campus Mobility</p>
          <h2 className="mt-2 text-4xl font-bold text-white">Transport Management</h2>
          <p className="mt-2 text-slate-400">Manage vehicles, drivers, routes, capacity, and availability.</p>
        </div>

        {isStudent && (
          <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-6">
            <h3 className="text-xl font-semibold text-cyan-200">My transport assignment</h3>
            {assignments[0] ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-4"><p className="text-sm text-slate-400">Bus</p><p className="mt-2 font-semibold text-cyan-200">{assignments[0].vehicleId?.vehicleNumber || "-"}</p></div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-4"><p className="text-sm text-slate-400">Route</p><p className="mt-2 font-semibold text-cyan-200">{assignments[0].vehicleId?.route || "-"}</p></div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-4"><p className="text-sm text-slate-400">Pickup point</p><p className="mt-2 font-semibold text-cyan-200">{assignments[0].pickupPoint || "-"}</p></div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-4"><p className="text-sm text-slate-400">Driver</p><p className="mt-2 font-semibold text-cyan-200">{assignments[0].vehicleId?.driverName || "-"}</p></div>
              </div>
            ) : (
              <p className="mt-4 text-slate-400">No active transport route is assigned.</p>
            )}
          </section>
        )}

        {canManage && <button
          className="rounded-2xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
          onClick={() => setShowForm(!showForm)}
        >
          + Add Bus
        </button>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
            <p className="text-sm text-slate-400">Total vehicles</p>
            <h2 className="mt-2 text-3xl font-bold text-cyan-300">{buses.length}</h2>
            </div>
          </div>

        <div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
            <p className="text-sm text-slate-400">Drivers</p>
            <h2 className="mt-2 text-3xl font-bold text-emerald-300">{new Set(buses.map((bus) => bus.driver)).size}</h2>
            </div>
          </div>

        <div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
            <p className="text-sm text-slate-400">Routes</p>
            <h2 className="mt-2 text-3xl font-bold text-amber-300">{new Set(buses.map((bus) => bus.route)).size}</h2>
            </div>
          </div>

        <div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
            <p className="text-sm text-slate-400">Occupied seats</p>
            <h2 className="mt-2 text-3xl font-bold text-rose-300">{buses.reduce((sum, bus) => sum + Math.max(0, Number(bus.seats || 0) - Number(bus.available || 0)), 0)}</h2>
            </div>
          </div>

      </div>

      {canManage && showForm && (

        <div className="rounded-3xl border border-cyan-500/20 bg-slate-900/90 p-6 shadow-2xl shadow-slate-950/30">

          <div className="mb-5 border-b border-white/10 pb-4 text-xl font-semibold text-cyan-200">
            Add New Vehicle
          </div>

          <div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Bus Number"
                  name="busNo"
                  value={newBus.busNo}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Bus Name"
                  name="busName"
                  value={newBus.busName}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Driver Name"
                  name="driver"
                  value={newBus.driver}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Driver Phone"
                  name="phone"
                  value={newBus.phone}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Route"
                  name="route"
                  value={newBus.route}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Pickup Location"
                  name="pickup"
                  value={newBus.pickup}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Destination"
                  name="destination"
                  value={newBus.destination}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Seats"
                  name="seats"
                  value={newBus.seats}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Available"
                  name="available"
                  value={newBus.available}
                  onChange={handleChange}
                />
              </div>

              <div>
                <input
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  placeholder="Fee"
                  name="fee"
                  value={newBus.fee}
                  onChange={handleChange}
                />
              </div>

              <div>
                <select
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                  name="status"
                  value={newBus.status}
                  onChange={handleChange}
                  
                >
                  <option value="Active">Active</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>

            </div>

            <button className="rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950" onClick={addBus}>
              Save Bus
            </button>

          </div>

        </div>

      )}

      {canManage && <section className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/80 p-6">
        <h3 className="text-xl font-semibold text-cyan-200">Assign student transport</h3>
        <form onSubmit={assignStudent} className="grid gap-3 md:grid-cols-4">
          <StudentPicker
            students={students}
            value={assignmentForm.studentId}
            onChange={(studentId) => setAssignmentForm({ ...assignmentForm, studentId })}
            placeholder="Search or choose a student"
            required
          />
          <SearchablePicker
            items={buses.filter((bus) => bus.status === "Active")}
            value={assignmentForm.vehicleId}
            onChange={(vehicleId) => setAssignmentForm({ ...assignmentForm, vehicleId })}
            getId={(bus) => bus.id}
            getLabel={(bus) => `${bus.busNo || "Bus"} | ${bus.route || "-"}`}
            getSearchText={(bus) => `${bus.busNo || ""} ${bus.route || ""} ${bus.driverName || ""}`}
            placeholder="Search or choose a bus"
            required
          />
          <input value={assignmentForm.pickupPoint} onChange={(event) => setAssignmentForm({ ...assignmentForm, pickupPoint: event.target.value })} placeholder="Pickup point" className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3" />
          <button className="rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950">Assign vehicle</button>
        </form>
        {message && <p className="text-sm text-cyan-200">{message}</p>}
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-white/10 text-cyan-200"><tr><th className="p-3">Student</th><th className="p-3">Roll</th><th className="p-3">Course / year / section</th><th className="p-3">Vehicle</th><th className="p-3">Route</th><th className="p-3">Pickup</th></tr></thead><tbody>{assignments.map((assignment) => <tr key={assignment._id} className="border-b border-white/5"><td className="p-3">{assignment.studentId?.name || "Student record unavailable"}</td><td className="p-3">{assignment.studentId?.rollNumber || "-"}</td><td className="p-3">{[assignment.studentId?.course, assignment.studentId?.year, assignment.studentId?.section].filter(Boolean).join(" / ") || "-"}</td><td className="p-3">{assignment.vehicleId?.vehicleNumber || "-"}</td><td className="p-3">{assignment.vehicleId?.route || "-"}</td><td className="p-3">{assignment.pickupPoint || "-"}</td></tr>)}</tbody></table></div>
      </section>}

      <input
        className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan-400"
        placeholder="Search Bus, Driver or Route..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="overflow-x-auto rounded-3xl border border-white/10 bg-slate-900/80 p-4 shadow-2xl shadow-slate-950/20">

        <table className="min-w-[1450px] w-full table-fixed text-left text-sm">

          <thead className="border-b border-cyan-500/30 bg-slate-950 text-xs uppercase tracking-wider text-cyan-200">

            <tr>
              <th className="w-32 p-4">Vehicle No</th><th className="w-36 p-4">Vehicle Name</th><th className="w-36 p-4">Driver</th><th className="w-32 p-4">Phone</th><th className="w-48 p-4">Route</th><th className="w-40 p-4">Pickup</th><th className="w-40 p-4">Destination</th><th className="w-20 p-4">Seats</th><th className="w-24 p-4">Available</th><th className="w-24 p-4">Fee</th><th className="w-28 p-4">Status</th><th className="w-32 p-4">Actions</th>
            </tr>

          </thead>

          <tbody>

            {filtered.map((bus) => (

              <tr key={bus.id} className="border-b border-white/10 text-slate-200 transition hover:bg-white/5">

                <td className="whitespace-nowrap p-4 font-semibold text-cyan-300">{bus.busNo}</td><td className="whitespace-nowrap p-4">{bus.busName}</td><td className="whitespace-nowrap p-4">{bus.driver}</td><td className="whitespace-nowrap p-4">{bus.phone}</td><td className="whitespace-nowrap p-4">{bus.route}</td><td className="whitespace-nowrap p-4">{bus.pickup}</td><td className="whitespace-nowrap p-4">{bus.destination}</td><td className="whitespace-nowrap p-4">{bus.seats}</td><td className="whitespace-nowrap p-4">{bus.available}</td><td className="whitespace-nowrap p-4">Rs. {bus.fee}</td>

                <td>
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      bus.status === "Active"
                        ? "bg-emerald-400/15 text-emerald-300"
                        : "bg-amber-400/15 text-amber-300"
                    }`}
                  >
                    {bus.status}
                  </span>
                </td>

                <td>
                  <button
                    className="mr-2 rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-950"
                    onClick={() => editBus(bus)}
                  >
                    Edit
                  </button>

                  <button
                    className="rounded-lg bg-rose-500 px-3 py-2 text-xs font-semibold text-white"
                    onClick={() => deleteBus(bus.id)}
                  >
                    Delete
                  </button>
                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      </div>
    </div>
  );
};

export default Transport;