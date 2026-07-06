import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FAF6F0',
        taupe: '#C9B7A6',
        rose: '#B76E79',
        charcoal: '#333333',
        sand: '#E9DED2',
        almond: '#F3EADF'
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Avenir Next', 'Segoe UI', 'sans-serif'],
        arabic: ['var(--font-arabic)', 'Tahoma', 'sans-serif']
      },
      boxShadow: {
        soft: '0 20px 50px rgba(62, 44, 29, 0.08)',
        card: '0 10px 30px rgba(62, 44, 29, 0.06)'
      },
      letterSpacing: {
        brand: '0.28em'
      },
      borderRadius: {
        pill: '999px',
        panel: '28px'
      },
      backgroundImage: {
        mesh: 'radial-gradient(circle at top left, rgba(183, 110, 121, 0.24), transparent 40%), radial-gradient(circle at bottom right, rgba(201, 183, 166, 0.38), transparent 45%)'
      }
    }
  },
  plugins: []
};

export default config;
