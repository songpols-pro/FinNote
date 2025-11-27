import { createContext, useState, useContext, useEffect } from 'react'

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup,
    updateProfile
} from 'firebase/auth'
import { auth } from '../firebase'

const AuthContext = createContext()

export function useAuth() {
    return useContext(AuthContext)
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                // Map Firebase User to our app's user structure
                const appUser = {
                    id: user.uid,
                    username: user.displayName || user.email.split('@')[0],
                    email: user.email,
                    photoURL: user.photoURL
                }
                setCurrentUser(appUser)
            } else {
                setCurrentUser(null)
            }
            setLoading(false)
        })

        return unsubscribe
    }, [])

    const register = async (email, password, username) => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password)
        // Update display name
        await updateProfile(userCredential.user, {
            displayName: username
        })
    }

    const login = async (email, password) => {
        await signInWithEmailAndPassword(auth, email, password)
    }

    const loginWithGoogle = async () => {
        const provider = new GoogleAuthProvider()
        await signInWithPopup(auth, provider)
    }

    const logout = () => {
        return signOut(auth)
    }

    const value = {
        currentUser,
        register,
        login,
        loginWithGoogle,
        logout
    }

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    )
}
