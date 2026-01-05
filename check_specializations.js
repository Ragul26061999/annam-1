// Simple script to check if specializations table exists
const { createClient } = require('@supabase/supabase-js');

// Use the environment variables or default values from the mobile_flutter .env.dev file
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zusheijhebsmjiyyeiqq.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1c2hlaWpoZWJzbWppeXllaXFxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4MjI0NDAsImV4cCI6MjA2NzM5ODQ0MH0.iwGPaOJPa6OvwX_iA1xvRt5cM72DWfd8Br1pwRTemRc';

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables. Please check your .env.local file.');
  console.log('NEXT_PUBLIC_SUPABASE_URL exists:', !!process.env.NEXT_PUBLIC_SUPABASE_URL);
  console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY exists:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSpecializationsTable() {
  try {
    console.log('Checking if specializations table exists...');
    
    // Try to query the specializations table
    const { data, error } = await supabase
      .from('specializations')
      .select('name')
      .limit(1);

    if (error) {
      console.log('❌ Specializations table does not exist or has an error:');
      console.log('Error code:', error.code);
      console.log('Error message:', error.message);
      console.log('Error details:', error.details);
      return false;
    }
    
    console.log('✅ Specializations table exists!');
    console.log('Sample data (if any):', data);
    return true;
  } catch (err) {
    console.log('❌ Error checking specializations table:', err.message);
    return false;
  }
}

async function createSpecializationsTable() {
  console.log('Attempting to create specializations table via RPC...');
  
  // This is a fallback approach - trying to execute SQL directly
  // Note: This might not work with normal anon key permissions
  try {
    const { data, error } = await supabase.rpc('exec_sql', {
      sql_query: `
        -- Create specializations table
        CREATE TABLE IF NOT EXISTS specializations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name TEXT NOT NULL UNIQUE,
            description TEXT,
            status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        -- Add updated_at trigger for specializations (if function exists)
        DO $$ 
        BEGIN
            IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
                DROP TRIGGER IF EXISTS update_specializations_updated_at ON specializations;
                CREATE TRIGGER update_specializations_updated_at 
                    BEFORE UPDATE ON specializations 
                    FOR EACH ROW 
                    EXECUTE FUNCTION update_updated_at_column();
            END IF;
        END $$;

        -- Grant necessary permissions
        GRANT SELECT, INSERT, UPDATE, DELETE ON specializations TO authenticated;
        GRANT SELECT, INSERT, UPDATE, DELETE ON specializations TO anon;
        GRANT SELECT, INSERT, UPDATE, DELETE ON specializations TO service_role;

        -- Insert common specializations
        INSERT INTO specializations (name) VALUES
            ('Cardiology'),
            ('Pediatrics'),
            ('Orthopedics'),
            ('Neurology'),
            ('Dermatology'),
            ('Gynecology'),
            ('Psychiatry'),
            ('Radiology'),
            ('General Medicine'),
            ('Surgery'),
            ('Dental'),
            ('ENT'),
            ('Urology'),
            ('Oncology'),
            ('Ophthalmology')
        ON CONFLICT (name) DO NOTHING;
      `
    });

    if (error) {
      console.log('❌ Could not create table via RPC:', error.message);
      return false;
    }
    
    console.log('✅ Specializations table created via RPC!');
    return true;
  } catch (err) {
    console.log('❌ Error creating table via RPC:', err.message);
    return false;
  }
}

async function main() {
  console.log('Supabase URL:', supabaseUrl);
  console.log('Supabase Key exists:', !!supabaseKey);
  
  const tableExists = await checkSpecializationsTable();
  
  if (!tableExists) {
    console.log('\nTable does not exist. Attempting to create it...');
    await createSpecializationsTable();
    
    // Check again after attempting to create
    console.log('\nChecking again after creation attempt...');
    await checkSpecializationsTable();
  }
  
  process.exit(0);
}

main();