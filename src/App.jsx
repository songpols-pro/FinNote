import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { collection, query, where, onSnapshot, addDoc, deleteDoc, updateDoc, doc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { LoadingProvider } from './contexts/LoadingContext'
import LoadingOverlay from './components/LoadingOverlay'
import LoginPage from './components/LoginPage'
import TransactionForm from './components/TransactionForm'
import TransactionList from './components/TransactionList'
import BalanceDisplay from './components/BalanceDisplay'
import CreditCardManager from './components/CreditCardManager'
import MortgageCalculator from './components/MortgageCalculator'
import Navigation from './components/Navigation'
import './App.css'

function Dashboard({
  userTransactions,
  cardsWithUsage,
  userCards,
  addTransaction,
  deleteTransaction,
  updateTransaction,
  addCreditCard,
  totalBalance,
  monthlyIncome,
  monthlyExpense,
  currentDate,
  prevMonth,
  nextMonth,
  formatMonthYear,
  filteredTransactions
}) {
  return (
    <div className="app-container">
      <Navigation />

      <div className="month-selector">
        <button onClick={prevMonth} className="nav-btn">&lt;</button>
        <h2>{formatMonthYear(currentDate)}</h2>
        <button onClick={nextMonth} className="nav-btn">&gt;</button>
      </div>

      <main className="main-grid">
        <div className="left-column">
          <BalanceDisplay
            totalBalance={totalBalance}
            income={monthlyIncome}
            expense={monthlyExpense}
          />
          <TransactionForm
            onAddTransaction={addTransaction}
            creditCards={userCards}
          />
        </div>
        <div className="right-column">
          <TransactionList
            transactions={filteredTransactions}
            onDeleteTransaction={deleteTransaction}
            onUpdateTransaction={updateTransaction}
            creditCards={userCards}
          />
        </div>
      </main>
    </div>
  )
}

function CardsPage({ cardsWithUsage, addCreditCard, updateCreditCard, deleteCreditCard }) {
  return (
    <div className="app-container">
      <Navigation />
      <main>
        <CreditCardManager
          creditCards={cardsWithUsage}
          onAddCard={addCreditCard}
          onUpdateCard={updateCreditCard}
          onDeleteCard={deleteCreditCard}
        />
      </main>
    </div>
  )
}

function AppContent() {
  const { currentUser, logout } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [creditCards, setCreditCards] = useState([])
  const [currentDate, setCurrentDate] = useState(new Date())

  // Filter transactions for current user
  const userTransactions = transactions // Already filtered by query
  const userCards = creditCards // Already filtered by query

  useEffect(() => {
    if (!currentUser) {
      setTransactions([])
      setCreditCards([])
      return
    }

    const q = query(collection(db, "transactions"), where("userId", "==", currentUser.id))
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const trans = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      // Sort by createdDate desc
      trans.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate))
      setTransactions(trans)
    })

    const qCards = query(collection(db, "creditCards"), where("userId", "==", currentUser.id))
    const unsubscribeCards = onSnapshot(qCards, (snapshot) => {
      const cards = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      setCreditCards(cards)
    })

    return () => {
      unsubscribe()
      unsubscribeCards()
    }
  }, [currentUser])

  const addTransaction = async (transactionOrArray) => {
    const transactionsRef = collection(db, "transactions")

    if (Array.isArray(transactionOrArray)) {
      const batch = writeBatch(db)
      transactionOrArray.forEach(t => {
        const docRef = doc(transactionsRef)
        const { id, ...data } = t
        batch.set(docRef, {
          ...data,
          userId: currentUser.id,
          createdDate: new Date().toISOString()
        })
      })
      await batch.commit()
    } else {
      const { id, ...data } = transactionOrArray
      await addDoc(transactionsRef, {
        ...data,
        userId: currentUser.id,
        createdDate: new Date().toISOString()
      })
    }
  }

  const deleteTransaction = async (id) => {
    await deleteDoc(doc(db, "transactions", id))
  }

  const updateTransaction = async (updatedTransaction) => {
    const { id, ...data } = updatedTransaction
    await updateDoc(doc(db, "transactions", id), data)
  }

  const updateTransactions = async (updatedTransactionsArray) => {
    const batch = writeBatch(db)
    updatedTransactionsArray.forEach(t => {
      const { id, ...data } = t
      const docRef = doc(db, "transactions", id)
      batch.update(docRef, data)
    })
    await batch.commit()
  }

  const deleteTransactions = async (ids) => {
    const batch = writeBatch(db)
    ids.forEach(id => {
      const docRef = doc(db, "transactions", id)
      batch.delete(docRef)
    })
    await batch.commit()
  }

  const addCreditCard = async (card) => {
    const { id, ...data } = card
    await addDoc(collection(db, "creditCards"), {
      ...data,
      userId: currentUser.id
    })
  }

  const updateCreditCard = async (updatedCard) => {
    const { id, ...data } = updatedCard
    await updateDoc(doc(db, "creditCards", id), data)
  }

  const deleteCreditCard = async (cardId) => {
    // Check if card is used in any transaction (for this user)
    const isUsed = userTransactions.some(t => t.cardId === cardId)
    if (isUsed) {
      alert('Cannot delete this card because it has associated transactions. Please delete the transactions first.')
      return
    }
    await deleteDoc(doc(db, "creditCards", cardId))
  }

  // Month Navigation
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const formatMonthYear = (date) => {
    return date.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })
  }

  // Filtering and Calculations
  const filteredTransactions = userTransactions.filter(t => {
    const tDate = new Date(t.transactionDate)
    return tDate.getMonth() === currentDate.getMonth() &&
      tDate.getFullYear() === currentDate.getFullYear()
  })

  // Total Balance (All time)
  const allAmounts = userTransactions.map(t => t.type === 'income' ? t.amount : -t.amount)
  const totalBalance = allAmounts.reduce((acc, item) => acc + item, 0)

  // Monthly Income/Expense
  const monthlyIncome = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0)

  const monthlyExpense = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0)

  // Calculate available limits
  const cardsWithUsage = userCards.map(card => {
    const cardTransactions = userTransactions.filter(t => t.cardId === card.id)
    const usedAmount = cardTransactions.reduce((acc, t) => acc + t.amount, 0)
    return {
      ...card,
      usedAmount,
      availableLimit: card.limit - usedAmount
    }
  })

  if (!currentUser) {
    return <LoginPage />
  }

  return (
    <BrowserRouter>
      <header>
        <h1>FinNote</h1>
        <div className="user-info">
          <span>สวัสดี, {currentUser.username}</span>
          <button onClick={logout} className="logout-btn">ออกจากระบบ</button>
        </div>
      </header>

      <Routes>
        <Route path="/" element={
          <Dashboard
            userTransactions={userTransactions}
            cardsWithUsage={cardsWithUsage}
            userCards={userCards}
            addTransaction={addTransaction}
            deleteTransaction={deleteTransaction}
            updateTransaction={updateTransaction}
            addCreditCard={addCreditCard}
            totalBalance={totalBalance}
            monthlyIncome={monthlyIncome}
            monthlyExpense={monthlyExpense}
            currentDate={currentDate}
            prevMonth={prevMonth}
            nextMonth={nextMonth}
            formatMonthYear={formatMonthYear}
            filteredTransactions={filteredTransactions}
          />
        } />
        <Route path="/cards" element={
          <CardsPage
            cardsWithUsage={cardsWithUsage}
            addCreditCard={addCreditCard}
            updateCreditCard={updateCreditCard}
            deleteCreditCard={deleteCreditCard}
          />
        } />
        <Route path="/mortgage" element={
          <div className="app-container">
            <Navigation />
            <main>
              <MortgageCalculator
                transactions={userTransactions}
                onAddTransaction={addTransaction}
                onUpdateTransaction={updateTransaction}
                onUpdateTransactions={updateTransactions}
                onDeleteTransactions={deleteTransactions}
              />
            </main>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  )
}

function App() {
  return (
    <AuthProvider>
      <LoadingProvider>
        <LoadingOverlay />
        <AppContent />
      </LoadingProvider>
    </AuthProvider>
  )
}

export default App
