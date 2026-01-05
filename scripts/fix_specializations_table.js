const { Client } = require('pg');

async function checkAndCreateSpecializations() {
    const client = new Client({
        host: '127.0.0.1',
        port: 54325,
        user: 'postgres',
        password: 'postgres',
        database: 'postgres'
    });

    try {
        await client.connect();
        console.log('Connected to database');

        const checkTableResult = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'specializations'
      );
    `);

        if (!checkTableResult.rows[0].exists) {
            console.log('Specializations table does not exist. Creating it...');
            await client.query(`
        -- Create specializations table
        CREATE TABLE IF NOT EXISTS specializations (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name TEXT NOT NULL UNIQUE,
            description TEXT,
            status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        -- Add updated_at trigger for specializations
        -- Using existing function update_updated_at_column if it exists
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
      `);
            console.log('✅ Specializations table created successfully');
        } else {
            console.log('Specializations table already exists');
        }

        await client.end();
    } catch (err) {
        console.error('❌ Error:', err.message);
        process.exit(1);
    }
}

checkAndCreateSpecializations();
