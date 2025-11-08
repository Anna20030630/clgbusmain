import React, {useEffect} from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { Typography, Button } from '@mui/material'
import { useNavigate } from 'react-router-dom'

export default function Logout(){ 
  const nav = useNavigate()
  useEffect(()=>{
    async function doSignOut(){ 
      try{ await signOut(auth) }catch(e){ console.error(e) }
      nav('/login')
    }
    doSignOut()
  },[])
  return (<div style={{padding:24}}><Typography>Signing out...</Typography><Button onClick={()=>{ signOut(auth); nav('/login') }}>Sign out now</Button></div>)
}