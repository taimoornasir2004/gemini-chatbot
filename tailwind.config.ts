import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0f0f11',
        surface: '#18181b',
        border: '#27272a',
        accent: '#6366f1',
      },
    },
  },
  plugins: [],
};

export default config;
