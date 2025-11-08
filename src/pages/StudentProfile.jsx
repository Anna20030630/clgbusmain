import React, {useEffect, useState} from 'react'
import { ref, onValue, set } from 'firebase/database'
import { auth, db } from '../firebase'
import { TextField, Button, Typography, Box, Paper, Divider, IconButton } from '@mui/material'
import { toast } from 'react-toastify' // Added toast for better UX
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

// Define the initial state with all required fields
const initialProfileState = {
  name: '',
  email: '',
  phone: '',
  collegeId: '',     // New Field: College ID
  department: '',    // New Field: Department
  course: '',        // New Field: Course
  busNo: '',         // New Field: Bus Number
  route: '',         // New Field: Route Name
  stopName: '',      // New Field: Stop Name
  // Note: Password should not be stored here, only handled during sign-up/login/reset
  // assignedBus and other fields might come from the database but aren't editable here
};


export default function StudentProfile(){
  const nav = useNavigate();
  const [profile, setProfile] = useState(initialProfileState)
  const [isSaving, setIsSaving] = useState(false)
  const [buses, setBuses] = useState([]); // State to hold all buses
  const uid = auth.currentUser?.uid

  // Load profile data from Firebase
  useEffect(()=> {
    if(!uid) return

    // Ensure the profile state is updated only with keys present in the database
    const pref = ref(db, `students/${uid}`)
    return onValue(pref, snap => {
      const val = snap.val() || {}
      // Merge fetched data with initial state to ensure all fields are present
      setProfile(prev => ({...prev, ...val}))
    })
  },[uid]) // Depend on uid instead of auth.currentUser

  // Fetch all buses to map ID to number
  useEffect(() => {
    const busesRef = ref(db, 'buses');
    return onValue(busesRef, (snapshot) => {
      const val = snapshot.val() || {};
      const arr = Object.keys(val).map(k => ({ id: k, ...val[k] }));
      setBuses(arr);
    });
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target
    setProfile(prev => ({...prev, [name]: value}))
  }

  // Save updated profile data to Firebase
  async function save(){
    if(!uid) { 
      toast.error('You are not logged in.'); 
      return 
    }
    
    setIsSaving(true)
    try {
      // 1. Prepare data for Firebase: Only save the fields the user can edit/view.
      // We explicitly exclude 'assignedBus' or other system-managed fields if they were in state.
      // For simplicity here, we save the entire 'profile' state.
      await set(ref(db, `students/${uid}`), profile)
      toast.success('Profile saved successfully!')
    } catch (e) {
      console.error("Error saving profile:", e)
      toast.error('Failed to save profile. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Box sx={{p:3}}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <IconButton onClick={() => nav(-1)} sx={{ mr: 1 }}>
              <ArrowBackIcon />
          </IconButton>
          <Typography variant="h5">My Profile</Typography>
      </Box>
      <Paper sx={{p:3, maxWidth:600, margin: 'auto'}}>
        <div style={{maxWidth:500}}>
          
          <Typography variant='h6' sx={{mb:2}}>Personal Details</Typography>
          <TextField 
            fullWidth label='Full Name' name='name' sx={{mb:2}} 
            value={profile.name||''} onChange={handleChange}
          />
          <TextField 
            fullWidth label='Email' name='email' sx={{mb:2}} 
            value={profile.email||''} onChange={handleChange} type='email' disabled // Email usually disabled once set
          />
          <TextField 
            fullWidth label='Phone Number' name='phone' sx={{mb:2}} 
            value={profile.phone||''} onChange={handleChange} type='tel'
          />

          <Divider sx={{my:3}} />

          <Typography variant='h6' sx={{mb:2}}>Academic/ID Details</Typography>
          <TextField 
            fullWidth label='College ID' name='collegeId' sx={{mb:2}} 
            value={profile.collegeId||''} onChange={handleChange}
          />
          <TextField 
            fullWidth label='Department' name='department' sx={{mb:2}} 
            value={profile.department||''} onChange={handleChange}
          />
          <TextField 
            fullWidth label='Course' name='course' sx={{mb:2}} 
            value={profile.course||''} onChange={handleChange}
          />

          <Divider sx={{my:3}} />

          <Typography variant='h6' sx={{mb:2}}>Transportation Details</Typography>
          <TextField 
            fullWidth label='Route Name' name='route' sx={{mb:2}} 
            value={profile.route||''} onChange={handleChange}
          />
          <TextField 
            fullWidth label='Stop Name' name='stopName' sx={{mb:2}} 
            value={profile.stopName||''} onChange={handleChange}
          />

          <TextField
            fullWidth label="Admin Assigned Bus" sx={{mb:2}}
            value={buses.find(b => b.id === profile.assignedBus)?.number || 'Not Assigned'}
            disabled
          />

          <Button 
            variant='contained' 
            onClick={save} 
            disabled={isSaving} 
            sx={{mt:2}}
          >
            {isSaving ? 'Saving...' : 'Save Profile'}
          </Button>
        </div>
      </Paper>
    </Box>
  )
}