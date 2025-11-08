import React, { useEffect, useState } from 'react';
import { ref, onValue, set, update, get } from 'firebase/database';
import { toast } from 'react-toastify'; // Assuming you have toast installed and configured
import { db } from '../firebase';
import { Button, TextField, Typography, MenuItem, Select, FormControl, InputLabel, Box, Chip } from '@mui/material';

export default function AdminAssign() {
  const [drivers, setDrivers] = useState([]);
  const [buses, setBuses] = useState([]);
  const [students, setStudents] = useState([]);
  const [staffs, setStaffs] = useState([]); // New state for staff
  const [routes, setRoutes] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState('');
  const [selectedBus, setSelectedBus] = useState('');
  const [selectedRouteId, setSelectedRouteId] = useState(''); // New state for the selected route
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState([]); // New state for selected staff

  const [msg, setMsg] = useState('');

  useEffect(() => {
    const dref = ref(db, 'drivers');
    return onValue(dref, snap => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map(k => ({ id: k, ...val[k] }));
      setDrivers(arr);
    });
  }, []);

  useEffect(() => {
    const bref = ref(db, 'buses');
    return onValue(bref, snap => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map(k => ({ id: k, ...val[k] }));
      setBuses(arr);
    });
  }, []);

  useEffect(() => {
    const sref = ref(db, 'students');
    return onValue(sref, snap => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map(k => ({ id: k, ...val[k] }));
      setStudents(arr);
    });
  }, []);

  // New useEffect to fetch staff
  useEffect(() => {
    const staffRef = ref(db, 'staffs');
    return onValue(staffRef, snap => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map(k => ({ id: k, ...val[k] }));
      setStaffs(arr);
    });
  }, []);

  useEffect(() => {
    const routesRef = ref(db, 'routes');
    return onValue(routesRef, snap => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map(k => ({ id: k, ...val[k] }));
      setRoutes(arr);
    });
  }, []);

  // --- UPDATED ---
  // This whole function is updated to handle the new date format
  async function handleAssign() {
    // Find the selected route using the new state
    const selectedRoute = routes.find(r => r.id === selectedRouteId);
    if (!selectedDriver || !selectedBus || !selectedRouteId) {
      setMsg('Please select a driver, a bus, and a route.');
      return;
    }

    // Check if assignment already exists
    const assignmentRef = ref(db, `assignments/${selectedBus}`);
    const snapshot = await get(assignmentRef);
    if (snapshot.exists() && snapshot.val().active) {
      const overwrite = window.confirm('This bus already has an active assignment. Do you want to overwrite it?');
      if (!overwrite) {
        setMsg('Assignment cancelled.');
        return;
      }
    }

    // --- Bus Capacity Check ---
    const bus = buses.find(b => b.id === selectedBus);
    if (bus && bus.capacity) {
      const totalAssigned = selectedStudents.length + selectedStaff.length;
      if (totalAssigned > bus.capacity) {
        const errorMsg = `Cannot assign ${totalAssigned} people. Bus capacity is ${bus.capacity}.`;
        setMsg(errorMsg);
        toast.error(errorMsg);
        return;
      }
    }

    // Convert arrays of IDs to an object format that Firebase handles well.
    const studentsToSave = selectedStudents.reduce((acc, id) => ({ ...acc, [id]: true }), {});
    const staffToSave = selectedStaff.reduce((acc, id) => ({ ...acc, [id]: true }), {});

    const updates = {};
    const assignmentPath = `assignments/${selectedBus}`;
    const driverPath = `drivers/${selectedDriver}`;
    const busPath = `buses/${selectedBus}`;

    // Prepare all updates for an atomic write
    updates[assignmentPath] = {
        driverId: selectedDriver,
        busId: selectedBus,
        routeId: selectedRoute.id,
        students: studentsToSave,
        staff: staffToSave,
        routeName: selectedRoute.name,
        active: true
    };
    updates[`${driverPath}/assignedBus`] = selectedBus;
    updates[`${busPath}/driverId`] = selectedDriver;

    const busNumber = buses.find(b => b.id === selectedBus)?.number || selectedBus;
    const notificationMessage = `You have been assigned to bus ${busNumber} on route '${selectedRoute.name}'`;

    // notify driver
    notificationPromises.push(set(ref(db, `notifications/drivers/${selectedDriver}/${Date.now()}`), {
      title: 'New Assignment',
      message: notificationMessage,
      time: Date.now()
    }));

    // assign students and notify
    for (const sid of selectedStudents) {
      notificationPromises.push(update(ref(db, `students/${sid}`), { assignedBus: selectedBus }));
      notificationPromises.push(set(ref(db, `notifications/students/${sid}/${Date.now()}`), {
        title: 'Bus Assigned',
        message: notificationMessage,
        time: Date.now()
      }));
    }
    // assign staff and notify
    for (const staffId of selectedStaff) {
      notificationPromises.push(update(ref(db, `staffs/${staffId}`), { assignedBus: selectedBus }));
      notificationPromises.push(set(ref(db, `notifications/staffs/${staffId}/${Date.now()}`), {
        title: 'Bus Assigned',
        message: notificationMessage,
        time: Date.now()
      }));
    }

    // Execute all database writes at once
    await update(ref(db), updates);
    await Promise.all(notificationPromises); // Send notifications after successful assignment
    toast.success('Assigned successfully');
    setMsg('Assigned successfully');
  }

  const handleStudentChange = (event) => {
    const { target: { value } } = event;
    setSelectedStudents(typeof value === 'string' ? value.split(',') : value);
  };

  const handleStaffChange = (event) => {
    const { target: { value } } = event;
    setSelectedStaff(typeof value === 'string' ? value.split(',') : value);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant='h5' sx={{ mb: 2 }}>Create Assignment</Typography>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Driver</InputLabel>
        <Select value={selectedDriver} label='Driver' onChange={e => setSelectedDriver(e.target.value)}>
          <MenuItem value=''>-- select --</MenuItem>
          {drivers.map(d => (<MenuItem key={d.id} value={d.id}>{d.fullName || d.email || d.id}</MenuItem>))}
        </Select>
      </FormControl>

      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Bus</InputLabel>
        <Select value={selectedBus} label='Bus' onChange={e => setSelectedBus(e.target.value)}>
          <MenuItem value=''>-- select --</MenuItem>
          {buses.map(b => (<MenuItem key={b.id} value={b.id}>{b.number || b.id}</MenuItem>))}
        </Select>
      </FormControl>

      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Route</InputLabel>
        <Select value={selectedRouteId} label='Route' onChange={e => setSelectedRouteId(e.target.value)}>
          <MenuItem value=''>-- select --</MenuItem>
          {routes.map(r => (<MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>))}
        </Select>
      </FormControl>

      {/* --- UPDATED STUDENT SELECTION --- */}
      <Typography variant="subtitle1" sx={{ mt: 2 }}>Assign Students</Typography>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Students</InputLabel>
        <Select
          multiple
          value={selectedStudents}
          onChange={handleStudentChange}
          label="Students"
          renderValue={(selected) => (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {selected.map((value) => {
                const student = students.find(s => s.id === value);
                return <Chip key={value} label={student?.name || student?.email || value} />;
              })}
            </Box>
          )}
        >
          {students.map(s => (<MenuItem key={s.id} value={s.id}>{s.name || s.email || s.id}</MenuItem>))}
        </Select>
      </FormControl>

      {/* --- UPDATED STAFF SELECTION --- */}
      <Typography variant="subtitle1" sx={{ mt: 2 }}>Assign Staff</Typography>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Staff</InputLabel>
        <Select
          multiple
          value={selectedStaff}
          onChange={handleStaffChange}
          label="Staff"
          renderValue={(selected) => (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {selected.map((value) => {
                const staff = staffs.find(s => s.id === value);
                return <Chip key={value} label={staff?.name || staff?.email || value} />;
              })}
            </Box>
          )}
        >
          {staffs.map(s => (<MenuItem key={s.id} value={s.id}>{s.name || s.email || s.id}</MenuItem>))}
        </Select>
      </FormControl>

      <Button variant='contained' onClick={handleAssign}>Assign</Button>
      {msg && <Typography sx={{ mt: 2, color: 'success.main' }}>{msg}</Typography>}
    </Box>
  );
}
