import React, {useEffect, useState} from 'react'
import { ref, onValue, push, set } from 'firebase/database'
import { db } from '../firebase'
import { Button, TextField, Typography, Card, CardContent, Box } from '@mui/material'

export default function AdminBuses(){
  const [buses, setBuses] = useState([]);
  // 1. ADD 'routeName' to the form state
  const [form, setForm] = useState({number: '', capacity: '', routeName: ''}); 

  useEffect(()=> {
    // Fetches all buses from the 'buses' node
    return onValue(ref(db, 'buses'), s => { 
      const val = s.val() || {}; 
      setBuses(Object.entries(val).map(([id, b]) => ({id, ...b}))) 
    }) 
  }, []); 

  async function add(){ 
    // Basic validation
    if (!form.number) return alert('Bus number required');
    if (!form.routeName) return alert('Route Name required'); // New validation

    // 2. The entire 'form' object, including 'routeName', is saved to Firebase
    const newBusRef = push(ref(db, 'buses'));
    await set(newBusRef, {...form, createdAt: Date.now()}); 
    
    // Clear the form fields after successful save
    setForm({number: '', capacity: '', routeName: ''}) 
  } 

  async function del(id){ 
    if (!confirm('Are you sure you want to delete this bus?')) return; 
    await set(ref(db, `buses/${id}`), null) 
  } 

  return (
    <div style={{padding: 24}}>
      <Typography variant='h4' gutterBottom>Buses Management</Typography>
      
      {/* ADD BUS FORM */}
      <Card sx={{p: 2, mb: 4}}>
        <CardContent>
          <Box sx={{display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center'}}>
            <TextField 
              label='Bus Number' 
              value={form.number} 
              onChange={e => setForm({...form, number: e.target.value})} 
              required
            />
            
            {/* NEW FIELD: Route Name */}
            <TextField 
              label='Route Name' 
              value={form.routeName} 
              onChange={e => setForm({...form, routeName: e.target.value})} 
              required
            />

            <TextField 
              label='Capacity' 
              value={form.capacity} 
              onChange={e => setForm({...form, capacity: e.target.value})} 
            />

            <Button variant='contained' onClick={add} sx={{ height: '56px' }}>
              Add Bus
            </Button>
          </Box>
        </CardContent>
      </Card>
      
      {/* BUS LIST */}
      <Typography variant='h5' gutterBottom>Current Buses ({buses.length})</Typography>
      <div>
        {buses.map(b => (
          <Card key={b.id} sx={{mb: 1}}>
            <CardContent sx={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <div>
                <Typography fontWeight={600} color="primary">{b.number} - {b.routeName || 'No Route'}</Typography>
                <Typography variant='caption'>Capacity: {b.capacity || 'N/A'}</Typography>
              </div>
              <Button color='error' onClick={() => del(b.id)}>
                Delete
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  ) 
}