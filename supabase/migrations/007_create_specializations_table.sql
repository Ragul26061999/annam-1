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
DROP TRIGGER IF EXISTS update_specializations_updated_at ON specializations;
CREATE TRIGGER update_specializations_updated_at 
    BEFORE UPDATE ON specializations 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON specializations TO authenticated;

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
