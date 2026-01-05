# Comprehensive Service Payment Integration Guide

**Project:** Annam Hospital Management System  
**Date:** January 2026  
**Version:** 1.0  
**Purpose:** Unified Payment System for IP, OP, Lab, and Scan Services

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Database Schema](#database-schema)
4. [Payment Flow](#payment-flow)
5. [API Integration](#api-integration)
6. [UI Components](#ui-components)
7. [Implementation Steps](#implementation-steps)
8. [Testing Guide](#testing-guide)

---

## 🎯 Overview

This payment integration system provides a unified approach to handling payments for four critical hospital service types:

- **IP (Inpatient)**: Bed charges, room charges, nursing care, daily charges
- **OP (Outpatient)**: Consultations, follow-up visits, examinations
- **Lab Services**: Laboratory tests, diagnostic services, specimen collection
- **Scan/X-ray Services**: Radiology tests, imaging services, CT/MRI scans

### Key Features

✅ **Unified Billing Structure** - Similar to pharmacy billing system  
✅ **Multi-Payment Support** - Track multiple payments per bill  
✅ **Service-Specific Fields** - Tailored for each service type  
✅ **Automatic Calculations** - Totals, balances, and tax computation  
✅ **Daily Charge Tracking** - For inpatient stays  
✅ **Payment History** - Complete audit trail  
✅ **Insurance Integration** - Support for insurance claims

---

## 🏗️ Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    PAYMENT INTEGRATION LAYER                 │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │    IP    │  │    OP    │  │   LAB    │  │   SCAN   │   │
│  │ Services │  │ Services │  │ Services │  │ Services │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
│       │             │              │              │          │
│       └─────────────┴──────────────┴──────────────┘          │
│                           │                                   │
│              ┌────────────▼────────────┐                     │
│              │   service_bills         │                     │
│              │   (Main Billing Table)  │                     │
│              └────────────┬────────────┘                     │
│                           │                                   │
│         ┌─────────────────┼─────────────────┐               │
│         │                 │                 │               │
│  ┌──────▼────────┐ ┌──────▼────────┐ ┌────▼──────────┐   │
│  │service_bill   │ │service_payment│ │inpatient_daily│   │
│  │    _items     │ │   _history    │ │   _charges    │   │
│  └───────────────┘ └───────────────┘ └───────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

```
Patient Registration
        │
        ▼
Service Selection (IP/OP/Lab/Scan)
        │
        ▼
Service Bill Created
        │
        ├─→ Consultation Charges (OP)
        ├─→ Bed/Room Charges (IP)
        ├─→ Test Charges (Lab/Scan)
        └─→ Other Service Charges
        │
        ▼
Bill Items Added
        │
        ▼
Payment Processing
        │
        ├─→ Full Payment
        ├─→ Partial Payment
        └─→ Multiple Payments
        │
        ▼
Payment History Recorded
        │
        ▼
Bill Status Updated
```

---

## 💾 Database Schema

### Core Tables

#### 1. service_bills
**Purpose:** Main billing records for all service types

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `bill_number` | VARCHAR(50) | Unique bill identifier (IP-202601-0001) |
| `service_type` | VARCHAR(20) | inpatient, outpatient, lab, scan |
| `patient_id` | UUID | Patient reference |
| `encounter_id` | UUID | Encounter reference |
| `bed_allocation_id` | UUID | For inpatient services |
| `lab_order_id` | UUID | For lab services |
| `scan_order_id` | UUID | For scan services |
| `subtotal` | DECIMAL(12,2) | Sum of all items |
| `discount` | DECIMAL(10,2) | Discount amount |
| `tax_amount` | DECIMAL(10,2) | Tax amount |
| `total_amount` | DECIMAL(12,2) | Final total |
| `payment_status` | VARCHAR(20) | pending, paid, partial, etc. |
| `payment_method` | VARCHAR(20) | cash, card, upi, insurance |
| `amount_paid` | DECIMAL(12,2) | Total paid |
| `balance_due` | DECIMAL(12,2) | Remaining balance |

**Bill Number Format:**
- IP: `IP-202601-0001` (Inpatient)
- OP: `OP-202601-0001` (Outpatient)
- LAB: `LAB-202601-0001` (Laboratory)
- SCAN: `SCAN-202601-0001` (Radiology/Scan)

#### 2. service_bill_items
**Purpose:** Individual charges/items in each bill

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `bill_id` | UUID | Reference to service_bills |
| `item_type` | VARCHAR(50) | consultation, bed_charges, test, etc. |
| `description` | VARCHAR(500) | Item description |
| `quantity` | INTEGER | Quantity |
| `unit_price` | DECIMAL(10,2) | Price per unit |
| `total_amount` | DECIMAL(12,2) | Line total |
| `net_amount` | DECIMAL(12,2) | After discount |

**Common Item Types:**
- `consultation` - Doctor consultation fees
- `bed_charges` - Daily bed charges
- `room_charges` - Room charges
- `nursing_care` - Nursing services
- `lab_test` - Laboratory test
- `scan_test` - Radiology/imaging test
- `procedure` - Medical procedure
- `equipment` - Equipment charges

#### 3. service_payment_history
**Purpose:** Track all payments for a bill

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `bill_id` | UUID | Reference to service_bills |
| `payment_date` | TIMESTAMP | When payment received |
| `amount_paid` | DECIMAL(12,2) | Amount paid |
| `payment_method` | VARCHAR(20) | Payment method |
| `transaction_id` | VARCHAR(100) | Transaction reference |
| `received_by` | UUID | Staff who received payment |

#### 4. inpatient_daily_charges
**Purpose:** Track daily charges for inpatient stays

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `bill_id` | UUID | Reference to service_bills |
| `bed_allocation_id` | UUID | Reference to bed_allocations |
| `charge_date` | DATE | Date of charge |
| `bed_charges` | DECIMAL(10,2) | Bed charges |
| `room_charges` | DECIMAL(10,2) | Room charges |
| `nursing_charges` | DECIMAL(10,2) | Nursing care charges |
| `equipment_charges` | DECIMAL(10,2) | Equipment charges |
| `total_daily_charges` | DECIMAL(12,2) | Total for the day |

---

## 🔄 Payment Flow

### 1. Outpatient (OP) Payment Flow

```
Patient Visit
    │
    ▼
Register/Check-in
    │
    ▼
Doctor Consultation
    │
    ▼
Generate OP Bill
    ├─→ Consultation Fee
    ├─→ Registration Fee
    └─→ Examination Charges
    │
    ▼
Process Payment
    │
    ▼
Print Receipt
```

**Example OP Bill:**
```
OP-202601-0042
─────────────────────────────
Registration Fee:      ₹100
Consultation Fee:      ₹500
Examination:           ₹200
─────────────────────────────
Subtotal:              ₹800
Tax (5%):              ₹40
─────────────────────────────
TOTAL:                 ₹840
Payment: CASH
Status: PAID
```

### 2. Inpatient (IP) Payment Flow

```
Patient Admission
    │
    ▼
Bed Allocation
    │
    ▼
Create IP Bill
    │
    ▼
Daily Charges Accumulated
    ├─→ Bed Charges (per day)
    ├─→ Room Charges
    ├─→ Nursing Care
    ├─→ Equipment Usage
    └─→ Procedures/Tests
    │
    ▼
Patient Discharge
    │
    ▼
Final Bill Calculation
    │
    ▼
Settlement & Payment
```

**Example IP Bill:**
```
IP-202601-0012
─────────────────────────────
Admission Date: 2026-01-01
Discharge Date: 2026-01-05
Days: 4
─────────────────────────────
Bed Charges (4 days @ ₹1000): ₹4,000
Room Charges:                  ₹2,000
Nursing Care:                  ₹1,600
Lab Tests:                     ₹3,500
Medications:                   ₹2,800
Procedures:                    ₹5,000
─────────────────────────────
Subtotal:                     ₹18,900
Discount (10%):               -₹1,890
Tax (5%):                       ₹850
─────────────────────────────
TOTAL:                        ₹17,860
Advance Paid:                 ₹5,000
BALANCE DUE:                  ₹12,860
```

### 3. Lab Services Payment Flow

```
Lab Test Order
    │
    ▼
Sample Collection
    │
    ▼
Generate Lab Bill
    ├─→ Test Charges
    ├─→ Collection Fee
    └─→ Urgent Charges (if applicable)
    │
    ▼
Process Payment
    │
    ▼
Process Sample
    │
    ▼
Generate Report
```

**Example Lab Bill:**
```
LAB-202601-0156
─────────────────────────────
Complete Blood Count:    ₹400
Lipid Profile:           ₹800
Blood Sugar Test:        ₹150
Collection Fee:          ₹100
─────────────────────────────
Subtotal:              ₹1,450
Tax (5%):                ₹73
─────────────────────────────
TOTAL:                 ₹1,523
Payment: UPI
Status: PAID
```

### 4. Scan/X-ray Payment Flow

```
Scan Order
    │
    ▼
Schedule Appointment
    │
    ▼
Generate Scan Bill
    ├─→ Scan Charges
    ├─→ Radiologist Fee
    └─→ Film/CD Charges
    │
    ▼
Process Payment
    │
    ▼
Perform Scan
    │
    ▼
Radiologist Report
```

**Example Scan Bill:**
```
SCAN-202601-0089
─────────────────────────────
CT Scan - Chest:        ₹3,500
Radiologist Fee:          ₹500
CD Charges:               ₹100
─────────────────────────────
Subtotal:              ₹4,100
Tax (5%):                ₹205
─────────────────────────────
TOTAL:                 ₹4,305
Payment: CARD
Status: PAID
```

---

## 🔌 API Integration

### Service Functions

Create `/src/lib/servicePaymentService.ts`:

```typescript
import { supabase } from './supabase';

// Types
export interface ServiceBill {
  id?: string;
  bill_number?: string;
  service_type: 'inpatient' | 'outpatient' | 'lab' | 'scan';
  patient_id: string;
  encounter_id?: string;
  bed_allocation_id?: string;
  lab_order_id?: string;
  scan_order_id?: string;
  subtotal: number;
  discount?: number;
  tax_amount?: number;
  total_amount: number;
  payment_status?: 'pending' | 'paid' | 'partial';
  payment_method?: string;
  doctor_id?: string;
  notes?: string;
}

export interface ServiceBillItem {
  bill_id: string;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  net_amount: number;
}

export interface ServicePayment {
  bill_id: string;
  amount_paid: number;
  payment_method: string;
  transaction_id?: string;
  received_by?: string;
  payment_notes?: string;
}

// Create Service Bill
export async function createServiceBill(
  bill: ServiceBill,
  items: ServiceBillItem[]
): Promise<{ success: boolean; bill_id?: string; bill_number?: string; error?: string }> {
  try {
    // Create bill
    const { data: billData, error: billError } = await supabase
      .from('service_bills')
      .insert(bill)
      .select()
      .single();

    if (billError) throw billError;

    // Add items
    const itemsWithBillId = items.map(item => ({
      ...item,
      bill_id: billData.id
    }));

    const { error: itemsError } = await supabase
      .from('service_bill_items')
      .insert(itemsWithBillId);

    if (itemsError) throw itemsError;

    return {
      success: true,
      bill_id: billData.id,
      bill_number: billData.bill_number
    };
  } catch (error: any) {
    console.error('Error creating service bill:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Record Payment
export async function recordServicePayment(
  payment: ServicePayment
): Promise<{ success: boolean; payment_id?: string; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('service_payment_history')
      .insert(payment)
      .select()
      .single();

    if (error) throw error;

    return {
      success: true,
      payment_id: data.id
    };
  } catch (error: any) {
    console.error('Error recording payment:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Get Service Bill Details
export async function getServiceBillDetails(billId: string) {
  try {
    const { data: bill, error: billError } = await supabase
      .from('service_bills')
      .select(`
        *,
        patient:patients(patient_id, name, phone),
        doctor:doctors(id, users(name)),
        items:service_bill_items(*)
      `)
      .eq('id', billId)
      .single();

    if (billError) throw billError;

    const { data: payments, error: paymentsError } = await supabase
      .from('service_payment_history')
      .select('*')
      .eq('bill_id', billId)
      .order('payment_date', { ascending: false });

    if (paymentsError) throw paymentsError;

    return {
      success: true,
      bill,
      payments
    };
  } catch (error: any) {
    console.error('Error fetching bill details:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Create Outpatient Bill
export async function createOutpatientBill(
  patientId: string,
  encounterId: string,
  doctorId: string,
  consultationFee: number,
  additionalCharges: ServiceBillItem[] = []
): Promise<{ success: boolean; bill_id?: string; bill_number?: string; error?: string }> {
  const items: ServiceBillItem[] = [
    {
      bill_id: '', // Will be set later
      item_type: 'consultation',
      description: 'Consultation Fee',
      quantity: 1,
      unit_price: consultationFee,
      total_amount: consultationFee,
      net_amount: consultationFee
    },
    ...additionalCharges
  ];

  const subtotal = items.reduce((sum, item) => sum + item.net_amount, 0);
  const tax = subtotal * 0.05; // 5% tax

  const bill: ServiceBill = {
    service_type: 'outpatient',
    patient_id: patientId,
    encounter_id: encounterId,
    doctor_id: doctorId,
    subtotal,
    tax_amount: tax,
    total_amount: subtotal + tax,
    payment_status: 'pending'
  };

  return createServiceBill(bill, items);
}

// Create Lab Bill
export async function createLabBill(
  patientId: string,
  labOrderId: string,
  testCharges: { test_name: string; amount: number }[]
): Promise<{ success: boolean; bill_id?: string; bill_number?: string; error?: string }> {
  const items: ServiceBillItem[] = testCharges.map(test => ({
    bill_id: '',
    item_type: 'lab_test',
    description: test.test_name,
    quantity: 1,
    unit_price: test.amount,
    total_amount: test.amount,
    net_amount: test.amount
  }));

  const subtotal = items.reduce((sum, item) => sum + item.net_amount, 0);
  const tax = subtotal * 0.05;

  const bill: ServiceBill = {
    service_type: 'lab',
    patient_id: patientId,
    lab_order_id: labOrderId,
    subtotal,
    tax_amount: tax,
    total_amount: subtotal + tax,
    payment_status: 'pending'
  };

  return createServiceBill(bill, items);
}

// Calculate Inpatient Total
export async function calculateInpatientTotal(bedAllocationId: string) {
  try {
    const { data, error } = await supabase
      .rpc('calculate_inpatient_total', {
        p_bed_allocation_id: bedAllocationId
      });

    if (error) throw error;

    return {
      success: true,
      ...data[0]
    };
  } catch (error: any) {
    console.error('Error calculating inpatient total:', error);
    return {
      success: false,
      error: error.message
    };
  }
}
```

---

## 🎨 UI Components

### Payment Form Component

Create `/components/ServicePaymentForm.tsx`:

```typescript
import React, { useState } from 'react';
import { CreditCard, DollarSign } from 'lucide-react';
import { recordServicePayment } from '@/lib/servicePaymentService';

interface ServicePaymentFormProps {
  billId: string;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  onPaymentComplete: () => void;
}

export default function ServicePaymentForm({
  billId,
  totalAmount,
  amountPaid,
  balanceDue,
  onPaymentComplete
}: ServicePaymentFormProps) {
  const [paymentAmount, setPaymentAmount] = useState(balanceDue);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await recordServicePayment({
        bill_id: billId,
        amount_paid: paymentAmount,
        payment_method: paymentMethod,
        transaction_id: transactionId || undefined
      });

      if (result.success) {
        alert('Payment recorded successfully!');
        onPaymentComplete();
      } else {
        alert('Error: ' + result.error);
      }
    } catch (error: any) {
      alert('Payment failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-md">
      <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
        <CreditCard className="text-blue-600" />
        Process Payment
      </h3>

      <div className="bg-blue-50 p-4 rounded-lg mb-6">
        <div className="flex justify-between mb-2">
          <span className="text-gray-700">Total Amount:</span>
          <span className="font-bold text-gray-900">₹{totalAmount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between mb-2">
          <span className="text-gray-700">Amount Paid:</span>
          <span className="font-semibold text-green-600">₹{amountPaid.toFixed(2)}</span>
        </div>
        <div className="border-t border-blue-200 pt-2 mt-2">
          <div className="flex justify-between">
            <span className="text-gray-900 font-bold">Balance Due:</span>
            <span className="font-bold text-orange-600">₹{balanceDue.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Payment Amount *
          </label>
          <input
            type="number"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(parseFloat(e.target.value))}
            max={balanceDue}
            step="0.01"
            required
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Payment Method *
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="upi">UPI</option>
            <option value="online">Online Transfer</option>
            <option value="insurance">Insurance</option>
          </select>
        </div>

        {paymentMethod !== 'cash' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Transaction ID
            </label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="Enter transaction reference"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading || paymentAmount <= 0}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <span>Processing...</span>
          ) : (
            <>
              <DollarSign size={20} />
              Record Payment
            </>
          )}
        </button>
      </form>
    </div>
  );
}
```

---

## 📝 Implementation Steps

### Step 1: Run Database Migration

```bash
# Navigate to your project
cd /Users/manikanadan/Desktop/annam/annam

# Run the migration using Supabase CLI
supabase db push database/migrations/create_service_payments_system.sql

# Or via SQL editor in Supabase Dashboard
```

### Step 2: Verify Tables Created

```sql
-- Check if tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name LIKE 'service_%';

-- Should return:
-- service_bills
-- service_bill_items
-- service_payment_history
-- inpatient_daily_charges
```

### Step 3: Create Service Payment Service

```bash
# Create the service file
touch src/lib/servicePaymentService.ts

# Copy the API integration code from above
```

### Step 4: Create UI Components

```bash
# Create payment form component
touch components/ServicePaymentForm.tsx

# Create bill summary component
touch components/ServiceBillSummary.tsx
```

### Step 5: Integrate with Existing Pages

#### For Outpatient Pages
```typescript
// In app/outpatient/page.tsx or relevant component
import { createOutpatientBill } from '@/lib/servicePaymentService';

// After consultation
const handleCreateBill = async () => {
  const result = await createOutpatientBill(
    patientId,
    encounterId,
    doctorId,
    consultationFee
  );
  
  if (result.success) {
    // Show bill details
    // Process payment
  }
};
```

#### For Lab Pages
```typescript
// In app/lab-xray/lab/page.tsx
import { createLabBill } from '@/lib/servicePaymentService';

// After test order
const handleCreateLabBill = async () => {
  const result = await createLabBill(
    patientId,
    labOrderId,
    testCharges
  );
};
```

### Step 6: Add Payment Processing

```typescript
// Common payment processing function
import { recordServicePayment } from '@/lib/servicePaymentService';

const processPayment = async (billId: string, amount: number, method: string) => {
  const result = await recordServicePayment({
    bill_id: billId,
    amount_paid: amount,
    payment_method: method,
    transaction_id: method !== 'cash' ? transactionRef : undefined
  });
  
  return result;
};
```

---

## 🧪 Testing Guide

### Test Cases

#### 1. Outpatient Billing
```
✓ Create outpatient bill with consultation fee
✓ Add additional charges (examination, procedures)
✓ Apply discount
✓ Process full payment
✓ Verify bill status changes to 'paid'
✓ Generate and print receipt
```

#### 2. Inpatient Billing
```
✓ Create inpatient bill on admission
✓ Add daily bed charges automatically
✓ Add room charges
✓ Add nursing care charges
✓ Add procedure charges
✓ Record advance payment
✓ Calculate final bill on discharge
✓ Process remaining payment
✓ Verify total matches daily charges + services
```

#### 3. Lab Billing
```
✓ Create lab bill for multiple tests
✓ Add urgent charges if applicable
✓ Process payment
✓ Link bill to lab order
✓ Verify payment before test processing
```

#### 4. Scan Billing
```
✓ Create scan bill with scan charges
✓ Add radiologist fee
✓ Add CD/film charges
✓ Process payment
✓ Schedule scan after payment confirmation
```

#### 5. Payment Processing
```
✓ Record cash payment
✓ Record card payment with transaction ID
✓ Record UPI payment
✓ Record partial payment
✓ Record multiple payments for one bill
✓ Verify balance calculations
✓ Test refund processing
```

### Sample Test Data

```sql
-- Create test patient
INSERT INTO patients (patient_id, name, phone, gender)
VALUES ('TEST001', 'Test Patient', '9999999999', 'male')
RETURNING id;

-- Create test OP bill
INSERT INTO service_bills (
  service_type,
  patient_id,
  total_amount,
  payment_status
) VALUES (
  'outpatient',
  '<patient_id>',
  500.00,
  'pending'
) RETURNING id, bill_number;

-- Add bill items
INSERT INTO service_bill_items (
  bill_id,
  item_type,
  description,
  quantity,
  unit_price,
  total_amount,
  net_amount
) VALUES (
  '<bill_id>',
  'consultation',
  'General Consultation',
  1,
  500.00,
  500.00,
  500.00
);

-- Record payment
INSERT INTO service_payment_history (
  bill_id,
  amount_paid,
  payment_method
) VALUES (
  '<bill_id>',
  500.00,
  'cash'
);

-- Verify bill status
SELECT * FROM service_bills WHERE id = '<bill_id>';
```

---

## 📊 Reporting Queries

### Daily Revenue by Service Type
```sql
SELECT 
  service_type,
  DATE(bill_date) as date,
  COUNT(*) as total_bills,
  SUM(total_amount) as total_revenue,
  SUM(amount_paid) as collected,
  SUM(balance_due) as pending
FROM service_bills
WHERE bill_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY service_type, DATE(bill_date)
ORDER BY date DESC, service_type;
```

### Pending Payments
```sql
SELECT 
  bill_number,
  service_type,
  p.name as patient_name,
  total_amount,
  amount_paid,
  balance_due,
  bill_date,
  CURRENT_DATE - bill_date as days_pending
FROM service_bills sb
JOIN patients p ON sb.patient_id = p.id
WHERE payment_status IN ('pending', 'partial')
ORDER BY days_pending DESC;
```

### Payment Method Analysis
```sql
SELECT 
  payment_method,
  COUNT(*) as transaction_count,
  SUM(amount_paid) as total_amount
FROM service_payment_history
WHERE payment_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY payment_method
ORDER BY total_amount DESC;
```

---

## 🎯 Key Benefits

1. **Unified System**: Single payment system for all services
2. **Flexibility**: Supports multiple payments per bill
3. **Tracking**: Complete audit trail of all payments
4. **Automation**: Auto-calculated totals and balances
5. **Scalability**: Easy to add new service types
6. **Integration**: Seamlessly links with existing modules
7. **Reporting**: Comprehensive payment analytics

---

## 📚 Additional Resources

- [Pharmacy Payment System](./PHARMACY_DATABASE_SCHEMA.md) - Reference implementation
- [Database Schema](./DATABASE_SCHEMA.md) - Complete database documentation
- [API Documentation](./src/lib/servicePaymentService.ts) - Service functions reference

---

**Implementation Status:** Ready for Development  
**Migration File:** `database/migrations/create_service_payments_system.sql`  
**Last Updated:** January 2026
