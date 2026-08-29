import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { chatApiPlugin } from './src/server/chatApiPlugin.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), chatApiPlugin()],
})
