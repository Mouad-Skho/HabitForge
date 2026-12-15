export function AuthLogo() {
  return (
    <div className="mb-6 flex justify-center">
      <img
        src="/habitforge-logo.png"
        alt="HabitForge logo"
        width={1536}
        height={1024}
        draggable={false}
        className="h-16 w-auto max-w-[200px] object-contain sm:h-24"
      />
    </div>
  );
}
