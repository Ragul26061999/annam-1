-- =====================================================
-- COMPREHENSIVE SERVICE PAYMENT SYSTEM MIGRATION
-- For: IP, OP, Lab, and Scan/X-ray Services
-- Date: January 2026
-- Purpose: Unified payment system similar to pharmacy
-- =====================================================

-- =====================================================
-- 1. SERVICE BILLING TABLE
-- Main billing records for all service types
-- =====================================================
CREATE TABLE IF NOT EXISTS service_bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_number VARCHAR(50) UNIQUE NOT NULL,
  
  -- Service Type Classification
  service_type VARCHAR(20) NOT NULL CHECK (service_type IN ('inpatient', 'outpatient', 'lab', 'scan')),
  
  -- Patient & Encounter References
  patient_id UUID REFERENCES patients(id) ON DELETE RESTRICT,
  encounter_id UUID REFERENCES encounter(id) ON DELETE SET NULL,
  
  -- Service-specific References
  bed_allocation_id UUID REFERENCES bed_allocations(id) ON DELETE SET NULL,
  lab_order_id UUID REFERENCES lab_test_orders(id) ON DELETE SET NULL,
  scan_order_id UUID REFERENCES radiology_test_orders(id) ON DELETE SET NULL,
  
  -- Patient Information (for walk-ins or quick billing)
  customer_name VARCHAR(255),
  customer_phone VARCHAR(20),
  customer_uhid VARCHAR(50),
  
  -- Billing Amounts
  subtotal DECIMAL(12, 2) DEFAULT 0 NOT NULL,
  discount DECIMAL(10, 2) DEFAULT 0,
  discount_percent DECIMAL(5, 2) DEFAULT 0,
  tax_amount DECIMAL(10, 2) DEFAULT 0,
  tax_rate DECIMAL(5, 2) DEFAULT 0,
  total_amount DECIMAL(12, 2) NOT NULL,
  
  -- Payment Status
  payment_status VARCHAR(20) DEFAULT 'pending' 
    CHECK (payment_status IN ('pending', 'paid', 'partial', 'refunded', 'completed', 'cancelled')),
  payment_method VARCHAR(20) DEFAULT 'cash'
    CHECK (payment_method IN ('cash', 'card', 'upi', 'insurance', 'online', 'credit')),
  
  -- Payment Tracking
  amount_paid DECIMAL(12, 2) DEFAULT 0,
  balance_due DECIMAL(12, 2) DEFAULT 0,
  
  -- Doctor & Staff References
  doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
  doctor_name VARCHAR(255),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  staff_name VARCHAR(255),
  
  -- Additional Information
  department VARCHAR(100),
  notes TEXT,
  bill_date DATE DEFAULT CURRENT_DATE,
  due_date DATE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for service_bills
CREATE INDEX idx_service_bills_number ON service_bills(bill_number);
CREATE INDEX idx_service_bills_patient ON service_bills(patient_id);
CREATE INDEX idx_service_bills_service_type ON service_bills(service_type);
CREATE INDEX idx_service_bills_date ON service_bills(bill_date);
CREATE INDEX idx_service_bills_status ON service_bills(payment_status);
CREATE INDEX idx_service_bills_encounter ON service_bills(encounter_id);
CREATE INDEX idx_service_bills_doctor ON service_bills(doctor_id);

COMMENT ON TABLE service_bills IS 'Unified billing table for IP, OP, Lab, and Scan services';
COMMENT ON COLUMN service_bills.service_type IS 'Type of service: inpatient, outpatient, lab, or scan';
COMMENT ON COLUMN service_bills.bed_allocation_id IS 'Link to bed allocation for inpatient services';
COMMENT ON COLUMN service_bills.lab_order_id IS 'Link to lab test order for lab services';
COMMENT ON COLUMN service_bills.scan_order_id IS 'Link to scan/radiology order for scan services';

