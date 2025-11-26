import { createContext, useState, useContext, useEffect } from 'react'

const AuthContext = createContext()

export function useAuth() {
    return useContext(AuthContext)
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const storedUser = localStorage.getItem('currentUser')
        if (storedUser) {
            setCurrentUser(JSON.parse(storedUser))
        }
        setLoading(false)
    }, [])

    const register = (username, password) => {
        const users = JSON.parse(localStorage.getItem('users') || '[]')
        if (users.find(u => u.username === username)) {
            throw new Error('Username already exists')
        }

        const newUser = { id: crypto.randomUUID(), username, password }
        users.push(newUser)
        localStorage.setItem('users', JSON.stringify(users))

        // Auto login after register
        login(username, password)
    }

    const login = (username, password) => {
        const users = JSON.parse(localStorage.getItem('users') || '[]')
        const user = users.find(u => u.username === username && u.password === password)

        if (user) {
            // Don't store password in current session
            const { password, ...userWithoutPassword } = user
            setCurrentUser(userWithoutPassword)
            localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword))
        } else {
            throw new Error('Invalid username or password')
        }
    }

    const logout = () => {
        setCurrentUser(null)
        localStorage.removeItem('currentUser')
    }

    const value = {
        currentUser,
        register,
        login,
        logout
    }

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    )
}
