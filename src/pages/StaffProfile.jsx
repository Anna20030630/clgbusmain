import React, { useEffect, useState } from 'react';
import { ref, onValue, set } from 'firebase/database';
import { db, auth } from '../firebase';
import { Typography, Paper, Box, Button, CircularProgress, TextField, Divider, IconButton } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const initialProfileState = {
    name: '',
    email: '',
    phone: '',
    staffId: '',
    department: '',
    designation: '',
    route: '',
    stopName: '',
};

export default function StaffProfile() {
    const nav = useNavigate();
    const [profile, setProfile] = useState(initialProfileState);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [buses, setBuses] = useState([]);
    const uid = auth.currentUser?.uid;

    useEffect(() => {
        if (!uid) {
            nav('/login');
            return;
        }
        const staffRef = ref(db, `staffs/${uid}`);
        const unsubscribe = onValue(staffRef, (snapshot) => {
            const profileData = snapshot.val() || {};
            setProfile(prev => ({ ...prev, ...profileData }));
            setLoading(false);
        });
        return () => unsubscribe();
    }, [uid, nav]);

    useEffect(() => {
        const busesRef = ref(db, 'buses');
        const unsubscribe = onValue(busesRef, (snapshot) => {
            const val = snapshot.val() || {};
            const arr = Object.keys(val).map(k => ({ id: k, ...val[k] }));
            setBuses(arr);
        });
        return () => unsubscribe();
    }, []);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setProfile(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        if (!uid) {
            toast.error("You must be logged in to update your profile.");
            return;
        }
        setIsSaving(true);
        try {
            const staffRef = ref(db, `staffs/${uid}`);
            await set(staffRef, profile);
            toast.success("Profile updated successfully!");
        } catch (error) {
            toast.error("Failed to update profile: " + error.message);
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) {
        return <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}><CircularProgress /></Box>;
    }

    return (
        <Box sx={{ p: 3, maxWidth: 600, margin: 'auto' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <IconButton onClick={() => nav(-1)} sx={{ mr: 1 }}>
                    <ArrowBackIcon />
                </IconButton>
                <Typography variant="h5">My Profile</Typography>
            </Box>
            <Paper sx={{ p: 3 }}>
                <Typography variant='h6' sx={{ mb: 2 }}>Personal Details</Typography>
                <TextField fullWidth label='Full Name' name='name' sx={{ mb: 2 }} value={profile.name || ''} onChange={handleInputChange} />
                <TextField fullWidth label='Email' name='email' sx={{ mb: 2 }} value={profile.email || ''} disabled />
                <TextField fullWidth label='Phone Number' name='phone' sx={{ mb: 2 }} value={profile.phone || ''} onChange={handleInputChange} type='tel' />

                <Divider sx={{ my: 3 }} />

                <Typography variant='h6' sx={{ mb: 2 }}>Professional Details</Typography>
                <TextField fullWidth label='Staff ID' name='staffId' sx={{ mb: 2 }} value={profile.staffId || ''} onChange={handleInputChange} />
                <TextField fullWidth label='Department' name='department' sx={{ mb: 2 }} value={profile.department || ''} onChange={handleInputChange} />
                <TextField fullWidth label='Designation' name='designation' sx={{ mb: 2 }} value={profile.designation || ''} onChange={handleInputChange} />

                <Divider sx={{ my: 3 }} />

                <Typography variant='h6' sx={{ mb: 2 }}>Transportation Details</Typography>
                <TextField fullWidth label='Route Name' name='route' sx={{ mb: 2 }} value={profile.route || ''} onChange={handleInputChange} />
                <TextField fullWidth label='Stop Name' name='stopName' sx={{ mb: 2 }} value={profile.stopName || ''} onChange={handleInputChange} />
                <TextField
                    fullWidth
                    label="Admin Assigned Bus"
                    sx={{ mb: 2 }}
                    value={buses.find(b => b.id === profile.assignedBus)?.number || 'Not Assigned'}
                    disabled
                />

                <Button variant='contained' onClick={handleSave} disabled={isSaving} sx={{ mt: 2 }}>
                    {isSaving ? 'Saving...' : 'Save Profile'}
                </Button>
            </Paper>
        </Box>
    );
}