-- =====================================================
-- 2. SERVICE BILL ITEMS TABLE
-- Individual items/charges in each bill
-- =====================================================
CREATE TABLE IF NOT EXISTS service_bill_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID NOT NULL REFERENCES service_bills(id) ON DELETE CASCADE,
  
  -- Item Details
  item_type VARCHAR(50) NOT NULL,
  description VARCHAR(500) NOT NULL,
  item_code VARCHAR(100),
  
  -- Service-specific References
  fee_rate_id UUID REFERENCES fee_rates(id) ON DELETE SET NULL,
  lab_test_id UUID REFERENCES lab_test_catalog(id) ON DELETE SET NULL,
  scan_test_id UUID REFERENCES radiology_test_catalog(id) ON DELETE SET NULL,
  
  -- Pricing
  quantity INTEGER DEFAULT 1 NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(10, 2) NOT NULL,
  total_amount DECIMAL(12, 2) NOT NULL,
  
  -- Discounts
  discount_percent DECIMAL(5, 2) DEFAULT 0,
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  net_amount DECIMAL(12, 2) NOT NULL,
  
  -- Additional Information
  service_date DATE,
  performed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for service_bill_items
CREATE INDEX idx_service_bill_items_bill ON service_bill_items(bill_id);
CREATE INDEX idx_service_bill_items_type ON service_bill_items(item_type);
CREATE INDEX idx_service_bill_items_fee_rate ON service_bill_items(fee_rate_id);
CREATE INDEX idx_service_bill_items_lab_test ON service_bill_items(lab_test_id);
CREATE INDEX idx_service_bill_items_scan_test ON service_bill_items(scan_test_id);

COMMENT ON TABLE service_bill_items IS 'Line items for service bills - consultation, bed charges, tests, procedures';
COMMENT ON COLUMN service_bill_items.item_type IS 'Type: consultation, bed_charges, room_charges, procedure, nursing_care, etc';

-- =====================================================
-- 3. SERVICE PAYMENT HISTORY TABLE
-- Track multiple payments for a single bill
-- =====================================================
CREATE TABLE IF NOT EXISTS service_payment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID NOT NULL REFERENCES service_bills(id) ON DELETE CASCADE,
  
  -- Payment Details
  payment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  amount_paid DECIMAL(12, 2) NOT NULL CHECK (amount_paid > 0),
  payment_method VARCHAR(20) NOT NULL
    CHECK (payment_method IN ('cash', 'card', 'upi', 'gpay', 'insurance', 'online', 'credit', 'cheque')),
  
  -- Transaction Information
  transaction_id VARCHAR(100),
  transaction_reference VARCHAR(200),
  bank_name VARCHAR(100),
  card_last4 VARCHAR(4),
  
  -- Insurance Details (if applicable)
  insurance_provider VARCHAR(200),
  insurance_claim_number VARCHAR(100),
  insurance_approved_amount DECIMAL(12, 2),
  
  -- Received By
  received_by UUID REFERENCES users(id) ON DELETE SET NULL,
  received_by_name VARCHAR(255),
  
  -- Additional Information
  payment_notes TEXT,
  receipt_number VARCHAR(50),
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for service_payment_history
CREATE INDEX idx_service_payment_history_bill ON service_payment_history(bill_id);
CREATE INDEX idx_service_payment_history_date ON service_payment_history(payment_date);
CREATE INDEX idx_service_payment_history_method ON service_payment_history(payment_method);
CREATE INDEX idx_service_payment_history_transaction ON service_payment_history(transaction_id);

COMMENT ON TABLE service_payment_history IS 'Payment transaction history for service bills - supports multiple payments per bill';

-- =====================================================
-- 4. INPATIENT DAILY CHARGES TABLE
-- Track daily charges for inpatient stays
-- =====================================================
CREATE TABLE IF NOT EXISTS inpatient_daily_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID NOT NULL REFERENCES service_bills(id) ON DELETE CASCADE,
  bed_allocation_id UUID NOT NULL REFERENCES bed_allocations(id) ON DELETE CASCADE,
  
  -- Charge Details
  charge_date DATE NOT NULL DEFAULT CURRENT_DATE,
  bed_charges DECIMAL(10, 2) DEFAULT 0,
  room_charges DECIMAL(10, 2) DEFAULT 0,
  nursing_charges DECIMAL(10, 2) DEFAULT 0,
  equipment_charges DECIMAL(10, 2) DEFAULT 0,
  other_charges DECIMAL(10, 2) DEFAULT 0,
  total_daily_charges DECIMAL(12, 2) NOT NULL,
  
  -- Status
  status VARCHAR(20) DEFAULT 'pending'
    CHECK (status IN ('pending', 'billed', 'waived')),
  
  -- Additional Information
  notes TEXT,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Prevent duplicate charges for same date
  UNIQUE(bed_allocation_id, charge_date)
);

