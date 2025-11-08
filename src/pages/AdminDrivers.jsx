import React, {useEffect, useState} from 'react'
import { ref, onValue, set, remove } from 'firebase/database'
import { toast } from 'react-toastify'
import { auth, db } from '../firebase'
import { createUserWithEmailAndPassword, fetchSignInMethodsForEmail } from 'firebase/auth'
import { Button, TextField, Typography, Card, CardContent, Box } from '@mui/material'

export default function AdminDrivers(){ 
  const [drivers, setDrivers] = useState([]); 
  
  // 1. UPDATED: Add all new fields to the form state
  const [form, setForm] = useState({
    fullName: '', // Changed 'name' to 'fullName' for clarity
    dob: '', // Date of Birth
    phone: '',
    address: '',
    email: '',
    licenseNumber: '',
    issueDate: '',
    expiryDate: '',
    password: ''
  }); 

  useEffect(() => {
    // Fetches all drivers from the 'drivers' node
    return onValue(ref(db, 'drivers'), s => { 
      const val = s.val() || {}; 
      setDrivers(Object.entries(val).map(([id, d]) => ({id, ...d}))) 
    }) 
  }, []); 

  async function add(){ 
    // Basic validation for required fields
    if (!form.fullName || !form.email || !form.password || !form.licenseNumber) {
      return alert('Full Name, Email, License Number, and Password are required.');
    }
    
    try {
      // Check if email already exists in Firebase Authentication
      const methods = await fetchSignInMethodsForEmail(auth, form.email);
      if (methods.length > 0) {
        alert('Email already registered.'); 
        return;
      }
      
      // 1. Create User in Firebase Authentication
      const uc = await createUserWithEmailAndPassword(auth, form.email, form.password);
      const uid = uc.user.uid; 

      // 2. Save complete profile data to Realtime Database
      // Exclude password from the database record for security (it's stored in Firebase Auth)
      const { password, ...driverDataToSave } = form;

      await set(ref(db, `drivers/${uid}`), { 
        ...driverDataToSave, 
        uid,
        createdAt: Date.now() // Optional: track creation time
      }); 

      // Clear the form fields and show success message
      setForm({
        fullName: '', dob: '', phone: '', address: '',
        email: '', licenseNumber: '', issueDate: '', expiryDate: '', password: ''
      });
      alert('Driver created and profile saved successfully!'); 

    } catch(err) { 
      alert(err.message); 
    } 
  } 

  async function del(id){ 
    if (!confirm('Permanently delete this driver?')) return; 
    
    // NOTE: This only removes the profile from Realtime Database, 
    // but the user account remains in Firebase Authentication.
    // For a complete deletion, you'd need Cloud Functions or Admin SDK.
    await set(ref(db, `drivers/${id}`), null) 
    alert('Driver profile deleted (Auth account remains).')
  } 

  return (
    <div style={{padding:24}}>
      <Typography variant='h4' gutterBottom>Drivers Management</Typography>
      
      {/* Driver Creation Form */}
      <Card sx={{p:2, mb:2}}>
        <CardContent>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', mb: 2 }}>
            
            {/* Row 1: Name, DOB, Phone */}
            <TextField 
              label='Full Name' 
              value={form.fullName} 
              onChange={e => setForm({...form, fullName: e.target.value})} 
              required 
            />
            <TextField 
              label='Date of Birth' 
              type='date' 
              value={form.dob} 
              onChange={e => setForm({...form, dob: e.target.value})} 
              InputLabelProps={{ shrink: true }}
            />
            <TextField 
              label='Phone Number' 
              type='tel' 
              value={form.phone} 
              onChange={e => setForm({...form, phone: e.target.value})} 
            />

            {/* Row 2: Email, Address, Password */}
            <TextField 
              label='Email' 
              type='email' 
              value={form.email} 
              onChange={e => setForm({...form, email: e.target.value})} 
              required 
            />
            <TextField 
              label='Address' 
              value={form.address} 
              onChange={e => setForm({...form, address: e.target.value})} 
              fullWidth 
            />
            <TextField 
              label='Password' 
              type='password' 
              value={form.password} 
              onChange={e => setForm({...form, password: e.target.value})} 
              required 
            />

            {/* Row 3: License Details */}
            <TextField 
              label='License Number' 
              value={form.licenseNumber} 
              onChange={e => setForm({...form, licenseNumber: e.target.value})} 
              required 
            />
            <TextField 
              label='Issue Date' 
              type='date' 
              value={form.issueDate} 
              onChange={e => setForm({...form, issueDate: e.target.value})} 
              InputLabelProps={{ shrink: true }}
            />
            <TextField 
              label='Expiry Date' 
              type='date' 
              value={form.expiryDate} 
              onChange={e => setForm({...form, expiryDate: e.target.value})} 
              InputLabelProps={{ shrink: true }}
            />
          </Box>
          
          <Button variant='contained' onClick={add} sx={{ mt: 2 }}>
            Create Driver Account
          </Button>
        </CardContent>
      </Card>
      
      {/* Driver List */}
      <Typography variant='h5' gutterBottom>Current Drivers ({drivers.length})</Typography>
      <div>
        {drivers.map(d=>(
          <Card key={d.id} sx={{mb:1}}>
            <CardContent sx={{display:'flex', justifyContent:'space-between', alignItems: 'center'}}>
              <Box>
                <Typography fontWeight={600}>{d.fullName}</Typography>
                <Typography variant='caption' display="block">{d.email} | Phone: {d.phone || 'N/A'}</Typography>
                <Typography variant='caption' display="block">License: {d.licenseNumber || 'N/A'} (Exp: {d.expiryDate || 'N/A'})</Typography>
              </Box>
              <Button color='error' onClick={()=>del(d.id)}>
                Delete
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Keeping the editDriver function as is, but it should be moved out or properly imported/defined */}
      {/* The editDriver logic provided is incomplete and commented out/isolated for clarity. */}
    </div>
  ) 
}

// NOTE: The editDriver function provided in the prompt is left here for completeness
// but should be moved and updated to use the new 'fullName' and fields correctly.
function editDriver(d){ 
  const name=prompt('Driver name', d.fullName || ''); 
  const phone=prompt('Phone', d.phone || ''); 
  if(name===null) return; 
  import('../firebase').then(mod=>{
    const { db } = mod; 
    const { ref, set } = require('firebase/database'); 
    set(ref(db, `drivers/${d.id}`), {...d, fullName: name, phone}); 
    alert('Updated')
  }) 
}