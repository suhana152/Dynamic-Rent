# DynamicRent Frontend (React + Vite)

React 18 Single Page Application for DynamicRent, styled with Tailwind CSS v4 and custom CSS variables, powered by React Router, Context API, and Axios.

## Scripts

- `npm run dev` — Start Vite development server (proxies `/api` and `/uploads` to `http://localhost:5001`)
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally

## Environment Variables

Copy `.env.example` to `.env`:

```env
VITE_API_URL=http://localhost:5001/api
```
