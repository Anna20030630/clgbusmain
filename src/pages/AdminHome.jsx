import React, {useEffect, useState} from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '../firebase'
import { Grid, Card, CardContent, Typography, Chip, Box } from '@mui/material'

export default function AdminHome(){
  const [assignments, setAssignments] = useState([]);
  const [buses, setBuses] = useState({});
  const [drivers, setDrivers] = useState({});

  useEffect(() => {
    // Fetch all assignments
    const assignmentsRef = ref(db, 'assignments');
    onValue(assignmentsRef, s => setAssignments(Object.entries(s.val() || {}).map(([id, a]) => ({ id, ...a }))));

    // Fetch buses to map ID to number
    const busesRef = ref(db, 'buses');
    onValue(busesRef, s => setBuses(s.val() || {}));

    // Fetch drivers to map ID to name
    const driversRef = ref(db, 'drivers');
    onValue(driversRef, s => setDrivers(s.val() || {}));
  }, []);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant='h4' gutterBottom>Current Bus Assignments</Typography>
      
      <Grid container spacing={3}>
        {assignments.map(a => (
          <Grid item key={a.id} xs={12} md={6} lg={4}>
            <Card elevation={3}>
              <CardContent>
                <Typography variant="h6" color="primary">Bus: {buses[a.busId]?.number || a.busId}</Typography>
                <Typography><strong>Driver:</strong> {drivers[a.driverId]?.fullName || a.driverId}</Typography>
                <Typography><strong>Route:</strong> {a.routeName || 'N/A'}</Typography>
                <Typography><strong>Students Assigned:</strong> {a.students?.length || 0}</Typography>
                <Typography><strong>Staff Assigned:</strong> {a.staff?.length || 0}</Typography>
                <Chip label={a.active ? 'Active' : 'Inactive'} color={a.active ? 'success' : 'default'} sx={{ mt: 2 }} />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
