import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' — აპლიკაცია ნებისმიერ მისამართზე იმუშავებს (საკუთარი დომენი, ქვესაქაღალდე ან გამოქვეყნებული გვერდი)
export default defineConfig({
  base: './',
  plugins: [react()],
})
