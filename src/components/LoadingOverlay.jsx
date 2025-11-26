import styles from './LoadingOverlay.module.css'
import { useLoading } from '../contexts/LoadingContext'

function LoadingOverlay() {
    const { overlayState } = useLoading()

    if (!overlayState.show) return null

    return (
        <div className={styles.overlay}>
            <div className={styles.modal}>
                {overlayState.status === 'loading' ? (
                    <>
                        <div className={styles.spinner}></div>
                        <div className={styles.message}>{overlayState.message}</div>
                    </>
                ) : (
                    <>
                        <div className={styles.successIcon}>✓</div>
                        <div className={styles.message}>{overlayState.message}</div>
                    </>
                )}
            </div>
        </div>
    )
}

export default LoadingOverlay
