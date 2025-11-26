import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import styles from './LoginPage.module.css'

function LoginPage() {
    const [isLogin, setIsLogin] = useState(true)
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const { login, register } = useAuth()

    const handleSubmit = (e) => {
        e.preventDefault()
        setError('')

        try {
            if (isLogin) {
                login(username, password)
            } else {
                register(username, password)
            }
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.header}>
                    <h1>FinNote</h1>
                    <p>{isLogin ? 'ยินดีต้อนรับกลับมา!' : 'สร้างบัญชีใหม่'}</p>
                </div>

                {error && <div className={styles.error}>{error}</div>}

                <form onSubmit={handleSubmit} className={styles.form}>
                    <div className={styles.formGroup}>
                        <label>ชื่อผู้ใช้</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label>รหัสผ่าน</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className={styles.submitBtn}>
                        {isLogin ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
                    </button>
                </form>

                <div className={styles.footer}>
                    <p>
                        {isLogin ? "ยังไม่มีบัญชี? " : "มีบัญชีอยู่แล้ว? "}
                        <button
                            className={styles.linkBtn}
                            onClick={() => setIsLogin(!isLogin)}
                        >
                            {isLogin ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    )
}

export default LoginPage
