import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0F172A',
        card: '#1E293B',
        primary: '#6366F1',
        'primary-hover': '#4F46E5',
        'text-primary': '#F8FAFC',
        'text-secondary': '#94A3B8',
        delete: '#EF4444',
      },
    },
  },
  plugins: [],
}
export default config
