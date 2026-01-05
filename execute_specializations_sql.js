// Script to execute the specializations table creation SQL
const { createClient } = require('@supabase/supabase-js');

// Use the environment variables or default values from the mobile_flutter .env.dev file
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zusheijhebsmjiyyeiqq.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1c2hlaWpoZWJzbWppeXllaXFxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4MjI0NDAsImV4cCI6MjA2NzM5ODQ0MH0.iwGPaOJPa6OvwX_iA1xvRt5cM72DWfd8Br1pwRTemRc';

const supabase = createClient(supabaseUrl, supabaseKey);

// SQL to create specializations table
const createSpecializationsSQL = `
-- Create specializations table if it doesn't exist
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
`;

async function executeSQL() {
  console.log('Attempting to execute specializations table creation SQL...');
  
  try {
    // First, let's try to check if we can call a stored procedure to execute raw SQL
    // This might work if there's a custom function set up
    const { data, error } = await supabase.rpc('execute_sql', {
      sql_text: createSpecializationsSQL
    });

    if (error) {
      console.log('❌ Could not execute SQL via RPC function:', error.message);
      
      // If that doesn't work, try a different approach
      // Let's just try to verify the table exists now by querying it
      console.log('Checking if specializations table exists...');
      const { data: checkData, error: checkError } = await supabase
        .from('specializations')
        .select('name')
        .limit(1);

      if (checkError) {
        console.log('❌ Specializations table still does not exist:', checkError.message);
        console.log('Manual creation needed via Supabase SQL Editor');
        console.log('\nTo fix this issue:');
        console.log('1. Go to your Supabase Dashboard');
        console.log('2. Navigate to SQL Editor');
        console.log('3. Copy and paste the following SQL:');
        console.log('```sql');
        console.log(createSpecializationsSQL);
        console.log('```');
        console.log('4. Run the query to create the specializations table');
        return false;
      } else {
        console.log('✅ Specializations table exists and has data:', checkData);
        return true;
      }
    } else {
      console.log('✅ SQL executed successfully via RPC:', data);
      return true;
    }
  } catch (err) {
    console.log('❌ Error executing SQL:', err.message);
    console.log('This may require manual execution in the Supabase SQL Editor');
    return false;
  }
}

async function main() {
  console.log('Supabase URL:', supabaseUrl);
  console.log('Attempting to create specializations table...');
  
  const success = await executeSQL();
  
  if (success) {
    console.log('\n✅ Specializations table creation process completed successfully!');
  } else {
    console.log('\n⚠️ Manual intervention required. Please follow the instructions above to create the table in the Supabase SQL Editor.');
  }
  
  process.exit(success ? 0 : 1);
}

main();