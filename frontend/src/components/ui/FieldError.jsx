export default function FieldError({ children }) {
  if (!children) return null
  return (
    <p className="mt-1 text-xs font-medium text-red-500 dark:text-red-400" role="alert">
      {children}
    </p>
  )
}
