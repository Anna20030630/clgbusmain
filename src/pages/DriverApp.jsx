import React, { useEffect, useState, useRef } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ref, onValue, update, set } from 'firebase/database';
import { Typography, Button, Paper, List, ListItem, ListItemText, TextField, Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

export default function DriverApp() {
  const nav = useNavigate();
  const [uid, setUid] = useState(null);
  const [driver, setDriver] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [bus, setBus] = useState(null);
  const [route, setRoute] = useState(null);
  const [status, setStatus] = useState('inactive');
  const [emMsg, setEmMsg] = useState('');
  const [alertMsg, setAlertMsg] = useState('');
  const [isSending, setIsSending] = useState(false); // New state for sending status
  const watchRef = useRef(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (user) setUid(user.uid);
      else setUid(null);
    });
    return () => unsub();
  }, []);

  // load driver profile
  useEffect(() => {
    if (!uid) return;
    const dref = ref(db, `drivers/${uid}`);
    return onValue(dref, snap => setDriver(snap.val() || null));
  }, [uid]);

  // load current assignment for driver (active assignment)
  useEffect(() => {
    if (!uid) return;
    const aref = ref(db, 'assignments');
    return onValue(aref, snap => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map(k => ({ id: k, ...val[k] }));
      // Find the assignment for the driver, regardless of its active status.
      const assigned = arr.find(a => a.driverId === uid);
      setAssignment(assigned || null);
      if (assigned && assigned.busId) {
        const bref = ref(db, `buses/${assigned.busId}`);
        onValue(bref, bsnap => setBus(bsnap.val() || null));
        if (assigned.routeId) {
          const rref = ref(db, `routes/${assigned.routeId}`);
          onValue(rref, rsnap => setRoute(rsnap.val() || null));
        } else setRoute(null);
      } else {
        setBus(null); setRoute(null);
      }
    });
  }, [uid]);

  useEffect(() => {
    if (driver && driver.status) setStatus(driver.status);
  }, [driver]);

  async function startService() {
    if (!assignment) return toast.error('No assignment found');
    
    const studentsToNotify = assignment.students || [];
    if (studentsToNotify.length > 0) {
      const busIdentifier = bus?.number || assignment.busId;
      const message = `Your bus (${busIdentifier}) has started its trip.`;
      const notificationPromises = [];

      for (const studentId of studentsToNotify) {
        const now = Date.now();
        const notificationRef = ref(db, `notifications/students/${studentId}/${now}`);
        notificationPromises.push(
          set(notificationRef, {
            title: 'Bus Has Started',
            message: message,
            time: now,
          })
        );
      }
      await Promise.all(notificationPromises);
    }

    try {
      await update(ref(db, `assignments/${assignment.busId}`), { active: true, startedAt: Date.now() });
      await update(ref(db, `drivers/${uid}`), { status: 'active' });
      if (assignment.busId) await update(ref(db, `buses/${assignment.busId}`), { status: 'active' });
      setStatus('active');
      toast.success('Service started & notifications sent!');
    } catch (e) { toast.error(e.message); }
  }

  async function stopService() {
    if (!assignment) return toast.error('No assignment found');
    try {
      await update(ref(db, `assignments/${assignment.busId}`), { active: false, stoppedAt: Date.now() });
      await update(ref(db, `drivers/${uid}`), { status: 'inactive' });
      if (assignment.busId) await update(ref(db, `buses/${assignment.busId}`), { status: 'inactive' });
      setStatus('inactive');
      toast.info('Service stopped');
    } catch (e) { toast.error(e.message); }
  }
  
  // --- UPDATED --- This function now sends alerts to students AND staff/admins
  async function sendAlert() {
    if (!assignment) return toast.error('You must have an active assignment to send alerts.');
    if (!alertMsg.trim()) return toast.error('Please enter a message to send.');

    try {
      const busIdentifier = bus?.number || assignment.busId;
      const title = `Alert from Bus ${busIdentifier}`;
      const notificationPromises = [];
      const studentsToNotify = assignment.students || [];

      // Prepare student notifications
      for (const studentId of studentsToNotify) {
        const now = Date.now();
        const notificationRef = ref(db, `notifications/students/${studentId}/${now}`);
        notificationPromises.push(
          set(notificationRef, {
            title: title,
            message: alertMsg,
            time: now,
          })
        );
      }

      // Prepare staff/admin notification
      const adminNow = Date.now();
      const adminNotificationRef = ref(db, `notifications/admins/${adminNow}`);
      const adminPayload = {
        title: title,
        message: alertMsg,
        driverId: uid,
        busId: assignment.busId || '',
        time: adminNow,
      };
      notificationPromises.push(set(adminNotificationRef, adminPayload));

      await Promise.all(notificationPromises);
      toast.success('Alert sent to all assigned students and staff!');
      setAlertMsg(''); // Clear the input field after sending
    } catch (error) {
      toast.error('Could not send alert. Please try again.');
      console.error("Alert send error:", error);
    }
  }

  async function sendEmergency() {
    if (isSending) return; // Prevent multiple sends
    setIsSending(true);

    if (!assignment) {
      toast.error('No assignment to report emergency for');
      setIsSending(false);
      return;
    }

    const emergencyMessage = emMsg.trim() || 'Driver reported an emergency';
    const busIdentifier = bus?.number || assignment.busId;
    const title = `EMERGENCY from Bus ${busIdentifier}`;
    const notificationPromises = [];
    const studentsToNotify = assignment.students || [];

    try {
      // Prepare student notifications
      for (const studentId of studentsToNotify) {
        const now = Date.now();
        const notificationRef = ref(db, `notifications/students/${studentId}/${now}`);
        notificationPromises.push(
          set(notificationRef, {
            title: title,
            message: emergencyMessage,
            time: now
          })
        );
      }

      // Prepare staff/admin notification
      const adminNow = Date.now();
      const adminNotificationRef = ref(db, `notifications/admins/${adminNow}`);
      const adminPayload = { title, message: emergencyMessage, driverId: uid, driverName: driver?.name || 'Unknown Driver', busId: assignment.busId || '', time: adminNow };
      notificationPromises.push(set(adminNotificationRef, adminPayload));

      await Promise.all(notificationPromises);
      toast.success('Emergency alert sent to all students and staff!');
      setEmMsg('');
    } catch (e) {
      toast.error(e.message);
    }
    setIsSending(false); // Re-enable button
  }

  function logout() {
    signOut(auth).then(() => nav('/login'));
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <div>
          <Typography variant='h5'>Driver Dashboard</Typography>
          <Typography color="text.secondary">{driver?.name || driver?.email || ''}</Typography>
        </div>
        <div>
          <Button variant='outlined' sx={{ mr: 1 }} onClick={logout}>Logout</Button>
        </div>
      </Box>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant='subtitle1'>Assigned Bus: <strong>{bus?.number || assignment?.busId || 'None'}</strong></Typography>
        <Typography variant='body2' color="text.secondary">Status: <strong style={{ color: status === 'active' ? 'green' : 'red' }}>{status}</strong></Typography>
        <Typography variant='body2'>Start time: {assignment?.startTime || assignment?.startedAt ? new Date(assignment?.startedAt || assignment?.startTime).toLocaleString() : '—'}</Typography>
        <Typography variant='body2'>End time: {assignment?.endTime || assignment?.stoppedAt ? new Date(assignment?.stoppedAt || assignment?.endTime).toLocaleString() : '—'}</Typography>

        <Box sx={{ mt: 2 }}>
          {status !== 'active' ? <Button variant='contained' onClick={startService} sx={{ mr: 2 }}>Start Service</Button> : <Button variant='contained' color='secondary' onClick={stopService}>Stop Service</Button>}
        </Box>
      </Paper>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant='h6'>Route & Stops</Typography>
        {route?.name && <Typography variant='subtitle1' color="text.secondary">{route.name}</Typography>}
        {route && route.stops && route.stops.length ? (
          <List>
            {route.stops.map((s, idx) => {
              return (<ListItem key={idx} sx={{ borderRadius: 1 }}>
                <ListItemText primary={`${s.name} — ETA: ${s.etaFromStart != null ? `${s.etaFromStart} min` : 'N/A'}`} secondary={idx === 0 ? 'First stop' : ''} />
              </ListItem>);
            })}
          </List>
        ) : <Typography>No route/stops assigned</Typography>}
      </Paper>
      
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant='h6'>Send Alert to Students & Staff</Typography>
        <TextField
          fullWidth
          multiline
          rows={2}
          value={alertMsg}
          onChange={e => setAlertMsg(e.target.value)}
          placeholder='e.g., Running 10 minutes late due to traffic'
          sx={{ my: 1 }}
        />
        <Button variant='contained' color='info' onClick={sendAlert}>Send Alert</Button>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant='h6'>Emergency</Typography>
        <TextField fullWidth value={emMsg} onChange={e => setEmMsg(e.target.value)} placeholder='Describe emergency or message' sx={{ mb: 2 }} />
        <Button variant='contained' color='error' onClick={sendEmergency} disabled={isSending}>
          {isSending ? 'Sending...' : 'Report Emergency'}
        </Button>
      </Paper>
    </Box>
  );
}
