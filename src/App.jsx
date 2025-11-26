import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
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
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('transactions')
    return saved ? JSON.parse(saved) : []
  })
  const [creditCards, setCreditCards] = useState(() => {
    const saved = localStorage.getItem('creditCards')
    return saved ? JSON.parse(saved) : []
  })
  const [currentDate, setCurrentDate] = useState(new Date())

  // Filter transactions for current user
  const userTransactions = transactions.filter(t => t.userId === currentUser?.id)
  const userCards = creditCards.filter(c => c.userId === currentUser?.id)

  useEffect(() => {
    localStorage.setItem('transactions', JSON.stringify(transactions))
  }, [transactions])

  useEffect(() => {
    localStorage.setItem('creditCards', JSON.stringify(creditCards))
  }, [creditCards])

  const addTransaction = (transactionOrArray) => {
    const newTransactions = Array.isArray(transactionOrArray)
      ? transactionOrArray.map(t => ({
        ...t,
        userId: currentUser.id,
        createdDate: new Date().toISOString()
      }))
      : [{
        ...transactionOrArray,
        userId: currentUser.id,
        createdDate: new Date().toISOString()
      }]

    setTransactions(prev => [...newTransactions, ...prev])
  }

  const deleteTransaction = (id) => {
    setTransactions(transactions.filter(t => t.id !== id))
  }

  const updateTransaction = (updatedTransaction) => {
    setTransactions(prev => prev.map(t => t.id === updatedTransaction.id ? updatedTransaction : t))
  }

  const updateTransactions = (updatedTransactionsArray) => {
    const updatesMap = new Map(updatedTransactionsArray.map(t => [t.id, t]))
    setTransactions(prev => prev.map(t => updatesMap.has(t.id) ? updatesMap.get(t.id) : t))
  }

  const deleteTransactions = (ids) => {
    const idsSet = new Set(ids)
    setTransactions(prev => prev.filter(t => !idsSet.has(t.id)))
  }

  const addCreditCard = (card) => {
    const newCard = {
      ...card,
      userId: currentUser.id
    }
    setCreditCards([...creditCards, newCard])
  }

  const updateCreditCard = (updatedCard) => {
    setCreditCards(prev => prev.map(c => c.id === updatedCard.id ? updatedCard : c))
  }

  const deleteCreditCard = (cardId) => {
    // Check if card is used in any transaction (for this user)
    const isUsed = userTransactions.some(t => t.cardId === cardId)
    if (isUsed) {
      alert('Cannot delete this card because it has associated transactions. Please delete the transactions first.')
      return
    }
    setCreditCards(prev => prev.filter(c => c.id !== cardId))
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
