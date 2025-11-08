import React, {useEffect, useState} from 'react'
import { useJsApiLoader, GoogleMap, Marker } from '@react-google-maps/api'
import { ref, onValue } from 'firebase/database'
import { db } from '../firebase'
import { Select, MenuItem, Typography, Box, Stepper, Step, StepLabel, Paper } from '@mui/material'
const containerStyle = { width: '100%', height: '450px' }
export default function AdminLiveMonitoring(){
  const [buses,setBuses]=useState([])
  const [selectedBus,setSelectedBus]=useState('')
  const [busPos,setBusPos]=useState(null)
  const [routes,setRoutes]=useState({})
  const [currentStopIndex,setCurrentStopIndex]=useState(0)
  const { isLoaded } = useJsApiLoader({ googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_KEY })

  useEffect(()=> onValue(ref(db,'buses'), s=> setBuses(Object.entries(s.val()||{}).map(([id,b])=>({id,...b}))), []), [])
  useEffect(()=> onValue(ref(db,'routes'), s=> setRoutes(s.val()||{}), []), [])
  useEffect(()=>{
    if(!selectedBus) return
    const unsub = onValue(ref(db, `liveLocations/${selectedBus}`), s=> setBusPos(s.val()||null))
    return ()=> unsub()
  },[selectedBus])
  useEffect(()=>{
    if(!busPos || !selectedBus) return
    const bus = buses.find(b=>b.id===selectedBus)
    if(!bus || !bus.assignedRouteId) return
    const r = routes[bus.assignedRouteId]
    if(!r || !r.stops) return
    let idx = 0
    for(let i=0;i<r.stops.length;i++){
      const s = r.stops[i]
      if(!s.lat || !s.lng) continue
      const dx = (s.lat - busPos.lat)
      const dy = (s.lng - busPos.lng)
      const dist = Math.sqrt(dx*dx + dy*dy)
      if(dist < 0.0005) { idx = i; break }
    }
    setCurrentStopIndex(idx)
  },[busPos, buses, routes, selectedBus])
  const selectedRoute = (()=>{ const bus = buses.find(b=>b.id===selectedBus); if(!bus) return null; return routes[bus.assignedRouteId] || null })()
  return (<div style={{padding:24}}>
    <Typography variant='h4' gutterBottom>Live Monitoring</Typography>
    <Box sx={{mb:2}}>
      <Select value={selectedBus} onChange={e=>setSelectedBus(e.target.value)} displayEmpty sx={{minWidth:220}}>
        <MenuItem value=''>-- Select Bus --</MenuItem>
        {buses.map(b=>(<MenuItem key={b.id} value={b.id}>{b.number || b.id}</MenuItem>))}
      </Select>
    </Box>
    {isLoaded ? (<GoogleMap mapContainerStyle={containerStyle} center={busPos||{lat:10.0159,lng:76.3419}} zoom={13}>{busPos && <Marker position={busPos} />}</GoogleMap>) : <p>Loading map...</p>}
    <Paper sx={{p:2, mt:2}}>
      <Typography variant='h6'>Route Stops</Typography>
      {selectedRoute && selectedRoute.stops && selectedRoute.stops.length>0 ? (
        <Stepper activeStep={currentStopIndex} orientation='vertical'>
          {selectedRoute.stops.map((s, idx)=>(
            <Step key={idx} completed={idx < currentStopIndex}>
              <StepLabel>{s.name || s} — ETA: {s.etaFromStart || 0} min</StepLabel>
            </Step>
          ))}
        </Stepper>
      ) : <Typography>No route/stops available.</Typography>}
    </Paper>
  </div>)
}
