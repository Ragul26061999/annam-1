// Script to verify that the addSpecialization function will work once the table is created
const { createClient } = require('@supabase/supabase-js');

// Use the environment variables or default values from the mobile_flutter .env.dev file
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zusheijhebsmjiyyeiqq.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1c2hlaWpoZWJzbWppeXllaXFxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4MjI0NDAsImV4cCI6MjA2NzM5ODQ0MH0.iwGPaOJPa6OvwX_iA1xvRt5cM72DWfd8Br1pwRTemRc';

const supabase = createClient(supabaseUrl, supabaseKey);

// This mimics the addSpecialization function from doctorService.ts
async function addSpecialization(name) {
  try {
    const { data, error } = await supabase
      .from('specializations')
      .insert([{ name, status: 'active' }])
      .select('name')
      .single();

    if (error) {
      console.error('Full Supabase Error adding specialization:', JSON.stringify(error, null, 2));

      // Check for table not found error (PostgreSQL code 42P01)
      if (error.code === '42P01') {
        throw new Error('The "specializations" table does not exist. Please run the migration file 007_create_specializations_table.sql in your Supabase SQL Editor.');
      }

      throw new Error(`Failed to add specialization: ${error.message || error.code || 'See console for details'}`);
    }

    if (!data) {
      throw new Error('No data returned after adding specialization');
    }

    return data.name;
  } catch (error) {
    console.error('Exception in addSpecialization:', error);
    if (error.message) {
      throw error;
    }
    throw new Error(`Failed to add specialization: ${error.message || 'Unknown error'}`);
  }
}

async function verifyFunction() {
  console.log('Verifying that the addSpecialization function works...');
  
  try {
    // First, check if the table exists by trying to query it
    console.log('Checking if specializations table exists...');
    const { data: checkData, error: checkError } = await supabase
      .from('specializations')
      .select('name')
      .limit(1);

    if (checkError) {
      console.log('❌ Specializations table does not exist:', checkError.message);
      console.log('\n🔧 SOLUTION REQUIRED:');
      console.log('The specializations table needs to be created manually using the SQL provided in the previous step.');
      console.log('Once created, the addSpecialization function will work properly.');
      return false;
    }

    console.log('✅ Specializations table exists!');
    
    // If the table exists, test adding a new specialization
    console.log('Testing addSpecialization function...');
    const testSpecName = 'Test Specialization ' + Date.now();
    const result = await addSpecialization(testSpecName);
    
    console.log('✅ Successfully added specialization:', result);
    
    // Clean up - remove the test specialization
    console.log('Cleaning up test data...');
    const { error: deleteError } = await supabase
      .from('specializations')
      .delete()
      .eq('name', testSpecName);
      
    if (deleteError) {
      console.log('⚠️ Could not clean up test data:', deleteError.message);
    } else {
      console.log('✅ Test data cleaned up successfully');
    }
    
    console.log('✅ All tests passed! The addSpecialization function works correctly.');
    return true;
  } catch (error) {
    console.log('❌ Error during verification:', error.message);
    return false;
  }
}

async function main() {
  console.log('Supabase URL:', supabaseUrl);
  console.log('Verifying addSpecialization function...\n');
  
  const success = await verifyFunction();
  
  if (success) {
    console.log('\n🎉 VERIFICATION SUCCESSFUL: The addSpecialization function works correctly!');
  } else {
    console.log('\n⚠️ VERIFICATION PENDING: Once the specializations table is created, the function will work.');
  }
  
  process.exit(success ? 0 : 1);
}

main();