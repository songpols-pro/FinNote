import { useState } from 'react'
import styles from './TransactionForm.module.css'
import { useLoading } from '../contexts/LoadingContext'

function TransactionForm({ onAddTransaction, creditCards }) {
    const { showLoading } = useLoading()
    const [text, setText] = useState('')
    const [amount, setAmount] = useState('')
    const [type, setType] = useState('expense')
    const [date, setDate] = useState(new Date().toISOString().split('T')[0])
    const [paymentMethod, setPaymentMethod] = useState('cash')
    const [selectedCard, setSelectedCard] = useState('')
    const [isInstallment, setIsInstallment] = useState(false)
    const [months, setMonths] = useState('')

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!text || !amount) return

        showLoading('Adding Transaction...', 'Transaction Added!', async () => {
            if (isInstallment && paymentMethod === 'credit' && selectedCard) {
                const card = creditCards.find(c => c.id === selectedCard)
                if (card) {
                    const totalAmount = parseFloat(amount)
                    const numMonths = parseInt(months)
                    const monthlyAmount = totalAmount / numMonths
                    const transactionDateObj = new Date(date)
                    const day = transactionDateObj.getDate()
                    const month = transactionDateObj.getMonth()
                    const year = transactionDateObj.getFullYear()

                    // Logic:
                    // If Transaction Day < Cutoff Day: Start this month (on cutoff day)
                    // If Transaction Day >= Cutoff Day: Start next month (on cutoff day)
                    let startMonth = month
                    if (day >= card.cutoffDay) {
                        startMonth += 1
                    }

                    const newTransactions = []
                    for (let i = 0; i < numMonths; i++) {
                        // Create date for this installment
                        const installmentDate = new Date(year, startMonth + i, card.cutoffDay)

                        // Format as YYYY-MM-DD using local time components to avoid timezone shifts
                        const yearStr = installmentDate.getFullYear()
                        const monthStr = String(installmentDate.getMonth() + 1).padStart(2, '0')
                        const dayStr = String(installmentDate.getDate()).padStart(2, '0')
                        const dateString = `${yearStr}-${monthStr}-${dayStr}`

                        newTransactions.push({
                            id: crypto.randomUUID(),
                            text: `${text} (${i + 1}/${numMonths})`,
                            amount: monthlyAmount,
                            type,
                            transactionDate: dateString,
                            paymentMethod,
                            cardId: selectedCard,
                            installment: {
                                totalMonths: numMonths,
                                currentMonth: i + 1,
                                totalAmount: totalAmount
                            }
                        })
                    }
                    onAddTransaction(newTransactions)
                }
            } else {
                const newTransaction = {
                    id: crypto.randomUUID(),
                    text,
                    amount: parseFloat(amount),
                    type,
                    transactionDate: date,
                    paymentMethod,
                    cardId: paymentMethod === 'credit' ? selectedCard : null,
                    installment: null
                }
                onAddTransaction(newTransaction)
            }

            setText('')
            setAmount('')
            setDate(new Date().toISOString().split('T')[0])
            setPaymentMethod('cash')
            setSelectedCard('')
            setIsInstallment(false)
            setMonths('')
        })
    }

    return (
        <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
                <label htmlFor="text">รายการ</label>
                <input
                    type="text"
                    id="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="ระบุชื่อรายการ..."
                    required
                />
            </div>
            <div className={styles.formGroup}>
                <label htmlFor="amount">จำนวนเงิน</label>
                <input
                    type="number"
                    id="amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="ระบุจำนวนเงิน..."
                    required
                />
            </div>
            <div className={styles.formGroup}>
                <label htmlFor="date">วันที่</label>
                <input
                    type="date"
                    id="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                />
            </div>
            <div className={styles.formGroup}>
                <label>ประเภท</label>
                <div className={styles.radioGroup}>
                    <label className={type === 'income' ? styles.active : ''}>
                        <input
                            type="radio"
                            value="income"
                            checked={type === 'income'}
                            onChange={() => setType('income')}
                        />
                        รายรับ
                    </label>
                    <label className={type === 'expense' ? styles.active : ''}>
                        <input
                            type="radio"
                            value="expense"
                            checked={type === 'expense'}
                            onChange={() => setType('expense')}
                        />
                        รายจ่าย
                    </label>
                </div>
            </div>

            {type === 'expense' && (
                <div className={styles.formGroup}>
                    <label>วิธีชำระเงิน</label>
                    <div className={styles.radioGroup}>
                        <label className={paymentMethod === 'cash' ? styles.active : ''}>
                            <input
                                type="radio"
                                value="cash"
                                checked={paymentMethod === 'cash'}
                                onChange={() => setPaymentMethod('cash')}
                            />
                            เงินสด
                        </label>
                        <label className={paymentMethod === 'credit' ? styles.active : ''}>
                            <input
                                type="radio"
                                value="credit"
                                checked={paymentMethod === 'credit'}
                                onChange={() => setPaymentMethod('credit')}
                            />
                            บัตรเครดิต
                        </label>
                    </div>
                </div>
            )}

            {type === 'expense' && paymentMethod === 'credit' && (
                <div className={styles.creditOptions}>
                    <div className={styles.formGroup}>
                        <label>เลือกบัตร</label>
                        <select
                            value={selectedCard}
                            onChange={(e) => setSelectedCard(e.target.value)}
                            required
                            className={styles.select}
                        >
                            <option value="">-- เลือกบัตร --</option>
                            {creditCards.map(card => (
                                <option key={card.id} value={card.id}>{card.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.checkboxGroup}>
                        <label>
                            <input
                                type="checkbox"
                                checked={isInstallment}
                                onChange={(e) => setIsInstallment(e.target.checked)}
                            />
                            ผ่อนชำระ
                        </label>
                    </div>
                    {isInstallment && (
                        <div className={styles.formGroup}>
                            <label>จำนวนเดือน</label>
                            <input
                                type="number"
                                value={months}
                                onChange={(e) => setMonths(e.target.value)}
                                placeholder="จำนวนเดือน..."
                                required
                                min="2"
                            />
                        </div>
                    )}
                </div>
            )}

            <button type="submit" className={styles.submitBtn}>เพิ่มรายการ</button>
        </form>
    )
}

export default TransactionForm
