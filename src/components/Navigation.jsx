import { Link, useLocation } from 'react-router-dom'
import styles from './Navigation.module.css'

function Navigation() {
    const location = useLocation()

    return (
        <nav className={styles.nav}>
            <Link
                to="/"
                className={`${styles.link} ${location.pathname === '/' ? styles.active : ''}`}
            >
                ภาพรวม (Dashboard)
            </Link>
            <Link
                to="/cards"
                className={`${styles.link} ${location.pathname === '/cards' ? styles.active : ''}`}
            >
                จัดการบัตรเครดิต (Cards)
            </Link>
            <Link
                to="/mortgage"
                className={`${styles.link} ${location.pathname === '/mortgage' ? styles.active : ''}`}
            >
                คำนวณสินเชื่อบ้าน (Mortgage)
            </Link>
        </nav>
    )
}

export default Navigation
