import React, {useState} from 'react'
import { Container, Paper, Typography, TextField, Button, ToggleButton, ToggleButtonGroup, Alert, Box } from '@mui/material'
import { auth, db } from '../firebase'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth'
import { ref, set, onValue } from 'firebase/database'
import { useNavigate } from 'react-router-dom'

// --- Extended Student Sign-up Fields ---
// We add state for all the new required fields
export default function Login(){
  const [role, setRole] = useState('student') // student | driver | admin | staff
  const [mode, setMode] = useState('signin') // signin | signup
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const nav = useNavigate()

  // Shared states for Student and Staff Sign-up
  const [name, setName] = useState('')
  const [department, setDepartment] = useState('')
  const [phone, setPhone] = useState('')
    
  // Student-specific states
  const [collegeId, setCollegeId] = useState('')
  const [course, setCourse] = useState('')
  
  // Staff-specific states
  const [staffId, setStaffId] = useState('') 
  const [designation, setDesignation] = useState('') 

  // Transportation states (Shared by Student and Staff)
  const [busNo, setBusNo] = useState('')
  const [route, setRoute] = useState('')
  const [stopName, setStopName] = useState('')
  
  // Helper function to clear extra sign-up fields when mode/role changes
  const clearSignUpFields = () => {
    setName(''); setCollegeId(''); setDepartment(''); setCourse('');
    setPhone(''); setBusNo(''); setRoute(''); setStopName('');
    setStaffId(''); setDesignation('');
    setEmail(''); setPassword('');
  }
  
  // Custom setter to handle clearing extra fields when mode changes
  const handleSetMode = (val) => {
    setMode(val);
    clearSignUpFields();
  }
  
  // Custom setter for role
  const handleSetRole = (val) => {
    setRole(val);
    clearSignUpFields();
  }

  // --- Main Handle Function ---
  async function handle(e){
    e.preventDefault(); 
    setError('')
    
    // Basic validation for Staff signup
    if (mode === 'signup' && role === 'staff') {
        if (!name || !staffId || !department || !designation || !phone || !email || !password || !route || !stopName) {
            setError('Please fill in all required staff sign-up fields.');
            return;
        }
    }

    // Basic validation for student signup (existing logic)
    if (mode === 'signup' && role === 'student') {
        if (!name || !collegeId || !department || !course || !phone || !route || !stopName || !email || !password) {
            setError('Please fill in all required student sign-up fields.');
            return;
        }
    }

    try{
      if(mode === 'signup'){
        // SIGN UP flows
        if(role === 'driver'){
          setError('Drivers cannot sign up. Admin will create driver accounts.')
          return
        }
        
        // 1. Create User in Firebase Authentication
        const uc = await createUserWithEmailAndPassword(auth, email, password)
        const uid = uc.user.uid;

        if(role === 'admin'){
          const secret = prompt('Enter admin secret to create admin:')
          if(secret !== import.meta.env.VITE_ADMIN_SECRET){ setError('Invalid admin secret'); return }
          await set(ref(db, `admins/${uid}`), { email, role:'admin' })
          nav('/admin/home')
        } 
        
        else if(role === 'staff'){
          // 2. UPDATED: Save complete staff profile data including transportation
          const signupProfileData = {
              name: name,
              email: email, 
              phone: phone,
              staffId: staffId,
              department: department,
              designation: designation,
              route: route, // NEW
              busNo: busNo, // Keep for data model consistency, even if not on form
              stopName: stopName, // NEW
              assignedBus: null, 
          };
          
          await set(ref(db, `staffs/${uid}`), signupProfileData)
          nav('/staff') 
        }
        
        else if(role === 'student'){
          // Existing Student Save flow
          const signupProfileData = {
              name: name,
              email: email, 
              phone: phone,
              collegeId: collegeId,
              department: department,
              course: course,
              route: route,
              stopName: stopName,
              assignedBus: null,
          };
          
          await set(ref(db, `students/${uid}`), signupProfileData)
          nav('/student')
        }
      } 
      
      else {
        // SIGN IN flows (Roles are checked against their respective database nodes)
        const uc = await signInWithEmailAndPassword(auth, email, password)
        const uid = uc.user.uid;

        if(role === 'admin'){
          let ok = false
          await new Promise((res)=> onValue(ref(db, `admins/${uid}`), snap=>{ if(snap.exists()) ok = true; res(); }, { once: true }))
          if(!ok){ setError('Not an admin'); return }
          nav('/admin/home')
        } 
        else if(role === 'driver'){
          let ok = false
          await new Promise((res)=> onValue(ref(db, `drivers/${uid}`), snap=>{ if(snap.exists()) ok = true; res(); }, { once: true }))
          if(!ok){ setError('Not a driver or account not created by admin'); return }
          nav('/driver')
        } 
        else if(role === 'staff'){
          let ok = false
          await new Promise((res)=> onValue(ref(db, `staffs/${uid}`), snap=>{ if(snap.exists()) ok = true; res(); }, { once: true }))
          if(!ok){ setError('Not a staff member or profile incomplete'); return }
          nav('/staff')
        }
        else { // Assumes if role is 'student'
          let ok = false
          await new Promise((res)=> onValue(ref(db, `students/${uid}`), snap=>{ if(snap.exists()) ok = true; res(); }, { once: true }))
          if(!ok){ setError('Not a student or profile incomplete'); return }
          nav('/student')
        }
      }
    }catch(err){ setError(err.message) }
  }

  // --- Rendering Logic ---
  const isStudentSignUp = mode === 'signup' && role === 'student';
  const isStaffSignUp = mode === 'signup' && role === 'staff';

  return (
    <Container maxWidth='sm' sx={{mt:8}}>
      <Paper elevation={6}>
        <Box sx={{display:'flex',alignItems:'center',gap:12,p:3}}>
          <img src='/watch-logo.png' alt='logo' style={{width:64}} className='logo'/>
          <div>
            <Typography variant='h5' sx={{fontWeight:700}}>Watch My Bus — College</Typography>
            <Typography className='small-muted'>Separate secure logins for Admin, Driver, Student, and Staff</Typography>
          </div>
        </Box>

        <Box sx={{display:'flex', gap:2, p:3, alignItems:'center'}}>
          <ToggleButtonGroup value={role} exclusive onChange={(e,val)=>val && handleSetRole(val)}>
            <ToggleButton value='student'>Student</ToggleButton>
            <ToggleButton value='staff'>Staff</ToggleButton> 
            <ToggleButton value='driver'>Driver</ToggleButton>
            <ToggleButton value='admin'>Admin</ToggleButton>
          </ToggleButtonGroup>

          <ToggleButtonGroup value={mode} exclusive onChange={(e,val)=>val && handleSetMode(val)} sx={{ml:2}}>
            <ToggleButton value='signin'>Sign in</ToggleButton>
            <ToggleButton value='signup'>Sign up</ToggleButton>
          </ToggleButtonGroup>
        </Box>

        <Box component='form' onSubmit={handle} sx={{p:3}}>
          {/* Always Visible: Email and Password */}
          <TextField 
            label='Email' fullWidth type='email' 
            value={email} onChange={e=>setEmail(e.target.value)} 
            sx={{mb:2}} required 
          />
          <TextField 
            label='Password' fullWidth type='password' 
            value={password} onChange={e=>setPassword(e.target.value)} 
            sx={{mb:2}} required 
          />
          
          {/* CONDITIONAL: Staff Sign-up Fields */}
          {isStaffSignUp && (
            <Box sx={{mt:3}}>
              <Typography variant='subtitle1' sx={{mb:2}}>Staff & Professional Details</Typography>
              <TextField label='Full Name' fullWidth value={name} onChange={e=>setName(e.target.value)} sx={{mb:2}} required />
              <TextField label='Staff/Employee ID' fullWidth value={staffId} onChange={e=>setStaffId(e.target.value)} sx={{mb:2}} required />
              <TextField label='Designation' fullWidth value={designation} onChange={e=>setDesignation(e.target.value)} sx={{mb:2}} required />
              <TextField label='Department' fullWidth value={department} onChange={e=>setDepartment(e.target.value)} sx={{mb:2}} required />
              <TextField label='Phone Number' fullWidth type='tel' value={phone} onChange={e=>setPhone(e.target.value)} sx={{mb:2}} required />
              
              <Typography variant='subtitle1' sx={{mb:2, mt:3}}>Transportation Details</Typography>
              <TextField label='Route Name' fullWidth value={route} onChange={e=>setRoute(e.target.value)} sx={{mb:2}} required />
              <TextField label='Stop Name' fullWidth value={stopName} onChange={e=>setStopName(e.target.value)} sx={{mb:2}} required />
            </Box>
          )}

          {/* CONDITIONAL: Extended Student Sign-up Fields (Existing) */}
          {isStudentSignUp && (
            <Box sx={{mt:3}}>
              <Typography variant='subtitle1' sx={{mb:2}}>Personal & Academic Details</Typography>
              <TextField label='Full Name' fullWidth value={name} onChange={e=>setName(e.target.value)} sx={{mb:2}} required />
              <TextField label='College ID' fullWidth value={collegeId} onChange={e=>setCollegeId(e.target.value)} sx={{mb:2}} required />
              <TextField label='Department' fullWidth value={department} onChange={e=>setDepartment(e.target.value)} sx={{mb:2}} required />
              <TextField label='Course' fullWidth value={course} onChange={e=>setCourse(e.target.value)} sx={{mb:2}} required />
              <TextField label='Phone Number' fullWidth type='tel' value={phone} onChange={e=>setPhone(e.target.value)} sx={{mb:2}} required />
              
              <Typography variant='subtitle1' sx={{mb:2, mt:3}}>Transportation Details</Typography>
              <TextField label='Route Name' fullWidth value={route} onChange={e=>setRoute(e.target.value)} sx={{mb:2}} required />
              <TextField label='Stop Name' fullWidth value={stopName} onChange={e=>setStopName(e.target.value)} sx={{mb:2}} required />
            </Box>
          )}

          {error && <Alert severity='error' sx={{mb:2}}>{error}</Alert>}
          
          <Button type='submit' variant='contained' fullWidth>
            {mode === 'signup' ? 'Create account' : 'Sign in'}
          </Button>
        </Box>

        <Box sx={{p:2, display:'flex', justifyContent:'center'}}>
          <Typography variant='caption' className='small-muted'>
            Drivers cannot sign up. Admins create driver accounts.
          </Typography>
        </Box>
      </Paper>
    </Container>
  )
}