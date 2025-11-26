import styles from './BalanceDisplay.module.css'

function BalanceDisplay({ totalBalance, income, expense }) {
    return (
        <div className={styles.container}>
            <div className={styles.balance}>
                <h4>ยอดเงินคงเหลือ (ทั้งหมด)</h4>
                <h1 id="balance">฿{Number(totalBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h1>
            </div>
            <div className={styles.incExpContainer}>
                <div>
                    <h4>รายรับ (เดือนนี้)</h4>
                    <p className={styles.money} style={{ color: '#2ecc71' }}>+฿{Number(income).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
                <div>
                    <h4>รายจ่าย (เดือนนี้)</h4>
                    <p className={styles.money} style={{ color: '#c0392b' }}>-฿{Number(expense).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
            </div>
        </div>
    )
}

export default BalanceDisplay
