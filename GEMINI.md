# Gemini Project: v5

## Project Overview

This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app). It uses [React](https://react.dev/) and [Tailwind CSS](https://tailwindcss.com/).

The project is configured to allow images from various remote hosts, as specified in `next.config.ts`.

## Building and Running

To get started, run the development server:

```bash
npm run dev
```

This will start the development server on [http://localhost:3000](http://localhost:3000).

Other available scripts:

*   `npm run build`: Builds the application for production.
*   `npm run start`: Starts a production server.
*   `npm run lint`: Lints the project files using ESLint.

## Development Conventions

*   The main application code is located in the `app` directory.
*   The entry point for the application is `app/page.tsx`.
*   The project uses `next/font` to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.
*   The project uses a custom ESLint configuration.