-- Indexes for inpatient_daily_charges
CREATE INDEX idx_inpatient_daily_charges_bill ON inpatient_daily_charges(bill_id);
CREATE INDEX idx_inpatient_daily_charges_bed_allocation ON inpatient_daily_charges(bed_allocation_id);
CREATE INDEX idx_inpatient_daily_charges_date ON inpatient_daily_charges(charge_date);
CREATE INDEX idx_inpatient_daily_charges_status ON inpatient_daily_charges(status);

COMMENT ON TABLE inpatient_daily_charges IS 'Daily charges tracking for inpatient stays - bed, room, nursing, equipment';

-- =====================================================
-- 5. SERVICE BILL SUMMARY VIEW
-- Consolidated view of all service bills with patient info
-- =====================================================
CREATE OR REPLACE VIEW service_bills_summary AS
SELECT 
  sb.id,
  sb.bill_number,
  sb.service_type,
  sb.bill_date,
  sb.total_amount,
  sb.amount_paid,
  sb.balance_due,
  sb.payment_status,
  sb.payment_method,
  
  -- Patient Information
  p.patient_id as uhid,
  p.name as patient_name,
  p.phone as patient_phone,
  p.gender,
  p.date_of_birth,
  EXTRACT(YEAR FROM AGE(p.date_of_birth)) as age,
  
  -- Doctor Information
  d.specialization as doctor_specialization,
  u.name as doctor_name,
  
  -- Service-specific Details
  CASE 
    WHEN sb.service_type = 'inpatient' THEN b.bed_number
    ELSE NULL
  END as bed_number,
  CASE 
    WHEN sb.service_type = 'lab' THEN lt.test_name
    ELSE NULL
  END as lab_test_name,
  CASE 
    WHEN sb.service_type = 'scan' THEN rt.test_name
    ELSE NULL
  END as scan_test_name,
  
  -- Timestamps
  sb.created_at,
  sb.updated_at
  
FROM service_bills sb
LEFT JOIN patients p ON sb.patient_id = p.id
LEFT JOIN doctors d ON sb.doctor_id = d.id
LEFT JOIN users u ON d.user_id = u.id
LEFT JOIN bed_allocations ba ON sb.bed_allocation_id = ba.id
LEFT JOIN beds b ON ba.bed_id = b.id
LEFT JOIN lab_test_orders lto ON sb.lab_order_id = lto.id
LEFT JOIN lab_test_catalog lt ON lto.test_catalog_id = lt.id
LEFT JOIN radiology_test_orders rto ON sb.scan_order_id = rto.id
LEFT JOIN radiology_test_catalog rt ON rto.test_catalog_id = rt.id;

COMMENT ON VIEW service_bills_summary IS 'Consolidated view of service bills with patient and service details';

