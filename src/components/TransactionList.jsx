import { useState } from 'react'
import styles from './TransactionList.module.css'
import { useLoading } from '../contexts/LoadingContext'

function TransactionList({ transactions, onDeleteTransaction, onUpdateTransaction, creditCards }) {
    const { showLoading } = useLoading()
    const [editingTransaction, setEditingTransaction] = useState(null)

    const formatDate = (dateString) => {
        if (!dateString) return ''
        const options = { year: 'numeric', month: 'short', day: 'numeric' }
        return new Date(dateString).toLocaleDateString('th-TH', options)
    }

    const getCardName = (cardId) => {
        const card = creditCards.find(c => c.id === cardId)
        return card ? card.name : 'Unknown Card'
    }

    const TrashIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2-2v2"></path>
        </svg>
    )

    const EditIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        </svg>
    )

    const handleEditClick = (transaction) => {
        setEditingTransaction({
            ...transaction,
            transactionDate: transaction.transactionDate.split('T')[0]
        })
    }

    const handleUpdate = (e) => {
        e.preventDefault()
        showLoading('Updating...', 'Transaction Updated!', async () => {
            onUpdateTransaction(editingTransaction)
            setEditingTransaction(null)
        })
    }

    const handleDelete = (id) => {
        showLoading('Deleting...', 'Transaction Deleted!', async () => {
            onDeleteTransaction(id)
        })
    }

    return (
        <div className={styles.listContainer}>
            <h3>ประวัติรายการ</h3>
            <ul className={styles.list}>
                {transactions.map(transaction => (
                    <li key={transaction.id} className={`${styles.item} ${transaction.type === 'income' ? styles.plus : styles.minus}`}>
                        <div className={styles.info}>
                            <span className={styles.text}>{transaction.text}</span>
                            <span className={styles.date}>{formatDate(transaction.transactionDate)}</span>
                            {transaction.paymentMethod === 'credit' && (
                                <div className={styles.creditInfo}>
                                    <span className={styles.cardTag}>💳 {getCardName(transaction.cardId)}</span>
                                    {transaction.installment && (
                                        <span className={styles.installmentTag}>
                                            ผ่อน {transaction.installment.currentMonth}/{transaction.installment.totalMonths}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                        <span className={styles.amount}>{transaction.type === 'income' ? '+' : '-'}฿{Math.abs(transaction.amount).toFixed(2)}</span>

                        <div className={styles.actions}>
                            {!transaction.mortgagePlanId && (
                                <button
                                    className={styles.editBtn}
                                    onClick={() => handleEditClick(transaction)}
                                    title="Edit Transaction"
                                >
                                    <EditIcon />
                                </button>
                            )}
                            <button
                                className={styles.deleteBtn}
                                onClick={() => handleDelete(transaction.id)}
                                title="Delete Transaction"
                            >
                                <TrashIcon />
                            </button>
                        </div>
                    </li>
                ))}
            </ul>

            {editingTransaction && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modal}>
                        <h3>แก้ไขรายการ</h3>
                        <form onSubmit={handleUpdate}>
                            <div className={styles.formGroup}>
                                <label>รายการ</label>
                                <input
                                    type="text"
                                    value={editingTransaction.text}
                                    onChange={(e) => setEditingTransaction({ ...editingTransaction, text: e.target.value })}
                                    required
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label>จำนวนเงิน</label>
                                <input
                                    type="number"
                                    value={editingTransaction.amount}
                                    onChange={(e) => setEditingTransaction({ ...editingTransaction, amount: parseFloat(e.target.value) })}
                                    required
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label>วันที่</label>
                                <input
                                    type="date"
                                    value={editingTransaction.transactionDate}
                                    onChange={(e) => setEditingTransaction({ ...editingTransaction, transactionDate: e.target.value })}
                                    required
                                />
                            </div>

                            <div className={styles.modalActions}>
                                <button type="button" onClick={() => setEditingTransaction(null)} className={styles.cancelBtn}>ยกเลิก</button>
                                <button type="submit" className={styles.saveBtn}>บันทึก</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default TransactionList
