
import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/Login.jsx'
import Logout from './pages/Logout.jsx'

import AdminDashboard from './pages/AdminDashboard.jsx'

import StudentApp from './pages/StudentApp.jsx'
import StudentProfile from './pages/StudentProfile.jsx'

import StaffApp from './pages/StaffApp.jsx'
import StaffProfile from './pages/StaffProfile.jsx'

import DriverApp from './pages/DriverApp.jsx'
export default function App(){
  return (
    <Routes>
      <Route path='/' element={<Navigate to='/login' replace />} />
      <Route path='/login' element={<Login/>} />
      <Route path='/admin/*' element={<AdminDashboard/>} />
      <Route path='/staff' element={<StaffApp />} />
      <Route path='/staff/profile' element={<StaffProfile />} />
      <Route path='/student' element={<StudentApp />} />
      <Route path='/student/profile' element={<StudentProfile/>} />
      <Route path='/driver' element={<DriverApp/>} />
      <Route path='/logout' element={<Logout/>} />
    </Routes>
  )
}
