import React, { useState, useEffect } from 'react';
import { Typography, Paper, Box, List, ListItem, ListItemText, Card, CardContent, CircularProgress, Alert, TextField, Button } from '@mui/material';
import { ref, onValue, query, orderByChild, get, set } from 'firebase/database';
import { db } from '../firebase';
import { toast } from 'react-toastify';

export default function AdminViewMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    // Query to fetch admin notifications and order them by timestamp
    const messagesRef = query(ref(db, 'notifications/admins'), orderByChild('time'));

    const unsubscribe = onValue(messagesRef, (snapshot) => {
      const data = snapshot.val() || {};
      const messageList = Object.keys(data)
        .map(key => ({ id: key, ...data[key] }))
        .sort((a, b) => b.time - a.time); // Sort descending (newest first) by 'time' field
      
      setMessages(messageList);
      setLoading(false);
    });

    // Cleanup subscription on component unmount
    return () => unsubscribe();
  }, []);

  const handleSendBroadcast = async () => {
    if (!broadcastMessage.trim()) {
      return toast.error('Please enter a message to send.');
    }
    setIsSending(true);

    const notification = {
      title: 'Admin Announcement',
      message: broadcastMessage,
      time: Date.now(),
    };

    try {
      const userTypes = ['students', 'staffs', 'drivers'];
      const notificationPromises = [];

      for (const userType of userTypes) {
        const usersSnapshot = await get(ref(db, userType));
        if (usersSnapshot.exists()) {
          Object.keys(usersSnapshot.val()).forEach(userId => {
            const userNotifRef = ref(db, `notifications/${userType}/${userId}/${notification.time}`);
            notificationPromises.push(set(userNotifRef, notification));
          });
        }
      }

      // Also save to a central log
      notificationPromises.push(set(ref(db, `all_notifications/${notification.time}`), notification));

      await Promise.all(notificationPromises);

      toast.success('Notification sent to all users!');
      setBroadcastMessage('');
    } catch (error) {
      toast.error('Failed to send notification. Please try again.');
      console.error('Broadcast error:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Paper>
      <Box p={3}>
        <Typography variant="h4" gutterBottom>
          Driver Messages
        </Typography>

        <Card sx={{ mb: 4, p: 2 }}>
          <Typography variant="h6">Send Broadcast Notification</Typography>
          <TextField label="Your message" fullWidth multiline rows={2} value={broadcastMessage} onChange={(e) => setBroadcastMessage(e.target.value)} sx={{ my: 2 }} />
          <Button variant="contained" onClick={handleSendBroadcast} disabled={isSending}>
            {isSending ? 'Sending...' : 'Send to All Users'}
          </Button>
        </Card>

        {loading ? (
          <CircularProgress />
        ) : messages.length === 0 ? (
          <Alert severity="info">No messages from drivers found.</Alert>
        ) : (
          <List sx={{ width: '100%' }}>
            {messages.map((msg) => {
              const isEmergency = msg.title === 'Driver Emergency';
              return (
              <Card key={msg.id} sx={{ mb: 2, border: isEmergency ? '2px solid red' : 'none' }}>
                <CardContent>
                  <ListItemText
                    primary={<Typography variant="body1"><strong>{msg.title}</strong></Typography>}
                    secondary={<>
                      <Typography variant="body2">From: {msg.driverName || 'Unknown Driver'}</Typography>
                      <Typography variant="body2">{msg.message}</Typography>
                      <Typography variant="caption" color="text.secondary">Sent: {new Date(msg.time).toLocaleString()}</Typography>
                    </>}
                  />
                </CardContent>
              </Card>
              );
            })}
          </List>
        )}
      </Box>
    </Paper>
  );
}