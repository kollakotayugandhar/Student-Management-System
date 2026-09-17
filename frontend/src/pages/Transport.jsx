import React, { useState } from "react";
import { useEffect } from "react";
import api from "../api/axios";

const Transport = () => {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [buses, setBuses] = useState([
    {
      id: 1,
      busNo: "AP39AB1023",
      busName: "College Express",
      driver: "Ramesh Kumar",
      phone: "9876543210",
      route: "Palasa → Tekkali",
      pickup: "Palasa Bus Stand",
      destination: "AITAM College",
      seats: 52,
      available: 8,
      fee: 1200,
      status: "Active",
    },
    {
      id: 2,
      busNo: "AP39CD1122",
      busName: "Student Rider",
      driver: "Suresh Naidu",
      phone: "9848012345",
      route: "Srikakulam → Tekkali",
      pickup: "Srikakulam RTC",
      destination: "AITAM College",
      seats: 50,
      available: 10,
      fee: 1800,
      status: "Active",
    },
    {
      id: 3,
      busNo: "AP39EF4589",
      busName: "Green Line",
      driver: "Prasad Rao",
      phone: "9988776655",
      route: "Ichapuram → Tekkali",
      pickup: "Ichapuram",
      destination: "AITAM College",
      seats: 45,
      available: 5,
      fee: 1600,
      status: "Maintenance",
    },
  ]);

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
    api.get("/enterprise/vehicles")
      .then(({ data }) => {
        const vehicles = (data?.data || []).map((vehicle) => ({
          id: vehicle._id,
          busNo: vehicle.vehicleNumber,
          busName: vehicle.vehicleNumber,
          driver: vehicle.driverName,
          phone: "-",
          route: vehicle.route,
          pickup: "Assigned route",
          destination: "College",
          seats: vehicle.capacity,
          available: Math.max(0, Number(vehicle.capacity || 0) - Number(vehicle.occupied || 0)),
          fee: 0,
          status: vehicle.status === "active" ? "Active" : "Inactive"
        }));
        if (vehicles.length) setBuses(vehicles);
      })
      .catch((error) => console.error(error));
  }, []);

  const handleChange = (e) => {
    setNewBus({
      ...newBus,
      [e.target.name]: e.target.value,
    });
  };

  const addBus = async () => {
    try {
      const response = await api.post("/enterprise/vehicles", {
        vehicleNumber: newBus.busNo,
        driverName: newBus.driver,
        route: newBus.route,
        capacity: Number(newBus.seats || 40),
        occupied: Math.max(0, Number(newBus.seats || 40) - Number(newBus.available || 0)),
        status: newBus.status === "Active" ? "active" : "inactive"
      });

      const vehicle = response.data?.data;
      setBuses([...buses, {
        id: vehicle?._id || Date.now(),
        busNo: vehicle?.vehicleNumber || newBus.busNo,
        busName: vehicle?.vehicleNumber || newBus.busNo,
        driver: vehicle?.driverName || newBus.driver,
        phone: newBus.phone,
        route: vehicle?.route || newBus.route,
        pickup: newBus.pickup,
        destination: newBus.destination,
        seats: vehicle?.capacity || newBus.seats,
        available: newBus.available,
        fee: newBus.fee,
        status: vehicle?.status === "active" ? "Active" : "Inactive"
      }]);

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
    } catch (error) {
      window.alert(error.response?.data?.message || "Unable to save bus.");
    }
  };

  const deleteBus = (id) => {
    if (window.confirm("Delete this bus?")) {
      setBuses(buses.filter((bus) => bus.id !== id));
    }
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

        <button
          className="rounded-2xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
          onClick={() => setShowForm(!showForm)}
        >
          + Add Bus
        </button>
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

      {showForm && (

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
                  <button className="mr-2 rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-950">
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