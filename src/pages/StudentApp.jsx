import React, {useEffect, useState} from 'react'
import { useJsApiLoader, GoogleMap, Marker } from '@react-google-maps/api'
import { ref, onValue } from 'firebase/database'
import { db, auth } from '../firebase' 
import { Select, MenuItem, Typography, Box, Paper, List, ListItem, ListItemText, Button } from '@mui/material'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'

const containerStyle = { width: '100%', height: '400px' }

export default function StudentApp(){
  const nav = useNavigate()
  const [buses, setBuses] = useState([])
  const [assignedBus, setAssignedBus] = useState(null)
  const [viewBus, setViewBus] = useState(null)
  const [positions, setPositions] = useState({})
  const [notifications, setNotifications] = useState([]);
  const [specialSchedules, setSpecialSchedules] = useState({});
  const user = auth.currentUser && auth.currentUser.uid

  // load buses list
  useEffect(()=>{
    const bref = ref(db, 'buses')
    return onValue(bref, snap => {
      const val = snap.val() || {}
      const arr = Object.keys(val).map(k=>({id:k, ...val[k]}))
      setBuses(arr)
    })
  },[])

  // load student's assigned bus
  useEffect(()=>{
    if(!user) return
    const sref = ref(db, `students/${user}`)
    return onValue(sref, snap => {
      const val = snap.val() || {}
      setAssignedBus(val.assignedBus || null)
      if(val.assignedBus) setViewBus(val.assignedBus)
    })
  },[user])

  // listen to live positions if any under 'positions/{busId}'
  useEffect(()=>{
    const pref = ref(db, 'positions')
    return onValue(pref, snap=>{
      const val = snap.val() || {}
      setPositions(val)
    })
  },[])

  // listen for notifications
  useEffect(() => {
    if (!user) return;
    const notifRef = ref(db, `notifications/students/${user}`);
    return onValue(notifRef, (snapshot) => {
      const data = snapshot.val() || {};
      const notifList = Object.keys(data)
        .map((key) => ({ id: key, ...data[key] }))
        .sort((a, b) => b.time - a.time); // Newest first
      setNotifications(notifList);
    });
  }, [user]);

  // listen for special schedules
  useEffect(() => {
    const specialSchedulesRef = ref(db, 'specialSchedules');
    return onValue(specialSchedulesRef, (snapshot) => {
      setSpecialSchedules(snapshot.val() || {});
    });
  }, []);
  // map loader - user must provide API key in env
  const { isLoaded } = useJsApiLoader({ googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_KEY })

  function findBusById(id){
    return buses.find(b=>b.id === id) || null
  }

  return (
    <Box sx={{p:3}}>
      <Box sx={{display:'flex', justifyContent:'space-between', alignItems:'center', mb:2}}>
        <div>
          <Typography variant='h5'>Student Dashboard</Typography>
          <Typography className='small-muted'>Welcome — view your assigned bus and live location</Typography>
        </div>
        <div className='header-controls'>
          <Button variant='outlined' onClick={()=>nav('/student/profile')}>Profile</Button>
          <Button variant='contained' onClick={()=>nav('/logout')}>Logout</Button>
        </div>
      </Box>

      <Paper sx={{p:2, mb:2}}>
        <Typography variant='subtitle1'>Assigned Bus: <strong>{findBusById(assignedBus)?.number || assignedBus || 'Not assigned'}</strong>
        {assignedBus && <Button variant='outlined' sx={{ml:2}} onClick={()=> callDriverHelper( (buses.find(b=>b.id===assignedBus) || {}).driverId ) }>Call Driver</Button>}</Typography>
        <Typography variant='body2' className='small-muted' sx={{mb:1}}>You can view other buses on the map using "View bus" selector.</Typography>

        <Box sx={{display:'flex', gap:2, alignItems:'center'}}>
          <Select value={viewBus||''} onChange={e=> setViewBus(e.target.value)} sx={{minWidth:220}}>
            <MenuItem value=''>-- Select bus to view --</MenuItem>
            {buses.map(b=>(<MenuItem key={b.id} value={b.id}>{b.number || b.name || b.id}</MenuItem>))}
          </Select>
          <Button variant='outlined' onClick={()=> setViewBus(assignedBus)}>Show my assigned</Button>
        </Box>
      </Paper>

      {/* Notifications Section */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" gutterBottom>Notifications</Typography>
        {notifications.length === 0 ? (
          <Typography variant="body2">No new notifications.</Typography>
        ) : (
          <List sx={{ maxHeight: 220, overflow: 'auto' }}>
            {notifications.map((notif) => {
              // Find the bus ID in the message and replace it with the bus number
              let displayMessage = notif.message;
              const bus = buses.find(b => displayMessage.includes(b.id));
              if (bus) {
                displayMessage = displayMessage.replace(bus.id, bus.number);
              }

              return (
                <ListItem key={notif.id} divider>
                  <ListItemText primary={notif.title} secondary={displayMessage} />
                </ListItem>
              );
            })}
          </List>
        )}
      </Paper>

      {/* Special Schedules Section */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" gutterBottom>Upcoming Special Schedules</Typography>
        {Object.keys(specialSchedules).length === 0 ? (
          <Typography variant="body2">No special schedules announced.</Typography>
        ) : (
          Object.entries(specialSchedules).map(([date, schedules]) => (
            <Box key={date} mb={2}>
              <Typography variant="subtitle1"><strong>{new Date(date).toDateString()}</strong></Typography>
              {Object.values(schedules).map((s, i) => <Typography key={i} variant="body2">{`- Bus ${s.busNumber} on route '${s.routeName}'`}</Typography>)}
            </Box>
          ))
        )}
      </Paper>
      <Paper sx={{p:2}}>
        {isLoaded ? (
          <GoogleMap mapContainerStyle={containerStyle} center={ { lat: 9.9312, lng: 76.2673 } } zoom={12}>
            {viewBus && positions && positions[viewBus] && <Marker position={positions[viewBus]} label={'Bus'} />}
            {/* show all buses lightly */}
            {buses.map(b=>{
              const pos = positions && positions[b.id]
              if(!pos) return null
              return <Marker key={b.id} position={pos} label={b.id} />
            })}
          </GoogleMap>
        ) : <Typography>Loading map...</Typography>}
      </Paper>
    </Box>
  )
}

async function callDriverHelper(driverId){
  if(!driverId){ toast.error('Driver not found'); return }
  // read driver phone
  try{
    const dref = ref(db, `drivers/${driverId}`)
    let phone = null
    await new Promise(res=> onValue(dref, snap=>{ const v=snap.val()||{}; phone = v.phoneNumber || v.phone || v.mobile || null; res(); }, {onlyOnce:true}))
    if(!phone){ toast.error('Driver phone not available'); return }
    toast.info('Launching dialer...')
    window.open(`tel:${phone}`)
  }catch(e){ toast.error('Failed to call driver') }
}
