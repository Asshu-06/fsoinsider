import { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from './AuthContext'

const CartContext = createContext()

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

const getEffectivePrice = (item) => {
  const salePrice = Number(item?.sale_price)
  if (Number.isFinite(salePrice) && salePrice > 0) return salePrice
  const price = Number(item?.price)
  return Number.isFinite(price) && price > 0 ? price : 0
}

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([])
  const { user, openLoginModal } = useAuth()

  // Load cart from localStorage on mount
  useEffect(() => {
      const savedCart = localStorage.getItem('fso_cart')
      if (savedCart) {
        try {
          setCart(JSON.parse(savedCart).map(item => ({
            ...item,
            price: getEffectivePrice(item),
          })))
      } catch (error) {
        console.error('Error loading cart:', error)
      }
    }
  }, [])

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('fso_cart', JSON.stringify(cart))
  }, [cart])

  /**
   * Attempts to add an item to the cart.
   * If the user is not logged in, opens the login modal instead and returns false.
   * Returns true when the item was successfully added.
   */
  const addToCart = (item) => {
    if (!user) {
      openLoginModal()
      return false
    }

    setCart(prevCart => {
      const existingIndex = prevCart.findIndex(cartItem => cartItem.id === item.id)

      if (existingIndex > -1) {
        const newCart = [...prevCart]
        newCart[existingIndex] = {
          ...newCart[existingIndex],
          quantity: (newCart[existingIndex].quantity || 1) + 1
        }
        return newCart
      } else {
        return [...prevCart, { ...item, quantity: 1 }]
      }
    })

    return true
  }

  const removeFromCart = (itemId) => {
    setCart(prevCart => prevCart.filter(item => item.id !== itemId))
  }

  const updateQuantity = (itemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(itemId)
      return
    }

    setCart(prevCart =>
      prevCart.map(item =>
        item.id === itemId ? { ...item, quantity } : item
      )
    )
  }

  const clearCart = () => {
    setCart([])
  }

  const getCartTotal = () => {
    return cart.reduce((total, item) => {
      const price = getEffectivePrice(item)
      return total + (price * (item.quantity || 1))
    }, 0)
  }

  const getCartCount = () => {
    return cart.reduce((count, item) => count + (item.quantity || 1), 0)
  }

  const isInCart = (itemId) => {
    return cart.some(item => item.id === itemId)
  }

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getCartTotal,
        getCartCount,
        isInCart
      }}
    >
      {children}
    </CartContext.Provider>
  )
}
