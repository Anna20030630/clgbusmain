import React, {useEffect, useState} from 'react'
import { ref, onValue, push, set, update, get } from 'firebase/database'
import { db } from '../firebase'
import { Button, TextField, Typography, Card, CardContent, FormControl, InputLabel, Select, MenuItem, Grid } from '@mui/material'

export default function AdminRoutes() {
    const [routes, setRoutes] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [buses, setBuses] = useState([]);
    const [form, setForm] = useState({ name: '', start: '', end: '', driverId: '', busId: '' });
    const [stopName, setStopName] = useState('');
    const [stopETA, setStopETA] = useState('');
    const [editingRoute, setEditingRoute] = useState(null);

    useEffect(() => onValue(ref(db, 'routes'), s => {
        const val = s.val() || {};
        setRoutes(Object.entries(val).map(([id, r]) => ({ id, ...r })));
    }), []);

    useEffect(() => {
        const dref = ref(db, 'drivers');
        onValue(dref, snap => {
            const val = snap.val() || {};
            setDrivers(Object.keys(val).map(k => ({ id: k, ...val[k] })));
        });

        const bref = ref(db, 'buses');
        onValue(bref, snap => {
            const val = snap.val() || {};
            setBuses(Object.keys(val).map(k => ({ id: k, ...val[k] })));
        });
    }, []);

    async function addRoute() {
        if (!form.name || !form.start || !form.end || !form.driverId || !form.busId) return alert('All fields are required');
        const newRouteRef = push(ref(db, 'routes'));
        const routeId = newRouteRef.key;
        
        const updates = {};
        updates[`routes/${routeId}`] = { ...form, stops: [] };
        updates[`buses/${form.busId}/routeId`] = routeId;
        updates[`drivers/${form.driverId}/routeId`] = routeId;
        await update(ref(db), updates);
        setForm({ name: '', start: '', end: '', driverId: '', busId: '' });
    }

    async function startEdit(r) {
        setEditingRoute(r);
        setStopName('');
        setStopETA('');
    }

    async function addStop(routeId) {
        if (!stopName) return alert('Stop required');
        const route = routes.find(r => r.id === routeId);
        const currentStops = route?.stops || [];
        const updated = [...currentStops, { name: stopName, etaFromStart: Number(stopETA) || 0 }];
        const rRef = ref(db, `routes/${routeId}`);
        await update(rRef, { stops: updated });
        setStopName('');
        setStopETA('');
    }

    return (
        <div style={{ padding: 24 }}>
            <Typography variant='h4' gutterBottom>Routes & Stops (with ETA)</Typography>
            <Card sx={{ p: 2, mb: 2 }}>
                <CardContent>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}><TextField fullWidth label='Route Name' value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Grid>
                        <Grid item xs={12} sm={3}><TextField fullWidth label='Start' value={form.start} onChange={e => setForm({ ...form, start: e.target.value })} /></Grid>
                        <Grid item xs={12} sm={3}><TextField fullWidth label='End' value={form.end} onChange={e => setForm({ ...form, end: e.target.value })} /></Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>Driver</InputLabel>
                                <Select value={form.driverId} label="Driver" onChange={e => setForm({ ...form, driverId: e.target.value })}>
                                    {drivers.map(d => (<MenuItem key={d.id} value={d.id}>{d.fullName || d.email}</MenuItem>))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>Bus</InputLabel>
                                <Select value={form.busId} label="Bus" onChange={e => setForm({ ...form, busId: e.target.value })}>
                                    {buses.map(b => (<MenuItem key={b.id} value={b.id}>{b.number}</MenuItem>))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12}><Button variant='contained' onClick={addRoute}>Create Route</Button></Grid>
                    </Grid>
                </CardContent>
            </Card>
            <div>
                {routes.map(r => (
                    <Card key={r.id} sx={{ mb: 2 }}>
                        <CardContent>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <div>
                                    <Typography fontWeight={700}>{r.name}</Typography>
                                    <Typography variant='body2'>{r.start} → {r.end}</Typography>
                                    <Typography variant='caption'>Bus: {buses.find(b => b.id === r.busId)?.number || 'N/A'}</Typography>
                                    <br />
                                    <Typography variant='caption'>Driver: {drivers.find(d => d.id === r.driverId)?.fullName || 'N/A'}</Typography><br/>
                                    <Typography variant='caption'>Stops: {(r.stops || []).map(s => s.name).join(', ')}</Typography>
                                </div>
                                <div>
                                    <Button onClick={() => startEdit(r)}>Manage Stops</Button>
                                </div>
                            </div>
                            {editingRoute && editingRoute.id === r.id && (
                                <div style={{ marginTop: 12 }}>
                                    <TextField placeholder='Stop name' value={stopName} onChange={e => setStopName(e.target.value)} sx={{ mr: 1 }} />
                                    <TextField placeholder='ETA from start (minutes)' value={stopETA} onChange={e => setStopETA(e.target.value)} sx={{ mr: 1 }} />
                                    <Button onClick={() => addStop(r.id)}>Add Stop</Button>
                                    <div style={{ marginTop: 12 }}>
                                        {(r.stops || []).map((s, idx) => (
                                            <div key={idx} style={{ padding: 6, borderTop: '1px solid #eee' }}>
                                                <strong>{s.name}</strong> — ETA: {s.etaFromStart} min
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}
