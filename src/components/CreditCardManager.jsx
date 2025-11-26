import { useState } from 'react'
import styles from './CreditCardManager.module.css'
import { useLoading } from '../contexts/LoadingContext'

function CreditCardManager({ creditCards, onAddCard, onUpdateCard, onDeleteCard }) {
    const { showLoading } = useLoading()
    const [isFormOpen, setIsFormOpen] = useState(false)
    const [editingCardId, setEditingCardId] = useState(null)

    const [name, setName] = useState('')
    const [limit, setLimit] = useState('')
    const [cutoffDay, setCutoffDay] = useState('')

    const resetForm = () => {
        setName('')
        setLimit('')
        setCutoffDay('')
        setEditingCardId(null)
        setIsFormOpen(false)
    }

    const handleEditClick = (card) => {
        setName(card.name)
        setLimit(card.limit)
        setCutoffDay(card.cutoffDay)
        setEditingCardId(card.id)
        setIsFormOpen(true)
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!name || !limit || !cutoffDay) return

        const actionName = editingCardId ? 'Updating Card...' : 'Adding Card...'
        const successName = editingCardId ? 'Card Updated!' : 'Card Added!'

        showLoading(actionName, successName, async () => {
            const cardData = {
                name,
                limit: parseFloat(limit),
                cutoffDay: parseInt(cutoffDay)
            }

            if (editingCardId) {
                onUpdateCard({
                    ...cardData,
                    id: editingCardId,
                    // Preserve userId and other fields if any
                    userId: creditCards.find(c => c.id === editingCardId).userId
                })
            } else {
                onAddCard({
                    id: crypto.randomUUID(),
                    ...cardData
                })
            }
            resetForm()
        })
    }

    const handleDelete = (id) => {
        showLoading('Deleting Card...', 'Card Deleted!', async () => {
            onDeleteCard(id)
        })
    }

    const EditIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        </svg>
    )

    const TrashIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2-2v2"></path>
        </svg>
    )

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h3>บัตรเครดิตของฉัน</h3>
                <button
                    className={styles.addBtn}
                    onClick={() => {
                        if (isFormOpen) resetForm()
                        else setIsFormOpen(true)
                    }}
                >
                    {isFormOpen ? 'ยกเลิก' : '+ เพิ่มบัตร'}
                </button>
            </div>

            {isFormOpen && (
                <form className={styles.form} onSubmit={handleSubmit}>
                    <div className={styles.formTitle}>
                        {editingCardId ? 'แก้ไขข้อมูลบัตร' : 'เพิ่มบัตรใบใหม่'}
                    </div>
                    <div className={styles.formGroup}>
                        <label>ชื่อบัตร</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="เช่น KBank Platinum"
                            required
                        />
                    </div>
                    <div className={styles.row}>
                        <div className={styles.formGroup}>
                            <label>วงเงิน (฿)</label>
                            <input
                                type="number"
                                value={limit}
                                onChange={(e) => setLimit(e.target.value)}
                                placeholder="0.00"
                                required
                            />
                        </div>
                        <div className={styles.formGroup}>
                            <label>วันตัดรอบ</label>
                            <input
                                type="number"
                                min="1"
                                max="31"
                                value={cutoffDay}
                                onChange={(e) => setCutoffDay(e.target.value)}
                                placeholder="วันที่ (1-31)"
                                required
                            />
                        </div>
                    </div>
                    <button type="submit" className={styles.submitBtn}>
                        {editingCardId ? 'อัปเดตข้อมูล' : 'บันทึกบัตร'}
                    </button>
                </form>
            )}

            <div className={styles.cardList}>
                {creditCards.map(card => (
                    <div key={card.id} className={styles.card}>
                        <div className={styles.cardInfo}>
                            <div className={styles.cardName}>{card.name}</div>
                            <div className={styles.cardDetail}>ตัดรอบวันที่ {card.cutoffDay}</div>
                        </div>
                        <div className={styles.cardLimit}>
                            <div className={styles.limitLabel}>วงเงินคงเหลือ</div>
                            <div style={{ color: card.availableLimit < 0 ? '#ef4444' : 'inherit' }}>
                                ฿{card.availableLimit ? card.availableLimit.toLocaleString() : card.limit.toLocaleString()}
                            </div>
                            <div style={{ fontSize: '0.7rem', opacity: 0.6 }}>
                                จาก ฿{card.limit.toLocaleString()}
                            </div>
                        </div>
                        <div className={styles.cardActions}>
                            <button
                                onClick={() => handleEditClick(card)}
                                className={styles.actionBtn}
                                title="Edit"
                            >
                                <EditIcon />
                            </button>
                            <button
                                onClick={() => handleDelete(card.id)}
                                className={`${styles.actionBtn} ${styles.deleteAction}`}
                                title="Delete"
                            >
                                <TrashIcon />
                            </button>
                        </div>
                    </div>
                ))}
                {creditCards.length === 0 && !isFormOpen && (
                    <p className={styles.emptyText}>ยังไม่มีบัตรเครดิต</p>
                )}
            </div>
        </div>
    )
}

export default CreditCardManager
