import React, { useState, useEffect } from 'react';
import {
  Typography, Paper, Box, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, FormControl, InputLabel, Select, MenuItem,
  List, ListItem, ListItemText, IconButton, Alert, Grid
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { ref, onValue, set, push, get } from 'firebase/database';
import { db } from '../firebase';

export default function AdminSpecialSchedule() {
  const [open, setOpen] = useState(false);
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [existingSchedules, setExistingSchedules] = useState({});

  // Form state
  const [scheduleDate, setScheduleDate] = useState('');
  const [busId, setBusId] = useState('');
  const [routeName, setRouteName] = useState('');
  const [driverId, setDriverId] = useState('');

  // Fetch data for dropdowns
  useEffect(() => {
    const busesRef = ref(db, 'buses');
    onValue(busesRef, (snapshot) => setBuses(Object.entries(snapshot.val() || {}).map(([id, data]) => ({ id, ...data }))));

    const driversRef = ref(db, 'drivers');
    onValue(driversRef, (snapshot) => setDrivers(Object.entries(snapshot.val() || {}).map(([id, data]) => ({ id, ...data }))));

    const specialSchedulesRef = ref(db, 'specialSchedules');
    onValue(specialSchedulesRef, (snapshot) => setExistingSchedules(snapshot.val() || {}));
  }, []);

  const handleOpen = () => setOpen(true);
  const handleClose = () => {
    setOpen(false);
    // Reset form
    setScheduleDate('');
    setBusId('');
    setRouteName('');
    setDriverId('');
  };

  const handleSaveSchedule = async () => {
    if (!scheduleDate || !busId || !routeName || !driverId) {
      alert('Please fill out all fields.');
      return;
    }

    const bus = buses.find(b => b.id === busId);
    const driver = drivers.find(d => d.id === driverId);

    const scheduleRef = push(ref(db, `specialSchedules/${scheduleDate}`));
    const newSchedule = {
      busId,
      busNumber: bus?.number || 'N/A',
      routeName,
      driverId,
      driverName: driver?.fullName || 'N/A',
    };

    await set(scheduleRef, newSchedule);

    // --- Send Notifications ---
    const notificationTitle = 'Special Bus Schedule Update';
    const notificationMessage = `On ${scheduleDate}, Bus ${newSchedule.busNumber} will run on route '${newSchedule.routeName}', driven by ${newSchedule.driverName}.`;
    const now = Date.now();

    const notification = {
      title: notificationTitle,
      message: notificationMessage,
      time: now,
    };

    // --- Store a copy in a central log ---
    await set(ref(db, `all_notifications/${now}`), notification);

    // 1. Notify the assigned driver
    if (driverId) {
      await set(ref(db, `notifications/drivers/${driverId}/${now}`), notification);
    }

    // 2. Notify all students and staff
    const usersToNotify = ['students', 'staffs'];
    for (const userType of usersToNotify) {
      const usersSnapshot = await get(ref(db, userType));
      if (usersSnapshot.exists()) {
        Object.keys(usersSnapshot.val()).forEach(async (userId) => {
          await set(ref(db, `notifications/${userType}/${userId}/${now}`), notification);
        });
      }
    }

    alert('Special schedule saved successfully and notifications sent!');
    handleClose();
  };

  const handleDeleteSchedule = (date, scheduleId) => {
    if (window.confirm('Are you sure you want to delete this schedule?')) {
      set(ref(db, `specialSchedules/${date}/${scheduleId}`), null);
    }
  };

  return (
    <>
      <Paper>
        <Box p={3}>
          <Typography variant="h4" gutterBottom>
            Manage Special Schedules
          </Typography>
          <Typography paragraph>
            Use this section to set up bus schedules for special days (e.g., Saturdays, events).
            This information will be visible to students, staff, and drivers.
          </Typography>
          <Button variant="contained" onClick={handleOpen}>Create New Special Schedule</Button>

          <Box mt={4}>
            <Typography variant="h5" gutterBottom>Existing Special Schedules</Typography>
            {Object.keys(existingSchedules).length === 0 ? (
              <Alert severity="info">No special schedules found.</Alert>
            ) : (
              Object.entries(existingSchedules).map(([date, schedules]) => (
                <Box key={date} mb={3}>
                  <Typography variant="h6">{new Date(date).toDateString()}</Typography>
                  <List>
                    {Object.entries(schedules).map(([id, s]) => (
                      <ListItem key={id} secondaryAction={<IconButton edge="end" onClick={() => handleDeleteSchedule(date, id)}><DeleteIcon /></IconButton>}>
                        <ListItemText
                          primary={`Bus: ${s.busNumber} | Route: ${s.routeName} | Driver: ${s.driverName}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Box>
              ))
            )}
          </Box>
        </Box>
      </Paper>

      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>Create a New Special Schedule</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField label="Schedule Date" type="date" fullWidth InputLabelProps={{ shrink: true }} value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Bus Number</InputLabel>
                <Select value={busId} label="Bus Number" onChange={(e) => setBusId(e.target.value)}>{buses.map(b => <MenuItem key={b.id} value={b.id}>{b.number}</MenuItem>)}</Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField label="Route" fullWidth value={routeName} onChange={(e) => setRouteName(e.target.value)} />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Driver</InputLabel>
                <Select value={driverId} label="Driver" onChange={(e) => setDriverId(e.target.value)}>{drivers.map(d => <MenuItem key={d.id} value={d.id}>{d.fullName || d.email}</MenuItem>)}</Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSaveSchedule} variant="contained">Save Schedule</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}