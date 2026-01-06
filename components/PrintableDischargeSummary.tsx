import React from 'react';
import { DischargeSummaryData } from '@/src/lib/dischargeService';

interface PrintableDischargeSummaryProps {
    data: DischargeSummaryData;
    consultantName?: string;
}

export const PrintableDischargeSummary = React.forwardRef<HTMLDivElement, PrintableDischargeSummaryProps>(
    ({ data, consultantName }, ref) => {
        return (
            <div ref={ref} className="bg-white p-8 max-w-4xl mx-auto" style={{ fontFamily: 'Arial, sans-serif' }}>
                {/* Hospital Header */}
                <div className="border-b-4 border-blue-600 pb-6 mb-6">
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-6">
                            {/* Hospital Logo Placeholder */}
                            <div className="w-24 h-24 bg-blue-100 rounded-lg flex items-center justify-center border-2 border-blue-600">
                                <div className="text-center">
                                    <div className="text-3xl font-bold text-blue-600">AH</div>
                                    <div className="text-xs text-blue-500">Hospital</div>
                                </div>
                            </div>
                            
                            {/* Hospital Details */}
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900 mb-2">ANNAM HOSPITAL</h1>
                                <div className="text-sm text-gray-700 space-y-1">
                                    <p className="font-semibold">123 Medical Street, Healthcare District</p>
                                    <p className="font-semibold">City, State - 123456</p>
                                    <p className="flex items-center gap-4">
                                        <span className="font-semibold">📞 Phone: +91 1234567890</span>
                                        <span className="font-semibold">📧 Email: info@annamhospital.com</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Document Title */}
                <div className="text-center mb-8">
                    <h2 className="text-2xl font-bold text-gray-900 uppercase border-b-2 border-gray-300 pb-2 inline-block">
                        DISCHARGE SUMMARY
                    </h2>
                </div>

                {/* Patient Information */}
                <div className="mb-6 bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h3 className="text-lg font-bold text-blue-900 mb-3 uppercase">Patient Information</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="font-bold text-gray-700">UHID:</span>
                            <span className="ml-2 font-mono">{data.uhid || 'N/A'}</span>
                        </div>
                        <div>
                            <span className="font-bold text-gray-700">IP Number:</span>
                            <span className="ml-2 font-mono font-bold text-blue-700">{data.ip_number || 'N/A'}</span>
                        </div>
                        <div className="col-span-2">
                            <span className="font-bold text-gray-700">Patient Name:</span>
                            <span className="ml-2 font-bold text-lg">{data.patient_name || 'N/A'}</span>
                        </div>
                        <div className="col-span-2">
                            <span className="font-bold text-gray-700">Address:</span>
                            <span className="ml-2">{data.address || 'N/A'}</span>
                        </div>
                        <div>
                            <span className="font-bold text-gray-700">Gender:</span>
                            <span className="ml-2 capitalize">{data.gender || 'N/A'}</span>
                        </div>
                        <div>
                            <span className="font-bold text-gray-700">Age:</span>
                            <span className="ml-2">{data.age || 0} Years</span>
                        </div>
                    </div>
                </div>

                {/* Admission Details */}
                <div className="mb-6 bg-purple-50 p-4 rounded-lg border border-purple-200">
                    <h3 className="text-lg font-bold text-purple-900 mb-3 uppercase">Admission Details</h3>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                            <span className="font-bold text-gray-700">Date of Admission:</span>
                            <span className="ml-2">{data.admission_date ? new Date(data.admission_date).toLocaleDateString('en-IN') : 'N/A'}</span>
                        </div>
                        {data.surgery_date && data.surgery_date !== 'N/A' && (
                            <div>
                                <span className="font-bold text-gray-700">Date of Surgery:</span>
                                <span className="ml-2">{new Date(data.surgery_date).toLocaleDateString('en-IN')}</span>
                            </div>
                        )}
                        <div>
                            <span className="font-bold text-gray-700">Date of Discharge:</span>
                            <span className="ml-2 font-bold text-purple-700">{data.discharge_date ? new Date(data.discharge_date).toLocaleDateString('en-IN') : 'N/A'}</span>
                        </div>
                    </div>
                </div>

                {/* Medical Records */}
                <div className="mb-6 space-y-4">
                    <h3 className="text-lg font-bold text-gray-900 uppercase border-b-2 border-gray-300 pb-2">Medical Records</h3>
                    
                    {data.anesthesiologist && data.anesthesiologist !== 'N/A' && (
                        <div>
                            <span className="font-bold text-gray-700">Anesthesiologist:</span>
                            <span className="ml-2">{data.anesthesiologist}</span>
                        </div>
                    )}

                    {data.past_history && data.past_history !== 'N/A' && (
                        <div>
                            <span className="font-bold text-gray-700 block mb-1">Past History:</span>
                            <p className="text-gray-800 pl-4 whitespace-pre-wrap">{data.past_history}</p>
                        </div>
                    )}

                    {data.presenting_complaint && data.presenting_complaint !== 'N/A' && (
                        <div>
                            <span className="font-bold text-gray-700 block mb-1">Presenting Complaints:</span>
                            <p className="text-gray-800 pl-4 whitespace-pre-wrap">{data.presenting_complaint}</p>
                        </div>
                    )}

                    {data.physical_findings && data.physical_findings !== 'N/A' && (
                        <div>
                            <span className="font-bold text-gray-700 block mb-1">Physical Findings:</span>
                            <p className="text-gray-800 pl-4 whitespace-pre-wrap">{data.physical_findings}</p>
                        </div>
                    )}

                    {data.investigations && data.investigations !== 'N/A' && (
                        <div>
                            <span className="font-bold text-gray-700 block mb-1">Investigations:</span>
                            <p className="text-gray-800 pl-4 whitespace-pre-wrap">{data.investigations}</p>
                        </div>
                    )}
                </div>

                {/* Diagnosis & Condition */}
                <div className="mb-6 bg-green-50 p-4 rounded-lg border border-green-200">
                    <h3 className="text-lg font-bold text-green-900 mb-3 uppercase">Final Diagnosis & Condition</h3>
                    <div className="space-y-3 text-sm">
                        <div>
                            <span className="font-bold text-gray-700 block mb-1">Final Diagnosis:</span>
                            <p className="text-gray-800 pl-4 whitespace-pre-wrap font-semibold">{data.final_diagnosis || 'N/A'}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <span className="font-bold text-gray-700">Diagnosis Category:</span>
                                <span className="ml-2 capitalize font-semibold text-green-700">{data.diagnosis_category || 'N/A'}</span>
                            </div>
                            <div>
                                <span className="font-bold text-gray-700">Condition at Discharge:</span>
                                <span className="ml-2 capitalize font-semibold text-green-700">{data.condition_at_discharge || 'N/A'}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Follow-up Advice & Prescription */}
                <div className="mb-6 space-y-4">
                    <h3 className="text-lg font-bold text-gray-900 uppercase border-b-2 border-gray-300 pb-2">Follow-up Advice & Prescription</h3>
                    
                    {data.follow_up_advice && data.follow_up_advice !== 'N/A' && (
                        <div>
                            <span className="font-bold text-gray-700 block mb-1">Follow-up Advice:</span>
                            <p className="text-gray-800 pl-4 whitespace-pre-wrap">{data.follow_up_advice}</p>
                        </div>
                    )}

                    {data.review_on && data.review_on !== 'N/A' && (
                        <div>
                            <span className="font-bold text-gray-700">Review On:</span>
                            <span className="ml-2 font-semibold text-blue-700">{new Date(data.review_on).toLocaleDateString('en-IN')}</span>
                        </div>
                    )}

                    {data.prescription && data.prescription !== 'N/A' && (
                        <div>
                            <span className="font-bold text-gray-700 block mb-1">Prescription / Medication at Discharge:</span>
                            <div className="bg-yellow-50 p-3 rounded border border-yellow-200">
                                <p className="text-gray-800 whitespace-pre-wrap">{data.prescription}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Doctor's Signature */}
                <div className="mt-12 pt-6 border-t-2 border-gray-300">
                    <div className="flex justify-between items-end">
                        <div>
                            <p className="text-sm text-gray-600">Prepared on:</p>
                            <p className="font-semibold">{new Date().toLocaleDateString('en-IN', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            })}</p>
                        </div>
                        <div className="text-right">
                            <div className="border-t-2 border-gray-400 pt-2 min-w-[200px]">
                                <p className="font-bold text-gray-900">{consultantName || 'Consultant Doctor'}</p>
                                <p className="text-sm text-gray-600">Consulting Physician</p>
                                <p className="text-xs text-gray-500 mt-1">Authorized Signatory</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-8 pt-4 border-t border-gray-200 text-center text-xs text-gray-500">
                    <p>This is a computer-generated discharge summary. For any queries, please contact the hospital.</p>
                    <p className="mt-1">ANNAM HOSPITAL | Phone: +91 1234567890 | Email: info@annamhospital.com</p>
                </div>
            </div>
        );
    }
);

PrintableDischargeSummary.displayName = 'PrintableDischargeSummary';
