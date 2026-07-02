export function ParticipantAvatarStack({ names }: { names: string[] }) {
  return (
    <div className="flex items-center">
      <div className="flex -space-x-2">
        {names.slice(0, 5).map((name, i) => (
          <div
            key={i}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-neutral-800 text-xs font-medium text-white"
            title={name}
          >
            {name.trim().charAt(0).toUpperCase() || "?"}
          </div>
        ))}
      </div>
      <span className="ml-3 text-sm text-neutral-600">{names.join(" & ")}</span>
    </div>
  );
}