-- =====================================================
-- 6. TRIGGER: Update Bill Totals
-- Automatically update bill totals when items change
-- =====================================================
CREATE OR REPLACE FUNCTION update_service_bill_totals()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE service_bills
  SET 
    subtotal = (
      SELECT COALESCE(SUM(net_amount), 0)
      FROM service_bill_items
      WHERE bill_id = COALESCE(NEW.bill_id, OLD.bill_id)
    ),
    total_amount = subtotal + tax_amount - discount,
    balance_due = total_amount - amount_paid,
    updated_at = NOW()
  WHERE id = COALESCE(NEW.bill_id, OLD.bill_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_service_bill_totals
AFTER INSERT OR UPDATE OR DELETE ON service_bill_items
FOR EACH ROW
EXECUTE FUNCTION update_service_bill_totals();

-- =====================================================
-- 7. TRIGGER: Update Payment Balance
-- Update balance due when payment is received
-- =====================================================
CREATE OR REPLACE FUNCTION update_service_bill_payment_balance()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE service_bills
  SET 
    amount_paid = (
      SELECT COALESCE(SUM(amount_paid), 0)
      FROM service_payment_history
      WHERE bill_id = NEW.bill_id
    ),
    balance_due = total_amount - (
      SELECT COALESCE(SUM(amount_paid), 0)
      FROM service_payment_history
      WHERE bill_id = NEW.bill_id
    ),
    payment_status = CASE
      WHEN (total_amount - (
        SELECT COALESCE(SUM(amount_paid), 0)
        FROM service_payment_history
        WHERE bill_id = NEW.bill_id
      )) <= 0 THEN 'paid'
      WHEN (
        SELECT COALESCE(SUM(amount_paid), 0)
        FROM service_payment_history
        WHERE bill_id = NEW.bill_id
      ) > 0 THEN 'partial'
      ELSE 'pending'
    END,
    updated_at = NOW()
  WHERE id = NEW.bill_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_service_bill_payment_balance
AFTER INSERT ON service_payment_history
FOR EACH ROW
EXECUTE FUNCTION update_service_bill_payment_balance();

-- =====================================================
-- 8. TRIGGER: Auto-generate Bill Number
-- Generate sequential bill number based on service type
-- =====================================================
CREATE OR REPLACE FUNCTION generate_service_bill_number()
RETURNS TRIGGER AS $$
DECLARE
  prefix TEXT;
  next_num INTEGER;
  new_bill_number TEXT;
BEGIN
  -- Determine prefix based on service type
  prefix := CASE NEW.service_type
    WHEN 'inpatient' THEN 'IP'
    WHEN 'outpatient' THEN 'OP'
    WHEN 'lab' THEN 'LAB'
    WHEN 'scan' THEN 'SCAN'
    ELSE 'SB'
  END;
  
  -- Get next number for this service type
  SELECT COALESCE(MAX(
    CAST(
      SUBSTRING(bill_number FROM LENGTH(prefix || '-' || TO_CHAR(CURRENT_DATE, 'YYYYMM') || '-') + 1)
      AS INTEGER
    )
  ), 0) + 1
  INTO next_num
  FROM service_bills
  WHERE service_type = NEW.service_type
    AND bill_number LIKE prefix || '-' || TO_CHAR(CURRENT_DATE, 'YYYYMM') || '-%';
  
  -- Generate bill number: IP-202601-0001
  new_bill_number := prefix || '-' || TO_CHAR(CURRENT_DATE, 'YYYYMM') || '-' || LPAD(next_num::TEXT, 4, '0');
  
  NEW.bill_number := new_bill_number;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_service_bill_number
BEFORE INSERT ON service_bills
FOR EACH ROW
WHEN (NEW.bill_number IS NULL OR NEW.bill_number = '')
EXECUTE FUNCTION generate_service_bill_number();

-- =====================================================
-- 9. FUNCTION: Calculate Inpatient Total Bill
-- Calculate total charges for an inpatient stay
-- =====================================================
CREATE OR REPLACE FUNCTION calculate_inpatient_total(
  p_bed_allocation_id UUID
) RETURNS TABLE (
  total_bed_charges DECIMAL(12, 2),
  total_service_charges DECIMAL(12, 2),
  grand_total DECIMAL(12, 2),
  days_admitted INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(SUM(idc.total_daily_charges), 0) as total_bed_charges,
    COALESCE(SUM(sbi.net_amount), 0) as total_service_charges,
    COALESCE(SUM(idc.total_daily_charges), 0) + COALESCE(SUM(sbi.net_amount), 0) as grand_total,
    COUNT(DISTINCT idc.charge_date)::INTEGER as days_admitted
  FROM bed_allocations ba
  LEFT JOIN inpatient_daily_charges idc ON ba.id = idc.bed_allocation_id
  LEFT JOIN service_bills sb ON ba.id = sb.bed_allocation_id
  LEFT JOIN service_bill_items sbi ON sb.id = sbi.bill_id
  WHERE ba.id = p_bed_allocation_id
  GROUP BY ba.id;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 10. SAMPLE DATA FOR FEE RATES
-- Add standard service fees if they don't exist
-- =====================================================
INSERT INTO fee_categories (id, name, description, is_active)
VALUES 
  (gen_random_uuid(), 'Outpatient Services', 'OPD consultation and examination fees', true),
  (gen_random_uuid(), 'Inpatient Services', 'IPD bed charges and nursing care', true),
  (gen_random_uuid(), 'Laboratory Services', 'Lab tests and diagnostic services', true),
  (gen_random_uuid(), 'Radiology Services', 'X-ray, CT, MRI, and imaging services', true)
ON CONFLICT (name) DO NOTHING;

-- Add sample fee rates
WITH fee_cats AS (
  SELECT id, name FROM fee_categories WHERE name IN (
    'Outpatient Services',
    'Inpatient Services',
    'Laboratory Services',
    'Radiology Services'
  )
)
INSERT INTO fee_rates (category_id, service_name, base_rate, unit, is_active)
SELECT 
  fc.id,
  sr.service_name,
  sr.base_rate,
  sr.unit,
  true
FROM fee_cats fc
CROSS JOIN (VALUES
  -- Outpatient Services
  ('Outpatient Services', 'General Consultation', 500.00, 'per_visit'),
  ('Outpatient Services', 'Specialist Consultation', 800.00, 'per_visit'),
  ('Outpatient Services', 'Follow-up Visit', 300.00, 'per_visit'),
  
  -- Inpatient Services
  ('Inpatient Services', 'General Ward Bed', 1000.00, 'per_day'),
  ('Inpatient Services', 'Private Room', 2500.00, 'per_day'),
  ('Inpatient Services', 'ICU Bed', 5000.00, 'per_day'),
  ('Inpatient Services', 'Nursing Care', 500.00, 'per_day'),
  
  -- Lab Services
  ('Laboratory Services', 'Complete Blood Count', 400.00, 'per_test'),
  ('Laboratory Services', 'Blood Sugar Test', 150.00, 'per_test'),
  ('Laboratory Services', 'Lipid Profile', 800.00, 'per_test'),
  
  -- Radiology Services
  ('Radiology Services', 'X-Ray (Single View)', 500.00, 'per_test'),
  ('Radiology Services', 'CT Scan', 3500.00, 'per_test'),
  ('Radiology Services', 'MRI Scan', 7000.00, 'per_test'),
  ('Radiology Services', 'Ultrasound', 1200.00, 'per_test')
) AS sr(category_name, service_name, base_rate, unit)
WHERE fc.name = sr.category_name
ON CONFLICT DO NOTHING;

-- =====================================================
-- 11. ADD PAYMENT FIELDS TO EXISTING TABLES
-- Link existing tables to new payment system
-- =====================================================

-- Add billing reference to lab_test_orders
ALTER TABLE lab_test_orders 
ADD COLUMN IF NOT EXISTS service_bill_id UUID REFERENCES service_bills(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_lab_test_orders_bill ON lab_test_orders(service_bill_id);

-- Add billing reference to radiology_test_orders
ALTER TABLE radiology_test_orders 
ADD COLUMN IF NOT EXISTS service_bill_id UUID REFERENCES service_bills(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_radiology_test_orders_bill ON radiology_test_orders(service_bill_id);

-- Add billing reference to bed_allocations
ALTER TABLE bed_allocations 
ADD COLUMN IF NOT EXISTS service_bill_id UUID REFERENCES service_bills(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_bed_allocations_bill ON bed_allocations(service_bill_id);

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================
GRANT SELECT, INSERT, UPDATE ON service_bills TO authenticated;
GRANT SELECT, INSERT, UPDATE ON service_bill_items TO authenticated;
GRANT SELECT, INSERT ON service_payment_history TO authenticated;
GRANT SELECT, INSERT, UPDATE ON inpatient_daily_charges TO authenticated;
GRANT SELECT ON service_bills_summary TO authenticated;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
-- This migration creates a comprehensive payment system
-- for IP, OP, Lab, and Scan services that mirrors the
-- pharmacy billing structure with enhanced features for
-- multi-payment tracking and service-specific billing.
-- =====================================================
