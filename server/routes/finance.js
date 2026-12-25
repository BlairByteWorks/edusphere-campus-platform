/* ===========================
   FINANCE API ROUTES
   KES Tuition, Mandatory Fees, Payments & Receipts
   =========================== */

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../middleware/auth');
const {
    CURRENT_SEMESTER,
    getCourses,
    ensureStudentInitialized,
    saveStudentRecord,
    getMandatoryFees,
    listSchools,
    listMajors,
    listFeeStructures,
    resolveStudentSchool
} = require('../services/data-store');
const { buildFeeBreakdown, evaluateFinancialClearance } = require('./academics');

const router = express.Router();

// Get full live KES fee summary and payment receipts
router.get('/summary', requireAuth, async (req, res) => {
    try {
        const [allCourses, mandatoryFees, feeStructures, schools, majors, record] = await Promise.all([
            getCourses(),
            getMandatoryFees(),
            listFeeStructures(),
            listSchools(),
            listMajors(),
            ensureStudentInitialized(req.user)
        ]);
        const registeredIds = new Set(record.registeredCourseIds || []);
        const registeredCourses = allCourses.filter((c) => registeredIds.has(c.id));
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);
        const studentSchoolId = studentSchool?.id || '';
        const summary = buildFeeBreakdown(registeredCourses, mandatoryFees, record.payments, {
            feeStructures,
            studentSchoolId
        });
        const allSchoolFees = feeStructures.filter((f) => f.scope === 'school' && f.published !== false);
        const schoolFeeStructure = allSchoolFees.find((f) => String(f.schoolId || '').toLowerCase() === studentSchoolId) || null;
        const clearance = evaluateFinancialClearance(record, summary, schoolFeeStructure);

        res.json({
            success: true,
            student: record.profile,
            studentSchool,
            schoolFeeStructure,
            allFeeStructures: allSchoolFees,
            clearance,
            ...summary,
            payments: (record.payments || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Submit a fee payment transaction (KES) for Student Finance authentication & verification
router.post('/payments', requireAuth, async (req, res) => {
    try {
        const amount = Math.round(Number(req.body?.amount) || 0);
        const method = String(req.body?.method || 'M-Pesa').trim();
        const reference = String(req.body?.reference || '').trim().toUpperCase();
        const paymentDate = String(req.body?.paymentDate || '').trim() || new Date().toISOString().split('T')[0];
        const payerName = String(req.body?.payerName || '').trim();
        const payerPhone = String(req.body?.payerPhone || '').trim();
        const bankName = String(req.body?.bankName || '').trim();
        const notes = String(req.body?.notes || '').trim();

        if (amount <= 0) {
            return res.status(400).json({ success: false, error: 'Please enter a valid payment amount greater than KES 0.' });
        }
        if (amount > 2000000) {
            return res.status(400).json({ success: false, error: 'Payment exceeds single-transaction limit.' });
        }
        if (!reference || reference.length < 4) {
            return res.status(400).json({
                success: false,
                error: 'Please enter the exact transaction code / bank slip reference (at least 4 characters) so Finance can verify your payment.'
            });
        }

        const [allCourses, mandatoryFees, feeStructures, schools, majors, record] = await Promise.all([
            getCourses(),
            getMandatoryFees(),
            listFeeStructures(),
            listSchools(),
            listMajors(),
            ensureStudentInitialized(req.user)
        ]);

        const duplicate = (record.payments || []).find(
            (p) => p.status !== 'rejected' && String(p.reference || '').trim().toUpperCase() === reference
        );
        if (duplicate) {
            return res.status(409).json({
                success: false,
                error: `Transaction reference "${reference}" has already been submitted (Receipt: ${duplicate.receiptNo}, Status: ${duplicate.status}).`
            });
        }

        const receiptNo = `SVU-RCP-2026-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const newPayment = {
            id: `pay-${crypto.randomBytes(4).toString('hex')}`,
            receiptNo,
            semester: CURRENT_SEMESTER,
            date: paymentDate,
            submittedAt: new Date().toISOString(),
            method,
            reference,
            payerName: payerName || record.profile?.name || '',
            payerPhone,
            bankName,
            notes,
            amount,
            status: 'pending'
        };

        const updatedPayments = [newPayment, ...(record.payments || [])];
        await saveStudentRecord(req.user.uid, { payments: updatedPayments });

        const registeredIds = new Set(record.registeredCourseIds || []);
        const registeredCourses = allCourses.filter((c) => registeredIds.has(c.id));
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);
        const studentSchoolId = studentSchool?.id || '';
        const schoolFeeStructure = (feeStructures || []).find(
            (f) => f.scope === 'school' && String(f.schoolId || '').toLowerCase() === studentSchoolId
        ) || null;
        const summary = buildFeeBreakdown(registeredCourses, mandatoryFees, updatedPayments, {
            feeStructures,
            studentSchoolId
        });
        const clearance = evaluateFinancialClearance(record, summary, schoolFeeStructure);

        res.status(201).json({
            success: true,
            message: `Transaction ${reference} (KES ${amount.toLocaleString('en-KE')}) sent to Student Finance for verification. Receipt: ${receiptNo}`,
            payment: newPayment,
            clearance,
            summary: { ...summary, clearance, payments: updatedPayments }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
