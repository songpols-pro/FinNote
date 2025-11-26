import { createContext, useContext, useState, useCallback } from 'react'

const LoadingContext = createContext()

export function useLoading() {
    return useContext(LoadingContext)
}

export function LoadingProvider({ children }) {
    const [overlayState, setOverlayState] = useState({
        show: false,
        status: 'loading', // 'loading' | 'success'
        message: ''
    })

    const showLoading = useCallback(async (loadingMsg, successMsg, actionCallback) => {
        if (overlayState.show) return

        // 1. Show Loading
        setOverlayState({ show: true, status: 'loading', message: loadingMsg })

        // Artificial delay for better UX
        await new Promise(resolve => setTimeout(resolve, 800))

        try {
            // 2. Perform Action
            await actionCallback()

            // 3. Show Success
            setOverlayState({ show: true, status: 'success', message: successMsg })

            // 4. Wait and Close
            await new Promise(resolve => setTimeout(resolve, 1200))
            setOverlayState({ show: false, status: 'loading', message: '' })

        } catch (error) {
            console.error(error)
            // Ideally we would show an error state here, but for now just close
            alert('An error occurred: ' + error.message)
            setOverlayState({ show: false, status: 'loading', message: '' })
        }
    }, [overlayState.show])

    const value = {
        overlayState,
        showLoading
    }

    return (
        <LoadingContext.Provider value={value}>
            {children}
        </LoadingContext.Provider>
    )
}
