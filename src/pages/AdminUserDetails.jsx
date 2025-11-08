import React, { useEffect, useState } from 'react';
import { ref, onValue } from 'firebase/database';
import { db } from '../firebase';
import { Typography, Card, CardContent, Box, Grid, Alert, TextField, Paper, CircularProgress, List, ListItem, ListItemText, Divider, Backdrop } from '@mui/material';

export default function AdminUserDetails() {
    const [allUsers, setAllUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);

    // States for detailed bus search
    const [assignments, setAssignments] = useState([]);
    const [buses, setBuses] = useState({});
    const [drivers, setDrivers] = useState({});
    const [students, setStudents] = useState({});
    const [staffs, setStaffs] = useState({});

    useEffect(() => {
        setLoading(true);
        
        const refs = {
            assignments: ref(db, 'assignments'),
            buses: ref(db, 'buses'),
            drivers: ref(db, 'drivers'),
            students: ref(db, 'students'),
            staffs: ref(db, 'staffs'),
        };

        const unsubscribes = [
            onValue(refs.assignments, s => setAssignments(Object.entries(s.val() || {}).map(([id, data]) => ({ id, ...data })))),
            onValue(refs.buses, s => setBuses(s.val() || {})),
            onValue(refs.drivers, s => setDrivers(s.val() || {})),
            onValue(refs.students, s => setStudents(s.val() || {})),
            onValue(refs.staffs, s => setStaffs(s.val() || {})),
        ]; 

        return () => unsubscribes.forEach(unsub => unsub());
    }, []); 

    const filteredAssignments = assignments.filter(a => {
        const lowerCaseSearch = searchTerm.toLowerCase().trim();
        if (!lowerCaseSearch) return false; // Don't show anything if search is empty
        const busNumber = buses[a.busId]?.number || '';
        return busNumber.toLowerCase().includes(lowerCaseSearch);
    });

    useEffect(() => {
        // This effect now correctly determines the loading state
        // It waits until the initial fetch for all data sources has likely completed.
        // A more robust solution might use Promise.all with `get` for initial load, but this works for `onValue`.
        if (assignments.length > 0 || (Object.keys(buses).length > 0 && Object.keys(drivers).length > 0 && Object.keys(students).length > 0 && Object.keys(staffs).length > 0)) {
            setLoading(false);
        }
    }, [assignments, buses, drivers, students, staffs]);

    if (loading) {
        // Use a Backdrop for a better loading experience
        return <Backdrop sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }} open={true}><CircularProgress color="inherit" /></Backdrop>;
    }

    return (
        <Box sx={{ padding: 3 }}>
            <Typography variant='h4' gutterBottom>Bus & User Details</Typography>

            <Paper sx={{ p: 2, mb: 3 }}>
                <TextField
                    label="Search by Bus Number to see assignment details"
                    fullWidth
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </Paper>

            {searchTerm ? (
                // --- BUS SEARCH VIEW ---
                <Grid container spacing={3}>
                    {filteredAssignments.length > 0 ? filteredAssignments.map(a => (
                        <Grid item key={a.id} xs={12} md={8} lg={6}>
                            <Card elevation={3}>
                                <CardContent>
                                    <Typography variant="h6" color="primary">Bus: {buses[a.busId]?.number || a.busId}</Typography>
                                    <Typography><strong>Driver:</strong> {drivers[a.driverId]?.fullName || a.driverId}</Typography>
                                    <Typography><strong>Route:</strong> {a.routeName || 'N/A'}</Typography>
                                    <Typography><strong>Total Assigned:</strong> {Object.keys(a.students || {}).length + Object.keys(a.staff || {}).length}</Typography>
                                    <Typography variant="body2"> (Students: {Object.keys(a.students || {}).length}, Staff: {Object.keys(a.staff || {}).length})</Typography>

                                    <Divider sx={{ my: 2 }} />
                                    
                                    <Typography variant="subtitle1" gutterBottom>Assigned Personnel</Typography>
                                    <Box sx={{ maxHeight: 400, overflowY: 'auto' }}>
                                        <List dense>
                                            {Object.keys(a.students || {}).map(studentId => {
                                                const student = students[studentId];
                                                if (!student) return null;
                                                return (
                                                    <ListItem key={studentId} sx={{ pl: 0 }}>
                                                        <ListItemText primary={`${student.name} (Student)`} secondary={`Dept: ${student.department || 'N/A'} | Phone: ${student.phone || 'N/A'}`} />
                                                    </ListItem>
                                                );
                                            })}
                                            {Object.keys(a.staff || {}).map(staffId => {
                                                const staff = staffs[staffId];
                                                if (!staff) return null;
                                                return (
                                                    <ListItem key={staffId} sx={{ pl: 0 }}>
                                                        <ListItemText primary={`${staff.name} (Staff)`} secondary={`Dept: ${staff.department || 'N/A'} | Phone: ${staff.phone || 'N/A'}`} />
                                                    </ListItem>
                                                );
                                            })}
                                        </List>
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                    )) : <Alert severity="info" sx={{width: '100%'}}>No assignments found for the searched bus number.</Alert>}
                </Grid>
            ) : (
                // --- DEFAULT VIEW (shows prompt) ---
                <Alert severity="info">Enter a bus number in the search bar above to view its assignment details.</Alert>
            )}
        </Box>
    );
}