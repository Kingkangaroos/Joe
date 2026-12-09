// Deployment marker. The real implementation and secrets live in Supabase.
// fitbit-sync handles owner-authorized Google OAuth and the hourly scheduled import.
// Daily steps, sleep, completed exercise and existing health metrics are persisted
// in the owner's health_fitbit row over a rolling 14-day window (60 retained days).
// The client applies the daily mission rules after reconciling the cloud RPG state.
// See FITBIT-SETUP.md for the connection and schedule.
