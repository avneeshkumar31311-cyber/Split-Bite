export function VegBadge({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-sm border shrink-0 ${
        isVeg ? 'border-emerald-600' : 'border-red-600'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-red-600'}`}
      />
    </span>
  );
}
