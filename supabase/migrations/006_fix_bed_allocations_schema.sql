-- Migration to fix bed_allocations and patients table schema

-- 1. Fix public.bed_allocations table
-- Add ip_number column
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'bed_allocations' AND column_name = 'ip_number') THEN
        ALTER TABLE public.bed_allocations ADD COLUMN ip_number VARCHAR(20) UNIQUE;
    END IF;
END $$;

-- Update admission_type check constraint
ALTER TABLE public.bed_allocations DROP CONSTRAINT IF EXISTS bed_allocations_admission_type_check;
ALTER TABLE public.bed_allocations ADD CONSTRAINT bed_allocations_admission_type_check 
    CHECK (admission_type IN ('emergency', 'scheduled', 'transfer', 'elective', 'inpatient', 'outpatient'));

-- Add admission_category column
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'bed_allocations' AND column_name = 'admission_category') THEN
        ALTER TABLE public.bed_allocations ADD COLUMN admission_category VARCHAR(100);
    END IF;
END $$;

-- Add staff_id column
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'bed_allocations' AND column_name = 'staff_id') THEN
        ALTER TABLE public.bed_allocations ADD COLUMN staff_id UUID REFERENCES public.users(id);
    END IF;
END $$;

-- Add allocation_id
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'bed_allocations' AND column_name = 'allocation_id') THEN
        ALTER TABLE public.bed_allocations ADD COLUMN allocation_id VARCHAR(50);
    END IF;
END $$;

-- Add admission_time
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'bed_allocations' AND column_name = 'admission_time') THEN
        ALTER TABLE public.bed_allocations ADD COLUMN admission_time TIME;
    END IF;
END $$;

-- 2. Fix public.patients table
-- Add diagnosis column
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'diagnosis') THEN
        ALTER TABLE public.patients ADD COLUMN diagnosis TEXT;
    END IF;
END $$;

-- Add admission_category column to patients
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'admission_category') THEN
        ALTER TABLE public.patients ADD COLUMN admission_category VARCHAR(100);
    END IF;
END $$;

-- Add staff_id column to patients
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patients' AND column_name = 'staff_id') THEN
        ALTER TABLE public.patients ADD COLUMN staff_id UUID REFERENCES public.users(id);
    END IF;
END $$;

-- Update admission_type check constraint for patients
ALTER TABLE public.patients DROP CONSTRAINT IF EXISTS patients_admission_type_check;
ALTER TABLE public.patients ADD CONSTRAINT patients_admission_type_check 
    CHECK (admission_type IN ('emergency', 'elective', 'referred', 'outpatient', 'transfer', 'inpatient'));
