import { createSystem, defaultConfig } from '@chakra-ui/react';

export const theme = createSystem(defaultConfig, {
  globalCss: {
    ':root': {
      '--primary-color': '#1F2937',
      '--secondary-color': '#111827',
      '--accent-color': '#10B981',
    },
    body: {
      backgroundColor: 'gray.50',
      color: 'gray.800',
      fontFamily: "Inter, system-ui, sans-serif",
    },
  },
  theme: {
    tokens: {
      fonts: {
        heading: { value: 'Inter, system-ui, sans-serif' },
        body: { value: 'Inter, system-ui, sans-serif' },
      },
      colors: {
        brand: {
          50: { value: '#e3f9f0' },
          100: { value: '#c8efdd' },
          200: { value: '#a3e1c3' },
          300: { value: '#7cd3a9' },
          400: { value: '#56c58f' },
          500: { value: '#3cab75' },
          600: { value: '#2c855a' },
          700: { value: '#1d5e3f' },
          800: { value: '#0f3824' },
          900: { value: '#001208' },
        },
      },
    },
  },
});
