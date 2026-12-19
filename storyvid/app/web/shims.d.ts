// Only what main.tsx uses from react-dom/client (avoids adding @types/react-dom just for this).
declare module "react-dom/client" {
  export function createRoot(el: Element): { render(node: import("react").ReactNode): void };
}
