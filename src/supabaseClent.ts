import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://aoncwtlzkgenkhtouhwp.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvbmN3dGx6a2dlbmtodG91aHdwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg2MTA4NjEsImV4cCI6MjA3NDE4Njg2MX0.WeNBELbt5RUN084FPw_q3dBGtpa22RLwT2on1tiludY';

export const supabase = createClient(supabaseUrl, supabaseKey);