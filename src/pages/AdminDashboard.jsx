import React from 'react'
import { Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, AppBar, Typography } from '@mui/material'
import { Link, Routes, Route, Navigate } from 'react-router-dom'
import AdminHome from './AdminHome.jsx'
import AdminDrivers from './AdminDrivers.jsx'
import AdminBuses from './AdminBuses.jsx'
import AdminRoutes from './AdminRoutes.jsx'
import AdminAssign from './AdminAssign.jsx'
import AdminLiveMonitoring from './AdminLiveMonitoring.jsx'
// 👇 NEW IMPORT for the dedicated user details page
import AdminUserDetails from './AdminUserDetails.jsx'
import AdminViewMessages from './AdminViewMessages.jsx'
import AdminSpecialSchedule from './AdminSpecialSchedule.jsx'
import Logout from './Logout.jsx'
import AssignmentIcon from '@mui/icons-material/Assignment'
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus'
import PersonIcon from '@mui/icons-material/Person'
import MapIcon from '@mui/icons-material/Map'
import PeopleIcon from '@mui/icons-material/People' // Icon for User Details
import MessageIcon from '@mui/icons-material/Message' // Icon for View Messages
import EventIcon from '@mui/icons-material/Event' // Icon for Special Schedule

const drawerWidth = 260
export default function AdminDashboard(){
  return (
    <Box sx={{display:'flex'}}>
      <AppBar position='fixed' sx={{zIndex:1200, background:'white', color:'black', borderBottom:'1px solid #eee'}}>
        <Toolbar>
          <img src='/watch-logo.png' style={{width:36, marginRight:12}} alt='logo'/>
          <Typography variant='h6' sx={{color:'var(--brand-blue)'}}>College Bus Tracking — Admin</Typography>
        </Toolbar>
      </AppBar>
      <Drawer variant='permanent' sx={{width:drawerWidth, ['& .MuiDrawer-paper']:{width:drawerWidth, boxSizing:'border-box', background:'#fff'}}}>
        <Toolbar />
        <List>
          <ListItemButton component={Link} to='home'><ListItemIcon><DirectionsBusIcon/></ListItemIcon><ListItemText primary='Home'/></ListItemButton>
          <ListItemButton component={Link} to='drivers'><ListItemIcon><PersonIcon/></ListItemIcon><ListItemText primary='Drivers'/></ListItemButton>
          <ListItemButton component={Link} to='userdetails'>
            <ListItemIcon><PeopleIcon/></ListItemIcon>
            <ListItemText primary='View User Details' />
          </ListItemButton>
          
          <ListItemButton component={Link} to='buses'><ListItemIcon><DirectionsBusIcon/></ListItemIcon><ListItemText primary='Buses'/></ListItemButton>
          <ListItemButton component={Link} to='routes'><ListItemIcon><MapIcon/></ListItemIcon><ListItemText primary='Routes & Stops'/></ListItemButton>
          <ListItemButton component={Link} to='assign'><ListItemIcon><AssignmentIcon/></ListItemIcon><ListItemText primary='Assign'/></ListItemButton>
          <ListItemButton component={Link} to='live'><ListItemIcon><MapIcon/></ListItemIcon><ListItemText primary='Live Monitoring'/></ListItemButton>
          <ListItemButton component={Link} to='view-messages'><ListItemIcon><MessageIcon/></ListItemIcon><ListItemText primary='View Messages'/></ListItemButton>
          <ListItemButton component={Link} to='special-schedule'><ListItemIcon><EventIcon/></ListItemIcon><ListItemText primary='Special Schedule'/></ListItemButton>
        </List>
        <List sx={{position:'absolute', bottom:16, width:'100%'}}>
          <ListItemButton component={Link} to='logout'><ListItemText primary='Logout' /></ListItemButton>
        </List>
      </Drawer>
      <Box component='main' sx={{flexGrow:1, p:3}}>
        <Toolbar />
        <Routes>
          <Route path='/' element={<Navigate to='home' replace />} />
          <Route path='home' element={<AdminHome/>} />
          <Route path='drivers' element={<AdminDrivers/>} />
          <Route path='buses' element={<AdminBuses/>} />
          <Route path='routes' element={<AdminRoutes/>} />
          <Route path='assign' element={<AdminAssign/>} />
          <Route path='userdetails' element={<AdminUserDetails/>} />
          <Route path='view-messages' element={<AdminViewMessages/>} />
          <Route path='special-schedule' element={<AdminSpecialSchedule/>} />
          <Route path='live' element={<AdminLiveMonitoring/>} />
          <Route path='logout' element={<Logout/>} />
        </Routes>
      </Box>
    </Box>
  )
}