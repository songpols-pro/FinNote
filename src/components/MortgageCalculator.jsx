import { useState, useEffect } from 'react'
import styles from './MortgageCalculator.module.css'
import { useLoading } from '../contexts/LoadingContext'

function MortgageCalculator({ transactions, onAddTransaction, onUpdateTransaction, onUpdateTransactions, onDeleteTransactions }) {
    const { showLoading } = useLoading()
    const [loanAmount, setLoanAmount] = useState('')
    const [loanTerm, setLoanTerm] = useState('')
    const [mrr, setMrr] = useState('')
    // V19: Start Date Configuration
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])

    // V20: Custom Delete Confirmation
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
    const [deleteOption, setDeleteOption] = useState('all') // 'all', 'future', 'none'

    const [rateTiers, setRateTiers] = useState([
        { id: '1', startMonth: 1, endMonth: 12, type: 'fixed', value: '', adjustment: '', payment: '' },
        { id: '2', startMonth: 13, endMonth: 36, type: 'mrr', value: '', adjustment: '', payment: '' },
        { id: '3', startMonth: 37, endMonth: null, type: 'mrr', value: '', adjustment: '', payment: '' }
    ])

    const [amortizationTable, setAmortizationTable] = useState([])
    const [summary, setSummary] = useState(null)

    // V15: Plan Management
    const [savedPlans, setSavedPlans] = useState(() => {
        const saved = localStorage.getItem('mortgagePlans')
        return saved ? JSON.parse(saved) : []
    })
    const [currentPlanId, setCurrentPlanId] = useState(null)
    const [planName, setPlanName] = useState('')

    useEffect(() => {
        localStorage.setItem('mortgagePlans', JSON.stringify(savedPlans))
    }, [savedPlans])

    // V22: Refactored Calculation Logic
    const performCalculation = (data) => {
        const principal = parseFloat(data.loanAmount)
        const totalMonths = parseFloat(data.loanTerm) * 12
        const mrrVal = parseFloat(data.mrr)
        const currentTiers = data.rateTiers

        if (!principal || !totalMonths) return

        let currentBalance = principal
        let table = []
        let totalInterestPayable = 0
        let totalAmountPayable = 0
        let actualMonths = 0

        // Safety limit: 100 years or 3x term, whichever is larger
        const maxMonths = Math.max(1200, totalMonths * 3)

        for (let month = 1; month <= maxMonths; month++) {
            let tier = currentTiers.find(t => month >= t.startMonth && (t.endMonth === null || month <= t.endMonth))
            if (!tier) tier = currentTiers[currentTiers.length - 1]

            let annualRate = 0
            if (tier.type === 'fixed') {
                annualRate = parseFloat(tier.value) || 0
            } else {
                annualRate = (mrrVal || 0) + (parseFloat(tier.adjustment) || 0)
            }

            const monthlyRate = annualRate / 100 / 12
            const remainingMonthsInTerm = Math.max(1, totalMonths - month + 1)

            let minPayment = 0
            if (monthlyRate === 0) {
                minPayment = currentBalance / remainingMonthsInTerm
            } else {
                const x = Math.pow(1 + monthlyRate, remainingMonthsInTerm)
                minPayment = (currentBalance * x * monthlyRate) / (x - 1)
            }

            // V14: Allow underpayment. If user specifies a payment, use it. Otherwise use minimum.
            const tierDesiredPayment = parseFloat(tier.payment)
            let actualPayment = (tierDesiredPayment > 0) ? tierDesiredPayment : minPayment

            const interest = currentBalance * monthlyRate
            let principalPayment = actualPayment - interest

            if (principalPayment >= currentBalance) {
                principalPayment = currentBalance
                actualPayment = principalPayment + interest
                currentBalance = 0
            } else {
                currentBalance -= principalPayment
            }

            totalInterestPayable += interest
            totalAmountPayable += actualPayment
            actualMonths = month

            table.push({
                period: month,
                rate: annualRate,
                payment: actualPayment,
                principal: principalPayment,
                interest: interest,
                balance: Math.max(0, currentBalance)
            })

            if (currentBalance <= 0) break
        }

        setAmortizationTable(table)

        const isPaidOff = currentBalance <= 0.01
        const savedMonths = isPaidOff ? Math.max(0, totalMonths - actualMonths) : 0

        setSummary({
            totalInterest: totalInterestPayable,
            totalPayment: totalAmountPayable,
            avgPayment: totalAmountPayable / table.length,
            actualMonths: actualMonths,
            savedMonths: savedMonths,
            isPaidOff: isPaidOff,
            remainingBalance: currentBalance
        })
    }

    const savePlan = () => {
        if (!planName) {
            alert('Please enter a plan name')
            return
        }

        showLoading('Saving Plan...', 'Plan Saved!', async () => {
            const newPlan = {
                id: currentPlanId || Date.now().toString(),
                name: planName,
                loanAmount,
                loanTerm,
                mrr,
                startDate, // Save start date
                rateTiers,
                lastUpdated: new Date().toISOString()
            }

            if (currentPlanId) {
                setSavedPlans(savedPlans.map(p => p.id === currentPlanId ? newPlan : p))
                // Sync with expense if linked
                syncExpense(newPlan)
            } else {
                setSavedPlans([...savedPlans, newPlan])
                setCurrentPlanId(newPlan.id)
            }
        })
    }

    const loadPlan = (planId) => {
        const plan = savedPlans.find(p => p.id === planId)
        if (plan) {
            setLoanAmount(plan.loanAmount)
            setLoanTerm(plan.loanTerm)
            setMrr(plan.mrr)
            setStartDate(plan.startDate || new Date().toISOString().split('T')[0]) // Load start date
            setRateTiers(plan.rateTiers)
            setCurrentPlanId(plan.id)
            setPlanName(plan.name)

            // V22: Auto-Calculate
            performCalculation({
                loanAmount: plan.loanAmount,
                loanTerm: plan.loanTerm,
                mrr: plan.mrr,
                rateTiers: plan.rateTiers
            })
        }
    }

    const TrashIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
    )

    const deletePlan = (planId) => {
        if (planId) {
            setShowDeleteConfirm(true)
            setDeleteOption('all') // Default to delete all
        }
    }

    const confirmDelete = () => {
        setShowDeleteConfirm(false)
        showLoading('Deleting...', 'Plan Deleted', async () => {
            // Check for linked transactions
            const linkedTransactions = transactions.filter(t => t.mortgagePlanId === currentPlanId)

            if (linkedTransactions.length > 0) {
                if (deleteOption === 'all') {
                    // Delete all linked transactions
                    onDeleteTransactions(linkedTransactions.map(t => t.id))
                } else if (deleteOption === 'future') {
                    // V22: Delete future linked transactions (from NEXT month onwards)
                    const now = new Date()
                    // Start of next month
                    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1)

                    const futureTransactions = linkedTransactions.filter(t => {
                        const tDate = new Date(t.transactionDate)
                        return tDate >= nextMonthStart
                    })

                    if (futureTransactions.length > 0) {
                        onDeleteTransactions(futureTransactions.map(t => t.id))
                    }
                }
                // If 'none', do nothing to transactions
            }

            setSavedPlans(prev => prev.filter(p => p.id !== currentPlanId))
            setCurrentPlanId(null)
            setPlanName('')
            setStartDate(new Date().toISOString().split('T')[0])
            setSummary(null)
            setAmortizationTable([])
        })
    }

    const importToExpenses = () => {
        if (!summary || !summary.totalPayment) {
            alert('Please calculate the mortgage first.')
            return
        }
        if (!currentPlanId) {
            alert('Please save the plan first to link it.')
            return
        }

        // Check for duplicates
        const existingLinked = transactions.some(t => t.mortgagePlanId === currentPlanId)
        if (existingLinked) {
            alert('This plan has already been imported to expenses.')
            return
        }

        showLoading('Importing...', 'Imported to Expenses!', async () => {
            const newTransactions = []
            const start = new Date(startDate)

            amortizationTable.forEach((row, index) => {
                // Calculate date for this installment
                // Start Date + (Period - 1) months
                const date = new Date(start)
                date.setMonth(start.getMonth() + (row.period - 1))

                newTransactions.push({
                    id: crypto.randomUUID(),
                    text: `Mortgage: ${planName} ( งวดที่ ${row.period} )`,
                    amount: row.payment,
                    type: 'expense',
                    transactionDate: date.toISOString().split('T')[0],
                    paymentMethod: 'cash',
                    cardId: null,
                    installment: null,
                    mortgagePlanId: currentPlanId,
                    installmentNumber: row.period // Track period number
                })
            })

            onAddTransaction(newTransactions)
        })
    }

    const syncExpense = (plan) => {
        const principal = parseFloat(plan.loanAmount)
        const mrrVal = parseFloat(plan.mrr)
        const totalMonths = parseFloat(plan.loanTerm) * 12

        if (!principal || !totalMonths) return

        // Re-calculate amortization table for sync
        // We need the full table to get exact payments for each month (especially if tiers change)
        let currentBalance = principal
        let table = []
        const maxMonths = Math.max(1200, totalMonths * 3)

        for (let month = 1; month <= maxMonths; month++) {
            let tier = plan.rateTiers.find(t => month >= t.startMonth && (t.endMonth === null || month <= t.endMonth))
            if (!tier) tier = plan.rateTiers[plan.rateTiers.length - 1]

            let annualRate = 0
            if (tier.type === 'fixed') {
                annualRate = parseFloat(tier.value) || 0
            } else {
                annualRate = (mrrVal || 0) + (parseFloat(tier.adjustment) || 0)
            }

            const monthlyRate = annualRate / 100 / 12
            const remainingMonthsInTerm = Math.max(1, totalMonths - month + 1)

            let minPayment = 0
            if (monthlyRate === 0) {
                minPayment = currentBalance / remainingMonthsInTerm
            } else {
                const x = Math.pow(1 + monthlyRate, remainingMonthsInTerm)
                minPayment = (currentBalance * x * monthlyRate) / (x - 1)
            }

            const tierDesiredPayment = parseFloat(tier.payment)
            let actualPayment = (tierDesiredPayment > 0) ? tierDesiredPayment : minPayment

            const interest = currentBalance * monthlyRate
            let principalPayment = actualPayment - interest

            if (principalPayment >= currentBalance) {
                principalPayment = currentBalance
                actualPayment = principalPayment + interest
                currentBalance = 0
            } else {
                currentBalance -= principalPayment
            }

            table.push({
                period: month,
                payment: actualPayment
            })

            if (currentBalance <= 0) break
        }

        // Find all linked transactions
        const linkedTransactions = transactions.filter(t => t.mortgagePlanId === plan.id)

        if (linkedTransactions.length > 0) {
            const start = new Date(plan.startDate || new Date())
            const updates = []

            linkedTransactions.forEach(t => {
                // Try to match transaction to a period
                // If we saved 'installmentNumber', use it. 
                // Otherwise, try to guess based on date? 
                // For V19, let's assume we can only reliably sync if we have installmentNumber OR we just update based on date order?
                // Simpler approach: If we have installmentNumber, use it.

                if (t.installmentNumber) {
                    const row = table.find(r => r.period === t.installmentNumber)
                    if (row) {
                        const date = new Date(start)
                        date.setMonth(start.getMonth() + (t.installmentNumber - 1))

                        updates.push({
                            ...t,
                            amount: row.payment,
                            text: `Mortgage: ${plan.name} ( งวดที่ ${t.installmentNumber} )`,
                            transactionDate: date.toISOString().split('T')[0]
                        })
                    }
                }
            })

            if (updates.length > 0 && onUpdateTransactions) {
                onUpdateTransactions(updates)
                console.log(`Synced ${updates.length} expenses`)
            }
        }
    }

    const addTier = () => {
        const lastTier = rateTiers[rateTiers.length - 1]
        const newStart = lastTier.endMonth ? lastTier.endMonth + 1 : (parseInt(loanTerm || 30) * 12) + 1

        setRateTiers([
            ...rateTiers,
            { id: Date.now().toString(), startMonth: newStart, endMonth: null, type: 'mrr', value: '', adjustment: '-1.00', payment: '' }
        ])
    }

    const removeTier = (id) => {
        if (rateTiers.length > 1) {
            setRateTiers(rateTiers.filter(t => t.id !== id))
        }
    }

    const updateTier = (id, field, val) => {
        setRateTiers(rateTiers.map(t => t.id === id ? { ...t, [field]: val } : t))
    }

    const calculateMortgage = (e) => {
        if (e) e.preventDefault()
        showLoading('Calculating...', 'Calculation Complete!', async () => {
            performCalculation({
                loanAmount,
                loanTerm,
                mrr,
                rateTiers
            })

            // Auto-Save if plan is already saved
            if (currentPlanId) {
                const newPlan = {
                    id: currentPlanId,
                    name: planName,
                    loanAmount,
                    loanTerm,
                    mrr,
                    startDate,
                    rateTiers,
                    lastUpdated: new Date().toISOString()
                }
                setSavedPlans(prev => prev.map(p => p.id === currentPlanId ? newPlan : p))
                // Sync with expense if linked
                syncExpense(newPlan)
            }
        })
    }

    return (
        <div className={styles.container}>
            {/* V20: Delete Confirmation Modal */}
            {showDeleteConfirm && (
                <div className={styles.overlay}>
                    <div className={styles.modal} style={{ maxWidth: '400px' }}>
                        <div style={{ color: '#ef4444', marginBottom: '10px' }}>
                            <TrashIcon />
                        </div>
                        <h3>Confirm Deletion</h3>
                        <p>Are you sure you want to delete this plan?</p>

                        {/* Advanced Delete Options */}
                        <div style={{ textAlign: 'left', margin: '15px 0', padding: '10px', background: '#f8fafc', borderRadius: '8px' }}>
                            <p style={{ fontSize: '0.9rem', marginBottom: '10px', fontWeight: '600' }}>Manage Linked Expenses:</p>

                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="deleteOption"
                                    value="all"
                                    checked={deleteOption === 'all'}
                                    onChange={(e) => setDeleteOption(e.target.value)}
                                />
                                <span style={{ fontSize: '0.9rem' }}>Delete ALL linked expenses</span>
                            </label>

                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="deleteOption"
                                    value="future"
                                    checked={deleteOption === 'future'}
                                    onChange={(e) => setDeleteOption(e.target.value)}
                                />
                                <span style={{ fontSize: '0.9rem' }}>Delete only FUTURE expenses (from NEXT month)</span>
                            </label>

                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="deleteOption"
                                    value="none"
                                    checked={deleteOption === 'none'}
                                    onChange={(e) => setDeleteOption(e.target.value)}
                                />
                                <span style={{ fontSize: '0.9rem' }}>Keep expenses (Do not delete)</span>
                            </label>
                        </div>

                        <div style={{ display: 'flex', gap: '15px', marginTop: '10px' }}>
                            <button
                                onClick={() => setShowDeleteConfirm(false)}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '6px',
                                    border: '1px solid #cbd5e1',
                                    background: 'white',
                                    cursor: 'pointer',
                                    fontWeight: '500'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: '#ef4444',
                                    color: 'white',
                                    cursor: 'pointer',
                                    fontWeight: '500'
                                }}
                            >
                                Delete Plan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <h2>คำนวณสินเชื่อบ้าน ขั้นสูง (Advanced Mortgage Calculator)</h2>

            {/* Plan Management UI */}
            <div className={styles.planManager} style={{ marginBottom: '20px', padding: '15px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                    <select
                        value={currentPlanId || ''}
                        onChange={(e) => loadPlan(e.target.value)}
                        style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                    >
                        <option value="">-- Load Saved Plan --</option>
                        {savedPlans.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                    {currentPlanId && (
                        <button
                            type="button"
                            onClick={() => deletePlan(currentPlanId)}
                            style={{ background: '#ef4444', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Delete Plan"
                        >
                            <TrashIcon />
                        </button>
                    )}
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                        type="text"
                        value={planName}
                        onChange={(e) => setPlanName(e.target.value)}
                        placeholder="Plan Name (e.g., Bank A Option 1)"
                        style={{ flex: 2, padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flex: 1 }}>
                        <label style={{ fontSize: '0.9rem', whiteSpace: 'nowrap' }}>เริ่มผ่อน:</label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                        />
                    </div>
                    <button
                        onClick={savePlan}
                        style={{
                            background: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            minWidth: '100px'
                        }}
                    >
                        {currentPlanId ? 'Update Plan' : 'Save New Plan'}
                    </button>
                </div>
            </div>

            <form onSubmit={calculateMortgage} className={styles.form}>
                <div className={styles.row}>
                    <div className={styles.formGroup}>
                        <label>วงเงินกู้ (บาท)</label>
                        <input
                            type="number"
                            value={loanAmount}
                            onChange={(e) => setLoanAmount(e.target.value)}
                            placeholder="Ex: 3000000"
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label>ระยะเวลากู้ (ปี)</label>
                        <input
                            type="number"
                            value={loanTerm}
                            onChange={(e) => setLoanTerm(e.target.value)}
                            placeholder="Ex: 30"
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label>MRR กลาง (%)</label>
                        <input
                            type="number"
                            step="0.01"
                            value={mrr}
                            onChange={(e) => setMrr(e.target.value)}
                            placeholder="Ex: 7.00"
                            required
                        />
                    </div>
                </div>

                <div className={styles.tiersSection}>
                    <h3>อัตราดอกเบี้ย (Interest Rates)</h3>
                    <div className={styles.tiersGrid}>
                        <div className={styles.tierHeader}>
                            <span>ช่วงเดือน (Month)</span>
                            <span>รูปแบบ (Type)</span>
                            <span>ดอกเบี้ย (Rate)</span>
                            <span>ผ่อน/เดือน (Payment)</span>
                            <span></span>
                        </div>
                        {rateTiers.map((tier, index) => (
                            <div key={tier.id} className={styles.tierRow}>
                                <div className={styles.tierInput}>
                                    <input
                                        type="number"
                                        value={tier.startMonth}
                                        onChange={(e) => updateTier(tier.id, 'startMonth', parseInt(e.target.value))}
                                        className={styles.shortInput}
                                    />
                                    <span>-</span>
                                    <input
                                        type="number"
                                        value={tier.endMonth || ''}
                                        onChange={(e) => updateTier(tier.id, 'endMonth', e.target.value ? parseInt(e.target.value) : null)}
                                        placeholder="จบ"
                                        className={styles.shortInput}
                                    />
                                </div>

                                <div className={styles.tierInput}>
                                    <select
                                        value={tier.type}
                                        onChange={(e) => updateTier(tier.id, 'type', e.target.value)}
                                        className={styles.selectInput}
                                    >
                                        <option value="fixed">Fix</option>
                                        <option value="mrr">MRR</option>
                                    </select>
                                </div>

                                {tier.type === 'fixed' ? (
                                    <div className={styles.tierInput}>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={tier.value}
                                            onChange={(e) => updateTier(tier.id, 'value', e.target.value)}
                                            className={styles.rateInput}
                                            placeholder="%"
                                        />
                                    </div>
                                ) : (
                                    <div className={styles.tierInput}>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={tier.adjustment}
                                            onChange={(e) => updateTier(tier.id, 'adjustment', e.target.value)}
                                            className={styles.rateInput}
                                            placeholder="+/-"
                                        />
                                    </div>
                                )}

                                <div className={styles.tierInput}>
                                    <input
                                        type="number"
                                        value={tier.payment}
                                        onChange={(e) => updateTier(tier.id, 'payment', e.target.value)}
                                        placeholder="ตามจริง"
                                    />
                                </div>

                                <button type="button" onClick={() => removeTier(tier.id)} className={styles.removeBtn} title="Remove Tier">
                                    <TrashIcon />
                                </button>
                            </div>
                        ))}
                    </div>
                    <button type="button" onClick={addTier} className={styles.addBtn}>+ เพิ่มช่วงเวลา</button>
                </div>

                <button
                    type="submit"
                    className={styles.calculateBtn}
                >
                    คำนวณตารางผ่อนชำระ
                </button>

                {summary && currentPlanId && (
                    <button
                        type="button"
                        onClick={importToExpenses}
                        style={{
                            marginTop: '10px',
                            width: '100%',
                            padding: '12px',
                            background: '#10b981',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontWeight: '600'
                        }}
                    >
                        Import to Expenses (บันทึกเป็นรายจ่าย)
                    </button>
                )}
            </form>

            {summary && (
                <div className={styles.result}>
                    <div className={styles.summaryGrid}>
                        <div className={styles.resultItem}>
                            <span>ยอดชำระรวม:</span>
                            <span className={styles.highlight}>฿{summary.totalPayment.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className={styles.resultItem}>
                            <span>ดอกเบี้ยรวม:</span>
                            <span className={styles.highlight}>฿{summary.totalInterest.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                        </div>
                        {summary.isPaidOff ? (
                            summary.savedMonths > 0 ? (
                                <div className={styles.resultItem}>
                                    <span>ผ่อนหมดเร็วขึ้น:</span>
                                    <span className={styles.highlight} style={{ color: '#10b981' }}>
                                        {Math.floor(summary.savedMonths / 12)} ปี {summary.savedMonths % 12} เดือน
                                    </span>
                                </div>
                            ) : (
                                <div className={styles.resultItem}>
                                    <span>ระยะเวลาผ่อน:</span>
                                    <span className={styles.highlight}>
                                        {Math.floor(summary.actualMonths / 12)} ปี {summary.actualMonths % 12} เดือน
                                    </span>
                                </div>
                            )
                        ) : (
                            <div className={styles.resultItem}>
                                <span>สถานะ:</span>
                                <span className={styles.highlight} style={{ color: '#ef4444' }}>
                                    ยังผ่อนไม่หมด (เหลือ {summary.remainingBalance.toLocaleString(undefined, { maximumFractionDigits: 0 })})
                                </span>
                            </div>
                        )}
                    </div>

                    <h3>ตารางผ่อนชำระ (Amortization Table)</h3>
                    <div className={styles.tableWrapper}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>งวดที่</th>
                                    <th>ดอกเบี้ย (%)</th>
                                    <th>ยอดผ่อน</th>
                                    <th>เงินต้น</th>
                                    <th>ดอกเบี้ย</th>
                                    <th>คงเหลือ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {amortizationTable.map((row) => (
                                    <tr key={row.period}>
                                        <td>{row.period}</td>
                                        <td>{row.rate.toFixed(2)}%</td>
                                        <td>{row.payment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                        <td className={styles.principal}>{row.principal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                        <td className={styles.interest}>{row.interest.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                        <td>{row.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}

export default MortgageCalculator
